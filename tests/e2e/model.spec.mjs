// The product's 3D model (.glb, supabase/23-model.sql): the admin or the case's company uploads one, the case
// page shows it turnable in the photo's frame with the photo as its poster. The viewer itself (<model-viewer>,
// jsDelivr) is replaced by a stand-in here: no network in tests; what is checked is what the site hands it.
import { test, expect, hazirla, yoneticiGiris } from './yardim.mjs';

// the smallest valid glTF binary: header + a JSON chunk with an empty scene
function glb(){
  let json = Buffer.from(JSON.stringify({ asset:{ version:'2.0' }, scene:0, scenes:[{ nodes:[] }] }));
  json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
  const bas = Buffer.alloc(12), parca = Buffer.alloc(8);
  bas.write('glTF', 0, 'ascii'); bas.writeUInt32LE(2, 4); bas.writeUInt32LE(12 + 8 + json.length, 8);
  parca.writeUInt32LE(json.length, 0); parca.write('JSON', 4, 'ascii');
  return Buffer.concat([bas, parca, json]);
}
const MODEL = { name:'urun.glb', mimeType:'model/gltf-binary', buffer:glb() };
const SAHTE = { name:'urun.glb', mimeType:'model/gltf-binary', buffer:Buffer.from('bu bir model degil') };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    customElements.define('model-viewer', class extends HTMLElement {});
  });
});

test('yönetici 3D model yükler; vaka sayfasında fotoğrafın yerinde döner, yanlış dosya reddedilir', async ({ page }) => {
  await hazirla(page);
  await yoneticiGiris(page);
  await page.goto('/yonetim/vaka/?id=vaka-01');
  await page.locator('#f-model3d').setInputFiles(SAHTE);
  await expect(page.locator('#f-model3d-h')).toContainText('.glb');
  await page.locator('#f-model3d').setInputFiles(MODEL);
  await expect(page.locator('[data-model-onizleme] model-viewer')).toHaveAttribute('src', /^data:model\/gltf-binary;base64,/);
  await expect(page.locator('[data-model-sil]')).toBeVisible();
  await page.locator('#vaka-form [type=submit]').click();
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('udv-v1')).vakalar['vaka-01'].model3d || '').slice(0, 25)))
    .toBe('data:model/gltf-binary;ba');

  await page.goto('/vaka-01/');
  const fig = page.locator('#foy-gorsel');
  await expect(fig).toHaveClass(/model3d/);
  const mv = fig.locator('model-viewer');
  await expect(mv).toHaveAttribute('camera-controls', '');
  await expect(mv).toHaveAttribute('ar', '');
  await expect(fig.locator('.model-ipucu')).toContainText('3D');

  // "Kaldır" + "Kaydet": with no photo either, the site's own model of the bolt
  await page.goto('/yonetim/vaka/?id=vaka-01');
  await page.locator('[data-model-sil]').click();
  await page.locator('#vaka-form [type=submit]').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('udv-v1')).vakalar['vaka-01'].model3d)).toBe('');
  await page.goto('/vaka-01/');
  await expect(page.locator('#foy-gorsel model-viewer')).toHaveAttribute('src', '../assets/model/civata.glb');
});

test('başka bir vakanın sayfasında da model fotoğrafın çerçevesine gelir, fotoğraf poster olur', async ({ page }) => {
  await hazirla(page);
  await page.evaluate(() => {
    const m = 'data:model/gltf-binary;base64,Z2xURg==', f = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    localStorage.setItem('udv-v1', JSON.stringify({ vakalar:{ 'mentese':{ id:'mentese', baslik:'Kırk bin menteşe', ozet:'', aciklama:'', stok:'menteşe', adet:40000,
      durum:'acik', model3d:m, gorsel:f, ortaklik:true, odul:0, olusturma:'2026-11-01T00:00:00Z' } }, gecmis:{}, gizli:{} }));
  });
  await page.goto('/vaka/?id=mentese');
  const mv = page.locator('#vaka-foto model-viewer');
  await expect(mv).toHaveAttribute('src', /^data:model\/gltf-binary/);
  await expect(mv).toHaveAttribute('poster', /^data:image\/png/);
  await expect(mv).toHaveAttribute('alt', 'Kırk bin menteşe');
});

test('firma kendi vakasına 3D model yükler ve kaldırır', async ({ page }) => {
  await hazirla(page);
  await yoneticiGiris(page);
  await page.goto('/yonetim/vaka/?id=vaka-01');
  await page.locator('#t-firma').click();
  await page.fill('#firma-form [name=eposta]', 'satis@firma.test');
  await page.locator('#firma-form [type=submit]').click();
  await expect(page.locator('#firmalar')).toContainText('satis@firma.test');
  await page.evaluate(() => UDV.cikis());
  await page.goto('/giris/?mod=giris');
  await page.fill('#kart [name=e]', 'satis@firma.test');
  await page.fill('#kart [name=s]', 'herhangi');
  await page.locator('#kart [type=submit]').click();
  await expect(page).toHaveURL(/\/firma\/$/);
  await expect(page.locator('#model .foy-gorsel')).toHaveClass(/yok/);
  await page.locator('#f-model').setInputFiles(MODEL);
  await expect(page.locator('#model model-viewer')).toHaveAttribute('src', /^data:model\/gltf-binary/);
  await page.goto('/vaka-01/');
  await expect(page.locator('#foy-gorsel model-viewer')).toHaveCount(1);
  await page.goto('/firma/');
  await page.locator('[data-model-sil]').click();
  await expect(page.locator('#model .foy-gorsel')).toHaveClass(/yok/);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('udv-v1')).vakalar['vaka-01'].model3d)).toBe('');
});

test('vaka 01: çizimin yerine kendi cıvata modelimiz gelir, somuna dokununca sökülür ve takılır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'no-preference' });   // with reduced motion the nut goes straight to its end
  await hazirla(page);
  await page.goto('/vaka-01/');
  const fig = page.locator('.case-head .cb-art'), mv = fig.locator('model-viewer');
  await fig.scrollIntoViewIfNeeded();
  await expect(mv).toHaveAttribute('src', '../assets/model/civata.glb');
  await expect(fig.locator('svg')).toHaveCount(1);          // the drawing stays until the model is ready
  expect((await page.request.get('/assets/model/civata.glb')).headers()['content-type']).toBe('model/gltf-binary');
  // the stand-in viewer reports what the real one would once the file is in
  await mv.evaluate(m => { m.availableAnimations = ['somun-sok']; m.play = m.pause = () => {};
    // like the real one: no duration until a clip is chosen; every time it is given is kept
    Object.defineProperty(m, 'duration', { get:() => m.animationName ? .3 : 0 });
    let z = 0; m.anlar = []; Object.defineProperty(m, 'currentTime', { get:() => z, set:v => { z = v; m.anlar.push(v); } });
    m.style.cssText = 'display:block;height:200px'; m.materialFromPoint = x => ({ name: x > m.getBoundingClientRect().left + m.clientWidth / 2 ? 'somun' : 'kaplama' }); m.dispatchEvent(new Event('load')); });
  await expect(fig.locator('svg')).toHaveCount(0);
  await expect(fig).not.toHaveAttribute('aria-hidden', 'true');
  await expect(fig.locator('.model-ipucu')).toContainText('somuna dokun');
  await expect(fig.locator('button')).toHaveCount(0);
  const an = () => mv.evaluate(m => m.currentTime || 0), { width, height } = await mv.boundingBox();
  const somun = { x:width * .8, y:height / 2 };
  await mv.click({ position:{ x:width * .2, y:height / 2 } });   // the bolt itself: nothing happens
  await page.waitForTimeout(200);
  expect(await an()).toBe(0);
  await mv.click({ position:somun });
  await expect.poll(an).toBeGreaterThan(.29);
  // the very first touch already turns it step by step, no jump to the end
  expect(await mv.evaluate(m => m.anlar.filter(v => v > 0 && v < .29).length)).toBeGreaterThan(1);
  await mv.click({ position:somun });
  await expect.poll(an).toBe(0);
  // a drag that starts on the nut turns the model
  const k = await mv.boundingBox();
  await page.mouse.move(k.x + somun.x, k.y + somun.y); await page.mouse.down();
  await page.mouse.move(k.x + somun.x - 40, k.y + somun.y, { steps:4 }); await page.mouse.up();
  await page.waitForTimeout(200);
  expect(await an()).toBe(0);
});

// a textured .glb hands its pictures to the viewer as blob: addresses, read back with fetch
test('güvenlik kuralları modelin kendi dokularını engellemez', async ({ page }) => {
  await hazirla(page);
  await page.goto('/vaka-01/');
  expect(await page.evaluate(() => fetch(URL.createObjectURL(new Blob(['x']))).then(r => r.text()))).toBe('x');
});

test('ana sayfa: açık vaka kartındaki çizim de modele döner; yönetimden yüklenen model öne geçer', async ({ page }) => {
  await hazirla(page);
  const mv = page.locator('.case-band .cb-art model-viewer');
  await page.locator('.case-band').scrollIntoViewIfNeeded();
  await expect(mv).toHaveAttribute('src', 'assets/model/civata.glb');
  await expect(mv).toHaveAttribute('disable-zoom', '');   // the wheel keeps scrolling the page
  await expect(page.locator('.case-band .cb-art svg')).toHaveCount(1);
  await yoneticiGiris(page);
  await page.goto('/yonetim/vaka/?id=vaka-01');
  await page.locator('#f-model3d').setInputFiles(MODEL);
  await page.locator('#vaka-form [type=submit]').click();
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('udv-v1')).vakalar['vaka-01'].model3d || '').slice(0, 5))).toBe('data:');
  await page.goto('/');
  await page.locator('.case-band').scrollIntoViewIfNeeded();
  await expect(mv).toHaveAttribute('src', /^data:model\/gltf-binary/);
});
