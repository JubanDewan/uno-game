CARD+ ONLINE — ZERO-LAG THEME PICKER & BACKGROUND ASSETS (20 Tema Lengkap)
==========================================================================

Kenapa sebelumnya sempat lag saat membuka pemilihan tema?
Merender 20 tombol dengan CSS multi-stop linear-gradient + box-shadow tebal secara bersamaan
(ditambah latar gradient full-screen) membebani compositor browser terutama di Android.

Solusi pada paket ini:
1. 1 Single Spritesheet WebP (hanya ~27 KB!) untuk semua 20 tombol tema sekaligus:
   - spritesheet/theme_swatches_clean.webp   (27 KB — tanpa teks, teks dirender HTML agar tajam)
   - spritesheet/theme_swatches_labeled.webp (53 KB — teks sudah baked di dalam gambar)
   - Tersedia juga versi PNG fallback & koordinat JSON (theme_swatches_spritesheet.json)
2. 20 Swatch Satuan (240x120 px) versi clean & labeled dalam format WebP (~2.4 KB) & PNG.
3. 20 Latar Belakang Full-Screen Pre-Rendered (ringan & mulus dengan anti-banding dithering):
   - backgrounds/landscape/webp/*.webp (960x540, rata-rata hanya ~2.8 KB per file!)
   - backgrounds/portrait/webp/*_portrait.webp (540x960, khusus Android portrait)
   - backgrounds/landscape/png/*.png (fallback PNG)
4. Aset Frame Seleksi Emas & Checkmark (ui/svg, ui/webp, ui/png) — menggantikan box-shadow glow CSS.
5. Siap pakai: themes.css, ThemeManager.js, manifest.json, dan demo interaktif preview_themes.html.

Daftar Lengkap 20 Tema:
- Terang (12): Otomatis, Langit, Mint, Senja, Lilac, Pelangi, Permen, Tropis, Beri, Laguna, Sitrus, Sakura
- Gelap  (8) : Malam, Hutan, Anggur, Aurora, Galaksi, Fajar, Neon, Lava
