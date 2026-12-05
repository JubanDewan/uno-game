UNO FLIP! CARD ASSETS (108 Unique Card Faces / 112 Double-Sided Deck)
=====================================================================

Struktur Folder:
- svg/light/                         : 54 file SVG sisi terang (Light Side, viewBox 240x360)
- svg/dark/                          : 54 file SVG sisi gelap (Dark Side, viewBox 240x360)
- png/light/                         : 54 file PNG transparan RGBA (480x720 px) sisi terang
- png/dark/                          : 54 file PNG transparan RGBA (480x720 px) sisi gelap
- spritesheet/
    - uno_flip_light_spritesheet.png / .json  : Spritesheet Light Side (14x4, sel 240x360 px)
    - uno_flip_dark_spritesheet.png  / .json  : Spritesheet Dark Side  (14x4, sel 240x360 px)
- manifest.json                      : Metadata lengkap 108 wajah kartu, skor resmi, & deck_count (112 kartu)
- preview_light_side.png             : Pratinjau seluruh 54 kartu Light Side
- preview_dark_side.png              : Pratinjau seluruh 54 kartu Dark Side

Komposisi Resmi Dek 112 Kartu Dua Sisi (Mattel UNO Flip!):
1. LIGHT SIDE (Bingkai Putih, Oval Putih, Simbol Putih Outline Hitam):
   - 4 warna: red, yellow, green, blue
   - Angka 1-9 (tanpa angka 0): 2x per warna = 72 kartu (angka 6 & 9 bergaris bawah)
   - Draw One (+1)            : 2x per warna = 8 kartu  (10 poin)
   - Skip                     : 2x per warna = 8 kartu  (20 poin)
   - Reverse                  : 2x per warna = 8 kartu  (20 poin)
   - Flip                     : 2x per warna = 8 kartu  (20 poin)
   - Wild                     : 4 kartu                 (40 poin)
   - Wild Draw Two (+2)       : 4 kartu                 (50 poin)
   Total = 112 sisi terang (54 aset unik)

2. DARK SIDE (Bingkai Hitam, Oval Hitam, Simbol Hitam Outline Putih):
   - 4 warna: pink, teal, orange, purple
   - Angka 1-9 (tanpa angka 0): 2x per warna = 72 kartu (angka 6 & 9 bergaris bawah)
   - Draw Five (+5)           : 2x per warna = 8 kartu  (20 poin)
   - Skip Everyone            : 2x per warna = 8 kartu  (30 poin)
   - Reverse                  : 2x per warna = 8 kartu  (20 poin)
   - Flip                     : 2x per warna = 8 kartu  (20 poin)
   - Wild                     : 4 kartu                 (40 poin)
   - Wild Draw Color          : 4 kartu                 (60 poin)
   Total = 112 sisi gelap (54 aset unik)

Tips Implementasi Double-Sided Deck di Game:
Acak 112 kartu Light Side dan 112 kartu Dark Side secara terpisah lalu pasangkan indeks 0..111 menjadi objek { light, dark } untuk membentuk 112 kartu dua sisi.
