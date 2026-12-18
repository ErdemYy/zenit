# Zenit mimarisi

| Bileşen | Sorumluluk |
| --- | --- |
| `src/App.tsx` | Gözlem arayüzü, deneyim modları, zamanlayıcı ve pencere davranışı |
| `src/settings.ts` | Varsayılanlar, hazır sahne ayarları ve depolanan değerlerin doğrulanması |
| `src/copy.ts` | Türkçe ve İngilizce arayüz metinleri |
| `src/engine/earth.ts` | Three.js sahnesi, doku yönetimi, zaman, ışık, kamera ve kalite profilleri |
| `src/engine/shaders.ts` | GLSL yüzey aydınlatması, bulutlar, atmosfer ve yıldızlar |
| `src/engine/audio.ts` | Web Audio ses sentezi, katman seviyeleri ve çapraz geçişler |
| `src-tauri/src/main.rs` | Yerel pencere, sistem tepsisi, otomatik başlatma ve pencere durumu |

## Görüntü

Dünya materyali gündüz, gece, bulut, yüzey normali ve okyanus parlaklık maskelerini örnekler. Güneş yönü terminatörü, gece ışığı görünürlüğünü ve okyanus yansımasını birlikte belirler. Bulut boylamı yüzeyden bağımsız ilerler. Atmosfer kabuğu bakış ışını boyunca yoğunluk örnekleri alır. Düşük açılı ışığa sıcak saçılım, kutuplara ayarlanabilir aurora ekler. Yıldızlar sabit tohumlu bir nokta alanıyla çizilir. Metal gözlem penceresi ve cam yansımaları CSS katmanlarıdır.

Kalite profilleri piksel oranını, geometriyi, yıldız sayısını ve atmosfer örnek sayısını değiştirir. Ultra, destekleyen GPU’larda ana haritaları 8192 × 4096 çözünürlükte kullanır. Canlı sahne 30, 60 veya sınırsız kare hızında çizilebilir. Gizli ve küçültülmüş pencerede yeni kare çizimi askıya alınır. Motor ve doku değişimleri kullanılmayan GPU kaynaklarını serbest bırakır.

## Ses ve kalıcılık

Yerel ses motoru filtrelenmiş fan gürültüsü, düşük frekanslı mekanik rezonans ve yavaş modüle edilen ped sentezler. Katman seviyeleri ve filtre frekansı zaman sabitleriyle geçiş yapar. İlk açılışta ses kapalıdır ve oynatma kullanıcı etkileşimiyle başlar.

Tercihler WebView2’nin yerel depolamasında tutulur. Alan bazında doğrulama geçersiz değerleri güvenli varsayılanlara çeker. Pencere boyutu, konumu ve büyütülmüş durum Tauri Window State tarafından yazılır. Windows başlangıç kaydını Autostart eklentisi yönetir.
