// Undustit · e-mails at the steps of a case (Supabase Edge Function, Deno).
// Database triggers (supabase/25-bildirim.sql) call this with { olay, id } at five moments:
//   basvuru          a company applied ("Vakanı aç"): a confirmation to the company, a notice to every admin
//   basvuru_durum    the admin marked an application "İncelendi" or "Ret": the company hears it
//   yayinda          a case went from draft to open: its companies get the link to share
//   kazanan          a winner was chosen: the idea's writer (when their account has an address) and the companies
//   yorum            someone commented on an idea (27-eposta-tercih.sql, at most once per idea per 6 hours): its writer
// The writer's two (comment, win) follow their e-mail preferences (email_prefs) and carry a one-click way out
// (/abonelik/?t=<token>&tur=<kind>, also as a List-Unsubscribe header); mail to companies and admins is part of a
// process they started and does not ask.
// The texts are Turkish with one English line, like firma-davet. Nothing here decides anything: it only reads
// the rows the trigger named and sends. Until Resend's domain is verified, sending fails quietly (the trigger
// never blocks the change that called it).
//
// Secrets: RESEND_API_KEY, HABER_GONDEREN, SITE_URL (same as haber-gonder). The signature (x-undustit-imza) is
// the same Vault secret haber-gonder checks (public.haber_webhook_imza()). Deploy with --no-verify-jwt.

import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const env = (k: string) => Deno.env.get(k) ?? '';
const esc = (s: string) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const kutu = (html: string, en: string) =>
  html + `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="color:#555;font-size:13px">${en}</p>` +
  `<p style="color:#888;font-size:12px">Undustit · atıl ürünlere topluluğun fikirleriyle yeni hayat</p>`;
const dugme = (href: string, t: string) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#1F2F86;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${esc(t)}</a></p>`;

export type Eposta = { to: string[]; subject: string; html: string; headers?: Record<string, string> };
type Tercih = { comments: boolean; results: boolean; news: boolean; token: string };

// the way out of one kind of e-mail, with a link to where all of them are chosen
export const cikisAdresi = (site: string, token: string, tur: 'comments' | 'results' | 'news') =>
  site + 'abonelik/?t=' + encodeURIComponent(token) + '&tur=' + tur;
const cikis = (adres: string, site: string, neden: string) =>
  `<p style="color:#888;font-size:12px">${neden} <a href="${esc(adres)}" style="color:#888">Bu e-postaları alma</a> · ` +
  `<a href="${esc(site + 'benim/')}" style="color:#888">E-posta tercihlerin</a></p>`;
const TURLER: Record<string, string> = { yorum: 'yorum yaptı', oneri: 'bir öneri yazdı', endise: 'bir endişesini yazdı' };

// the texts, apart from the sending, so they can be read and tested on their own
export const METIN = {
  basvuruFirma: (o: { firma: string; stok: string; site: string }): Omit<Eposta, 'to'> => ({
    subject: 'Başvurunuz bize ulaştı: Undustit',
    html: kutu(`<p>Merhaba${o.firma ? ' ' + esc(o.firma) : ''},</p><p><b>${esc(o.stok)}</b> için vaka başvurunuz bize ulaştı. Stoğunuza bakıp birkaç gün içinde bu adrese döneceğiz.</p>` +
      `<p>Başvurunuz kabul edilirse vakanızı hazırlarız ve firma panelinin giriş bilgileri bu adrese gelir.</p>`,
      `We received your case application for ${esc(o.stok)} and will reply to this address within a few days.`),
  }),
  basvuruAdmin: (o: { firma: string; stok: string; adet: string; eposta: string; panel: string }): Omit<Eposta, 'to'> => ({
    subject: `Yeni vaka başvurusu: ${o.firma}`,
    html: kutu(`<p><b>${esc(o.firma)}</b> vaka başvurusu yaptı: ${esc(o.stok)}${o.adet ? ', ' + esc(o.adet) + ' adet' : ''}. İletişim: ${esc(o.eposta)}.</p>` +
      dugme(o.panel, 'Yönetimde aç'), `New case application from ${esc(o.firma)}.`),
  }),
  basvuruDurum: (o: { firma: string; stok: string; durum: 'incelendi' | 'red'; iletisim: string }): Omit<Eposta, 'to'> => o.durum === 'incelendi'
    ? { subject: 'Başvurunuzu inceliyoruz: Undustit',
        html: kutu(`<p>Merhaba${o.firma ? ' ' + esc(o.firma) : ''},</p><p><b>${esc(o.stok)}</b> başvurunuzu inceledik; ayrıntılar için kısa süre içinde size yazacağız.</p>`,
          `We have reviewed your application for ${esc(o.stok)} and will be in touch shortly.`) }
    : { subject: 'Başvurunuz hakkında: Undustit',
        html: kutu(`<p>Merhaba${o.firma ? ' ' + esc(o.firma) : ''},</p><p><b>${esc(o.stok)}</b> için bu kez vaka açamıyoruz. İlginiz için teşekkür ederiz.</p>` +
          (o.iletisim ? `<p>Ayrıntı ya da yeni bir stok için: ${esc(o.iletisim)}</p>` : '<p>Ayrıntı ya da yeni bir stok için bu e-postayı yanıtlayabilirsiniz.</p>'),
          `We can't open a case for ${esc(o.stok)} this time. Thank you for your interest.`) },
  yayinda: (o: { vaka: string; link: string; gun: number }): Omit<Eposta, 'to'> => ({
    subject: `Vakanız yayında: ${o.vaka}`,
    html: kutu(`<p><b>${esc(o.vaka)}</b> vakanız Undustit'te yayında ve ${o.gun} gün boyunca fikir topluyor.</p>` +
      `<p>Bağlantıyı müşterilerinizle, çalışanlarınızla ve sosyal medyada paylaşın: ne kadar çok kişi görürse o kadar çok fikir gelir. Gelen fikirleri ve talepleri firma panelinden izleyebilirsiniz.</p>` +
      dugme(o.link, 'Vaka sayfasını aç'), `Your case ${esc(o.vaka)} is live on Undustit for ${o.gun} days. Share the link.`),
  }),
  kazananSahip: (o: { fikir: string; vaka: string; link: string; cikis?: string; site?: string }): Omit<Eposta, 'to'> => ({
    subject: 'Fikrin kazandı: Undustit',
    ...(o.cikis ? { headers: { 'List-Unsubscribe': `<${o.cikis}>` } } : {}),
    html: kutu(`<p>Tebrikler! <b>${esc(o.fikir)}</b> fikrin <b>${esc(o.vaka)}</b> vakasının kazananı seçildi.</p>` +
      `<p>Kazanç payı ve sonraki adımlar için kısa süre içinde sana yazacağız; bu e-postayı yanıtlayarak da bize ulaşabilirsin.</p>` + dugme(o.link, 'Fikrini gör'),
      `Congratulations: your idea ${esc(o.fikir)} won the case ${esc(o.vaka)}. We will write to you about the next steps.`) +
      (o.cikis ? cikis(o.cikis, o.site ?? '', 'Fikrin bir vakada kazanınca haber veriyoruz.') : ''),
  }),
  yorum: (o: { fikir: string; kim: string; tur: string; metin: string; link: string; cikis: string; site: string }): Omit<Eposta, 'to'> => ({
    subject: `Fikrine yorum geldi: ${o.fikir}`,
    headers: { 'List-Unsubscribe': `<${o.cikis}>` },
    html: kutu(`<p>${o.kim ? '<b>' + esc(o.kim) + '</b>' : 'Biri'} <b>${esc(o.fikir)}</b> fikrine ${TURLER[o.tur] ?? TURLER.yorum}:</p>` +
      `<blockquote style="margin:12px 0;padding:10px 14px;border-left:3px solid #ccc;color:#333">${esc(o.metin.length > 300 ? o.metin.slice(0, 299) + '…' : o.metin)}</blockquote>` +
      dugme(o.link, 'Fikrini ve yorumları gör') +
      `<p style="color:#555;font-size:13px">Aynı fikre gelen yorumlar için en çok altı saatte bir yazarız.</p>`,
      `Someone commented on your idea ${esc(o.fikir)}.`) + cikis(o.cikis, o.site, 'Fikrine yorum gelince haber veriyoruz.'),
  }),
  kazananFirma: (o: { fikir: string; vaka: string; link: string }): Omit<Eposta, 'to'> => ({
    subject: `Kazanan seçildi: ${o.vaka}`,
    html: kutu(`<p><b>${esc(o.vaka)}</b> vakasının kazananı: <b>${esc(o.fikir)}</b>.</p><p>Deneme üretimi için sizinle iletişime geçeceğiz.</p>` + dugme(o.link, 'Vaka sayfası'),
      `The winner of ${esc(o.vaka)} is ${esc(o.fikir)}. We'll contact you about the trial batch.`),
  }),
};

if (import.meta.main) Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  const { data: imza } = await db.rpc('haber_webhook_imza');
  if (typeof imza !== 'string' || imza.length < 32 || (req.headers.get('x-undustit-imza') ?? '') !== imza) return new Response('imza', { status: 401 });
  for (const k of ['RESEND_API_KEY', 'HABER_GONDEREN', 'SITE_URL']) if (!env(k)) return new Response('ayar eksik: ' + k, { status: 500 });
  const body = await req.json().catch(() => null);
  const olay = String(body?.olay ?? ''), id = String(body?.id ?? '');
  if (!id) return new Response('id yok', { status: 400 });
  const site = env('SITE_URL');
  const sayfa = (vakaId: string) => vakaId === 'vaka-01' ? site + 'vaka-01/' : site + 'vaka/?id=' + encodeURIComponent(vakaId);
  const adminler = async () => {
    const { data } = await db.from('profiles').select('id').eq('role', 'admin');
    const out: string[] = [];
    for (const p of data ?? []) { const u = await db.auth.admin.getUserById(p.id); if (u.data?.user?.email) out.push(u.data.user.email); }
    return out;
  };
  const firmalar = async (vakaId: string) => ((await db.from('case_companies').select('email').eq('case_id', vakaId)).data ?? []).map((r) => r.email);
  // the writer's own address when the account has one (anonymous accounts and paper ideas have none:
  // the admin reaches those from the contact on the paper)
  const sahipAdresi = async (ideaId: string, ownerId: string | null) => {
    if (!ownerId) return null;
    if ((await db.from('paper_ideas').select('idea_id').eq('idea_id', ideaId).maybeSingle()).data) return null;
    const u = (await db.auth.admin.getUserById(ownerId)).data?.user;
    return u && !u.is_anonymous && u.email ? u.email : null;
  };
  // their preferences; the row (and its token for the way out) is made on first need, with the defaults
  const tercih = async (uid: string): Promise<Tercih | null> => {
    await db.from('email_prefs').upsert({ member_id: uid }, { onConflict: 'member_id', ignoreDuplicates: true });
    return ((await db.from('email_prefs').select('comments, results, news, token').eq('member_id', uid).maybeSingle()).data as Tercih | null);
  };

  const gidecek: Eposta[] = [];
  if (olay === 'basvuru' || olay === 'basvuru_durum') {
    const { data: b } = await db.from('case_applications').select('company, stock, quantity, email, status').eq('id', id).maybeSingle();
    if (!b) return new Response('başvuru yok', { status: 404 });
    if (olay === 'basvuru') {
      gidecek.push({ to: [b.email], ...METIN.basvuruFirma({ firma: b.company, stok: b.stock, site }) });
      const a = await adminler();
      if (a.length) gidecek.push({ to: a, ...METIN.basvuruAdmin({ firma: b.company, stok: b.stock, adet: b.quantity ?? '', eposta: b.email, panel: site + 'yonetim/' }) });
    } else if (b.status === 'incelendi' || b.status === 'red') {
      gidecek.push({ to: [b.email], ...METIN.basvuruDurum({ firma: b.company, stok: b.stock, durum: b.status, iletisim: env('ILETISIM_EPOSTA') }) });
    }
  } else if (olay === 'yayinda' || olay === 'kazanan') {
    const { data: v } = await db.from('cases').select('id, title, duration_days, winner_idea_id').eq('id', id).maybeSingle();
    if (!v) return new Response('vaka yok', { status: 404 });
    const f = await firmalar(v.id);
    if (olay === 'yayinda') {
      if (f.length) gidecek.push({ to: f, ...METIN.yayinda({ vaka: v.title, link: sayfa(v.id), gun: v.duration_days ?? 30 }) });
    } else if (v.winner_idea_id) {
      const { data: fk } = await db.from('ideas').select('id, owner_id, title').eq('id', v.winner_idea_id).maybeSingle();
      if (fk) {
        const link = site + 'fikirler/?f=' + encodeURIComponent(fk.owner_id + ':' + fk.id);
        const sahip = await sahipAdresi(fk.id, fk.owner_id);
        const t = sahip ? await tercih(fk.owner_id) : null;
        // no preferences row (the table is missing): the news still goes, as before 27
        if (sahip && (!t || t.results)) gidecek.push({ to: [sahip], ...METIN.kazananSahip({ fikir: fk.title, vaka: v.title, link,
          ...(t ? { cikis: cikisAdresi(site, t.token, 'results'), site } : {}) }) });
        if (f.length) gidecek.push({ to: f, ...METIN.kazananFirma({ fikir: fk.title, vaka: v.title, link: sayfa(v.id) }) });
      }
    }
  } else if (olay === 'yorum') {
    const { data: y } = await db.from('comments').select('id, idea_id, member_id, kind, body, display_name, hidden').eq('id', id).maybeSingle();
    if (!y) return new Response('yorum yok', { status: 404 });
    const { data: fk } = await db.from('ideas').select('id, owner_id, title, hidden').eq('id', y.idea_id).maybeSingle();
    if (fk && !fk.hidden && !y.hidden && fk.owner_id !== y.member_id) {
      const sahip = await sahipAdresi(fk.id, fk.owner_id);
      const t = sahip ? await tercih(fk.owner_id) : null;
      if (sahip && t && t.comments) gidecek.push({ to: [sahip], ...METIN.yorum({ fikir: fk.title, kim: y.display_name ?? '', tur: y.kind, metin: y.body ?? '',
        link: site + 'fikirler/?f=' + encodeURIComponent(fk.owner_id + ':' + fk.id), cikis: cikisAdresi(site, t.token, 'comments'), site }) });
    }
  } else return new Response('bilinmeyen olay', { status: 400 });

  let gitti = 0;
  for (const e of gidecek) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env('RESEND_API_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env('HABER_GONDEREN'), to: e.to, subject: e.subject, html: e.html, ...(e.headers ? { headers: e.headers } : {}) }),
    });
    if (r.ok) gitti++;
  }
  return new Response(JSON.stringify({ olay, gidecek: gidecek.length, gitti }), { headers: { 'Content-Type': 'application/json' } });
});
