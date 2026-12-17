# Undustit tasarım notları

## Quirky modeli (22 Ekim 2026 görüşmesi sonrası)

İş modeli Quirky'ye yaklaştırıldı: kısa form (140 karakter + kategori + problem + çözüm + en
çok 3 özellik), küçük gönderim ücreti, 30 gün "Alırdım + fiyat" ile talep toplama, üç ölçüt (tasarım, pazar,
uygulanabilirlik), perşembe 20.00 canlı değerlendirme, topluluğun geliştirmeye katılması, ön satış
eşiği (300–750), satıştan pay (perakende %10, doğrudan %30).

Undustit tek bir site: tek ana sayfa, tek form, tek fikir listesi, tek stil dosyası.
Fazla stoklar "vaka" olarak açılır; vaka fikirleri de aynı listeye ve aynı akışa girer.

| Sayfa | İçerik |
|---|---|
| `index.html` | Form ve süreç animasyonu ilk ekranda yan yana; altında açık vaka kartı, sonra üç tur kolonu (Talep topluyor · Perşembe adayları · Ön satışta), en altta iç sayfalara dört kapı. |
| `fikir/` | Formun tek başına hali; `?vaka=vaka-01` vakayı seçili açar. |
| `fikirler/` | Arena: "Alırdım + fiyat", üç ölçüt puanı, yorum. `?f=<id>` fikri açar. |
| `vakalar/` | Vaka listesi, paylaşılabilir bağlantılar, "Vakanı aç". |
| `vaka-01/` | Vaka sayfası: bilgiler, vaka seçili form, bu vakaya gelen fikirler, teknik föy, SSS. |
| `nasil/` | Yedi adım ve `#pay` tablosu. |
| `hikaye/` | Hikâye, misyon, ilkeler. |
| `404.html` | Tek dosyalık; token'ları kendi `:root` bloğunda, `ud.css` ile aynı değerlerde. |

- 22 Ekim 2026 sadeleştirmesi: üç ana sayfa adayından A seçildi, C'nin üç tur kolonları
  eklendi. B, C, aday karşılaştırma sayfası (`ana/`), eski platform sayfası, eski kaydırmalı
  Vaka 01 (kendi formu ve fikir listesiyle) ve `kucuk-fikirler/` yönlendirmesi kaldırıldı;
  hepsi git geçmişinde duruyor. Eski Vaka 01'deki "%40 fikir sahibine" pay hesabı yeni pay
  modeliyle çeliştiği için taşınmadı.
- Ortak parçalar `assets/ud.css` ve `assets/ud.js` içinde: menü ve alt bilgi JS ile basılır,
  her sayfa `<html data-root>` ile köke giden yolu verir.
- Taslak ticari şartlar yalnız `ud.js` içindeki `TERMS` sabitinde (ücret, gün, paylar, eşik,
  canlı yayın saati). Havuz bölüşüm tablosu `nasil/index.html` içinde ve "taslak" etiketli.
- Veri: claude.ai'de `db` yeteneğiyle `ideas/<uid>`, `votes/<uid>`, `notes/<uid>` (herkes
  kendi belgesini yazar). Başka yerde aynı yapı `localStorage`'da tutulur ve alt bilgide
  "önizleme" rozeti görünür. Gerçek fikir yokken örnekler "örnek · talep toplanmıyor" etiketiyle durur.
- Oy yerine "Alırdım + fiyat": `votes/<uid>.buy` her fikre o kişinin ödeyeceği fiyatı yazar.
  Sıralama kişi sayısı, sonra ortalama fiyatla yapılır. Gerekçe: Quirky'de oy verenler alıcı
  çıkmadı; fiyatlı talep ön satışın ilk tahminidir. Ürün adı ve ambalaj seçimlerinde "oylama"
  sözcüğü kalır, çünkü orada gerçekten seçim yapılır.
- Açık vaka kartı (`mountCase`): "Bu vakaya fikir yaz" sayfa değiştirmez; aynı sayfadaki
  formu vaka seçili açar.
- Süreç animasyonu "eskizden rafa" (23 Ekim 2026): kaydırmaya bağlı değil, ekrana girince yaklaşık
  7,5 sn'de bir kez oynar, sonunda "Tekrar oynat". Altı adım: Eskiz → Talep → Ortak tasarım → Prototip →
  Ön satış → Raf. Aynı çizim baştan sona yaşar: fikir yazılırken kaba bir kurşun kalem eskizi çizilir,
  çevresinde fiyat balonları belirir, topluluğun notları (isim, renk, ambalaj) iğnelenirken titrek
  çizgiler CSS `d` geçişiyle düzgün çizgiye dönüşür (Safari'de dönüşüm yok, eskiz titrek kalır), sonra
  ahşap, ölçüler ve katlanma hareketi gelir, ürün kraft kutuya girer, kutular dizilir, tezgâh rafa
  dönüşür ve pay kartı çıkar. Hareketi azalt açıkken doğrudan son kare. Eski genel animasyonda ürün
  sonradan hazır bir çizim olarak beliriyordu; fikrin ürüne dönüştüğü görünmüyordu.
- "Vakanı aç" şimdilik bilgi amaçlı; başvuru kanalı (e-posta, form) seçilince bağlanmalı.

## Ürüne geçiş: Oyun tasarım dili, veri katmanı, yönetim (24 Ekim 2026)

- **Oyuncu artık varsayılan görünüm**; Kâğıt `?stil=kagit` ile açılır. Yeni bileşenler önce Oyuncu için.
- **Sözleşme:** `docs/urun-sozlesmesi.md` bileşen sınıflarını, `window.UDV` veri arayüzünü ve yönetim
  sayfalarını sabitler; üç parça buna göre ayrı ayrı yazıldı.
- **Tasarım sistemi:** `assets/bilesen.css` (alan, anahtar, rozet, tablo, araç çubuğu, sekme, panel,
  istatistik, ilerleme, bildirim, boş durum, zaman çizelgesi, diyalog, yönetim iskeleti, damga), Oyuncu'ya
  özgü hâli `oyuncu.css` sonunda. Canlı rehber: `/tasarim/`.
- **Veri:** `assets/veri.js` + `assets/ayar.js`. Supabase bilgisi boşken yerel mod (tarayıcıda, Vaka 01
  hazır; deneme yöneticisi `admin@undustit.local` / `undustit`). Bilgi girilince Supabase. Şema ve erişim
  kuralları `supabase/sema.sql`, kurulum `supabase/KURULUM.md`.
- **Yönetim:** `/yonetim/` (özet, vaka listesi, arama, durum filtresi), `/yonetim/vaka/` (oluştur, düzenle,
  durum geçişi notlu, fikir gizleme, kazanan seçme, geçmiş, CSV). Herkese açık, veriden beslenen vaka
  sayfası `/vaka/?id=…`.
- **Fikirler veritabanında (24 Ekim 2026):** `assets/ayar.js` dolu olduğunda ana sitenin fikirleri,
  "alırdım" fiyatları, puanları ve yorumları Supabase'de (`fikirler`, `talepler`, `puanlar`, `yorumlar`).
  Ziyaretçi hesapsız okur; ilk yazışında tarayıcısı anonim oturum açar (Supabase'de "Allow anonymous
  sign-ins" açık), her tarayıcı bir kişidir ve yalnız kendi satırlarını değiştirir. Vaka 01'e yazılan
  fikir `vaka_id` ile vakaya bağlanır ve yönetim panelinde görünür. Tarihi sunucu yazar; kişi başı günde
  en çok 10 fikir, 60 yorum (`supabase/2-fikirler.sql`). Başkalarının talepleri 30 sn'de ve sekmeye
  dönünce yenilenir. Bilinen sınır: tarayıcı verisini silen biri yeniden "alırdım" diyebilir; sonraki
  adım CAPTCHA ya da e-posta.
- **Açık:** yerel moddaki deneme şifresi kodda görünür; yalnız o tarayıcının verisini etkiler ama gerçek
  koruma Supabase'e geçince başlar. Supabase modu henüz bir projeyle denenmedi.

## Metin altyapısı, İngilizce ve yazı tipi (24 Ekim 2026)

**Metin altyapısı.** Sitedeki her yazı `assets/metin/tr.js` ve `assets/metin/en.js` sözlüklerinde
(anahtar → metin). Sayfalar metnin yerini `data-t` (içerik) ve `data-ta="özellik:anahtar"` (başlık,
açıklama, aria-label, placeholder) ile işaretler; betiklerin kurduğu metinler (menü, form, kartlar,
animasyon) `T('ud.…')` ile aynı sözlükten okunur.
- **Sayfada düzenleme:** herhangi bir sayfayı `?duzenle=1` ile aç (İngilizce için `&dil=en`). Metne
  tıkla ve yaz; değişiklikler bu tarayıcıda sayfalar arasında korunur. Alttaki çubukta "Tüm metinler"
  betik metinlerini de listeler; "İndir" sözlüğün tamamını değişikliklerle birlikte indirir.
- **Yayına alma:** indirilen dosyayı `assets/metin/` içine koy, `python tools/metin.py yaz` çalıştır
  (sayfa HTML'indeki Türkçe sözlükle eşitlenir; arama motorları ve JS'siz ziyaretçi bunu okur),
  `python tools/metin.py denetle` ile eksik/fazla anahtar olmadığını gör, commit et.
- Yeni sayfa ya da bölüm: HTML'i yaz, `python tools/metin.py etiketle` etiketleri ve Türkçeyi ekler.

**İngilizce.** `?dil=en` stil gibi çalışır: tek sayfa seti, menüde TR/EN anahtarı, iç bağlantılar dili
taşır. `<html lang>` dile göre değişir; tarih, sayı ve para biçimi (`1.000 ₺` / `₺1,000`, `%10` / `10%`)
dile göre. Her sayfada `hreflang` tr/en/x-default; İngilizce sayfanın canonical'ı kendisi. Kategoriler
veri olarak Türkçe saklanır, yalnız gösterilirken çevrilir. Örnek ürün İngilizcede "Shelfie".

**Ses tonu: merak ve oyun.** Sitenin tek sorusu: *bu başka ne olabilir?* Kısa cümle, doğrudan hitap,
küçük bir espri; rakamlar, oranlar ve kurallar hiç değişmedi.

**Yazı tipleri amaca uygun mu?**
- Instrument Serif (başlık): editoryal, güven veren, Kâğıt'ın premium tonu. Türkçe ve İngilizce karakter
  seti tam (latin + latin-ext). Yalnız 400 ve italik var; kalın başlık gerekirse ikinci bir kesim alınmalı.
- Geist (gövde, arayüz) ve Geist Mono (etiket, teknik föy): okunaklı, nötr, rakamlar tablo hizalı.
  Mühendislere giden teknik föy için mono doğru seçim.
- Bricolage Grotesque (Oyuncu başlıkları): kalın, oyunbaz; italiği yok.
- Lisans: üçü de SIL Open Font License; ticari kullanım, kutu ve ambalaj baskısı serbest.
- Uygulanan kurallar: tarayıcı sahte kalın/italik üretmiyor (`font-synthesis:none`); paragraf içi vurgu
  Kâğıt'ta serif italik, Oyuncu'da kalınlık; paragraflarda `text-wrap:pretty` (tek kalan kelime yok);
  telefonda dile göre heceleme; büyük harf etiketlerde Türkçede İ, İngilizcede I; fiyat ve sayaçlar
  tablo rakamı.
- Alınması gerekenler: ürün kutusu ve fiziksel baskı için aynı ailelerin baskı dosyaları (OFL, ücretsiz);
  ileride Arapça/Kiril gibi bir dil eklenirse Instrument Serif ve Geist bu alfabeleri kapsamıyor.

## Canlıya çıkış: eksikler (24 Ekim 2026)

> Güncel durum (19 Kasım 2026): `docs/denetim-raporu.md`. 1, 2, 5, 6 ve 9 kapandı; 4, 7 ve 8 yarım; 3 (ödeme) açık.

**Bu turda kapatılanlar**
- Başkalarının verisi güvenilmez kabul ediliyor: başlık, metin ve listeler formun sınırlarına kırpılıyor,
  geçersiz ya da ileri tarihli `at` 30 günü uzatamıyor, yorum türü beyaz listeden (`class` içine giden
  türden HTML sızıntısı kapandı).
- Fikir sahibi fikrini geri çekebiliyor (iki adımlı onay; KVKK'daki silme hakkının ön yüz tarafı).
- Paylaşım görseli mutlak adreste (sosyal ağlar göreli adresi okumaz); her sayfada canonical ve og:url,
  `sitemap.xml`, `robots.txt`. Stil sayfaları Kâğıt'ı canonical gösterir, kopya içerik sayılmaz.
- 404 GitHub Pages alt klasöründe çalışıyor.

**Canlıdan önce şart (ön yüzle çözülmez)**
1. Sunucu ve veritabanı: fikirler ve "alırdım"lar şimdi tarayıcıda. Ortak veri, sunucu tarafı doğrulama
   (140 karakter, fiyat sınırı, 30 gün) ve hız sınırı gerekir; tarayıcıdaki kontroller atlatılabilir.
2. Hesap: e-posta ya da telefonla giriş. Bir kişinin bir oyu olmalı; yoksa "alırdım" sayısı şişirilebilir.
3. Ödeme: 99 ₺ / 10 ₺ gönderim ücreti ve ön satış için ödeme altyapısı (iyzico, PayTR, Stripe),
   eşik dolmazsa iade akışı, fatura.
4. Hukuk: KVKK aydınlatma metni ve açık rıza, kullanım şartları, mesafeli satış ve ön bilgilendirme
   (ön satış için), gelir paylaşımı sözleşmesi, **fikri mülkiyet**: fikir herkese açık yayımlanınca kopyalanabilir;
   gönderim anında zaman damgası, kimin neyi önerdiğinin kaydı ve hakların kime geçtiği yazılı olmalı.
5. Moderasyon: uygunsuz, kopya ya da spam fikir için "bildir" ve yönetici paneli.
6. İletişim ve fabrika tarafı: vaka açmak isteyen firma için başvuru formu ve iletişim adresi.
7. Bildirim: perşembe yayını, fikre yorum, eşik doldu gibi anlar için e-posta.
8. Ölçüm: kendi sayacımız (Supabase, `26-olcum.sql`) ve hata takibi.
9. Kendi alan adı: `robots.txt` GitHub Pages alt klasöründe arama motorlarınca okunmaz; alan adına
   geçince canonical, og ve sitemap adresleri tek yerden güncellenmeli.

## Karar: Kâğıt ve Oyuncu (24 Ekim 2026)

Ürün sahibiyle görüşmede Kâğıt ve Oyuncu beğenildi; proje bu ikisiyle ilerliyor. Teknik çizim,
Premium ve Yumuşak tamamen kaldırıldı (stil dosyaları, yazı tipleri, stil panosu kartları).
Eski `?stil=teknik|premium|yumusak` bağlantıları Kâğıt'a düşer.

Kâğıt'a premium katman (`ud.css` sonunda, yalnız `data-stil="kagit"`): fildişi kâğıt `#F8F6F1` ve
çok hafif kâğıt dokusu; mavi aynı kuralla (yalnız eylemde) ama varsayılan görünen `#2337C6` yerine
gece mavisi `#1F2F86`; köşeler 22→14 px; yumuşak gölge yerine kıl çizgi + çok uzak, silik gölge;
sayfa başlıkları bir boy büyük ve daha sıkı; etiketlerin önünde katalog tarzı kısa çizgi; bölümler
arası daha fazla boşluk. axe 0 ciddi sorun, CLS ≤ 0,017.

Kâğıt ikinci geçiş: kutular yerine katalog gibi çizgili sütunlar (fikir listesi, yan notlar, vaka
adımları, "Her şey açıkta"); %10 / %30 gibi rakamlar yeşilden mürekkebe; vaka etiketi sade çerçeve;
altbilgide büyük serif "Undust*it*" imzası (yalnız Kâğıt); açılış hareketi daha yavaş ve hafif
bulanıktan netleşen (1000 ms, 110 ms kademe).

Aşağıdaki bölümler beş stilli dönemin kaydıdır.

## Stiller: aynı site, dört görünüm (22 Ekim 2026)

Ürün sahibi aynı siteyi farklı tarzlarda görmek istedi. İçerik, sayfalar ve akış tek; yalnız
görünüm değişir. Her stil ayrı bir site gibi açılır:

| Stil | Bağlantı | Dosya | Özü |
|---|---|---|---|
| Kâğıt | `/` | (varsayılan, `ud.css`) | Sıcak kâğıt, editoryal serif, mavi yalnız eylemde |
| Oyuncu | `/?stil=oyuncu` | `assets/stil/oyuncu.css` | Krem zemin, Bricolage Grotesque, mürekkep çerçeve + sert gölge, mor eylem, sarı işaretleyici |
| Teknik çizim | `/?stil=teknik` | `assets/stil/teknik.css` | Mavi pafta + ızgara, IBM Plex Condensed büyük harf, mono etiketler, kesikli çizgi, sarı eylem |
| Premium | `/?stil=premium` | `assets/stil/premium.css` | Sessiz lüks: sıcak derin siyah `#0A0A0A`, Inter Tight 300 büyük başlıklar (ikinci yarı gri), geniş aralıklı mono etiketler, tek beyaz hap düğme, şampanya `#CDB892` yalnız logo/canlı nokta/odak; gölge yok |
| Yumuşak | `/?stil=yumusak` | `assets/stil/yumusak.css` | Warm Soft-SaaS: sıcak beyaz + pastel bölümler, Nunito 800–900, kendi renginin koyu tonuna oturan ve basınca gömülen hap düğmeler, mercan eylem, turkuaz ilerleme |

- `assets/stil.js` her sayfanın `<head>`'inde çalışır: `?stil=` değerini okur, stil dosyasını
  sayfa çizilmeden yükler ve bütün iç bağlantılara aynı `?stil=` değerini ekler. Stil tarayıcıya
  kaydedilmez; bu yüzden dört stil ayrı sekmelerde yan yana açılabilir, birbirini etkilemez.
- `stiller/` stil panosu: üstte sayfa seçici (7 sayfa) ve Masaüstü/Telefon anahtarı; seçilen sayfa beş
  stilde canlı önizlemeyle yan yana görünür. Önizlemeye tıklayınca tam boy ve kullanılabilir açılır,
  "Yeni sekmede aç" ayrı site olarak açar. Seçim adreste durur (`?sayfa=nasil/&cihaz=telefon`), yani
  belli bir karşılaştırma bağlantı olarak paylaşılabilir. Her sayfanın alt bilgisinde stiller arası geçiş satırı var.
- Stil dosyaları yalnız token'ları ve bileşen görünümünü ezer; düzen ve içerik `ud.css` /
  sayfalarda kalır. Yeni bir stil = yeni bir `assets/stil/<ad>.css` + `stil.js` içindeki listeye bir satır.
- Kontrast her stil dosyasının başında yazılı; metin çiftleri AA'yı geçer. Oyuncu'daki turuncu
  (`--brand`, 3.7) yalnız büyük logo harfinde ve canlı yayın noktasında kullanılır.
- Jüri turu (22 Ekim 2026, `.jury/styles/scorecard.md`): dört stil tek tek 6,8–7,1 aldı, hepsi
  "düzeltilerek kalsın". Karşılaştırma jürisi El yapımı'nı çıkardı: Kâğıt'la aynı şeyi söylüyordu ve
  el yazısı pay oranlarında ve sanayi teklifinde güveni zayıflatıyordu. Eksik kalan yumuşak/yuvarlak
  tüketici uygulaması hissi için UI-UX kit'in Warm Soft-SaaS arketipinden (Duolingo profili) Yumuşak
  eklendi. Duolingo'nun açık yeşili ve önerilen açık mercan kontrastı geçmediği için eylem rengi
  `#C93A1C` (beyaz yazı 5,1). Yumuşak'ın imzası: "Alırdım" kaydedilince düğme ezilir ve küçük bir
  konfeti patlar (`ud.js` kaydedilen kartı bir kez `.just` ile işaretler; diğer stiller bunu kullanmaz).
- Jüri sonrası ortak düzeltmeler (dört stile birden):
  - Sayfa geçişi: menü yerinde kalır, eski sayfa 220 ms'de yukarı kalkar, yenisi 420 ms'de aşağıdan
    yükselir (`::view-transition-*`). Varsayılan çapraz geçiş görünmeyecek kadar kısaydı.
  - Erişilebilirlik: "Alırdım" düğmesinin adı görünen metinle başlar, fikir adı ekran okuyucuya
    gizli metinle eklenir; animasyon sahnesi artık `role="img"` değil (içinde düğme vardı), anlatımı
    gizli bir paragrafta. Kontrollerde arada boşluklu mürekkep odak halkası; yazma alanında görünür odak.
    Tek başına duran bağlantılar 24 px dokunma yüksekliği alır.
  - Hover: seçili çip ve sıralama düğmeleri, "Alırdım", "Tekrar oynat", "Bağlantıyı kopyala" ve
    bağlantılar artık yalnız renk değiştirmiyor (kalkma, dolgu, kalınlaşan alt çizgi).
  - Kayma: başlık yazı tipleri ölçülmüş yedeklerle yüklenir (26 Ekim 2026'dan beri `display=swap`: yavaş mobilde büyük başlık saniyelerce görünmez kalıyordu; yedekler ölçülü olduğu için kayma küçük) (`size-adjust`,
    `ascent/descent-override`; Instrument Serif→Georgia %76,73, Bricolage→Arial Bold %91,58,
    Plex Condensed→Arial Bold %88,44, Nunito→Arial %101,08 / Arial Bold %101,51; iki kalın yazı tipi ilk ölçümde %13 yanlıştı, gerçek başlıklarla yeniden ölçüldü). JS'in doldurduğu
    form ve animasyon alanına baştan yer ayrılır; `main` en az bir ekran boyu, alt bilgi ilk ekranda
    başlamaz. Masaüstü CLS 0,15–0,38'den 0–0,05'e indi; Oyuncu'nun Hikâye sayfası (büyük ilk harf) 0,05.
  - Yazı tipleri: Geist 300–600'e indirildi, Yumuşak'ta Nunito 400/600 kaldırıldı.
  - Paylaşım: `assets/og.png` (1200×630) ve `og:*`, `twitter:card` her sayfada; üç uzun açıklama
    160 karakterin altına indi. **Alan adı belli olunca** `og:image` mutlak adrese çevrilmeli,
    `canonical` ve `sitemap.xml` eklenmeli (şimdi göreli olduğu için bazı platformlar görseli okumaz).
- Premium (23 Ekim 2026): ürün sahibi "sade ama ultra premium" bir seçenek istedi. UI-UX kit'ten
  Bugatti'nin tek renkli sadeliği ve Apple'ın beyaz hap düğmesi alındı. Eylem rengi beyaz (siyah yazı
  17,9), şampanya yalnız küçük dokunuşlarda; Inter Tight için ölçülmüş Arial yedeği (%95,33 / %93,77)
  kaymayı önler. Henüz jüriye girmedi.
- Hareket katmanı (23 Ekim 2026). Önceden süreç animasyonu ve hover dışında hiçbir şey oynamıyordu;
  iç sayfalar tamamen durağandı ve Teknik'in hiç kendi hareketi yoktu.
  - Ortak (`ud.js` `mountMotion`, `ud.css`): sayfa açılışında başlık/metin/form/görsel sırayla gelir;
    ilk ekranın altındaki bloklar ekrana girince bir kez belirir (ızgaralarda 90 ms kademe). Teknik
    çizimler (cıvata) ekrana girince çizilir, "× 1.000.000" sıfırdan sayar. Store'un yeniden çizdiği
    fikir listeleri bilerek dışarıda: kartlar tekrar tekrar oynamaz. Hareketi azalt açıkken hiçbiri oynamaz,
    çizimler tamamlanmış gelir. Yalnız transform/opacity/clip-path/filter kullanılır, kayma eklemez.
  - Stillere göre (`--in-*` değişkenleri + imza): Kâğıt sakin yükselme; Oyuncu eğik düşüp yaylanma,
    sarı işaretleyici soldan sağa sürülür, çıkartma etiket düşer; Teknik plotter taraması (clip-path),
    yavaş çizim, yanıp sönen işaret; Yumuşak küçükten yaylanarak büyüme; Premium bulanıktan netleşen yavaş
    yükselme, başlığın gri yarısı gecikmeli gelir.
- Sayfa başlıklarının `14ch` sınırı Oyuncu (8,32em) ve Yumuşak'ta (8,4em) em'e sabitlendi: `ch` yazı
  tipine bağlı olduğu için kutu, yazı tipi yüklenince daralıp başlığı yeniden kırıyordu.
- Telefonda kategori çipleri tek satırda yatay kayar (ekranı doldurmuyordu).
- 2. jüri turu (24 Ekim 2026, `.jury/styles/scorecard.md`): Kâğıt 7,0, Oyuncu 7,1, Premium 7,1, Yumuşak
  7,1, Teknik 6,0 (kaydırınca boş ekran hatası; düzeltildi). Karşılaştırma jürisi Yumuşak'ın çıkarılmasını
  ve bugün seçilecekse Kâğıt'ı (mavi yerine logodaki kiremit turuncusu tek vurgu olarak) önerdi; ikisi de
  ürün sahibinin kararına bırakıldı.
- Ortaya çıkış artık saydamlıkla değil kırpma maskesiyle (`clip-path`): metin hiçbir an yarı saydam
  olmaz, erişilebilirlik tarayıcıları sayfa açılışında kontrast hatası bulmaz (önce 38–57 düğüm).
  Hızlı yolculuk (bağlantı, End, savurma, araçların `scrollTo`'su) son 150 ms'deki hızla algılanır ve
  bloklar anında gösterilir; okuma hızında kaydırma animasyonlu kalır.
- Vakalar, Hikâye ve Fikirler başlıklarının sağında vaka çizimiyle aynı elden çizimler: palet üstünde
  stok, tozu alınan raf, fiyat etiketli talep kürsüsü (`.phead.has-art`, `.ph-art`).
- Yazı tipleri `assets/fonts/` altında woff2 (latin + latin-ext), stil başına başlık yazı tipi önden
  yüklenir (`stil.js`). Google'a istek yok.
- Logo `lang="en"` taşır ki büyük harf yapan stillerde "UNDUSTİT" değil "UNDUSTIT" yazsın.
- `404.html` tek dosyalık olduğu için stil almaz; her zaman Kâğıt görünür.

## Tema: kâğıt ve fikir mavisi (22 Ekim 2026)

Beyaz zemin dikkati fikri yazmaya toplar. Mavi, keşfe ve hayal gücüne dayalı görevlerle
ilişkilendirildi (Mehta ve Zhu, Science 2009). Kırmızıya yakın tonlar ise temkin ve detay
moduyla ilişkilendirildi, bu yüzden turuncu yazma alanından çekildi. Yeşil "büyüme" anlamıyla
ilerleme durumlarında (Lichtenfeld ve ark., 2012; bulgu tekrarlarda tutarsız, yön olarak
kullanıldı).

| Rol | Token | Değer |
|---|---|---|
| Sayfa zemini (sıcak kâğıt) | `--bg` | `#FAF9F6` |
| Yüzey / kart | `--bg-2`, `--bg-3` | `#FFFFFF`, `#F2F0EB` |
| Çizgi | `--line`, `--line-2` | `#E6E3DC`, `#D3CFC6` |
| Metin | `--ink`, `--ink-2`, `--muted` | `#16181D`, `#464A52`, `#6B6F76` |
| Ana vurgu, yalnız eylemler: yazma alanı, düğme, oy, odak | `--accent` (+ hover/active) | `#2337C6` (koyu ultramarin) |
| İlerleme: oy, ön satış, "geçti" | `--ok` | `#147A4E` |
| Marka ve canlı sinyal: logo "it", perşembe | `--brand` | `#C2410C` |
| Uyarı / hata | `--warn`, `--err` | `#8A5A00`, `#B42318` |

Kontrast (WCAG 2.2 AA, `--bg` üzerinde): ink 16.9, ink-2 8.5, muted 4.8, accent 8.2, ok 5.1,
brand 4.9; beyaz metin accent üzerinde 8.6.

Başlıklar ve başlık italikleri mürekkep renginde kalır; mavi yalnız kullanıcının bir şey
yapacağı yerde görünür ki "mavi = buraya yaz / tıkla" sinyali tek anlamlı olsun.

Fontlar: Instrument Serif (başlıklar, büyük rakamlar), Geist (gövde), Geist Mono (etiket, sayı).

## Kararlar

- Ana sayfanın eski açık/koyu çelik teması (Archivo + Figtree) kaldırıldı. Koyu atölye teması
  22 Ekim 2026'da yerini beyaz "kâğıt ve fikir mavisi" temasına bıraktı.
- Marka adı "İkinci Tur" yerine **Undustit**. Logo: `Undust` + italik turuncu (`--brand`) `it`.
- Menü: Fikirler · Nasıl işler · Vakalar · Hikâye + "Fikrini yaz". 900 px altında menü bir
  düğmenin açtığı panele taşınır, "Fikrini yaz" görünür kalır.
- Her hareketin `prefers-reduced-motion` karşılığı var. Sayfalar arası geçiş `@view-transition` ile.
- 404 sayfası köke göre bağlanır; GitHub Pages'te (`/Undustit/`) kökü kendisi bulur.
- Sayfalar Türkçe ve İngilizce (`?dil=en`); metinler `assets/metin/` sözlüklerinde.

## Daha az tıklama (26 Ekim 2026)

- **Kısa form:** zorunlu olan yalnız tek cümle ve kategori. Problem, çözüm ve özellikler "Detay ekle"
  altında, isteğe bağlı. Kategori zaten seçiliyken (vaka sayfası) cümleden sonra Enter fikri gönderir.
- **Hazır fiyatlar:** "Alırdım"a dokununca üç fiyat düğmesi çıkar (diğerlerinin ortalamasının %75/100/125'i,
  yuvarlanmış; talep yoksa 150/300/500 ₺). Tek dokunuş kaydeder; elle yazmak duruyor. Odak ilk düğmeye
  gider, telefon klavyesi kendiliğinden açılmaz.
- **Ana sayfada pencere:** kart başlığı fikri aynı sayfada pencerede açar; `?f=` bağlantısı ana sayfada da çalışır.
- **Paylaş:** gönderimden sonra ana düğme "Paylaş, alıcı bul"; fikir penceresinde de "Paylaş". Telefonda
  paylaşım menüsü, değilse bağlantı panoya.
- **Vaka sayfaları:** form ilk ekranda (Vaka 01'de 1.147 px'ten 635 px'e, telefonda 707 px). Nasıl ilerler,
  teknik föy ve SSS katlanır bölümlerde; dinamik vakada açıklama ve görsel "Vaka ayrıntıları" altında.

## İlk gerçek vaka: Vaka 01 · Boltun (26 Ekim 2026)

Vaka 01 örnek değil, ilk gerçek vaka (claude.ai'deki "undust · Case #001 Boltun" sayfası): 1.000.000
takım M10 × 90, 8.8 flanşlı cıvata + somun, 1.000 adetlik deneme partisi. Sitede "Boltun" adıyla geçer.
- **Pay (vakalara özel):** satış fiyatının taban fiyatın üstünde kalan kısmı bölünür: fikir sahibine %40,
  isim / görünüm / ambalaj / satış kanalı önerisi seçilenlere %10 (3 + 3 + 2 + 2), kalan %50 Undustit.
  Değişiklik masrafı bölüşmeden önce ödeyene döner. Oranlar `ud.js` `TERMS.caseShare` içinde; Vaka 01
  sayfası ve `nasil/#vaka-pay` oradan okur. Genel fikirlerdeki %10–30 (satıştan) değişmedi. Bu, 22 Ekim'de
  "%40 taşınmadı" kararını vakalar için geri alır.
- **Taban fiyat** (takım başına $0,20) bilerek sitede gösterilmiyor.

## Renk rolleri: Oyuncu sadeleşti (26 Ekim 2026)

Sarı 21 yerde beş iş yapıyordu (başlık vurgusu, rozet, hover, gölge, tablo başlığı…), bir ekranda altı renk
vardı. Oyuncu korunarak her renge tek görev verildi:
- **Mor:** tıklanan her şey ve üzerine gelme (düğme, çip, dil, sekme, yönetim menüsü hover'ı `--accent-soft`),
  açık anahtar, ilerleme çubuğu.
- **Sarı (`--sun`):** sayfa başına bir vurgu: h1 vurgusu ve üstündeki etiket. Hikâye'de misyon cümlesi,
  bir de "Alırdım" damgası ve açıkça `.rozet.sari`. h2 vurguları, vaka kartı gölgesi, tablo başlığı,
  diyalog başlığı, zaman çizelgesi noktaları sarıdan çıktı.
- **Yeşil:** para ve "açık / kazanan / üretimde" durumu. **Kırmızı-turuncu:** logo ve canlı yayın noktası.
- **Pembe (`--pink`)** kaldırıldı; "Üretimde" rozeti yeşil çerçeveli.
- Gölgeler hep mürekkep.

## Açılışa hazırlık (26 Ekim 2026)

- **Veri yükü:** `supabase/4-acilis.sql` sonrası sayfa fikir başına tek özet satırı okur (`fikir_kart`: alıcı,
  ortalama fiyat, puanlar, yorum sayısı; en yeni 1.000 fikir) ve kişinin yalnız kendi fiyat ve puanlarını
  okur; yorumlar fikir penceresi açılınca gelir. Görünüm yoksa eski yol (her satır) sürer, site bozulmaz.
- **Vakanı aç:** vakalar sayfasında açılan form (`vaka_basvurulari`): firma, stok, e-posta zorunlu, açık
  onay kutusu. Kişi başı günde 3. Yalnız yönetici okur; Özet sayfasında "Vaka başvuruları" tablosu,
  durum (Yeni / İncelendi / Kabul / Ret) satırdan değişir.
- **Haber ver:** isteğe bağlı tek e-posta alanı: fikir gönderince ("ilk alırdım gelince") ve "alırdım"
  denmiş fikrin penceresinde ("ön satışa çıkınca"). Adres tarayıcıda hatırlanır; veritabanında yalnız
  sahibi ve yönetici görür. Gönderim `supabase/functions/haber-gonder` (Resend, talepler webhook'u).
- **Ölçüm:** kendi sayacımız (`supabase/26-olcum.sql`, `temel.js` `olcu()` ve tıklama dinleyicisi): sayfa, tıklama (bölümüyle), gelinen site ve
  olaylar (Fikir gönderildi, Alırdım, Paylaş, Haber ver, Numune…) `ud_cihaz` kimliğiyle; yönetimde "Analiz" (huni, bölümler, ziyaretçi yolculuğu).
- **İçerik kuralı:** açılış fikirleri gerçek kişilerden, kendi adlarıyla (`docs/acilis-icerik.md`).

## Faz 1: "gerçek şirket" görünümü (26 Ekim 2026)

Yol haritası: `docs/yol-haritasi.md`. Jüri 4. tur: eleştirmen 7,0 (`.jury/127.0.0.1-4400/scorecard.md`).
- **Jüri düzeltmeleri:**
  - **Alırdım:** Oyuncu'da birincil eylem gibi (mor etiket, mürekkep kenar, sert gölge, hover'da mor dolgu). Örnek kartlarda pasif değil; dokununca "bu bir örnek" der.
  - **Başlık animasyonu:** başlık artık kırpılarak girmiyor, yalnız yükseliyor (`ud-in-h`); kırpık başlangıç onu LCP'den saklıyordu (nasil mobilde 9,8 sn).
  - **Ana sayfa turları:** aday yokken "Talep topluyor" tam genişlik, diğer iki tur ince şerit (`.rounds.erken`).
  - **Şablon bağlantıları:** `href="${…}"` şablonları satır içi betikten çıktı.
  - **Çizim etiketleri:** nokta ızgarası etiketlerin altından geçmiyor (`--art-bg`).
  - **Hover:** nav ve metin içi bağlantılara gerçek hover.
  - **Odak:** klavye odağı gizli bloğu hemen açar.
  - **Mobil:** sıra numarası kart kenarında rozet; başlık her sayfada çizimden önce.
  - **404:** stiller `<base>`'den sonra yazılıyor.
  - **Sayfa geçişi:** Oyuncu'ya özgü sayfa geçişi.
  - **Uzun tireler** sayı aralıklarında (%10–30) doğru yazım olduğu için bırakıldı.
- **Hikâye:** "Neden varız" yeniden yazıldı, Quirky çıkarıldı (kullanıcının isteği; "Nasıl işler"deki karşılaştırma duruyor).
  Ekip bölümü yok.
- **İletişim (`iletisim/`):** form `iletisim_mesajlari` tablosuna (yalnız yönetici okur, günde 5). Herkese açık adres
  `ayar.js` `iletisim` dolunca görünür.
- **Yasal (`kvkk/`, `kosullar/`):** taslak metinler, sarı yer tutucularla. `noindex`, hiçbir yerden bağlantı yok.
  `ayar.js` `yasal: true` olunca alt bilgide bağlantılar ve formlardaki onayın yanında "Aydınlatma metni" çıkar,
  taslak uyarısı kalkar. Yayından önce avukat okumalı.
- **Canlı sayılar:** ana sayfada fikir, "alırdım", toplam talep (₺), açık vaka. En az 5 gerçek fikir olmadan görünmez.
- **Bildir:** fikir penceresinin altında; neden + not, kişi başı fikir başına bir kez, günde 20 (`fikir_bildirimleri`).
  Yönetim Özet'te "Bildirilen fikirler": "Fikir gizlendi" fikri sitede gizler.
- **Yönetim:** başvurular, mesajlar ve bildirimler aynı tablo bileşeniyle (`KAYITLAR`); veri tarafında `kayitTuru`.
- SQL: `supabase/5-guven.sql` (mesajlar, bildirimler).

## Faz 2, 1. bölüm: hesap ve "Benim" (26 Ekim 2026)

- **Hesap isteğe bağlı:** ziyaretçi anonim yazar ve "alırdım" der (sürtünme yok). "Benim" sayfasında e-posta bağlayınca
  Supabase anonim kullanıcıyı aynı kimlikle kalıcı yapar (`updateUser({ email })`), bütün satırları onda kalır.
  Başka cihazda `signInWithOtp` (`shouldCreateUser:false`) ile sihirli bağlantı; o tarayıcının bağlanmamış
  katkıları taşınmaz, sayfa bunu söyler. Oturum değişince store kendi satırlarını yeniden okur.
- **`benim/`** (noindex): üç sayı (yazdığın fikir, fikirlerine "alırdım" diyen kişi, "alırdım" dediğin fikir), hesap
  kartı (önizleme / anonim / bağlantı bekleniyor / girildi), fikirlerin (Perşembe'ye uzaklıkla), "alırdım"
  dediklerin, "haber ver" istekleri (vazgeçilebilir). Üst çubukta kişi simgesi.
- **Perşembe'ye uzaklık (`hedef`):** adaylar açık fikirlerin "alırdım"a göre ilk 5'i (ana sayfanın 2. turu). Aday
  olmayana "n kişi daha alırdım derse adaylara girer"; fikir penceresinde ve "Benim"de görünür.
- Gerçek ziyaretçiye e-posta için özel SMTP şart (KURULUM 10).

## Faz 2, 2. bölüm: Perşembe sayfası (26 Ekim 2026)

- **`persembe/`:** sonraki yayın (tarih ve sayaç), "Yayına git" (`ayar.js` `yayin` doluyken), "Takvime ekle" (haftalık
  .ics, UTC 17:00–18:30: İstanbul'da yaz saati olmadığı için hep 20:00–21:30) ve Google Takvim; bu haftanın beş
  adayı (ana sayfanın 2. turuyla aynı); yayının üç adımı.
- **Canlı durum:** `liveNow()` başlangıçtan `TERMS.liveMinutes` (90) dakika boyunca doğru. Sayaç ve sayfa "Şimdi canlı"
  der, turuncuya döner.
- **Ana sayfa ve fikirlerdeki Perşembe hapı** artık bu sayfaya giden bir bağlantı.
- **Fikir başına paylaşım önizlemesi** (WhatsApp/LinkedIn başlık ve görsel) alan adına ertelendi: GitHub Pages sunucu
  çalıştırmaz, Supabase Edge Function ise kendi alanında HTML'i düz metin olarak döndürür.

## Anlatıcı animasyonlar: Vakalar, Fikirler, Hikâye (26 Ekim 2026)

Sitenin mantığını okumadan anlatan üç kısa çizim, sayfa başlığındaki sabit çizimin yerinde (`assets/anlatim.js`,
`assets/anlatim.css`; yalnız bu üç sayfada yüklenir). Motor ana sayfadaki "eskizden rafa" ile aynı: ekrana girince
bir kez, altında adımlar, sonda "Tekrar oynat", hareketi azaltta ya da aynı oturumda ikinci ziyarette son kare.
- **Vakalar (6 adım, ~7 sn):** stok bekliyor → "VAKA 01" etiketi → üç fikir balonu → talep çubukları, en çok istenen
  dolar → deneme partisi (1.000 adet) → raf ve "%40 fikir sahibine" kartı.
- **Fikirler (4 adım, ~6 sn):** altı fikir satırı → "alırdım" sayıları ve fiyat etiketleri → liste talebe göre yeniden
  dizilir → ilk beş "Perşembe adayları" bölgesinde, altıncı geri çekilir.
- **Hikâye (5 adım, ~6 sn):** tozlu defter (fikir) → tozlu kasa (stok) → bez geçer, "un · dust · it" → ikisi aynı
  masada → rafta bir ürün, "fikir + stok = ürün".
- **Dil:** çizimdeki her öğe hangi adımda geleceğini (`data-a`), gideceğini (`data-x`) ya da çizileceğini (`data-d`)
  kendisi söyler; CSS'te adım başına tek kural var, hikâyeye özgü hareketler (sıralama, bez, masa) ayrıca.
  Girişler `--ease-out`, ekranda yer değiştirme `--ease-io`; yalnız `transform`, `opacity`, çizgi çizimi.
- **Telefon:** "Tekrar oynat" köşede yalnız simge (yazısı ekran okuyucu için duruyor), çizimin son satırını örtmesin diye.
- **Erişilebilirlik:** çizim `aria-hidden`; her hikâyenin bir cümlelik metin karşılığı `.sr` içinde.

## Ana sayfa animasyonu genelleşti (26 Ekim 2026)

"Eskizden rafa" artık tek bir ürünü (katlanır kesme tahtası "Rafla") değil her fikri anlatıyor:
- **Kart:** "Senin fikrin" etiketiyle "Günlük bir derdi çözen, tek cümlelik fikrin." yazılır. Kart köşede küçük
  (%42) ve yazıldıktan sonra %84'e çekilir; çizim sahneyi alır (genişlik %76).
- **Talep:** "131 kişi / ort. 101 ₺" gibi gerçek veri sanılacak sayılar yerine 12 noktalık bir talep sırası dolar;
  fiyat balonları "₺…".
- **Çizim:** ahşap tahta ve katlanma hareketi yerine sade bir nesne (kubbeli gövde, yan yüz, kadran). Titrek
  eskizden temiz çizgiye, mint renge, "en / boy" ölçülerine. Etiketler "İsim ✓ / Renk ✓ / Ambalaj ✓", kutuda "Ürünün".
- Ön satış eşiği `TERMS.presale[0]`'dan okunur.

## Faz 4: devredilebilirlik (26 Ekim 2026)

- **Uçtan uca testler** (`tests/e2e/`, Playwright 1.64): 15 sayfanın açılması (başlık, JS hatası yok, yatay taşma yok),
  fikir akışı (vaka sayfasında cümle + Enter, kategorisiz Enter), hazır fiyatla "alırdım", "Benim" ve Perşembe'ye
  uzaklık, örnek kart notu, pencere ve `?f=`, bildir → yönetim → gizle, iletişim, vaka başvurusu, Perşembe sayacı
  ve canlı durumu (saat sabitlenerek), hareketi azaltta son kareler. Masaüstü ve telefonda 64 test, ~7 sn.
  Testler `ayar.js`'i tarayıcıda yerel moda çevirir; canlı veritabanına dokunmaz. Akış testleri hareketi azaltla
  koşar (kaydırınca beliren bloklar tıklamayı geciktirmesin).
- **SQL testleri** (`tests/sql/`): Supabase'in `auth` şemasının taklidi, beş migration (4 ve 5 iki kez), sonra
  görünüm toplamları, gizli fikir, RLS (başvuru, mesaj, e-posta, bildirim), tekil bildirim, günlük sınırlar,
  yönetici gizlemesi. Bir kural bozulunca hata verir (denendi).
- **CI** (`.github/workflows/kontrol.yml`): her PR'da ve `main`'e her push'ta metin denetimi (`--kati`), SQL
  (Postgres 15) ve Playwright.
- **Belgeler:** `README.md` (İngilizce özetli), `docs/devir.md` (varlıklar, gizli bilgiler, maliyet, devir adımları).
- Playwright 1.48 Node 24'te test dosyalarını yüklerken takılıyordu; 1.64.0'a geçildi.

## Formda vaka ve kategori ayrıldı (26 Ekim 2026)

Vaka (hangi stok için) ile kategori (ne tür bir ürün) aynı çip sırasındaydı; Boltun'a yazılan bir fitness fikri ikisini
birden seçemiyordu. Artık iki sıra var:
- **Vaka:** açık vakalar + "Vakadan bağımsız" (varsayılan). Yalnız açık vaka varken ve vakanın kendi sayfası dışında görünür;
  vaka sayfasında vaka zaten seçili, sıra gizli.
- **Kategori:** yalnız ürün türleri. Vakasız fikirde zorunlu, vaka fikrinde isteğe bağlı (vaka sayfasında cümle + Enter
  yine gönderir).
- Veri: `caseId` vaka, `cat` kategori; kategorisiz vaka fikri eskisi gibi vakanın etiketini kategori olarak taşır.
- Kartta ve pencerede tek etiket: "Vaka 01 · Boltun · Fitness" (`etiket()`).

## Dış inceleme sonrası iyileştirmeler (26 Ekim 2026)

- **Safari:** eskizden temiz çizgiye geçiş CSS `d:` dönüşümüyle yapılıyordu (WebKit tam desteklemiyor). Artık her eskiz
  çizgisinin temiz bir ikizi var; "Ortak tasarım"da eskiz söner, temiz çizgi belirir (yalnız opacity, her tarayıcıda aynı).
- **Arka plana atılan sekme:** animasyon oynarken sekme gizlenirse zamanlayıcılar kısılıyor, adımlar kayıyordu. Artık iki
  motor da (ana sayfa ve anlatıcılar) sayacı durdurup son kareyi gösteriyor.
- **Telefonda çizim yazıları:** en küçüğü 9,9 px'ten 11,4 px'e (ölçüldü); kutudaki süs yazısı 8 px.
- **Sessiz hatalar:** veri yüklenemezse altta "Veriler şu an yüklenemedi · Yeniden dene" şeridi; "alırdım", puan, yorum
  kaydedilemezse kısa bir bildirim (günlük sınırda veritabanının kendi cümlesi). Yorumlar yüklenemezse sonsuz "yükleniyor"
  yerine aynı şerit. Tarayıcı deposu hataları bilinçli olarak sessiz (gizli pencere).
- **XSS testi:** fikir, ad, yorum, mesaj ve başvuruya `<img onerror>`, `<script>`, `<svg onload>` yazılıp herkese açık
  sayfalar ve yönetim tabloları açılır; betik çalışmamalı, metin olarak görünmeli. Pencere başlığındaki `esc()` bilerek
  kaldırılınca test kırıldı.
- **Okunan bloklar sakin:** Oyuncu'da "nasıl ilerler" ve "her şey açıkta" kartları ince çizgi, sert gölge yok; düğmeler ve
  fikir kartları cesur kalır.
- Doğru olmayanlar: mobil LCP ve boş kolonlar Faz 1'de çözülmüştü; sayfa geçişleri (View Transitions) zaten vardı.

## `ud.js` dört dosyaya bölündü (26 Ekim 2026)

1.100 satırlık ortak betik, sırayla yüklenen dört düz betiğe ayrıldı: `assets/ud/temel.js` (metin, TERMS, tarihler,
yardımcılar, Supabase istemcisi, hata bildirimleri, ölçüm), `depo.js` (Store), `arayuz.js` (menü, form, kartlar, pencere,
vaka bandı, paylaş, bildir), `hareket.js` (eskizden rafa, kaydırma; `window.UD`'yi kurar).
- **Neden ES modülü değil:** sayfalar `UD.mountForm` gibi çağrıları betiğin hemen ardından satır içi `<script>` ile yapar;
  modüller ertelenir ve bu sıra bozulurdu. Dosyalar ortak adlarını `window.UD_IC` üzerinden paylaşır, her dosya başında
  hangi adları aldığını tek satırda listeler. Herkese açık yüzey (`window.UD`) aynı kaldı.
- **Bölme denetimi:** her özgün satır tam bir kez yerleşti (betikle sayıldı); 72 test bölünmüş kodda geçiyor.
- **CSS katmanları (`@layer`) bilerek yapılmadı:** katmanlanınca sayfaların kendi `<style>` blokları hepsini ezer, testler
  görünüşü denetlemez; risk kazançtan büyük. Yerine README'de "hangi dosya neyi belirler" tablosu.

## Vaka/kategori filtresi, metinler, ürün görseli, açık zemin (27 Ekim 2026)

- **Fikirler'de iki filtre:** "Vaka" (Tümü, her vaka, Vakadan bağımsız) ve "Kategori" ayrı satırlar, birlikte çalışır.
  Kartta vaka küçük çerçeveli bir etiket, kategori düz yazı; vaka artık kategori gibi okunmuyor. Örnek fikir de
  "Vaka 01 · Boltun" + "Fitness" taşıyor.
- **Nasıl işler yeniden yazıldı:** daha kısa, düz cümleler; başka bir şirkete gönderme yok (Quirky metinden ve kod
  yorumlarından çıktı). Hikâye'deki "Neden varız" dört paragraftan ikiye indi.
- **Teknik föyde ürün görseli:** vaka satırındaki `gorsel` alanı artık bağlantı değil yükleme. Yönetici görseli seçer,
  site tarayıcıda küçültür (uzun kenar 1600 px, JPEG) ve Supabase Storage'a koyar; görsel yokken föyde kesik çizgili
  boş çerçeve durur. Firma da "Vakanı aç" başvurusuna bir fotoğraf ekleyebilir; yönetimde küçük önizlemesiyle görünür.
  Kurallar `supabase/6-gorsel.sql`'de, SQL testleri sahte bir Storage şemasıyla denetler.
- **Zemin açıldı:** Oyuncu kremi `#FFF6E9` → `#FCF9F3` (daha az sarı), çizgi ve ikincil yüzeyler aynı yönde. Uzun
  okumada göz yormaması için; sarı artık yalnız vurguda.

## Yönetim raporu (27 Ekim 2026)

`/yonetim/rapor/`: alıcıya ve yatırımcıya gösterilecek ilk tablo (yol haritası Faz 3.4, talep tarafı).
- **Toplamlar:** fikir ve yazan kişi, "alırdım" ve kişi, talep tutarı (her alırdım bir adet), ortalama fiyat, talep
  gören fikir oranı, yorum. Gizlenen fikirler ve onların alırdımları sayılmaz.
- **Son 8 hafta:** yeni fikir ve yeni alırdım, pazartesi 00.00 İstanbul'dan başlayan haftalar. İki ölçü ayrı ölçekte
  (tek eksen yok); her çubuğun yanında sayısı yazar.
- **Vakalara göre** ve **en çok istenen 20 fikir**; bütün fikirler CSV olarak indirilir (Excel'de Türkçe açılır).
- Hesap tek yerde, `UDV.rapor()` (assets/veri.js); iki depo yalnız ham satırları verir. Gelir satırları ödeme
  (Faz 3.1–3.2) gelince eklenecek.
## Firma paneli (27 Ekim 2026)

`/firma/`: vakayı açan firmanın kendi vakasına bakışı (yol haritası Faz 3.3, ilk adım).
- **Kimlik:** yönetici vakaya firmanın e-postasını ekler (vaka > Firma erişimi). Firma o e-postayla sihirli bağlantıyla
  girer; şifre yok. Kural veritabanında: `vaka_firmalari` tablosu ve `firma_mi()`; e-posta hesaptakinden okunur, bu
  yüzden Supabase'de "Confirm email" açık olmalı.
- **Ne görür:** toplamlar (fikir, alırdım, talep tutarı, ortalama fiyat, deneme partisine doluluk, yorum), fiyat
  dağılımı (hangi fiyattan kaç kişi), talebe göre sıralı fikirler ve CSV. Taslak vakasını da görür. Gizlenen
  fikirler görünmez.
- **Ne değiştirir:** yalnız ürün fotoğrafı, `firma_gorsel()` üzerinden (https adres, başka vaka olmaz). Başlık,
  durum, kazanan yönetimde kalır.
- Sayfa şimdilik yalnız Türkçe (ilk firmalar Türkiye'den); İngilizcesi sözlüğe taşınınca gelir.
## Taban fiyat veritabanında da gizli (27 Ekim 2026)

Taban fiyat sitede hiç gösterilmiyordu ama açık vakaların satırında herkese okunuyordu (API'den bakan görürdü).
Satır düzeyinde güvenlik sütun gizleyemediği için `8-gizli.sql` ziyaretçiye sütun bazında okuma hakkı veriyor:
`taban_fiyat`, `firma` ve `olusturan` kapalı. Yönetici ve vakanın firması tam satırı `vaka_tam()` ile okur. Site
dosya çalışmadan önce de sonra da çalışır (fonksiyon yoksa eski yoldan okur). SQL testleri oturumsuz ziyaretçiyi,
üyeyi, firmayı ve yöneticiyi ayrı ayrı dener.
## "Google ile devam et" (27 Ekim 2026)

Üyelik yalnız kişinin kendi fikirlerini takip etmesi için; site talep toplamak için var. Bu yüzden kayıt tek düğme:
- **Benim:** anonim ziyaretçinin hesabı Google kimliğini alır (`linkIdentity`), kimlik aynı kalır, hiçbir katkı
  kaybolmaz. O Google hesabı zaten bir Undustit hesabına bağlıysa dönüşte "O hesapla gir" çıkar.
- **Firma paneli:** "Google ile gir" (Workspace kullanan firmalar için); panel yine e-postaya göre açılır.
- Düğme yalnız Supabase'de Google açıkken görünür (`/auth/v1/settings`), kurulum bitmeden bozuk düğme olmaz.
  E-postayla bağlantı yolu ikinci seçenek olarak duruyor.## Talep kilidi ve paylaşım önizlemesi (14 Kasım 2026)

- **"Alırdım" yalnız `alirdim()` üzerinden** (`supabase/18-talep-kilidi.sql`): `talepler` tablosunun ekleme kuralı
  kalktı, yeni bir talep tarayıcı kimliği olmadan kabul edilmez, fiyat tavanı 20.000 ₺. Sıralama, perşembe ve rapor
  bu sayıya dayandığı için API'den doğrudan yazma yolu kapatıldı. İstemcideki eski "tabloya yaz" yedeği de kalktı.
- **Paylaşılan fikrin kendi önizlemesi** (`netlify/edge-functions/fikir-onizleme.js`): `fikirler/?f=…` bağlantısı
  WhatsApp, X ve arama motorlarında artık fikrin başlığını, problemini ve talebini gösterir; canonical da o fikre
  döner. Veri herkese açık `fikir_kart` görünümünden okunur, gizli fikir hiç görünmez; 1,5 saniyede yanıt yoksa sayfa
  olduğu gibi gider. Görsel şimdilik genel `og.png`.
- **Hata kaydı botları saymaz:** Googlebot ve başsız tarayıcılar betikleri yarıda bıraktığı için ("UD is not
  defined") hata kayıtlarına yazılmaz.

## Broşür QR'ı ve "Ne kadar çalıştı?" (21 Kasım 2026)

- **QR:** basılı broşürün kodu `undustit.com/brosur`'a gider; `_redirects` onu vaka 01'in fikir sayfasına
  (`?k=brosur`) yönlendirir. Gelen kişi önce broşürün kendisini görür (kapatılabilir pencere; Esc ya da dışına
  dokunmak da kapatır). `k` adresten hemen silinir; yenileme ya da paylaşılan bağlantı afişi yeniden açmaz, broşür sayılmaz.
- **Sayım:** `ud_cihaz` çerezindeki rastgele kimlik kaynak başına bir kez yazılır (`22-kaynak.sql`). Fikir ve
  "alırdım" ziyaretçiye yeni bir şey sormadan `device_marks`'tan okunur: o tarayıcının ilk gelişinden sonra yazdığı
  fikirler ve hâlâ duran "alırdım"ları. Gizli pencere ya da ikinci cihaz ayrı sayılır; rakamlar kesin değil, yön gösterir.
- **Yönetim:** `/yonetim/kaynak/`: bağlantı başına gelen, fikir yazan (oranıyla), fikir, alırdım diyen, son geliş.
  Yeni bağlantı "Kaydet" ile eklenir ve QR'a konacak tam adres gösterilir.
- KVKK metni artık çerezi anlatıyor ("Undustit çerez kullanmaz" cümlesi `ud_cihaz` geldiğinden beri yanlıştı).

## Ürünün 3D modeli (21 Kasım 2026)

Denetim raporu §4, aşama 1: elinde 3D dosyası olan yükler.
- **Kim yükler:** yönetici vaka formunda, firma kendi panelinde. `.glb`, en çok 20 MB; dosyanın başı (`glTF`) kontrol edilir.
  Ayrı `modeller` kovası (`23-model.sql`), fotoğraf kovasının 5 MB sınırı değişmedi.
- **Nerede görünür:** vaka sayfası ve vaka 01'in teknik föyü. Model fotoğrafın çerçevesine gelir, fotoğraf poster olur;
  "3D · çevirmek için sürükle" ipucu ve telefonda "Odanda gör (AR)". Görüntüleyici yüklenemezse ya da dosya
  okunamazsa fotoğraf kalır.
- **Neden model-viewer:** tek etiket, dokunmatik döndürme, AR ve erişilebilir alt metin hazır; yalnız modeli olan sayfada
  yüklenir (yaklaşık 250 KB). Draco sıkıştırmalı modeller CSP yüzünden açılmaz, firma rehberinde yazıyor.
- Aşama 2 (fotoğraflardan 3D üretmek) hâlâ plan: servis ve ücret kararı bekliyor.
- **Vaka 01'in kendi modeli (17 Aralık 2026):** `assets/model/civata.glb` (1,3 MB, gerçek ölçü), `node tools/civata-glb.mjs`
  ile üretilir; ilk hâli VoiceCloning deposundaki görüntüleyici. Sayfanın üstündeki çizim, model hazır olunca yerini ona
  bırakır (hazır olmazsa çizim kalır; veri tasarrufu açıkken hiç yüklenmez). Yalnız döner, yakınlaşmaz: tekerlek sayfayı
  kaydırsın. Föyde yakınlaşır. Somuna dokununca (klavyede Enter) sökülür,
  bir daha dokununca takılır (`somun-sok` hareketi); ayrı düğme yok, ipucu satırı söyler. Yönetimden model
  yüklenirse onunki geçer. Gövdedeki kaplama gerçek parçanın: 4K videonun bir karesinden açılıp ışığı alındı
  (`tools/civata-doku.png`); baş, somun ve diş üretilmiş doku. Gerçek parçanın başındaki üretici adı modele konmadı: vakada firma anonim.
- CSP `connect-src` içinde `blob:` şart: dokulu `.glb` görsellerini öyle okur, yoksa model bembeyaz çıkar.

- **Ana sayfada da aynı model (17 Aralık 2026):** açık vaka kartındaki çizim modele döner (`mountCase`). Çerçeve 16/9, kamera
  daha yakın: baş solda, somun sağda, somun çıkınca da çerçevede kalır. Renk nötr çelik grisi; videodaki yeşile çalan
  ton ve koyu lekeler küçük ekranda kir gibi durduğu için lekeler yarı güçte.

## Kişisel veriler (17 Aralık 2026)

- **Ölçüm izne bağlı:** sağ altta küçük kart (solda fikir kutusunu örtüyordu), iki eşit düğme ("İzin verme", "İzin ver"). Yanıta kadar hiçbir şey kaydedilmez,
  `ud_cihaz` yazılmaz; fikir yazan ya da "alırdım" diyen için kimlik yine yazılır (çift oyu önler). Alt bilgideki
  "Ölçüm tercihi" kartı yeniden açar.
- **Formlarda onay kutusu yok:** tek satır bilgi ve (metin yayındaysa) aydınlatma bağlantısı. Yanıt vermek rızaya dayanmaz.
- **Hesap silme:** "Benim" sayfasının sonunda, iki adımda.

## Yönetim sadeleşti (21 Kasım 2026)

- **Tek menü:** altı sayfada elle yazılmış menü yerine `yonetim.js` (`MENU`) her sayfaya aynı menüyü yazar; sayfa
  yalnız hangi giriş olduğunu söyler (`<nav data-y-menu="rapor">`). Menü: Özet, Vakalar, İçerik, Rapor, Ne kadar
  çalıştı, Ayarlar. "Yeni vaka" Vakalar panelinde düğme; site başlıktaki "Undustit" bağlantısında.
- **Özet yalnız iş:** sayılar, bekleyen işler, vakalar, başvuru/mesaj/talep/bildirim/hata tabloları. Boş liste panel
  açmaz, adı alttaki tek satıra girer ("Boş: bildirilen fikirler, …"). Sayfa yaklaşık yarıya indi.
- **Ayarlar** (`/yonetim/ayarlar/`): etkinlikler (form "Etkinlik ekle" ile açılır, liste önde) ve giriş bilgileri.
- **Vaka formu:** dört başlıklı bölüm (Vaka sayfası, Stok, Teklif, Görsel ve 3D); görsel ve 3D yan yana. Kaydet
  çubuğu ekranın altında kalır ve "Kaydedilmemiş değişiklik var / Kaydedildi · saat" der; kaydedilmemiş
  değişiklikle sayfadan çıkarken tarayıcı sorar. "Satış ortaklığı" kutusu yazısının yanına geldi.
- **İçerik:** "Nerede" sütunu vaka kimliği yerine vakanın adını, bağlantısıyla gösterir.
- **Telefonda kart:** `.tablo.kart-mobil` (bilesen.css) 640 px altında her satırı karta çevirir; her hücre sütun adının
  (`data-etiket`) yanında. Özet'teki vaka ve kayıt tabloları bunu kullanır; durum ve "Kaydet" artık ekranın dışında kalmaz.
- **Vaka filtresi:** yedi durum düğmesi yerine tek açılır liste ("Bütün durumlar").
- **Kart her yerde:** `YON.kartla(kök)` (yonetim.js) bir tablo yazıldıktan sonra çağrılır, sütun adlarını başlık
  satırından alır. Rapor, İçerik, Ne kadar çalıştı ve vaka > Fikirler telefonda yana kaymaz.
- **Vaka > Fikirler:** kendi kendine kaydeden "Gizli" anahtarı yerine İçerik'teki gibi durum rozeti ("Yayında / Gizli")
  ve fiil düğmesi ("Gizle / Yayına al"); satır kayıttan sonra veritabanından yeniden okunur. Alıcısı olmayan fikrin
  ortalama fiyatı "0 ₺" değil "—".

## Güvenlik doğrulaması görünür oldu (21 Kasım 2026)

Girişte Cloudflare'in "Gerçek kişi olduğunuzu doğrulayın" kutusu sayfanın en altında, açıklamasız çıkıyordu; giriş
düğmesi takılmış gibi bekliyordu (telefonda kutu çoğu zaman ekranın dışında). Şimdi (`assets/ud/temel.js` captcha):
- Kutu yalnız Cloudflare işaret istediğinde açılır, sayfa kararır, kutu ortada "Son bir adım" açıklamasıyla durur;
  "Vazgeç" işlemi durdurur ve bunu söyler.
- Yeniden deneme bizde: hata olursa bir kez daha, sonra açık bir mesaj (Cloudflare'in kendi denemesi kaldırılmış
  kutuya çarpıp konsola hata yazıyordu).
- Supabase doğrulamayı reddederse (süresi geçmiş ya da geçersiz jeton) giriş artık "E-posta ya da şifre yanlış"
  demez, "Güvenlik doğrulaması geçilemedi" der.

## Log (21 Kasım 2026)

Site hataları Özet'ten çıktı. Başlıkta "Çıkış"ın yanında yalnız yöneticiye görünen **Log** düğmesi var; yeni hata
varsa sayısını gösterir ("Log · 2"). `/yonetim/log/`: yeni hatalar listesi (telefonda kart), satır başına durum +
Kaydet, "Hepsini çözüldü yap" (onaylı) ve "Çözülenleri de göster". Kayıtlar silinmez.

## Vaka süreci: süre, yayın kontrolü, davet metni (21 Kasım 2026)

- **Fikir süresi işliyor:** tek kural `UD.vakaSuresi(v)` (assets/ud/temel.js): ilk açılış (`acilis`) + `sure_gun`. Vaka
  sayfasında ve vaka 01'de "Fikir süresi: 10 gün kaldı · son gün 1 Aralık". Süre dolunca form yerine "Fikir süresi
  doldu; gelen fikirler değerlendiriliyor" yazar, `openCases()` vakayı dışarıda bırakır (fikir formu vakayı
  sunmaz; `/fikir/?vaka=` bunu söyler). "Alırdım" açık kalır. Veritabanı süre dolan vakaya fikri hâlâ kabul eder;
  kural sayfada.
- **Yönetim:** süresi dolan açık vaka Özet'te bekleyen işlerde kırmızı ("… süresi doldu"), vaka listesinde ve vaka
  başlığında kalan gün ya da "Süre doldu: değerlendirmeye al ya da süreyi uzat".
- **Yeniden açmak süreyi baştan başlatmaz:** `acilis` yalnız ilk yayında yazılır; onay penceresi bunu söyler.
- **Yayın kontrolü:** taslağı yayına alırken onay penceresi eksikleri sayar (fotoğraf/3D, kısa açıklama, deneme
  partisi, firma erişimi); yine de yayına alınabilir.
- **Davet e-postası:** vaka taslaksa "vakanızı hazırlıyoruz, yayına alınca haber veririz" der, "açıldı" demez
  (`firma-davet` yeniden yüklenmeli).

## Kâğıt, sonuç, kazanç payı, e-postalar (21 Kasım 2026)

- **Kâğıttan fikir** (`24-kagit.sql`): yönetim > vaka > Fikirler > "Kâğıttan fikir ekle". Fikir sitede herkesinki gibi;
  görünen ad isteğe bağlı, iletişim yalnız yönetimde (`paper_ideas`). Form kaydedince açık kalır, kaynak (broşür)
  korunur, "Bu oturumda N kâğıt girildi". Ne kadar çalıştı'da "Kâğıttan fikir" sütunu. KVKK metni bunu söylüyor.
- **Sonuç** (`UD.mountSonuc`): vaka değerlendirmeye geçince vaka sayfasında ve vaka 01'de form yerine "Değerlendirmede"
  ve en çok talep görenler; kazanan seçilince kazanan fikir, sahibi, talebi ve sıralama.
- **Kazanç payı:** kullanım koşulları §6'ya taslak maddeler (kazananın seçimi, fikir sahibi kim, %40/%10'un neyin
  üzerinden, süre, ödül, ödeme ve vergi, haklar, ulaşılamazsa); sarı alanlar avukata.
- **E-postalar** (`25-bildirim.sql`, `functions/bildirim`): başvuru onayı ve yöneticiye haber, İncelendi/Ret,
  "vakanız yayında", kazanan. Resend doğrulanınca çalışır.

## Analiz (24 Kasım 2026)

- **Kayıt** (`26-olcum.sql`, `site_events`): sayfa açılışı, tıklama ve olay; her satır `ud_cihaz` kimliği ve zamanla.
  Tıklamada "bölüm" en yakın `id`'li ata (form, case, r2…) ya da üst menü / menü / alt bilgi / pencere; "tıklanan" bir
  bağlantının sayfası ya da sitesi, düğmenin metin anahtarı (`data-t`) ya da ilk kelimeleri. `data-olcum-yok` taşıyan
  bir alan hiç sayılmaz. Yönetim, botlar ve localhost sayılmaz; saatte en çok 600 satır; 180 gün saklama.
- **Yönetim > Analiz** (`yonetim/analiz/`): dönem 7/30/90 gün; dört sayı, günlük ziyaretçi çubukları, ziyaretten fikre
  huni (geldi → iki sayfa → tıkladı → fikir yazdı → alırdım), bölümler ve en çok tıklananlar, sayfalar / siteler /
  olaylar, ziyaretçi listesi ve her ziyaretçinin "Yolculuk"u. Fikir ve alırdım `device_marks`'tan gelir.
- Ziyaretçi bir tarayıcıdır, kişi değil; ad, e-posta, IP tutulmaz. KVKK metni bunu ve tıklama kaydını söylüyor.

## Arama sonucu: logo, site adı, dil (24 Kasım 2026)

- **Logo:** favicon artık kökte gerçek dosyalar (`favicon.ico` 16/32/48, `favicon.svg`, `apple-touch-icon.png`,
  `assets/ikon/`, `site.webmanifest`); Google gömülü `data:` ikonunu okumuyordu, sonuçta boş küre çıkıyordu. Ikonlar
  `tools/ikon.mjs` ile "it" işaretinden çizilir. Her sayfa aynı dört etiketi taşır.
- **Site adı:** ana sayfada WebSite + Organization JSON-LD (ad "Undustit", logo `assets/ikon/logo-512.png`).
- **Dil:** `netlify/edge-functions/dil.js` `?dil=en` sayfasının başını sunucuda İngilizce yazar (lang, canonical ve og:url
  `?dil=en`, og:locale, başlık ve açıklamalar `en.js`'ten). Önceden İngilizce sayfanın ham HTML'i canonical olarak Türkçe
  adresi gösteriyordu; Google ikisini birleştirip Türkçe arayana İngilizce metni gösterebiliyordu. `sitemap.xml` her
  sayfanın iki dilini hreflang ile söyler.
- Sitelinks (sonucun altındaki alt bağlantılar) Google'ın kararıdır; açık site adı, düzenli menü ve site haritası
  yalnız olasılığı artırır.

## E-posta tercihleri ve yorum bildirimi (24 Kasım 2026)

- `27-eposta-tercih.sql`: `email_prefs` (yorum, kazanan açık; duyuru kapalı başlar; `token` veritabanının), `unsubscribe()`,
  yorum tetikleyicisi (fikir başına 6 saatte bir, `comment_notices`) → `bildirim` fonksiyonunda `yorum` olayı.
- "Benim" > E-posta bildirimleri: üç kutu, "Kaydet" ve altında durum (kaydedildi / kaydedilmemiş değişiklik).
- `/abonelik/?t=&tur=`: açılınca hiçbir şey olmaz (e-posta tarayıcıları bağlantıyı kendisi açar), düğmeyle biter; adres
  temizlenir. Parametre `k` değil `tur`: `k` izlenen bağlantıların (QR) adı ve temel.js onu adresten siler.
