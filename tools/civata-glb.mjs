// Builds assets/model/civata.glb: case 01's M10 x 90 flange bolt and its flange nut, as a real-size 3D model.
// No dependencies:  node tools/civata-glb.mjs
//
// First drawn in the VoiceCloning repository (docs/index.html, three.js) from a video of the real part. This version
// is a plain .glb, because that is what the site, AR and the admin's upload take. What it does differently:
//   - the thread is one continuous right-handed helix and the nut's thread is cut from it, so the two mesh
//   - "somun-sok" (the nut coming off) turns the right way, one 1.5 mm pitch per turn
//   - hex chamfers, swept serrations and the raised 8.8 are geometry
//   - the shank wears the real part's own coating: tools/civata-doku.png, unrolled from a still of that video with the
//     light taken out. Its grey, and how much darker the thread is, were measured against the white table beside it
//   - real size in metres, lying down with the head on the left, like the page's drawing
// The real head also carries the maker's name. It is left out on purpose: the case does not name the factory.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const CIKTI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/model/civata.glb');
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ dimensions (mm, bolt axis = y, head up)
const P = 1.5, R_MAJ = 5, R_MIN = 4.08;      // M10 coarse
const TIP = -49, THREAD_END = -23, FACE = 41; // FACE: under the flange; 41 - (-49) = the nominal 90 mm
const HEAD_TOP = 50.75, APOTHEM = 7.5;        // 15 mm across flats
const NUT = { lo:-45.5, hi:-36.5 };           // where the nut sits on the thread

// ------------------------------------------------------------------ surfaces
// a part is a list of triangles; each corner: position and brightness (0..1, baked shading)
const at = (r, th, y) => [r * Math.cos(th), y, -r * Math.sin(th)];
// rows x cols points from f(row, col); a profile running counter-clockwise in (r, y) faces outwards
function izgara(out, rows, cols, f, rep = 2){
  const pts = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) pts.push(f(i, j));
  const w = cols + 1;
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols; j++){
    const a = pts[i * w + j], b = pts[i * w + j + 1], c = pts[(i + 1) * w + j + 1], d = pts[(i + 1) * w + j];
    out.push({ k:[a, b, c], rep }, { k:[a, c, d], rep });
  }
}
// turned profile: [r, y, brightness]
const torna = (out, prof, cols = 64, rep) => izgara(out, prof.length, cols, (i, j) => ({ p:at(prof[i][0], j / cols * TAU, prof[i][1]), c:prof[i][2] ?? 1 }), rep);

// thread radius at q (0..1 of a pitch): root flat, flank, crest flat, flank
const DIS = [0, .125, .28, .4375, .5625, .72, .875];
const disR = q => { const h = q < .125 || q > .875 ? 0 : q < .4375 ? (q - .125) / .3125 : q <= .5625 ? 1 : (.875 - q) / .3125; return mix(R_MIN, R_MAJ, h); };
// helical band from y0 to y1. bas/son: what the profile becomes at the two ends (chamfer, run-out)
function dis(out, y0, y1, cols, sekil, ters){
  const turns = Math.ceil((y1 - y0) / P) + 2, k0 = Math.floor(y0 / P) - 1, rows = turns * DIS.length;
  izgara(out, rows, cols, (i, jj) => {
    const j = ters ? cols - jj : jj, th = j / cols * TAU, q = DIS[i % DIS.length];
    const y = clamp(P * (k0 + Math.floor(i / DIS.length) + q + j / cols), y0, y1);
    const r = disR(q);
    const u = (r - R_MIN) / (R_MAJ - R_MIN);          // dark flanks, the crest rubbed bright
    return { p:at(sekil(r, y), th, y), c:mix(.26, .72, u ** 2.5) * (ters ? .7 : 1) };
  }, 1);
}
// hexagon radius at an angle, with slightly broken corners
const altigen = th => { const s = TAU / 6, a = ((th % s) + s) % s - s / 2; return Math.min(APOTHEM / Math.cos(a), 8.5); };
// hexagonal prism from y0 to y1, its end(s) turned to a 30 degree chamfer; yon: +1 the top end, -1 the bottom
function altigenGovde(out, y0, y1, yon, ic = 0){
  const COLS = 96, c = [0, .1, .2, .32, .45, .6, .8];
  const uc = yon > 0 ? y1 : y0, satir = c.map(d => ({ y:uc - yon * d, max:7.25 + d * 1.75, c:d > .25 && d < .7 ? .74 : 1 }));
  let rows = [{ y:yon > 0 ? y0 : y1, max:99 }, ...satir.reverse(), { y:uc, r:ic }];
  if (yon < 0) rows = rows.reverse();
  izgara(out, rows.length, COLS, (i, j) => { const w = rows[i], th = j / COLS * TAU;
    return { p:at(w.r ?? Math.min(altigen(th), w.max), th, w.y), c:(w.c ?? 1) * (w.r === undefined && j % 16 === 0 && w.max > 8.3 ? .78 : 1) }; });   // edges rubbed dark
}
// serrated bearing face: 36 swept, saw-shaped teeth cut into the outer ring. yon: -1 faces down (bolt), +1 up (nut)
function tirtik(out, y, ic, yon){
  const N = 36, COLS = N * 4, saw = [0, .13, .26, .36], rs = [ic, 7.5, 8.1, 8.8, 9.6, 10.6, 11.0];
  const rows = yon < 0 ? rs : [...rs].reverse();
  izgara(out, rows.length, COLS, (i, j) => {
    const r = rows[i], t = clamp((r - 7.5) / 3.1, 0, 1), h = r >= 11 ? .45 : saw[j % 4] * Math.min(1, t * 2.2);
    return { p:at(r, j / COLS * TAU + yon * -.3 * t ** 1.4, y - yon * h), c:r >= 11 ? .95 : 1 - 1.25 * h };
  });
}
// the raised 8.8 near the rim of the head
function sekizSekiz(out){
  const y = HEAD_TOP - .03;
  const halka = (x, z, R, t) => izgara(out, 9, 20, (i, j) => { const a = i / 8 * TAU, b = j / 20 * TAU, r = R + t * Math.cos(a);
    return { p:[x + r * Math.cos(b), y + t * Math.sin(a), z - r * Math.sin(b)], c:1 }; });
  const kubbe = (x, z, R) => izgara(out, 5, 12, (i, j) => { const a = i / 4 * Math.PI / 2, b = j / 12 * TAU;
    return { p:[x + R * Math.cos(a) * Math.cos(b), y + R * Math.sin(a), z - R * Math.cos(a) * Math.sin(b)], c:1 }; });
  for (const a of [-.23, .23]){ const s = Math.sin(a), c = Math.cos(a);
    halka(5.75 * s, 5.75 * c, .52, .2); halka(4.75 * s, 4.75 * c, .44, .2); }
  kubbe(0, 5.95, .27);
}

function civata(){
  const o = [], sap = [];
  torna(o, [[0, TIP, .95], [3.9, TIP, .95]], 48, 1);
  dis(o, TIP, THREAD_END, 48, (r, y) => {
    r = Math.min(r, 3.9 + (y - TIP));
    return mix(r, 4.65, clamp((y - THREAD_END + 1.3) / 1.3, 0, 1));
  });
  torna(sap, [[4.65, THREAD_END, .75], [4.72, THREAD_END + .4, .9], [5, THREAD_END + .95], [5, 8], [5, FACE - 1.5], [5.08, FACE - 1.05], [5.32, FACE - .6, .95], [5.7, FACE - .25, .9], [6.3, FACE, .85]], 64, 1);
  tirtik(o, FACE, 6.3, -1);
  torna(o, [[11, FACE + .45], [11.12, FACE + .65, .8], [11.17, FACE + .95, .76], [11.12, FACE + 1.3, .84], [10.9, FACE + 1.65], [10.5, FACE + 1.95], [8.1, FACE + 3.1, .82], [7.2, FACE + 3.5, .7]], 96);
  altigenGovde(o, FACE + 2.6, HEAD_TOP, 1);
  sekizSekiz(o);
  return [o, sap];
}
function somun(){
  const o = [], { lo, hi } = NUT, A = 5.35;
  altigenGovde(o, lo, hi - 2.2, -1, A);
  torna(o, [[7.2, hi - 3.4, .7], [8.1, hi - 3, .82], [10.3, hi - 1.95], [10.75, hi - 1.6], [10.97, hi - 1.2, .84], [11.03, hi - .8, .76], [11, hi - .45]], 96);
  tirtik(o, hi, A, 1);
  dis(o, lo, hi, 48, (r, y) => Math.max(r + .05, A - Math.min(y - lo, hi - y) * 1.1), true);
  return o;
}

// ------------------------------------------------------------------ triangles -> indexed mesh
const KIRIK = Math.cos(29 * Math.PI / 180);   // faces meeting at a sharper angle keep a hard edge
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
function orgu(uc, sap){
  const anahtar = p => p.map(v => Math.round(v * 2000)).join();
  const yuzler = new Map(), iyi = [];
  for (const t of uc){
    const [a, b, c] = t.k.map(v => v.p), n = cross(sub(b, a), sub(c, a)), l = len(n);
    if (l < 1e-5) continue;                  // collapsed by the clamping above
    t.n = n.map(v => v / l);
    t.k.forEach((v, i) => {
      const e = sub(t.k[(i + 1) % 3].p, v.p), f = sub(t.k[(i + 2) % 3].p, v.p);
      const aci = Math.acos(clamp(dot(e, f) / (len(e) * len(f) || 1), -1, 1)), k = anahtar(v.p);
      if (!yuzler.has(k)) yuzler.set(k, []);
      yuzler.get(k).push([t.n, aci]);
    });
    iyi.push(t);
  }
  const tekil = new Map(), pos = [], nor = [], uv = [], col = [], idx = [];
  for (const t of iyi){
    const yatay = Math.abs(t.n[1]) > .75; let th0 = null;
    for (const v of t.k){
      let n = [0, 0, 0];
      for (const [m, w] of yuzler.get(anahtar(v.p))) if (dot(m, t.n) >= KIRIK) n = n.map((x, i) => x + m[i] * w);
      const l = len(n) || 1; n = n.map(x => x / l);
      // texture: flat faces straight from above, the rest wrapped round the axis (whole repeats, so no seam)
      let st;
      if (sap){ let th = Math.atan2(-v.p[2], v.p[0]); if (th0 === null) th0 = th; th += Math.round((th0 - th) / TAU) * TAU; st = [th / TAU, (v.p[1] - THREAD_END) / (FACE - THREAD_END)]; }
      else if (yatay) st = [v.p[0] / 30, v.p[2] / 30];
      else { let th = Math.atan2(-v.p[2], v.p[0]); if (th0 === null) th0 = th; th += Math.round((th0 - th) / TAU) * TAU; st = [th / TAU * t.rep, v.p[1] / 30]; }
      const k = [...v.p.map(x => Math.round(x * 2000)), ...n.map(x => Math.round(x * 200)), ...st.map(x => Math.round(x * 4000))].join();
      let i = tekil.get(k);
      if (i === undefined){
        i = pos.length / 3; tekil.set(k, i);
        pos.push(...v.p.map(x => x / 1000)); nor.push(...n); uv.push(...st);
        const c = Math.round(255 * clamp(v.c ?? 1, 0, 1)); col.push(c, c, c, 255);
      }
      idx.push(i);
    }
  }
  return { pos:new Float32Array(pos), nor:new Float32Array(nor), uv:new Float32Array(uv), col:new Uint8Array(col), idx:new Uint16Array(idx), n:pos.length / 3 };
}

// ------------------------------------------------------------------ textures (indexed PNG, seamless 512 px tile = 30 mm)
const S = 512;
let tohum = 4242; const rast = () => (tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0) / 2 ** 32;
function yuzey(){
  const v = new Float32Array(S * S);          // 0 = clean coating, 1 = worn through
  const gurultu = new Float32Array(S * S);
  for (const [g, guc] of [[8, .5], [32, .3], [128, .2]]){
    const kafes = Float32Array.from({ length:g * g }, rast), yum = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const X = x / S * g, Y = y / S * g, x0 = X | 0, y0 = Y | 0, tx = yum(X - x0), ty = yum(Y - y0), k = (a, b) => kafes[(b % g) * g + a % g];
      gurultu[y * S + x] += guc * mix(mix(k(x0, y0), k(x0 + 1, y0), tx), mix(k(x0, y0 + 1), k(x0 + 1, y0 + 1), tx), ty);
    }
  }
  // scuffs: short dark strokes, mostly along the axis, in loose groups, as on the real shank
  for (let g = 0; g < 16; g++){
    const gx = rast() * S, gy = rast() * S;
    for (let n = 2 + rast() * 7; n > 0; n--){
      let x = gx + (rast() - .5) * 70, y = gy + (rast() - .5) * 110; const boy = 2 + rast() * 9, en = .3 + rast() * .9, koyu = .25 + rast() * .6, yon = (rast() - .5) * 1.1;
      for (let s = 0; s < boy; s++){
        x += yon + (rast() - .5) * 1.4; y += 1;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++){
          const i = (((y + dy) | 0) + S) % S * S + (((x + dx) | 0) + S) % S, a = koyu * clamp(en + .5 - Math.hypot(dx, dy), 0, 1);
          if (a > v[i]) v[i] = a;
        }
      }
    }
  }
  return { v, gurultu };
}
function png(piksel, palet){
  const tablo = Array.from({ length:256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const parca = (tur, veri) => { const b = Buffer.concat([Buffer.from(tur), veri]); let c = 0xffffffff; for (const x of b) c = tablo[(c ^ x) & 255] ^ (c >>> 8);
    const u = Buffer.alloc(4), s = Buffer.alloc(4); u.writeUInt32BE(veri.length); s.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([u, b, s]); };
  const bas = Buffer.alloc(13); bas.writeUInt32BE(S, 0); bas.writeUInt32BE(S, 4); bas.set([8, 3, 0, 0, 0], 8);
  const ham = Buffer.alloc(S * (S + 1));
  for (let y = 0; y < S; y++) ham.set(piksel.subarray(y * S, y * S + S), y * (S + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca('IHDR', bas), parca('PLTE', Buffer.from(palet)), parca('IDAT', zlib.deflateSync(ham, { level:9 })), parca('IEND', Buffer.alloc(0))]);
}
// head, thread and nut: the same grey with a faint mottling (the shank has its own, tools/civata-doku.png)
function kaplamaDokusu(){
  const { v, gurultu } = yuzey(), px = new Uint8Array(S * S), renk = [];
  for (let i = 0; i < px.length; i++) px[i] = Math.round(clamp((gurultu[i] - .25) * 2, 0, 1) * 15) + 16 * Math.round(clamp(v[i], 0, 1) * 3);
  for (let a = 0; a < 4; a++) for (let t = 0; t < 16; t++) renk.push(...[156, 157, 157].map(k => Math.round(k * mix(.95, 1.03, t / 15) * mix(1, .62, a / 3))));
  return png(px, renk);
}

// ------------------------------------------------------------------ the nut comes off: turn by turn, then slides clear
// About 2.5 turns a second: much faster and a six-sided nut seems to flicker or turn backwards at 30-60 frames a second.
// One motion from start to end: it speeds up, runs, and slows down while it is already sliding clear of the thread.
function animasyon(){
  const SURE = 4.4, KALK = .45, DUR = .8, CIKIS = 8.5, hiz = (CIKIS - .2) / (SURE - DUR - KALK / 2), N = Math.round(SURE * 30), t = [], y = [], q = [];
  for (let i = 0; i <= N; i++){
    const s = i / N * SURE, d = Math.max(0, s - (SURE - DUR)), f = d / DUR;
    const tur = hiz * (s < KALK ? s * s / (2 * KALK) : Math.min(s, SURE - DUR) - KALK / 2 + d - d * d / (2 * DUR));
    t.push(s); y.push(-P * tur - 5 * f * f * (3 - 2 * f)); q.push(-tur * TAU);      // right-hand thread: down = clockwise from above
  }
  return { t:new Float32Array(t), y:new Float32Array(y.flatMap(v => [0, v / 1000, 0])), q:new Float32Array(q.flatMap(a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)])) };
}

// ------------------------------------------------------------------ write the .glb
const ikili = [], gorunum = [], erisim = []; let boy = 0;
function ekle(veri, hedef){
  const b = Buffer.from(veri.buffer ?? veri, veri.byteOffset ?? 0, veri.byteLength ?? veri.length), dolgu = (4 - b.length % 4) % 4;
  gorunum.push({ buffer:0, byteOffset:boy, byteLength:b.length, ...(hedef ? { target:hedef } : {}) });
  ikili.push(b, Buffer.alloc(dolgu)); boy += b.length + dolgu;
  return gorunum.length - 1;
}
function dizi(veri, tip, bilesen, hedef, sinir, norm){
  const n = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 }[tip], a = { bufferView:ekle(veri, hedef), componentType:bilesen, count:veri.length / n, type:tip, ...(norm ? { normalized:true } : {}) };
  if (sinir){ a.min = Array(n).fill(Infinity); a.max = Array(n).fill(-Infinity); veri.forEach((v, i) => { a.min[i % n] = Math.min(a.min[i % n], v); a.max[i % n] = Math.max(a.max[i % n], v); }); }
  return erisim.push(a) - 1;
}
// the same coating under three names: the site tells by the name whether a touch landed on the nut (somunDokun)
const MALZEME = ['kaplama', 'somun', 'govde'];
const parcalar = [['civata', [[civata()[0], 0], [civata()[1], 2]]], ['somun', [[somun(), 1]]]].map(([name, ps]) => ({ name, primitives:ps.map(([uc, material]) => {
  const m = orgu(uc, material === 2);
  if (m.n > 65535) throw new Error(name + ': more than 65535 vertices');
  console.log(name, MALZEME[material], m.n, 'vertices', m.idx.length / 3, 'triangles');
  return { material, indices:dizi(m.idx, 'SCALAR', 5123, 34963), attributes:{ POSITION:dizi(m.pos, 'VEC3', 5126, 34962, true), NORMAL:dizi(m.nor, 'VEC3', 5126, 34962),
    TEXCOORD_0:dizi(m.uv, 'VEC2', 5126, 34962), COLOR_0:dizi(m.col, 'VEC4', 5121, 34962, false, true) } };
}) }));
const an = animasyon(), zaman = dizi(an.t, 'SCALAR', 5126, 0, true), resim = [kaplamaDokusu(), fs.readFileSync(new URL('civata-doku.png', import.meta.url))].map(b => ({ bufferView:ekle(b), mimeType:'image/png' }));
const gltf = {
  asset:{ version:'2.0', generator:'Undustit tools/civata-glb.mjs' }, scene:0, scenes:[{ nodes:[0] }],
  nodes:[{ name:'takim', rotation:[0, 0, Math.SQRT1_2, Math.SQRT1_2], children:[1, 2] }, { name:'civata', mesh:0 }, { name:'somun', mesh:1 }],
  meshes:parcalar,
  // a matt zinc-flake coating: more like grey paint than like bare steel
  materials:MALZEME.map(name => ({ name, pbrMetallicRoughness:{ baseColorTexture:{ index:name === 'govde' ? 1 : 0 }, metallicFactor:.45, roughnessFactor:.5 } })),
  textures:[{ source:0, sampler:0 }, { source:1, sampler:0 }], samplers:[{ magFilter:9729, minFilter:9987, wrapS:10497, wrapT:10497 }], images:resim,
  animations:[{ name:'somun-sok', samplers:[{ input:zaman, output:dizi(an.y, 'VEC3', 5126) }, { input:zaman, output:dizi(an.q, 'VEC4', 5126) }],
    channels:[{ sampler:0, target:{ node:2, path:'translation' } }, { sampler:1, target:{ node:2, path:'rotation' } }] }],
  accessors:erisim, bufferViews:gorunum, buffers:[{ byteLength:boy }]
};
let json = Buffer.from(JSON.stringify(gltf)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
const bas = Buffer.alloc(12), p1 = Buffer.alloc(8), p2 = Buffer.alloc(8);
bas.write('glTF'); bas.writeUInt32LE(2, 4); bas.writeUInt32LE(28 + json.length + boy, 8);
p1.writeUInt32LE(json.length); p1.write('JSON', 4); p2.writeUInt32LE(boy); p2.write('BIN\0', 4);
fs.mkdirSync(path.dirname(CIKTI), { recursive:true });
fs.writeFileSync(CIKTI, Buffer.concat([bas, p1, json, p2, ...ikili]));
console.log(path.relative(process.cwd(), CIKTI), Math.round(fs.statSync(CIKTI).size / 1024) + ' KB');
