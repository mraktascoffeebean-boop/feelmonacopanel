# Feel Monaco Yönetici Paneli

Feel Monaco™ için hazırlanmış statik parfüm operasyon paneli.

## Özellikler

- Yönetici paneli görünümü
- Ürün yönetimi
- Stok ekleme ve çıkarma
- Sipariş ve müşteri takibi
- Maliyet kalemleri ve toplam maliyet hesabı
- Aylık özetler
- Dışa aktarma ve içe aktarma
- Supabase ile mobil/bilgisayar senkronizasyonu
- Mobil uyumlu arayüz

## Açma

Projeyi çalıştırmak için `index.html` dosyasını tarayıcıda açabilirsiniz.

## GitHub Pages

GitHub'da yeni bir repo oluşturduktan sonra bu klasördeki dosyaları repoya yükleyin. Ardından:

1. Repository ayarlarına girin.
2. `Pages` bölümünü açın.
3. Source olarak `main` branch ve `/root` seçin.
4. Kaydedin.

Uygulama GitHub Pages linkinden statik site olarak açılır.

## Supabase Senkronizasyon

Uygulama şu Supabase projesine bağlanacak şekilde ayarlandı:

```txt
https://ummjeqgspadyzpzcgtmq.supabase.co
```

Senkronizasyonun çalışması için Supabase panelinde bir kez SQL çalıştırmanız gerekir:

1. Supabase projenizi açın.
2. Sol menüden `SQL Editor` bölümüne girin.
3. `supabase-schema.sql` dosyasındaki kodu yapıştırın.
4. `Run` butonuna basın.

Sonra siteyi mobilde ve bilgisayarda açtığınızda ürün, stok, sipariş ve müşteri verileri ortak görünür.

Eski demo veriler görünürse `supabase-reset-empty.sql` dosyasındaki kodu SQL Editor'de çalıştırın veya uygulamadaki `Tüm Verileri Sıfırla` butonuna basın.

Not: Bu kurulum hızlı senkronizasyon içindir. Uygulamayı sadece sizin kullanmanız gerekiyorsa sonraki adımda giriş ekranı ve kullanıcı bazlı güvenlik eklenmelidir.

## Dosyalar

- `index.html`: Uygulama iskeleti
- `styles.css`: Tema, masaüstü ve mobil tasarım
- `app.js`: Ürün, stok, sipariş ve panel işlevleri
- `assets/feel-monaco-logo.png`: Marka logosu
- `supabase-schema.sql`: Bulut senkronizasyon tablo kurulumu
- `supabase-reset-empty.sql`: Buluttaki tüm kayıtları boş başlangıca alma
