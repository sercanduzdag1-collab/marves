# KEHANET

Resmi olmayan, hayran yapımı bir Avengers: Doomsday tahmin ve bilgi oyunu. Türkçe ve İngilizce.

- **Tahmin modu:** Film hakkında 12 soru. Film çıkınca doğru cevaplar panelden girilir, sonuçlar açıklanır, sıralama yayınlanır.
- **Sonsuz mod:** 125 bilgi sorusu. Soru başına 15 saniye, tek hatada biter, her oyunda bir kez 50:50 hakkı var.
- **Gizlilik:** Oyuncudan yalnızca takma ad alınır. E-posta, hesap, IP adresi ya da çerez saklanmaz.
- **Hileye karşı:** Oyunu veritabanı yönetir. Cevaplar, süre ve puanlar sunucuda tutulur; tarayıcıya gönderilmez.

## Kurulum

1. **Supabase:** yeni bir proje aç. **SQL Editor**'de sırayla şu dosyaları çalıştır:
   - `supabase/migrations/0001_schema.sql`
   - `supabase/migrations/0002_seed.sql`
   - `supabase/migrations/0003_features.sql` (günlük meydan okuma, görseller, istatistik, takma ad filtresi, iki adımlı doğrulama)
   - `supabase/migrations/0004_question_images.sql` (sorulara fotoğraf)
   - `supabase/migrations/0005_question_quality.sql` (kategoriler, açıklamalar, gözden geçirilmiş ve yeni sorular)
   - `supabase/migrations/0006_game_feel.sql` (kombo, cevap sonrası açıklama, profil)
2. **Yönetici hesabı:**
   - **Authentication → Users → Add user** ile kendine bir e-posta ve güçlü bir şifre oluştur.
   - SQL Editor'de şunu çalıştır:
     ```sql
     insert into private.admins select id from auth.users where email = 'SENIN-EPOSTAN';
     ```
   - **Authentication → Sign In / Providers** sayfasında "Allow new users to sign up" seçeneğini kapat.
3. **Vercel:** bu depoyu "Import" ile ekle. Ortam değişkenleri:
   - `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase → Project Settings → API sayfasından al.
   - `NEXT_PUBLIC_SITE_URL`: sitenin adresi, örneğin `https://kehanet.vercel.app`.
4. Panel adresi `/admin`.

## Soruları değiştirmek

- **Tahmin soruları:** panelden düzenlenir.
- **Bilgi soruları:**
  1. `content/trivia.mjs` dosyasını düzenle.
  2. `npm run seed` komutunu çalıştır.
  3. Yeni soruları eklemek için oluşan SQL'i çalıştırmadan önce SQL Editor'de `truncate private.trivia cascade;` çalıştır.

## Panel ve iki adımlı doğrulama

Panel, şifreden sonra bir doğrulama uygulaması kodu da ister (Google Authenticator, Microsoft Authenticator gibi). İlk girişte bir karekod gösterilir; okutup 6 haneli kodu girmen yeterli.

Telefonunu kaybedersen SQL Editor'de şunu çalıştır, sonra panele girip yeniden kur:

```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'SENIN-EPOSTAN');
```

## Görseller

Panelde **Görseller** sekmesinden yüklenir: ana sayfa karesi, günlük, tahmin ve sonsuz mod kartları. Yüklenen görsel tarayıcıda küçültülüp WebP'ye çevrilir ve Supabase'in herkese açık `site` deposunda saklanır. Yalnızca kullanma hakkın olan görselleri yükle.
