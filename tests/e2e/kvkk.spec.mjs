// Personal data: nothing is measured before a yes, "no" leaves nothing behind, and an account can be deleted.
import { test, expect, hazirla, tohum } from './yardim.mjs';

const olcum = page => page.evaluate(() => JSON.parse(localStorage.getItem('ud-olcum') || '[]'));
const kimlik = page => page.evaluate(() => [localStorage.getItem('ud-cihaz'), /ud_cihaz=/.test(document.cookie)]);

test.describe('ölçüm izni', () => {
  test.use({ izin:'' });

  test('yanıt verilene kadar hiçbir şey kaydedilmez; izin verince bekleyen geliş sayılır', async ({ page }) => {
    await page.goto('/brosur');
    await page.locator('dialog.afis-dlg').getByRole('button', { name:'Kapat' }).click();
    const kutu = page.locator('.ud-izin');
    await expect(kutu).toBeVisible();
    await page.locator('.brand').click();   // a press and a second page, still no answer
    await expect(kutu).toBeVisible();
    expect(await olcum(page)).toEqual([]);
    expect(await kimlik(page)).toEqual([null, false]);

    await page.goto('/brosur');
    await page.locator('dialog.afis-dlg').getByRole('button', { name:'Kapat' }).click();
    await kutu.getByRole('button', { name:'İzin ver', exact:true }).click();
    await expect(kutu).toHaveCount(0);
    expect((await olcum(page)).map(x => x.kind)).toEqual(['page']);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ud-kaynak-ziyaret')).brosur)).toBeTruthy();
    expect(await kimlik(page)).toEqual([expect.stringMatching(/^[a-z0-9]{16,40}$/), true]);
    await page.reload();
    await expect(kutu).toHaveCount(0);
  });

  test('izin verilmezse sorulmaz ve sayılmaz; alt bilgiden geri alınan izin izleri siler', async ({ page }) => {
    await page.goto('/hikaye/');
    const kutu = page.locator('.ud-izin');
    await kutu.getByRole('button', { name:'İzin verme' }).click();
    await page.goto('/nasil/');
    await expect(page.locator('[data-ud-foot] [data-izin-ac]')).toBeVisible();
    await expect(kutu).toHaveCount(0);
    expect(await olcum(page)).toEqual([]);
    await page.locator('[data-izin-ac]').click();
    await expect(kutu).toContainText('Şu an izin vermedin');
    await kutu.getByRole('button', { name:'İzin ver', exact:true }).click();
    await page.goto('/hikaye/');
    expect((await olcum(page)).length).toBeGreaterThan(0);
    await page.locator('[data-izin-ac]').click();
    await kutu.getByRole('button', { name:'İzin verme' }).click();
    expect(await olcum(page)).toEqual([]);
    expect(await kimlik(page)).toEqual([null, false]);
  });

  test('iki yanıt da aynı ağırlıkta; kart ekrana sığar', async ({ page }) => {
    await page.goto('/');
    const [a, b] = await page.locator('.ud-izin button').evaluateAll(l => l.map(x => { const c = getComputedStyle(x), r = x.getBoundingClientRect(); return [c.backgroundColor, c.color, c.borderColor, Math.round(r.width), Math.round(r.height)]; }));
    expect(a).toEqual(b);
    const k = await page.locator('.ud-izin').boundingBox(), v = page.viewportSize();
    expect(k.x >= 0 && k.x + k.width <= v.width && k.height < v.height * .35).toBe(true);
  });
});

test('Benim: hesap iki adımda silinir, bu tarayıcıda kişisel iz kalmaz', async ({ page }) => {
  await hazirla(page, tohum({ benimkiler:['Silinecek bir fikir yazdım'] }));
  await page.evaluate(() => { localStorage.setItem('ud-eposta', 'ben@example.com'); localStorage.setItem('ud-handle', 'ben'); });
  await page.goto('/benim/');
  await page.getByRole('button', { name:'Hesabımı sil' }).click();
  await page.getByRole('button', { name:'Vazgeç' }).click();
  expect(await page.evaluate(() => !!localStorage.getItem('ud-store-v1'))).toBe(true);
  await page.getByRole('button', { name:'Hesabımı sil' }).click();
  await page.getByRole('button', { name:'Evet, kalıcı olarak sil' }).click();
  await expect(page.locator('#silindi')).toContainText('Hesabın silindi');
  expect(await page.evaluate(() => ['ud-store-v1', 'ud-eposta', 'ud-handle', 'ud-olcum', 'ud-cihaz'].filter(k => localStorage.getItem(k)))).toEqual([]);
});
