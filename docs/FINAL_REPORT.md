# Zenit 1.0.0 teslim raporu

## Windows sürümü

- Kullanıma hazır dosya `C:\Users\Erdem\Documents\Zenit\release\Zenit.exe` yolundadır.
- Derleme çıktısı `src-tauri/target/release/zenit.exe` yolundadır.
- Windows x64 sürümü Tauri 2 ve Edge WebView2 Runtime kullanır.
- Masaüstündeki **Zenit** kısayolu güncel EXE’yi açar ve Dünya ikonunu kullanır.
- Teslim dosyasının SHA-256 değeri `706EB416E5E787B0B4D83A2BA844553242ACC6056D05DB77394546B7E0D3B6C7` olarak doğrulandı.
- Dünya dokuları, yazı tipleri ve arayüz EXE içine paketlendi. Ses sahnede sentezlenir.

## Tamamlananlar

- Solar System Scope dokularıyla çalışan Three.js ve GLSL Dünya motoru. Dört kalite seviyesi, Ultra’da 8K haritalar, bağımsız bulut hareketi, gece şehir ışıkları ve Güneş yönüne bağlı terminatör.
- Işın boyunca örneklenen atmosfer, kontrollü ufuk parlaması, ayarlanabilir aurora, yıldız alanı, ton eşleme, kenar yumuşatma ve ince gren.
- Katmanlı gözlem penceresi, kamera paralaksı ve yakınlaştırma. Yörünge, Gün Doğumu, Gece Geçişi, Aurora, Odak ve Uyku sahneleri.
- Sentezlenmiş fan, mekanik uğultu ve sinematik ped. Ayrı ses düzeyleri, sessiz başlangıç ve yumuşak geçişler.
- Türkçe ve İngilizce arayüz, yerel ayarlar, 15/30/60 dakika ve özel uyku zamanlayıcısı.
- Özgün Zenit ikonu, tam ekran, pencere boyutu ve konumu kaydı, sistem tepsisi, üstte tutma ve isteğe bağlı Windows başlangıcı.

## Doğrulama

- TypeScript kontrolü, Rust biçim kontrolü, Tauri üretim derlemesi ve sekiz JPEG dosyasının tam kod çözümü başarılı oldu.
- Windows’ta release uygulaması açıldı. Dünya yüzeyi, bulutlar, atmosfer geçişleri, şehir ışıkları ve Aurora gözlemlendi.
- Yerel pencerede tam ekrana giriş ve çıkış, Odak modunda arayüzün gizlenmesi ve Esc ile geri gelmesi, ses düğmesinin durum değişimi, uyku geri sayımının başlaması ve Ayarlar’dan çıkış doğrulandı.
- Kapatma düğmesinden sonra pencerenin kaybolduğu ve sürecin çalışmaya devam ettiği doğrulandı. Tauri’nin pencere durumu dosyasında boyut ve konum kaydı görüldü.
- Ayrı bir yerel üretim önizlemesinde dil, grafik kalitesi ve kare sınırı tercihlerinin yeniden yükleme sonrasında korunduğu doğrulandı. Geçersiz ayarların geri dönüşü ve bir dakikalık özel uyku zamanlayıcısının bitişi tarayıcı saati ilerletilerek denendi.

## Tasarım kararları ve doğrulama sınırları

- Yörünge, Güneş ve aurora hareketleri görsel amaçlı modellenmiştir. Doku ve ses kaynakları yereldir.
- Parlama shader içinde, atmosfer ve ufukla sınırlı olarak hesaplanır. Ayrı bir tam ekran bloom geçişi eklenmedi.
- Grafik profilleri çözünürlüğü, geometriyi, yıldız yoğunluğunu ve atmosfer örnek sayısını ayarlar. Gizli ve küçültülmüş pencerede çizim durur. Farklı GPU’larda kare hızı ve güç tüketimi ölçülmedi.
- Sistem tepsisi menüsünden geri açma ve sesi değiştirme, Windows oturumu açılışında otomatik başlatma ve fiziksel hoparlör çıkışı bu doğrulamada uçtan uca ölçülmedi. Otomatik başlatma varsayılan olarak kapalıdır.

## Windows ekran görüntüleri

- [Yörünge](zenit-orbit.jpg)
- [Aurora](zenit-aurora.jpg)
- [Gün doğumu](zenit-sunrise.jpg)
