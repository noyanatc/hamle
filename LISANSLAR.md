# HAMLE — Kullanılan hazır içerik ve lisansları

Oyundaki bütün 3D modeller ve dokular **CC0 1.0 (Kamu Malı)** lisanslıdır. CC0 dışında lisanslı hiçbir model, doku ya da ses kullanılmadı. Sesler tamamen kodla (WebAudio) üretilir; dış ses dosyası yoktur.

## 3D modeller ve animasyonlar

| Kullanıldığı yer | Kaynak | Yazar | Lisans |
|---|---|---|---|
| Bizans piyadesi ve sancaktarı (`byz_inf`, `byz_ban`) — temel gövde `Knight_Male` | Ultimate Animated Character Pack | Quaternius (quaternius.com) | CC0 1.0 |
| Bizans süvarisi, sancaktarı ve İmparator Romanos (`byz_cav`, `byz_cbn`, `byz_cmd`) — binici `Knight_Golden_Male` | Ultimate Animated Character Pack | Quaternius | CC0 1.0 |
| Selçuklu atlı okçusu, sancaktar ve Alp Arslan (`sel_cav`, `sel_cbn`, `sel_cmd`) — binici `Ninja_Sand` | Ultimate Animated Character Pack | Quaternius | CC0 1.0 |
| Selçuklu gulam süvarisi (`sel_gul`) — binici `Soldier_Male` | Ultimate Animated Character Pack | Quaternius | CC0 1.0 |
| Memlük ağır süvarisi (`mam_cav`) — binici `Soldier_Male`, yeniden renklendirildi | Ultimate Animated Character Pack | Quaternius | CC0 1.0 |
| Baybars'ın atlı okçuları, Memlük sancaktarı ve Kutuz (`mam_lcav`, `mam_cbn`, `mam_cmd`) — binici `Ninja_Sand`, yeniden renklendirildi | Ultimate Animated Character Pack | Quaternius | CC0 1.0 |
| Moğol atlı okçusu, ağır süvarisi, tuğcusu ve Kitbuka (`mon_cav`, `mon_hcav`, `mon_cbn`, `mon_cmd`) — binici `Ninja_Sand` / `Soldier_Male`, yeniden renklendirildi; kürk börk ve tuğ bizim yaptığımız basit geometri | Ultimate Animated Character Pack + Ultimate Animated Animals | Quaternius | CC0 1.0 |
| Moğol yardımcı piyadesi ve sancaktarı (`mon_inf`, `mon_ban`; fragmandaki Haçlı şövalyeleri de bunlar) — temel gövde `Knight_Male` | Ultimate Animated Character Pack | Quaternius | CC0 1.0 |
| Atlar (`Horse`, `Horse_White`) ve at animasyonları (yürüme, dörtnala, ölüm) | Ultimate Animated Animals | Quaternius | CC0 1.0 |
| Yürüme, koşma, kılıç vurma, ok atma, vurulma, ölüm, zafer animasyonları | Ultimate Animated Character Pack (aynı iskelet) | Quaternius | CC0 1.0 |

Kalkan, mızrak, yay, sadak, sancak, sorguç, sarık-miğfer ve at çulu, `araclar/pisir.mjs` içinde kodla üretilmiş basit geometrilerdir (bu projeye ait). Modeller aynı araçla yeniden boyandı, tek bir iskelete bağlandı ve animasyon dokusuna (VAT) pişirildi.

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
