# Pusula · Kişisel hedef ve planlama

[Canlı uygulama](https://pusula-planner.vercel.app) · [GitHub deposu](https://github.com/EmirrAydogdu/pusula-planner)

Türkçe arayüzlü; hedef, alt hedef, görev, kategori ve takvimi tek yerde birleştiren Next.js uygulaması. Veriler Supabase PostgreSQL’de, oturumlar Supabase Authentication’da tutulur. Uygulamanın kalıcı örnek verisi veya localStorage tabanlı veri deposu yoktur.

## Yerelde çalıştırma

Node.js **22 veya üzeri** ve npm gerekir.

```powershell
npm ci
Copy-Item .env.example .env.local
```

Önce aşağıdaki Supabase kurulumunu tamamlayıp `.env.local` dosyasını doldurun. Ardından:

```powershell
npm run dev
```

Adres: [http://127.0.0.1:3000](http://127.0.0.1:3000). Supabase bilgileri olmadan uygulama kurulum ekranını gösterir. Ortam değişkenlerini değiştirdiğinizde sunucuyu yeniden başlatın.

## Supabase kurulumu

1. [Supabase Dashboard](https://supabase.com/dashboard) üzerinde bir proje oluşturun. Veritabanı parolanızı güvenli bir yerde saklayın; uygulamanın bu parolaya ihtiyacı yoktur.
2. **SQL Editor → New query** üzerinden `supabase/migrations/202701010001_planner.sql` dosyasının tamamını bir kez çalıştırın. Bu dosya boş bir uygulama şeması içindir; aynı migration’ı tekrar çalıştırmayın. Supabase CLI kullanıyorsanız projeyi bağlayıp `supabase db push` kullanabilirsiniz.
3. Projenin **Connect / API Keys** alanından proje URL’si ile **publishable key** değerini alın. `.env.local` dosyasına ekleyin:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://PROJE_KIMLIGI.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   Publishable key tarayıcıda kullanılmak üzere tasarlanır. `service_role`, `sb_secret_...`, veritabanı parolası veya başka bir gizli anahtarı `NEXT_PUBLIC_` değişkenlerine yazmayın. Erişim kontrolü RLS politikalarındadır.

4. **Authentication → Sign In / Providers** altında e-posta girişini ve kayıt olmayı etkinleştirin. E-posta doğrulamasını açık bırakın. Supabase’in varsayılan e-posta servisi yalnızca organizasyonun ekip üyelerine ait adreslere gönderim yapar; ilk kişisel hesabınızı Supabase’e kayıt olduğunuz e-posta ile açın. Başka e-posta adreslerine gönderim ve üretim kullanımı için kendi SMTP sağlayıcınızı tanımlayın. [Resmi SMTP sınırlamaları](https://supabase.com/docs/guides/auth/auth-smtp).
5. **Authentication → URL Configuration** altında Site URL’yi yerelde `http://127.0.0.1:3000`, Redirect URLs listesini ise `http://127.0.0.1:3000/auth/confirm` olarak ayarlayın. `localhost` kullanırsanız tüm adreslerde aynı alan adını kullanın.
6. Özel SMTP olmadan varsayılan e-posta şablonlarını kullanabilirsiniz. Uygulama, bu bağlantılardaki PKCE `code` değerini de karşılar. **Kayıt veya şifre sıfırlamayı başlattığınız tarayıcıda** e-posta bağlantısını açın; farklı tarayıcıdaki bağlantı e-postayı doğrulasa da oturum açma işlemi başarısız olabilir. Bu durumda doğrulamadan sonra uygulamada e-posta ve şifrenizle giriş yapın.

   Özel SMTP kurulduğunda **Authentication → Emails** altından şablonlar düzenlenebilir. Farklı tarayıcılarda da tamamlanabilen sunucu doğrulaması için hesap doğrulama bağlantısını şu biçimde ayarlayabilirsiniz:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup"
     >Hesabımı doğrula</a
   >
   ```

   Şifre sıfırlama şablonu için:

   ```html
   <a
     href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery"
     >Şifremi yenile</a
   >
   ```

   Şifre yenileme bağlantısı kullanıcıyı **Ayarlar → Şifreyi değiştir** alanına götürür. Bağlantılar tek kullanımlıktır. [PKCE ve e-posta bağlantıları](https://supabase.com/docs/guides/auth/passwords).

7. Uygulamadan hesap oluşturun, e-postayı doğrulayın ve giriş yapın. Profil otomatik oluşur. İlk olarak kategori, ardından hedef ve görev ekleyin. Hazır kategoriler otomatik oluşturulmaz.

## Kullanım

- **Genel Bakış:** Veritabanından gelen kayıtlarla hedef ve görev sayıları, gecikmeler, bugünün görevleri, sonraki 7 günün planları ve kategori ilerlemeleri. Yıl bilgileri profil saat dilimine göre hesaplanır.
- **Hedefler:** Tamamlanma, sayısal veya alt görev / hedef bazlı ilerleme. Kart başlığı ayrıntıları açar; üç nokta düzenleme formunu açar. Alt hedefler hedef ayrıntısından eklenir.
- **Görevler:** Bağımsız veya bir hedefe bağlı görevler. Başlığa tıklayarak ayrıntı ve alt görevler; ayrıntı ekranından düzenleme; kutucukla tamamlama; arama ve kategori, durum, öncelik, gün filtreleri. Bitiş tarihi varsa gecikme bu tarihe, yoksa başlangıca göre hesaplanır.
- **Alt görevler:** Hedef veya görev ayrıntısında + ile oluşturulur. Tutamaktan sürüklenerek ya da yukarı/aşağı oklarıyla sıralanır. Sıralama tek PostgreSQL işlemi ile kaydedilir.
- **Takvim:** Ay, hafta, gün ve ajanda. Boş alana tıklayın veya bir aralık seçin. Görevleri sürükleyin veya kenarlarından süreyi değiştirin. Kayıt tıklaması düzenleme formunu açar. Hedefler `◎` ve kesik kenarlıkla ayrılır; hedef tarihleri formdan düzenlenir. Tarihsiz görevler altta listelenir. Mobilde sürükleme için kısa süre basılı tutun.
- **Kategoriler:** Renk, ikon, açıklama, arşivleme ve silme. Arşiv kategorileri yeni kayıtlarda seçilmez; mevcut kayıtlarda ve filtrelerde kalır.
- **Ayarlar:** Ad, IANA saat dilimi, haftanın başlangıcı ve şifre. Tema tercihi tarayıcıda saklanır; profil tercihleri veritabanında saklanır.

Yeni cihazda aynı hesapla giriş yaptığınızda kayıtlar veritabanından yüklenir. Sekmeye geri dönüldüğünde ve her kayıttan sonra veriler yeniden alınır. Gerçek zamanlı WebSocket aboneliği gerekmez; sekme açık ve odaktayken başka bir cihazdaki değişiklikleri görmek için sekmeden ayrılıp geri dönün veya sayfayı yeniden yükleyin.

### İlerleme kuralları

- Tamamlanma türü: durum `Tamamlandı` ise %100, aksi halde %0.
- Sayısal tür: `(mevcut - başlangıç) / (hedef - başlangıç)`; %0–100 arasında sınırlanır. Artan hedefler desteklenir; örneğin kilo azaltmak için “verilen kilo” gibi artan bir birim kullanın.
- Ara görevlerin sayısal değerleri kilometre taşıdır. Örneğin 20.000 → 50.000 → 100.000 değerleri **toplanmaz**. Kullanıcı hedefin mevcut toplamını düzenleme formunda günceller.
- Alt görev / hedef türü: doğrudan bağlı ana görevlerin tamamlanma oranı ile doğrudan alt hedeflerin ilerlemesinin eşit ağırlıklı ortalaması alınır. İptal edilenler dışarıda kalır. İç içe görevler tekrar sayılmaz; üst görevin durumunu ayrıca tamamlayın.
- Hedefi açıkça `Tamamlandı` yapmak ilerlemeyi %100’e, `İptal edildi` yapmak %0’a getirir. Hesaplanan %100 değeri durum alanını otomatik değiştirmez.
- Kategori ilerlemesi, o kategorideki iptal edilmemiş ana hedeflerin ortalamasıdır. Alt hedefler iki kez sayılmaz.

### Tarih ve silme kuralları

- Saatli görevler PostgreSQL `timestamptz` olarak saklanır, seçilen IANA saat diliminde görüntülenir. Saat dilimi dönüşümü yaz/kış saati kurallarını kullanır.
- Tüm gün görevlerinde tarih, UTC gece yarısı olarak kodlanır ve daima takvim tarihi olarak okunur. Böylece profil saat dilimini değiştirmek bu görevleri başka güne taşımaz. Tüm gün bitiş tarihi dahildir; takvimin hariç bitiş kuralına görünüm katmanında dönüştürülür.
- Hedef tarihleri PostgreSQL `date` tipindedir. Tarihsiz görevler desteklenir. Başlangıç ve bitişin ikisi de varsa bitiş başlangıçtan önce olamaz.
- Kategori silmek kayıtları silmez; kategori alanlarını boşaltır.
- Hedef silmek tüm alt hedeflerini ve onlara bağlı görevleri de siler. Görev silmek alt görevlerini de siler. Öncesinde açık bir onay gösterilir.
- Alt görevin hedefi üst görevinkiyle aynı olmak zorundadır. Alt görevleri olan bir görevin hedefini değiştirmek için önce çocukları başka bir üst göreve taşıyın.

## Veritabanı ve erişim

`profiles`, `categories`, `goals`, `tasks` tablolarının tamamında RLS etkindir. Kullanıcı kimliği `auth.uid()` ile denetlenir. İlişkiler `(userId, id)` birleşik dış anahtarlarıyla tanımlıdır; başka kullanıcının kategorisine, hedefine veya görevine bağlantı kurulamaz. Hiyerarşi döngüleri trigger ile engellenir. Profil oluşturma trigger’ı dışında veritabanı fonksiyonları çağıranın yetkileriyle çalışır. İstemciye tablo bazında yalnızca gerekli erişimler verilir; profil silmeye izin verilmez. Bu sürümde hesap silme arayüzü yoktur.

Ortam dosyaları `.gitignore` kapsamındadır. Uygulama service role anahtarı kullanmaz. Sayfalardaki kullanıcı kontrolleri arayüz yönlendirmesi içindir; veri yetkisini veritabanındaki RLS ve dış anahtarlar belirler.

Resmi başvurular: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Next.js ile Supabase oturumları](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs).

## Kontroller

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test`, ilerleme/tarih doğrulamaları ve PGlite üzerinde gerçek PostgreSQL migration, RLS, kullanıcılar arası ilişki, hiyerarşi ve sıralama testlerini çalıştırır. Bunlar canlı Supabase bağlantısının yerini almaz.

```powershell
npm run test:e2e
```

Tarayıcı testleri ayrı `3127` portunda test sunucusu açar ve yerel Microsoft Edge’i **headless** çalıştırır. Edge yoksa Playwright Chromium kurup `playwright.config.ts` içindeki `channel` seçeneğini kaldırın. Masaüstü ve mobil boyutlarında oluşturma/düzenleme/silme, onayı iptal etme, takvim görünümleri ve başarısız kayıt akışlarını kontrol eder. Bu testlerde Supabase HTTP yanıtları izole test verileriyle taklit edilir; uygulamanın üretim kodunda sahte veri yoktur. Gerçek hesap açma, e-posta gönderimi ve farklı cihazlarda eşitleme için kendi Supabase projenizle ayrıca kontrol yapın.

## GitHub ve Vercel

GitHub Actions yapılandırması `.github/workflows/check.yml` dosyasındadır; push ve pull request işlemlerinde kontrolleri çalıştırır. CI ortamında Playwright Chromium kullanılır.

1. Projeyi kendi GitHub deponuza ekleyin. `.env.local`, `node_modules` veya `.next` dosyalarını commit etmeyin. `package-lock.json` dosyasını commit edin.
2. Vercel’de **Add New Project → Import Git Repository** yolunu izleyin. Framework **Next.js**, root directory bu klasör, build komutu `npm run build`, install komutu `npm ci`.
3. Vercel Environment Variables bölümünde `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` değerlerini ekleyin. Ortam değişikliği sonrasında yeniden deploy edin.
4. Supabase Site URL’yi gerçek HTTPS alan adınıza değiştirin. Redirect URLs listesine `https://ALAN_ADINIZ/auth/confirm` ekleyin. Yerel geliştirme adresini kullanacaksanız listede koruyun. Preview deployment kullanıyorsanız ilgili preview adresini de ekleyin.
5. Veritabanı migration’ı Vercel build sırasında otomatik çalışmaz; önce Supabase’de uygulayın. Deploy sonrası kayıt olma, e-posta doğrulama, şifre sıfırlama ve CRUD akışlarını kontrol edin.

## Yapı

```text
src/app/(planner)/       Genel bakış ve uygulama sayfaları
src/app/login/           Kayıt, giriş, şifre sıfırlama
src/app/auth/confirm/    Doğrulama ve PKCE callback
src/components/ui/      shadcn/ui bileşenleri (Radix + Tailwind)
src/components/         Ortak formlar, listeler, veri sağlayıcısı, takvim
src/lib/                Tipler, Zod doğrulama, ilerleme ve tarih hesapları
supabase/migrations/    Tablolar, RLS, trigger ve sıralama fonksiyonu
tests/                  Hesaplama, veritabanı ve tarayıcı testleri
```

shadcn/ui bileşenleri kaynak kod olarak projededir; `components.json` yeni bileşenler için CLI yapılandırmasını içerir. Takvim FullCalendar, ikonlar Lucide, bildirimler Sonner, tema next-themes kullanır. Ek bir API sunucusu, ORM veya ayrı global durum kütüphanesi gerekmez.
