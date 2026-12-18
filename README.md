# Zenit · A Window Above Earth

<p align="center">
  <img src="public/assets/branding/zenit-earth.png" alt="Zenit Earth icon" width="128">
</p>

<p align="center">
  <strong>Windows için sinematik bir Dünya yörüngesi deneyimi.</strong><br>
  Dünya’yı izleyin. Işığın kıtalar üzerinde ilerleyişini hissedin.
</p>

<p align="center">
  <img src="docs/zenit-orbit.jpg" alt="Zenit Yörünge sahnesi" width="49%">
  <img src="docs/zenit-aurora.jpg" alt="Zenit Aurora sahnesi" width="49%">
</p>

Zenit, Windows 11 için çevrimdışı çalışan bir yörünge gözlem deneyimidir. Dünya’nın gündüz yüzeyi, gece şehir ışıkları, hareketli bulutlar ve atmosfer, yerel dokularla gerçek zamanlı çizilir. İstasyonun iç ambiyansı Web Audio ile üretilir.

## Özellikler

- Three.js ve GLSL ile katmanlı Dünya render sistemi
- Gündüz, gece şehir ışıkları, bulutlar, atmosferik scattering ve aurora
- Yörünge, Gün Doğumu, Gece Geçişi, Aurora, Odak ve Uyku sahneleri
- Kamera paralaksı, yakınlaştırma, hareket yoğunluğu ve zaman hızı
- Web Audio ile prosedürel istasyon ambiyansı
- Türkçe ve İngilizce arayüz
- Tam ekran, sistem tepsisi, pencere konumu ve boyutu kaydı
- Yerel ayarlar, grafik kalitesi profilleri, FPS sınırı ve uyku zamanlayıcısı
- Dünya temalı Windows uygulama ikonu ve masaüstü kısayolu

## Çalıştırma

[Zenit.exe](release/Zenit.exe) dosyasını açın veya bu bilgisayardaki **Zenit** masaüstü kısayolunu kullanın. Kurulum gerekmez. Uygulama, Windows 11 ile gelen Microsoft Edge WebView2 Runtime ve WebGL 2 desteğini kullanır.

- **Sahne** üzerinden Yörünge, Gün Doğumu, Gece Geçişi, Aurora, Odak ve Uyku deneyimlerini seçin.
- **Zaman**, **Hareket**, **Ses** ve **Atmosfer** panelleriyle gözlemi ayarlayın. İlk açılışta ses kapalıdır. Sağ üstteki ses düğmesi istasyon ambiyansını başlatır.
- Pencere alanında fareyi kaydırarak bakış açısını az miktarda değiştirin. Tekerlek ile yakınlaşın.
- **F11** tam ekranı değiştirir. **Esc** gizlenen arayüzü gösterir veya açık paneli kapatır.
- **Uyku** sahnesinde 15, 30, 60 dakika veya 1–720 dakika arası özel süre seçilebilir. Süre dolduğunda ses azalır, hareket durur ve sahne kararır.
- Kapatma düğmesi pencereyi sistem tepsisine gizler. Tepsi simgesine tıklayarak görünürlüğü değiştirin. Tamamen kapatmak için tepsi menüsünden veya Ayarlar’dan **Zenit’ten çık** seçeneğini kullanın.

## Geliştirme

Gereksinimler Node.js, npm, Rust MSVC araç zinciri, Windows SDK, Visual Studio C++ Build Tools ve WebView2 Runtime’dır.

```powershell
npm ci
npm run desktop
```

`npm run dev` Vite ile tarayıcıda arayüzü ve sahneyi çalıştırır. Windows pencere kontrolleri masaüstü çalıştırmasında görünür.

```powershell
npm run check
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
npm run release
```

Üretim çıktısı `src-tauri/target/release/zenit.exe` altındadır. Kullanıma hazır kopya `release/Zenit.exe` içinde bulunur.

## Ekran görüntüleri

<p align="center">
  <img src="docs/zenit-sunrise.jpg" alt="Zenit Gün Doğumu sahnesi" width="80%">
</p>

Dokular Solar System Scope tarafından CC BY 4.0 lisansıyla sağlanır. Ayrıntılar için [ASSET_LICENSES.md](ASSET_LICENSES.md) dosyasına bakın.

## Teknik belgeler

- [Mimari](docs/ARCHITECTURE.md)
- [Teslim ve doğrulama raporu](docs/FINAL_REPORT.md)
- [Varlık lisansları](ASSET_LICENSES.md)

## Windows ekran görüntüleri

[Yörünge](docs/zenit-orbit.jpg) · [Aurora](docs/zenit-aurora.jpg) · [Gün doğumu](docs/zenit-sunrise.jpg)
