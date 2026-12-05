UNO CLASSIC CARD ASSETS (55 Unique Assets / 108-Card Deck)
==========================================================

Struktur Folder:
- svg/                          : 55 file vektor SVG (viewBox 240x360), tajam di segala resolusi.
- png/                          : 55 file PNG transparan (480x720 px, RGBA) siap pakai di web/game.
- spritesheet/
    - uno_classic_spritesheet.png  : Spritesheet gabungan 14x4 (3360x1440 px, sel 240x360 px).
    - uno_classic_spritesheet.json : Koordinat frame (x, y, w, h) untuk CSS/Canvas/Phaser/PixiJS.
- manifest.json                 : Metadata lengkap seluruh 55 aset & jumlah masing-masing kartu dalam dek 108 kartu.
- preview_deck.png              : Gambar pratinjau seluruh isi dek.

Komposisi Dek 108 Kartu UNO Klasik:
- 4 warna (red, yellow, green, blue):
  - Angka 0           : 1x per warna (4 kartu)
  - Angka 1 - 9       : 2x per warna (72 kartu) — angka 6 & 9 bergaris bawah
  - Skip              : 2x per warna (8 kartu)
  - Reverse           : 2x per warna (8 kartu)
  - Draw Two (+2)     : 2x per warna (8 kartu)
- Wild                : 4 kartu
- Wild Draw Four (+4) : 4 kartu
- Back (belakang)     : 1 aset belakang kartu

Tips Pemakaian di Web (HTML/JS):
Gunakan file SVG untuk ukuran sangat ringan dan tajam di layar Retina/mobile, atau pakai PNG / Spritesheet untuk rendering Canvas/WebGL.
