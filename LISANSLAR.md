# HAMLE — Kullanılan hazır içerik ve lisansları

Oyundaki bütün 3D modeller ve dokular **CC0 1.0 (Kamu Malı)** lisanslıdır. CC0 dışında lisanslı hiçbir model, doku ya da ses kullanılmadı. Sesler tamamen kodla (WebAudio) üretilir; dış ses dosyası yoktur.

## 3D modeller ve animasyonlar

| Kullanıldığı yer | Kaynak | Yazar | Lisans |
|---|---|---|---|
| Bütün askerlerin gövdeleri (HAMLE 5): Bizans piyade/süvari/İmparator — `Knight`; Selçuklu ve Memlük atlı okçuları, gulamlar, komutanlar — `Rogue` / `Rogue_Hooded`; Moğol süvari ve piyadesi — `Barbarian`. Tombul oranlar, yeniden boyandı | KayKit Adventurers Character Pack 1.0 (github.com/KayKit-Game-Assets) | Kay Lousberg (kaylousberg.com) | CC0 1.0 |
| Bizans miğferi (`Knight_Helmet`, altın-kırmızıya boyandı), kalkanlar (`Rectangle_Shield`, `Badge_Shield`, `Round_Shield`, `Barbarian_Round_Shield`, yeniden boyandı), İmparator pelerini | KayKit Adventurers Character Pack 1.0 | Kay Lousberg | CC0 1.0 |
| Yürüme, koşma, kılıç vurma, ok atma, vurulma, ölüm, sevinme animasyonları | KayKit Adventurers Character Pack 1.0 (aynı iskelet) | Kay Lousberg | CC0 1.0 |
| Atlar (`Horse`, `Horse_White`) ve at animasyonları; HAMLE 5'te kısa bacak, büyük gövde ve büyük kafa olacak şekilde yeniden biçimlendirildi | Ultimate Animated Animals | Quaternius (quaternius.com) | CC0 1.0 |

Sivri sarık-miğferler, kürk börkler, sorguçlar, yaylar, sadaklar, mızraklar, sancaklar ve at çulları `araclar/pisir.mjs` ve `araclar/kaykit.mjs` içinde kodla üretilmiş yumuşak geometrilerdir (bu projeye ait). Modeller aynı araçla yeniden boyandı, tek bir iskelete bağlandı ve animasyon dokusuna (VAT) pişirildi. (HAMLE 4.1 ve öncesinde gövdeler Quaternius Ultimate Animated Character Pack'tendi, o da CC0 1.0.)

Lisans metni: https://creativecommons.org/publicdomain/zero/1.0/

## Zemin dokuları (Poly Haven, polyhaven.com)

| Dosya | Doku | Yazar | Lisans |
|---|---|---|---|
| `assets/t/withered_grass.jpg` | Withered Grass | Charlotte Baglioni | CC0 1.0 |
| `assets/t/sparse_grass.jpg` | Sparse Grass | Amal Kumar | CC0 1.0 |
| `assets/t/dry_ground_01.jpg` | Dry Ground 01 | Rob Tuytel | CC0 1.0 |
| `assets/t/rocky_terrain_02.jpg` | Rocky Terrain 02 | Amal Kumar | CC0 1.0 |

Dokular 512 piksele küçültüldü.

## Ara videolar ve ışık haritaları

`assets/v/*.mp4` (fragman, Malazgirt ve Ayn Calut açılışları) ile `assets/t/isik_*.jpg` (araziye pişirilmiş gölge ve ortam ışığı örtmesi), oyunun kendi modelleri, dokuları ve kaydedilmiş sahneleriyle bu projede Blender Cycles ile üretildi (`araclar/sinema/`). Blender GPL lisanslıdır; Blender ile üretilen görüntüler ve videolar GPL kapsamında değildir, projenin kendi eseridir.

## Yazılım

| Kütüphane | Lisans |
|---|---|
| three.js (`vendor/three.min.js`) | MIT |
| meshoptimizer (yalnız geliştirmede, model sadeleştirme) | MIT |
| Playwright (yalnız testlerde) | Apache 2.0 |
| Blender 4.5 LTS (yalnız geliştirmede, video işleme ve ışık pişirme) | GPL 2.0+ |
| FFmpeg / x264 (yalnız geliştirmede, video kodlama) | GPL |
