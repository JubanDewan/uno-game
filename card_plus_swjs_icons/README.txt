CARD+ — CLASSIC UNO STYLE PWA & SW.JS ICON PACK
===============================================

Seluruh ikon didesain bergaya kartu UNO Klasik (bingkai putih, latar kartu gelap klasik,
oval merah miring bergaris tepi putih, aksen 4 warna klasik, dan teks CARD+ kuning emas 3D).

Struktur Folder:
- icons/
    - icon.svg & icon-maskable.svg       : Master vektor SVG tajam di segala ukuran
    - icon-{48,72,96,128,144,152,192,256,384,512}x*.png : Semua ukuran ikon standar PWA
    - icon-maskable-{192,512}x*.png      : Ikon adaptif Android (safe zone 80% agar tidak terpotong)
    - apple-touch-icon-180x180.png       : Ikon Home Screen iOS / iPadOS
    - favicon.ico + favicon-{16,32,48}.png : Favicon tab browser (versi 16/32 memakai mikro logo C+ agar tajam)
    - badge-monochrome-{72,96}x*.png     : Ikon badge notifikasi status bar untuk sw.js
- variants/
    - cardplus_uno_red_{192,512}.png/.svg    : Varian gaya kartu depan merah UNO Klasik
    - cardplus_uno_circle_512.png/.svg       : Varian emblem bulat
    - cardplus_uno_card_512x768.png/.svg     : Varian kartu penuh rasio 2:3 (splash screen / sampul dek)
- manifest.webmanifest                   : File Web App Manifest siap pakai
- sw-icons-precache.js                   : Snippet daftar precache untuk sw.js
- preview_icons.png                      : Pratinjau seluruh ikon & varian
