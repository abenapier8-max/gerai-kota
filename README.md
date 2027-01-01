# Gerai Kota — Pasar Malam Tycoon (Malaysia)

Simulator perniagaan pasar malam dalam browser: jual apam balik, air balang, kuih
dan satay. Pelanggan beratur, kau masak, hidang, kira duit dan naik taraf gerai.
**Canvas 2D + JavaScript biasa** — tiada engine 3D, tiada backend, semua fail statik.

## Main

```bash
npx serve .        # atau: python -m http.server 8080
```

Atau buka terus: https://abenapier8-max.github.io/gerai-kota/

## Kawalan

| Kunci | Fungsi |
|---|---|
| W A S D / anak panah | gerakkan peniaga |
| 1 – 5 | masak item (perlu level cukup) |
| Space / E | hidangkan pelanggan paling depan |
| U | buka panel naik taraf |
| P | rehat / sambung |

Di telefon: butang sentuh muncul automatik.

## Loop permainan

1. Pelanggan datang dan beratur — setiap satu ada bar kesabaran.
2. Tekan 1-5 untuk masak item yang diminta (ada bar memasak).
3. Bila siap, tekan Space/E — pelanggan depan dibayar, duit + XP + reputasi.
4. Kalau kesabaran habis, pelanggan beredar dan reputasi turun.
5. Malam tamat (3 minit) → ringkasan → malam seterusnya lebih sibuk & lebih mahal.

## Apa yang ada

- **5 menu** — apam balik, air balang, kuih (Lv 1), satay (Lv 2), nasi lemak (Lv 4).
- **4 naik taraf** — Dapur (masak laju), Ruang Barisan (+2 tempat), Papan Tanda
  (pelanggan lebih ramai), Balang & Pinggan (harga naik).
- **Sistem XP & level** — buka menu baru.
- **Reputasi** — turun bila pelanggan beredar, naik bila dilayan.
- **Kesukaran meningkat** — malam makin sibuk, kesabaran makin pendek.
- **Kejadian malam** — Hujan Rezeki (pelanggan −25%, harga +15%), Hujung Minggu
  (pelanggan +35%), Pesta Kampung (pelanggan +15%, harga +10%).
- **PWA** — boleh dipasang di telefon, cache offline.
- **Bunyi** — Web Audio (hum malam, blip masak, blip jualan).

## Struktur

```
index.html      HUD, panel, menu
style.css
src/data.js     item, naik taraf, tetapan
src/sim.js      logik permainan (tanpa DOM — senang diuji)
src/draw.js     lukisan Canvas 2D
src/main.js     gelung, input, HUD, audio
sw.js           service worker (PWA)
tools/          ujian headless + penjana ikon
```

## Ujian

```bash
node tools/test_game.mjs   # muat, 40s simulasi, hidang, duit naik, upgrade, tiada ralat
```

## Had

- Lukisan 2D sahaja (bukan 3D).
- Satu gerai — belum boleh buka cawangan.
- Tiada simpanan merentas sesi (state hilang bila refresh).
