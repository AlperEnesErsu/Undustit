// E-mail preferences on "Benim" and the way out from an e-mail (/abonelik/), in the local preview
// (supabase/27-eposta-tercih.sql keeps them in the database; here they stay in this browser).
import { test, expect, hazirla } from './yardim.mjs';

const ANAHTAR = '11111111-2222-3333-4444-555555555555';

test('Benim: e-posta tercihleri Kaydet ile kaydedilir, durumu görünür', async ({ page }) => {
  await hazirla(page);
  await page.goto('/benim/');
  const f = page.locator('#tercih-form');
  await expect(f.locator('[name=yorum]')).toBeChecked();
  await expect(f.locator('[name=sonuc]')).toBeChecked();
  await expect(f.locator('[name=duyuru]')).not.toBeChecked();
  await f.locator('[name=duyuru]').check();
  await f.locator('[name=yorum]').uncheck();
  await expect(f.locator('.durum')).toHaveText('Kaydedilmemiş değişiklik var.');
  await f.getByRole('button', { name:'Kaydet' }).click();
  await expect(f.locator('.durum')).toHaveText('Kaydedildi.');
  await page.reload();
  await expect(page.locator('#tercih-form [name=yorum]')).not.toBeChecked();
  await expect(page.locator('#tercih-form [name=duyuru]')).toBeChecked();
});

test('Abonelik: sayfa açılınca bir şey olmaz, düğmeye basınca o e-posta kapanır', async ({ page }) => {
  await hazirla(page);
  await page.goto(`/abonelik/?t=${ANAHTAR}&tur=comments`);
  await expect(page.locator('#abonelik')).toContainText('Fikrine yorum gelince');
  expect(await page.evaluate(() => localStorage.getItem('ud-tercih'))).toBeNull();   // opening the link alone changes nothing
  await page.getByRole('button', { name:'Bu e-postaları alma' }).click();
  await expect(page.locator('#abonelik .durum')).toContainText('artık gelmeyecek');
  await expect(page).toHaveURL(/\/abonelik\/$/);   // the token leaves the address
  await page.goto('/benim/');
  await expect(page.locator('#tercih-form [name=yorum]')).not.toBeChecked();
  await expect(page.locator('#tercih-form [name=sonuc]')).toBeChecked();
});

test('Abonelik: bozuk bağlantı bir şey yapmaz ve tercihlere yönlendirir', async ({ page }) => {
  await hazirla(page);
  await page.goto('/abonelik/?t=bozuk&tur=comments');
  await expect(page.locator('#abonelik')).toContainText('geçerli değil');
  await expect(page.getByRole('button', { name:'Bu e-postaları alma' })).toHaveCount(0);
  await expect(page.locator('#abonelik a[href$="benim/"]')).toBeVisible();
});
