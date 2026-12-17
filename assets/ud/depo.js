/* Undustit data store (Store): ideas, demand, scores, comments; Supabase, the claude.ai db or local storage.
   Loaded in order: temel, depo, arayuz, hareket (plain scripts, so pages can call UD right after them).
   Each file shares its top-level names on window.UD_IC and takes what it needs from there. */
(function(){
'use strict';
const { $, CASES, DAY, CRIT, T, TERMS, V01, captcha, caseOf, daysLeft, sbClient, veriUyari } = window.UD_IC;
// the database speaks English; assets/ud/db.js turns the Turkish names below into its names
const DB = window.UD_DB;
const Store = (function(){
  const subs = new Set();
  const S = { mode:'local', uid:'local', canWrite:true, ideas:{}, votes:{}, notes:{} };
  let db = null, chain = Promise.resolve();
  const emit = () => subs.forEach(f => f());
  const LS = 'ud-store-v1';
  function loadLocal(){
    let d = {}; try { d = JSON.parse(localStorage.getItem(LS) || '{}'); } catch(e){}
    S.ideas = d.ideas || {}; S.votes = d.votes || {}; S.notes = d.notes || {};
  }
  function saveLocal(){ try { localStorage.setItem(LS, JSON.stringify({ ideas:S.ideas, votes:S.votes, notes:S.notes })); } catch(e){} }
  loadLocal();
  window.addEventListener('storage', e => { if (e.key === LS && S.mode === 'local'){ loadLocal(); emit(); } });

  function write(col, value){
    S[col][S.uid] = value;
    if (S.mode === 'local'){ saveLocal(); emit(); return Promise.resolve(); }
    emit();
    return (chain = chain.then(() => db.doc(col + '/' + S.uid).set(value)));
  }
  const badge = () => {
    const b = $('#mode-badge'); if (!b) return;
    b.classList.toggle('live', S.mode !== 'local');
    b.hidden = S.mode !== 'local';   // visitors on the live site need no status; the local preview says where data stays
    b.lastChild.textContent = S.mode !== 'local' ? T('ud.alt.canli') : T('ud.alt.onizleme');
  };
  // ---- Supabase (assets/ayar.js has a URL): ideas, demand, scores and comments are rows in Postgres,
  // shared by everyone. Visitors read without an account; their first write signs the browser in
  // anonymously, so each browser is one person and RLS lets it change only its own rows. The rows are
  // poured into the same shape as the other modes, so ideas() and every view stay as they are.
  const AYAR = window.UD_AYAR || {};
  let sb = null;
  const idOf = key => key.slice(key.lastIndexOf(':') + 1);
  if (AYAR.supabaseUrl) S.mode = 'supabase';
  // With migration 4 (supabase/4-acilis.sql) a page reads one summary row per idea (fikir_kart: buyers,
  // average price, scores, comment count) plus only this person's own prices and scores; comments load
  // when an idea is opened. Without the view it falls back to reading every row of the four tables.
  let summary = true;
  const NEWEST = 1000;   // demand runs 30 days, so the newest thousand ideas is months of headroom
  const num = v => Number(v) || 0;
  async function sbLoad(){
    if (summary){
      const k = await DB.from(sb, 'fikir_kart').select('*').order('zaman', { ascending:false }).limit(NEWEST);
      if (k.error){ summary = false; return sbLoad(); }
      const me = S.uid !== 'anon' ? S.uid : null;
      const [t, p] = me ? await Promise.all([DB.from(sb, 'talepler').select('fikir_id,fiyat').eq('uye', me), DB.from(sb, 'puanlar').select('fikir_id,olcut,puan').eq('uye', me)]) : [{}, {}];
      const keyOf = {}, ideas = {}, mine = { buy:{}, rate:{} };
      k.data.forEach(r => { keyOf[r.id] = r.sahip + ':' + r.id;
        (ideas[r.sahip] = ideas[r.sahip] || { items:[] }).items.push({ k:r.id, caseId:r.vaka_id, title:r.baslik, cat:r.kategori, problem:r.problem, solution:r.cozum, feats:r.ozellikler, handle:r.ad, at:r.zaman,
          agg:{ buyers:num(r.alici), avg:num(r.ort_fiyat), raters:num(r.puanci), crit:{ d:num(r.puan_d), m:num(r.puan_m), u:num(r.puan_u) }, notes:num(r.yorum) } }); });
      (t.data || []).forEach(r => { if (keyOf[r.fikir_id]) mine.buy[keyOf[r.fikir_id]] = r.fiyat; });
      (p.data || []).forEach(r => { const x = keyOf[r.fikir_id]; if (x) mine.rate[x] = { ...(mine.rate[x] || {}), [r.olcut]: r.puan }; });
      S.ideas = ideas; S.votes = me ? { [me]: mine } : {}; veriUyari(false); emit();
      return;
    }
    const res = await Promise.all(['fikirler', 'talepler', 'puanlar', 'yorumlar'].map(t => (t === 'fikirler' ? DB.from(sb, t).select('*').eq('gizli', false) : DB.from(sb, t).select('*')).limit(5000)));
    const bad = res.find(r => r.error); if (bad) throw bad.error;
    const [f, t, p, y] = res.map(r => r.data || []);
    const keyOf = {}, ideas = {}, votes = {}, notes = {};
    const vote = u => (votes[u] = votes[u] || { buy:{}, rate:{} });
    f.forEach(r => { keyOf[r.id] = r.sahip + ':' + r.id;
      (ideas[r.sahip] = ideas[r.sahip] || { items:[] }).items.push({ k:r.id, caseId:r.vaka_id, title:r.baslik, cat:r.kategori, problem:r.problem, solution:r.cozum, feats:r.ozellikler, handle:r.ad, at:r.zaman }); });
    t.forEach(r => { if (keyOf[r.fikir_id]) vote(r.uye).buy[keyOf[r.fikir_id]] = r.fiyat; });
    p.forEach(r => { const k = keyOf[r.fikir_id]; if (k) { const v = vote(r.uye); v.rate[k] = { ...(v.rate[k] || {}), [r.olcut]: r.puan }; } });
    y.forEach(r => { if (keyOf[r.fikir_id]) (notes[r.uye] = notes[r.uye] || { items:[] }).items.push({ k:r.id, idea:keyOf[r.fikir_id], kind:r.tur, text:r.metin, handle:r.ad, at:r.zaman, gizli:!!r.gizli }); });
    S.ideas = ideas; S.votes = votes; S.notes = notes; emit();
  }
  const sbReload = () => sbLoad().then(() => veriUyari(false)).catch(() => veriUyari(true, sbReload));
  // an idea's comments, read when its window opens (summary mode keeps only their count in the list)
  const noteCache = {};
  async function sbNotes(key){
    // every column: "gizli" exists only after supabase/13-moderasyon.sql, and naming it before that would fail
    const r = await DB.from(sb, 'yorumlar').select('*').eq('fikir_id', idOf(key)).order('zaman', { ascending:true }).limit(500);
    if (r.error){ veriUyari(true, () => sbNotes(key).then(() => veriUyari(false))); return; }
    noteCache[key] = r.data.map(n => ({ k:n.id, idea:key, kind:n.tur, text:n.metin, handle:n.ad, at:n.zaman, owner:n.uye, hidden:!!n.gizli }));
    emit();
  }
  // long side at most `uzun` px, JPEG on white (a transparent PNG would turn black)
  async function kucult(file, uzun){
    let img; try { img = await createImageBitmap(file); } catch(e){ throw new Error(T('ud.gorsel.tur')); }
    const k = Math.min(1, uzun / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error(T('ud.gorsel.tur'))), 'image/jpeg', .85));
  }
  // the browser's random id (assets/ud/temel.js, "browser id")
  const cihazId = () => window.UD_CIHAZ(true);
  // "alırdım" goes through the database's own function only: the table takes no plain insert (supabase/18-talep-kilidi.sql)
  const alirdim = (id, fiyat) => DB.rpc(sb, 'alirdim', { f:id, fiyat, cihaz:cihazId() });
  // nobody votes for, or scores, their own idea: said here at once, enforced by the database as well
  const kendiMi = k => k.slice(0, k.lastIndexOf(':')) === S.uid;
  const kendiHatasi = () => Promise.reject(Object.assign(new Error(T('ud.al.kendi.hata')), { code:'P0001' }));
  // One anonymous sign-in at a time. A first-time visitor tapping two stars in a row used to start two of them:
  // the first write then carried the first identity in its row and the second one's token, and the database
  // refused it (seen live as "new row violates row-level security policy for table puanlar").
  let girisP = null;
  async function sbUser(){
    const { data } = await sb.auth.getSession();
    if (data && data.session) return (S.uid = data.session.user.id);
    girisP = girisP || (async () => {
      const r = await sb.auth.signInAnonymously({ options:{ captchaToken: await captcha() } });
      if (r.error) throw r.error;
      return r.data.user.id;
    })().finally(() => { girisP = null; });
    return (S.uid = await girisP);
  }
  // every write: make sure we are someone, do it, then read back what the database now says
  const sbDo = async fn => { await start(); await sbUser(); const r = await fn(); if (r && r.error) { sbReload(); throw r.error; } await sbLoad(); return r; };

  // Nothing is fetched until a page shows data (its first sub() or cases()), so the reading pages stay light.
  let ready = null;
  const start = () => ready || (ready = (async () => {
    if (AYAR.supabaseUrl){
      sb = await sbClient();
      S.ideas = {}; S.votes = {}; S.notes = {};
      const { data } = await sb.auth.getSession();
      S.uid = data && data.session ? data.session.user.id : 'anon';
      await sbLoad();
      // signing in elsewhere, out, or back from an e-mail link changes who "I" am: read my rows again
      sb.auth.onAuthStateChange((ev, session) => {
        const id = session ? session.user.id : 'anon';
        if (id !== S.uid){ S.uid = id; sbReload(); } else emit();
      });
      // others' demand and comments arrive on a slow tick and whenever the tab comes back
      setInterval(() => { if (document.visibilityState === 'visible') sbReload(); }, 30000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sbReload(); });
      return;
    }
    if (!(window.claude && window.claude.use)) return;
    const [d, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const id = user ? await user.id() : null;
    if (!d || !id) return;
    db = d; S.mode = 'live'; S.uid = id; S.ideas = {}; S.votes = {}; S.notes = {};
    const w = user.can ? await user.can('data.write') : null;
    if (w === false) S.canWrite = false;
    ['ideas','votes','notes'].forEach(col => {
      db.collection(col).onSnapshot(snap => {
        const next = {}; snap.docs.forEach(x => { next[x.id] = x.data() || {}; });
        S[col] = next; emit();
      }, () => {});
    });
    emit();
  })().catch(() => { if (S.mode === 'supabase') veriUyari(true, sbReload); }).finally(badge));
  document.addEventListener('DOMContentLoaded', badge);

  // Open and past cases (drafts never). Without the database: the admin panel's local copy, else Vaka 01.
  let casesP = null;
  async function loadCases(){
    let rows = null;
    if (AYAR.supabaseUrl){
      const c = await sbClient();
      const r = await DB.from(c, 'vakalar').select('id,baslik,ozet,stok,adet,olcu,sinif,gorsel,model3d,ortaklik,odul,durum,acilis,sure_gun,kazanan,olusturma').neq('durum', 'taslak').order('olusturma', { ascending:false });
      if (!r.error) rows = r.data;
    } else if (!(window.claude && window.claude.use)){
      try { const d = JSON.parse(localStorage.getItem('udv-v1') || 'null'); if (d && d.vakalar) rows = Object.values(d.vakalar).filter(v => v.durum !== 'taslak').sort((a,b) => String(b.olusturma).localeCompare(String(a.olusturma))); } catch(e){}
    }
    CASES.splice(0, CASES.length, ...(rows && rows.length ? rows.map(caseOf) : [V01]));
    emit();
    return CASES;
  }
  const cases = () => casesP || (casesP = loadCases().catch(() => { if (!CASES.length) CASES.push(V01); emit(); return CASES; }));

  // Events (supabase/11-etkinlik.sql), added in yonetim/: the ones not over yet, soonest first. An event with no
  // end lasts two hours. Without the database: the admin panel's local copy. No table yet: no events.
  let etkinlikP = null;
  async function loadEtkinlik(){
    let rows = [];
    if (AYAR.supabaseUrl){
      const c = await sbClient();
      const r = await DB.from(c, 'etkinlikler').select('id,baslik,aciklama,baslangic,bitis,baglanti').gte('baslangic', new Date(Date.now() - 30 * DAY).toISOString()).order('baslangic');
      if (!r.error) rows = r.data;
    } else {
      try { const d = JSON.parse(localStorage.getItem('udv-v1') || 'null'); rows = Object.values((d && d.etkinlikler) || {}); } catch(e){}
    }
    const simdi = Date.now();
    return rows.map(e => ({ ...e, bas:new Date(e.baslangic), son:new Date(e.bitis || +new Date(e.baslangic) + 2 * 36e5) }))
      .filter(e => +e.son > simdi).sort((a, b) => a.bas - b.bas);
  }
  const etkinlikler = () => etkinlikP || (etkinlikP = loadEtkinlik().catch(() => []));

  // Everything below comes from other people's documents in live mode, so it is shaped before use:
  // strings are cut to the form's limits, a missing or future date never extends the 30 days.
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const when = v => { const t = Date.parse(v); return isNaN(t) ? null : new Date(Math.min(t, Date.now())).toISOString(); };
  const KINDS = ['yorum','oneri','endise'];
  function clean(it, owner){
    return { k: str(String(it.k), 40), key: owner + ':' + str(String(it.k), 40), owner, caseId: str(it.caseId, 80), title: str(it.title, 140), cat: str(it.cat, 40),
      problem: str(it.problem, 400), solution: str(it.solution, 400), handle: str(it.handle, 30),
      feats: (Array.isArray(it.feats) ? it.feats : []).slice(0, 3).map(x => str(x, 80)).filter(Boolean), at: when(it.at), agg: it.agg || null, hidden: it.gizli === true };
  }
  // What the admin hid. The database keeps hidden rows from everyone but their writer by itself; the local
  // preview reads the admin panel's own list (udv-v1, assets/veri.js) and does the same here.
  function yerelGizli(){
    if (S.mode !== 'local') return null;
    try { const d = JSON.parse(localStorage.getItem('udv-v1') || 'null') || {}; return { fikir: d.gizli || {}, yorum: d.gizliYorum || {} }; } catch(e){ return null; }
  }
  function ideas(){
    const out = [], gz = yerelGizli();
    for (const [owner, doc] of Object.entries(S.ideas)){
      (Array.isArray(doc.items) ? doc.items : []).forEach(it => {
        if (!(it && typeof it.title === 'string' && it.k)) return;
        const i = clean(it, owner);
        if (gz && gz.fikir[i.key]) return;
        out.push(i);
      });
    }
    const buy = {}, rates = {};
    for (const [voter, v] of Object.entries(S.votes)){
      Object.entries((v && v.buy) || {}).forEach(([k, p]) => { const n = Number(p); if (n > 0 && n <= TERMS.maxPrice) (buy[k] = buy[k] || {})[voter] = n; });
      Object.entries((v && v.rate) || {}).forEach(([k, r]) => { if (r && typeof r === 'object') (rates[k] = rates[k] || []).push(r); });
    }
    const notes = {};
    for (const [owner, doc] of Object.entries(S.notes)){
      (Array.isArray(doc.items) ? doc.items : []).forEach(n => {
        if (!(n && typeof n.idea === 'string' && typeof n.text === 'string')) return;
        const hidden = n.gizli === true || !!(gz && gz.yorum[owner + ':' + n.k]);
        if (hidden && owner !== S.uid) return;
        (notes[n.idea] = notes[n.idea] || []).push({ k: n.k, idea: n.idea, kind: KINDS.includes(n.kind) ? n.kind : 'yorum', text: str(n.text, 500), handle: str(n.handle, 30), at: when(n.at), owner, hidden });
      });
    }
    out.forEach(i => {
      const bs = Object.values(buy[i.key] || {});
      i.myPrice = (buy[i.key] || {})[S.uid] || 0;
      i.mine = i.myPrice > 0;
      i.left = daysLeft(i.at);
      // summary mode: the database counted everyone; the rows here are only this person's own
      if (i.agg){
        i.buyers = i.agg.buyers; i.avg = i.agg.avg; i.raters = i.agg.raters; i.crit = { ...i.agg.crit };
        i.notes = noteCache[i.key] || []; i.noteCount = Math.max(i.agg.notes, i.notes.length); i.notesLoaded = !!noteCache[i.key];
        return;
      }
      i.buyers = bs.length;
      i.avg = bs.length ? bs.reduce((a,b)=>a+b,0)/bs.length : 0;
      const rs = rates[i.key] || [];
      i.raters = rs.length;
      i.crit = {}; CRIT.forEach(([c]) => { const v = rs.map(r => Number(r[c])).filter(n => n >= 1 && n <= 5); i.crit[c] = v.length ? v.reduce((a,b)=>a+b,0)/v.length : 0; });
      i.notes = (notes[i.key] || []).sort((a,b) => String(a.at).localeCompare(String(b.at)));
      i.noteCount = i.notes.length; i.notesLoaded = true;
    });
    return out;
  }
  const myItems = col => ((S[col][S.uid] || {}).items || []).slice();
  const myVotes = () => { const v = S.votes[S.uid] || {}; return { buy: { ...(v.buy || {}) }, rate: { ...(v.rate || {}) } }; };
  const key = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  return {
    get mode(){ return S.mode; }, get canWrite(){ return S.canWrite; }, get uid(){ return S.uid; },
    get ready(){ return start(); }, ideas, cases, etkinlikler,
    sub(fn){ start(); subs.add(fn); fn(); return () => subs.delete(fn); },
    myCount(){ return myItems('ideas').length; },
    addIdea(data){
      if (S.mode === 'supabase'){
        return sbDo(() => DB.from(sb, 'fikirler').insert({ sahip:S.uid, vaka_id: data.caseId || null, baslik:data.title, kategori:data.cat, problem:data.problem,
          cozum:data.solution, ozellikler:data.feats, ad:data.handle || '' }).select('id').single()).then(r => {
          DB.rpc(sb, 'fikir_cihazi', { f:r.data.id, cihaz:cihazId() }).then(() => {}, () => {});   // which browser wrote it; never blocks the idea
          return S.uid + ':' + r.data.id;
        });
      }
      const it = { k:key(), ...data, at:new Date().toISOString() };
      return write('ideas', { items: myItems('ideas').concat([it]).slice(-40) }).then(() => S.uid + ':' + it.k);
    },
    removeIdea(key){
      if (S.mode === 'supabase') return sbDo(() => DB.from(sb, 'fikirler').delete().eq('id', idOf(key)));
      const k = key.slice(key.lastIndexOf(':') + 1);
      return write('ideas', { items: myItems('ideas').filter(it => it.k !== k) });
    },
    setBuy(k, price){
      if (price && kendiMi(k)) return kendiHatasi();
      if (S.mode === 'supabase'){
        if (S.uid !== 'anon'){ const v = myVotes(); if (price) v.buy[k] = price; else delete v.buy[k]; S.votes[S.uid] = v; emit(); }
        return sbDo(() => price ? alirdim(idOf(k), price)
          : DB.from(sb, 'talepler').delete().eq('fikir_id', idOf(k)).eq('uye', S.uid));
      }
      const v = myVotes(); if (price) v.buy[k] = price; else delete v.buy[k]; return write('votes', v); },
    rate(k, c, n){
      if (kendiMi(k)) return kendiHatasi();
      if (S.mode === 'supabase') return sbDo(() => DB.from(sb, 'puanlar').upsert({ fikir_id:idOf(k), uye:S.uid, olcut:c, puan:n }, { onConflict:'fikir_id,uye,olcut' }));
      const v = myVotes(); v.rate[k] = { ...(v.rate[k] || {}), [c]: n }; return write('votes', v); },
    myRate(k){ return ((S.votes[S.uid] || {}).rate || {})[k] || {}; },
    // "Haber ver": an e-mail to reach this person later about one idea (tur 'fikrim' or 'alirdim').
    // The address is private: RLS lets a person read only their own rows (supabase/4-acilis.sql).
    async haberVer(eposta, key, tur){
      if (S.mode === 'supabase'){
        await start(); await sbUser();
        const r = await DB.from(sb, 'haber_istekleri').upsert({ uye:S.uid, eposta, fikir_id:idOf(key), tur }, { onConflict:'uye,fikir_id,tur' });
        if (r.error) throw r.error;
        return;
      }
      let d = []; try { d = JSON.parse(localStorage.getItem('ud-haber') || '[]') || []; } catch(e){}
      d = d.filter(x => !(x.key === key && x.tur === tur)).concat([{ eposta, key, tur, at:new Date().toISOString() }]);
      try { localStorage.setItem('ud-haber', JSON.stringify(d)); } catch(e){}
    },
    // ---- account. Visitors stay anonymous until they choose otherwise. Linking an e-mail turns the
    // anonymous user into a permanent one with the same id (Supabase), so every idea, price and comment
    // stays theirs; on another device the same e-mail signs in with a link. Returns null in preview mode.
    async hesap(){
      if (S.mode !== 'supabase') return null;
      await start();
      const { data } = await sb.auth.getUser();
      const u = data && data.user;
      return { var: !!u, anonim: !u || !!u.is_anonymous, eposta: (u && u.email) || '', bekleyen: (u && u.new_email) || '' };
    },
    async epostaBagla(eposta, donus){
      await start();
      // no identity yet (quick sign-up before the first idea): take the anonymous one first, so the idea written
      // while the link is on its way belongs to the same account the e-mail confirms
      if (S.uid === 'anon') await sbUser();
      const { data } = await sb.auth.getSession();
      const u = data && data.session && data.session.user;
      const r = u && u.is_anonymous
        ? await sb.auth.updateUser({ email:eposta }, { emailRedirectTo:donus })
        : await sb.auth.signInWithOtp({ email:eposta, options:{ emailRedirectTo:donus, captchaToken: await captcha() } });
      if (r.error) throw r.error;
    },
    async girisBaglantisi(eposta, donus){
      await start();
      const r = await sb.auth.signInWithOtp({ email:eposta, options:{ shouldCreateUser:false, emailRedirectTo:donus, captchaToken: await captcha() } });
      if (r.error) throw r.error;
    },
    // ---- e-mail + password (giris/). Sign-up keeps the visitor's anonymous id when there is one, so what they
    // wrote stays theirs; Supabase sends a confirmation link either way ("Confirm email" on). Returns which
    // e-mail went out ('signup' or 'email_change'), for "send it again".
    async kayitOl(eposta, sifre, donus){
      await start();
      const { data } = await sb.auth.getSession();
      const u = data && data.session && data.session.user;
      if (u && u.is_anonymous){
        let r = await sb.auth.updateUser({ email:eposta, password:sifre }, { emailRedirectTo:donus });
        if (r.error && r.error.status !== 429 && r.error.code !== 'email_exists'){
          // some setups take the password only after the address is confirmed: ask for it on the way back
          r = await sb.auth.updateUser({ email:eposta }, { emailRedirectTo:donus });
          if (!r.error) try { localStorage.setItem('ud-sifre-sonra', '1'); } catch(e){}
        }
        if (r.error) throw r.error;
        return 'email_change';
      }
      const r = await sb.auth.signUp({ email:eposta, password:sifre, options:{ emailRedirectTo:donus, captchaToken: await captcha() } });
      if (r.error) throw r.error;
      // an address that already has an account comes back with no identities (Supabase hides it on purpose)
      if (r.data.user && Array.isArray(r.data.user.identities) && !r.data.user.identities.length) throw Object.assign(new Error('exists'), { code:'email_exists' });
      return 'signup';
    },
    async dogrulamaYenile(eposta, tur, donus){ await start(); const r = await sb.auth.resend({ type:tur, email:eposta, options:{ emailRedirectTo:donus, captchaToken: await captcha() } }); if (r.error) throw r.error; },
    async sifreSifirla(eposta, donus){ await start(); const r = await sb.auth.resetPasswordForEmail(eposta, { redirectTo:donus, captchaToken: await captcha() }); if (r.error) throw r.error; },
    async sifreKoy(sifre){ await start(); const r = await sb.auth.updateUser({ password:sifre }); if (r.error) throw r.error; try { localStorage.removeItem('ud-sifre-sonra'); } catch(e){} },
    // "Google ile devam et". Shown only when the Google provider is on in Supabase (its public settings say so).
    googleAcik(){
      if (!AYAR.supabaseUrl) return Promise.resolve(false);
      return this._google || (this._google = fetch(AYAR.supabaseUrl + '/auth/v1/settings', { headers:{ apikey:AYAR.supabaseAnon } })
        .then(r => r.ok ? r.json() : {}).then(s => !!(s.external && s.external.google)).catch(() => false));
    },
    // An anonymous visitor's account takes on the Google identity: same id, every idea, price and comment stays.
    // giris: sign into the account that already owns this Google identity instead (this browser's anonymous
    // contributions stay behind). Both leave the page for Google and come back to donus.
    async google(donus, giris){
      await start();
      const { data } = await sb.auth.getSession();
      const u = data && data.session && data.session.user;
      const r = !giris && u && u.is_anonymous
        ? await sb.auth.linkIdentity({ provider:'google', options:{ redirectTo:donus } })
        : await sb.auth.signInWithOAuth({ provider:'google', options:{ redirectTo:donus } });
      if (r.error) throw r.error;
    },
    async cikis(){ await start(); await sb.auth.signOut(); },
    // The account and everything that hangs on it, for good (delete_my_account(), supabase/28-kvkk.sql), then what
    // this browser kept. In preview mode only this browser holds anything. The language, the look and the answer
    // about measuring stay: they say nothing about the person.
    async hesapSil(){
      await start();
      if (S.mode === 'supabase'){
        const r = await DB.rpc(sb, 'hesap_sil');
        if (r.error) throw r.error;
        await sb.auth.signOut({ scope:'local' }).catch(() => {});
      }
      try {
        Object.keys(localStorage).filter(k => /^(ud-(store-v1|haber|tercih|eposta|handle|cihaz|cihaz-is|olcum|kaynak-ziyaret|kayit-gec|sifre-sonra)|udv-(iletisim_mesajlari|numune_talepleri|vaka_basvurulari|fikir_bildirimleri))$/.test(k))
          .forEach(k => localStorage.removeItem(k));
        document.cookie = 'ud_cihaz=; Max-Age=0; Path=/; SameSite=Lax';
      } catch(e){}
    },
    // this person's "haber ver" requests, to see and cancel them
    async haberlerim(){
      if (S.mode === 'supabase'){
        await start();
        if (S.uid === 'anon') return [];
        const r = await DB.from(sb, 'haber_istekleri').select('id,eposta,fikir_id,tur,gonderildi').eq('uye', S.uid);
        if (r.error) return [];
        return r.data.map(h => ({ id:h.id, eposta:h.eposta, tur:h.tur, gonderildi:h.gonderildi, idea:(ideas().find(i => idOf(i.key) === h.fikir_id) || {}).key }));
      }
      let d = []; try { d = JSON.parse(localStorage.getItem('ud-haber') || '[]') || []; } catch(e){}
      return d.map((h, ix) => ({ id:String(ix), eposta:h.eposta, tur:h.tur, idea:h.key }));
    },
    // ---- e-mail preferences (supabase/27-eposta-tercih.sql): { yorum, sonuc, duyuru }, or null when this person has
    // no address to write to (anonymous). No row yet means the defaults: comments and results on, news off.
    // In preview mode they live in this browser (ud-tercih), so the page can be tried.
    async tercihler(){
      const VARSAYILAN = { yorum:true, sonuc:true, duyuru:false };
      if (S.mode !== 'supabase'){
        try { return Object.assign({}, VARSAYILAN, JSON.parse(localStorage.getItem('ud-tercih') || '{}')); } catch(e){ return VARSAYILAN; }
      }
      const h = await this.hesap();
      if (!h || h.anonim) return null;
      const r = await DB.from(sb, 'eposta_tercihleri').select('yorum,sonuc,duyuru').eq('uye', S.uid).maybeSingle();
      if (r.error) throw r.error;
      return r.data ? { yorum:!!r.data.yorum, sonuc:!!r.data.sonuc, duyuru:!!r.data.duyuru } : VARSAYILAN;
    },
    async tercihKaydet(o){
      const t = { yorum:!!o.yorum, sonuc:!!o.sonuc, duyuru:!!o.duyuru };
      if (S.mode !== 'supabase'){ localStorage.setItem('ud-tercih', JSON.stringify(t)); return t; }
      await start();
      const r = await DB.from(sb, 'eposta_tercihleri').upsert({ uye:S.uid, ...t }, { onConflict:'uye' });
      if (r.error) throw r.error;
      return t;
    },
    // the link in an e-mail: one kind off ('comments', 'results', 'news'), without signing in. 'tamam' or 'yok'.
    async abonelikBitir(anahtar, tur){
      if (S.mode !== 'supabase'){
        const ad = { comments:'yorum', results:'sonuc', news:'duyuru' }[tur];
        if (!ad) return 'gecersiz';
        const t = await this.tercihler(); t[ad] = false; localStorage.setItem('ud-tercih', JSON.stringify(t));
        return 'tamam';
      }
      sb = sb || await sbClient();
      const r = await DB.rpc(sb, 'abonelik_bitir', { anahtar, tur });
      if (r.error) throw r.error;
      return r.data;
    },
    async haberIptal(h){
      if (S.mode === 'supabase'){ await start(); const r = await DB.from(sb, 'haber_istekleri').delete().eq('id', h.id); if (r.error) throw r.error; return; }
      let d = []; try { d = JSON.parse(localStorage.getItem('ud-haber') || '[]') || []; } catch(e){}
      d = d.filter(x => !(x.key === h.idea && x.tur === h.tur));
      try { localStorage.setItem('ud-haber', JSON.stringify(d)); } catch(e){}
    },
    // A row only admins read back: "Vakanı aç" applications, contact messages, idea reports
    // (vaka_basvurulari, iletisim_mesajlari, fikir_bildirimleri). The local preview keeps them under
    // udv-<table>, where the admin panel's local store (veri.js) reads them.
    async kaydet(tablo, data){
      if (S.mode === 'supabase'){
        await start(); await sbUser();
        const r = await DB.from(sb, tablo).insert(data);
        if (r.error) throw r.error;
        return;
      }
      let d = {}; try { d = JSON.parse(localStorage.getItem('udv-' + tablo) || '{}') || {}; } catch(e){}
      const id = key(); d[id] = { id, ...data, durum: tablo === 'fikir_bildirimleri' ? 'acik' : 'yeni', zaman:new Date().toISOString() };
      try { localStorage.setItem('udv-' + tablo, JSON.stringify(d)); } catch(e){}
    },
    // A product photo: shrunk in the browser first, then stored in the public "gorseller" bucket under
    // <klasor>/<uid>/ (supabase/6-gorsel.sql says who may write where). The local preview keeps a small data URL.
    async gorselYukle(file, klasor){
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(T('ud.gorsel.tur'));
      if (file.size > 20e6) throw new Error(T('ud.gorsel.buyuk'));
      const blob = await kucult(file, AYAR.supabaseUrl ? 1600 : 800);
      if (!AYAR.supabaseUrl) return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
      sb = sb || await sbClient();
      const yol = klasor + '/' + await sbUser() + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.jpg';
      const r = await sb.storage.from('gorseller').upload(yol, blob, { contentType:'image/jpeg', cacheControl:'31536000' });
      if (r.error) throw r.error;
      return sb.storage.from('gorseller').getPublicUrl(yol).data.publicUrl;
    },
    // A 3D model (.glb): checked (glTF binary header, 20 MB), then stored as it is in the public "modeller" bucket
    // under <klasor>/<uid>/ (supabase/23-model.sql). The local preview keeps it as a data URL, so only small ones (3 MB).
    async modelYukle(file, klasor){
      if (!file || !/\.glb$/i.test(file.name || '')) throw new Error(T('ud.model.tur'));
      if (file.size > 20 * 1048576) throw new Error(T('ud.model.buyuk'));
      const bas = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      if (String.fromCharCode(...bas) !== 'glTF') throw new Error(T('ud.model.tur'));
      const blob = new Blob([file], { type:'model/gltf-binary' });
      if (!AYAR.supabaseUrl){
        if (file.size > 3 * 1048576) throw new Error(T('ud.model.yerel'));
        return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
      }
      sb = sb || await sbClient();
      const yol = klasor + '/' + await sbUser() + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.glb';
      const r = await sb.storage.from('modeller').upload(yol, blob, { contentType:'model/gltf-binary', cacheControl:'31536000' });
      if (r.error) throw r.error;
      return sb.storage.from('modeller').getPublicUrl(yol).data.publicUrl;
    },
    basvur(data){ return this.kaydet('vaka_basvurulari', data); },
    // the database wants the idea's own id; the local preview keeps the full key (that is what it hides)
    bildir(key, neden, aciklama){ return this.kaydet('fikir_bildirimleri', { fikir_id: S.mode === 'supabase' ? idOf(key) : key, neden, aciklama }); },
    loadNotes(key){ if (S.mode === 'supabase' && summary) start().then(() => sbNotes(key)).catch(() => veriUyari(true, () => sbNotes(key))); },
    addNote(idea, kind, text, handle){
      if (S.mode === 'supabase') return sbDo(() => DB.from(sb, 'yorumlar').insert({ fikir_id:idOf(idea), uye:S.uid, tur:kind, metin:text, ad:handle || '' })).then(r => { if (summary) sbNotes(idea); return r; });
      return write('notes', { items: myItems('notes').concat([{ k:key(), idea, kind, text, handle, at:new Date().toISOString() }]).slice(-200) });
    }
  };
})();

Object.assign(window.UD_IC, { Store });
})();
