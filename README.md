<div align="center">
  <img src="card_plus_swjs_icons/icons/icon-192x192.png" alt="Card+ Online Icon" width="124" height="124" />

  <h1>Card+ Online</h1>
  <p><strong>Game kartu multiplayer realtime berbasis web &amp; PWA dengan 5 mode permainan, audio penuh, voice chat, 20 tema ringan, dan optimasi grafis 4 tingkat.</strong></p>

  <p>
    <a href="https://jubandewan.github.io/uno-game/"><img src="https://img.shields.io/badge/Main%20Sekarang-Card%2B%20Online-D72600?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Main Sekarang" /></a>
    <img src="https://img.shields.io/badge/Versi-v55-FFC20E?style=for-the-badge&labelColor=232A4A" alt="Versi v55" />
    <img src="https://img.shields.io/badge/PWA-Fullscreen%20Ready-1B8346?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Fullscreen" />
    <img src="https://img.shields.io/badge/Firebase-Realtime%20Firestore-2560CC?style=for-the-badge&logo=firebase&logoColor=FFC20E" alt="Firebase Firestore" />
    <img src="https://img.shields.io/badge/Voice%20Chat-LiveKit-7B2CBF?style=for-the-badge" alt="LiveKit Voice Chat" />
  </p>
</div>

---

## 5 Mode Permainan

| Mode | Pemain | Karakteristik Utama |
| :--- | :---: | :--- |
| **Card+ Klasik** | 2 - 10 | Aturan klasik 108 kartu dengan Skip, Reverse, Draw +2, Wild, dan Wild Draw +4. |
| **Card+ Express** | 2 - 4 | Ronde cepat (5 kartu awal), kartu +1, skor ronde hingga 250 poin. |
| **Card+ Flip!** | 2 - 10 | Kartu dua sisi (**Light Side** &amp; **Dark Side**), kartu Flip membalik meja dan seluruh dek secara realtime, skor hingga 500 poin. |
| **Card+ No Mercy** | 2 - 10 | Dek 168 kartu brutal: penumpukan penalti (+2/+4/+6/+10), aturan **Mercy 25 kartu tereliminasi**, **Wild Color Roulette**, **Discard All**, serta aturan angka **0** (oper semua tangan) &amp; **7** (tukar tangan). |
| **Card+ All Wild** | 2 - 10 | Seluruh kartu bebas dimainkan dengan aksi khusus Wild Skip Two, Wild Targeted +2, dan Wild Forced Swap. |

---

## Fitur Utama

- **Multiplayer Realtime &amp; Sosial**: Buat room berkode 4 huruf, salin/tempel kode cepat, undang teman langsung lewat inbox, chat antar teman, chat room, **Tab Sosial** (berisi sub-tab **Teman** &amp; feed **Status 24 jam** yang bisa dihapus pembuatnya), **lihat profil &amp; statistik pemain lain** (Main, Menang, Rasio %, Poin, serta deskripsi karakter), serta login **Google** atau masuk cepat sebagai **Guest**.
- **Voice Chat &amp; Reaksi Cepat**: Komunikasi suara langsung di dalam room via LiveKit (lengkap dengan indikator aktif berbicara &amp; auto-ducking musik latar), ditambah 8 stiker reaksi cepat yang tampil melayang di atas kursi pemain.
- **Audio Lengkap**: 34 efek suara WAV (`card_plus_sfx_assets`) untuk setiap aksi kartu + 6 musik latar WAV (`card_plus_bgm_assets`) yang berganti otomatis mengikuti layar, mode permainan, sisi gelap Flip, hingga ketegangan kartu terakhir.
- **20 Tema Zero-Lag &amp; 20 Avatar Karakter**: Pilihan 12 tema Terang dan 8 tema Gelap berbasis spritesheet WebP tunggal (~27 KB) dan latar pre-rendered WebP (~2.8 KB/tema), plus 20 karakter avatar maskot yang bisa dipilih di menu Profil.
- **Responsif Android Portrait &amp; Landscape**: Tata letak adaptif untuk layar ponsel kecil hingga desktop, mendukung rotasi layar real-time tanpa memuat ulang meja, safe-area notch, dan mode layar penuh PWA (`display: fullscreen`).

---

## Pengaturan Grafik &amp; Performa

Card+ Online menyediakan preset kualitas grafik **4 tingkat** yang menurunkan resolusi bitmap aset secara nyata di sisi klien (menggunakan rasterizer WebP offscreen) serta **5 toggle independen** di menu **Pengaturan**:

| Preset | Resolusi Kartu | Avatar | Latar Meja &amp; Tema | Efek &amp; Animasi |
| :--- | :---: | :---: | :--- | :--- |
| **Super Low** | `64x96` WebP (25%) | Inisial huruf (0 gambar) | Warna solid datar | Semua efek, animasi, bayangan &amp; blur mati |
| **Low** | `96x144` WebP (40%) | `48x48` WebP | Pola tile `0.7 KB` + tema solid | Animasi, efek aksi, bayangan &amp; blur mati |
| **Medium** | `144x216` WebP (65%) | `96x96` WebP | Pola tile `0.7 KB` + tema WebP | Latar animasi diringankan, tanpa blur/bayangan |
| **High** | Vektor SVG penuh (100%) | Vektor SVG penuh | Meja full-bleed + tema WebP | Semua animasi, efek komik, bayangan &amp; blur aktif |

**Toggle Individual**:
1. Latar animasi &amp; kartu terbang (`#amb`)
2. Animasi transisi halaman (`zoomTo`), pembagian kartu &amp; lempar kartu
3. Efek komik aksi, panah orbit meja &amp; reaksi cepat emote
4. Bayangan UI, `backdrop-filter: blur`, dan kilau tombol
5. Avatar karakter bergambar vs lingkaran inisial ringan

---

## Galeri Aset &amp; Tampilan

### Meja Permainan Full-Bleed (Landscape &amp; Portrait)
![Pratinjau Latar Meja Permainan](card_plus_table_backgrounds/preview_tables_clean.png)

### 20 Tema Latar Belakang Zero-Lag
![Pratinjau 20 Tema](card_plus_theme_assets/preview_themes.png)

### 20 Avatar Karakter, Lencana Statistik &amp; Medali Peringkat
![Pratinjau Avatar dan Lencana](card_plus_complete_assets/preview_avatars_and_stats.png)

### Efek Aksi Komik, Emote Reaksi Cepat &amp; Banner Hasil
![Pratinjau Efek Aksi dan Emote](card_plus_ingame_assets/preview_fx_emotes_and_hud.png)

<details>
<summary><strong>Lihat pratinjau seluruh 5 dek kartu &amp; paket ikon PWA</strong></summary>

#### Ikon Aplikasi PWA &amp; Favicon
![Pratinjau Ikon PWA](card_plus_swjs_icons/preview_icons.png)

#### Dek Kartu 5 Mode
| Mode | Pratinjau |
| :--- | :--- |
| **Classic** | ![Classic Deck](uno_classic_assets/preview_deck.png) |
| **Express** | ![Express Deck](uno_express_assets/preview_deck.png) |
| **Flip (Light Side)** | ![Flip Light](uno_flip_assets/preview_light_side.png) |
| **Flip (Dark Side)** | ![Flip Dark](uno_flip_assets/preview_dark_side.png) |
| **Show 'em No Mercy** | ![No Mercy Deck](uno_no_mercy_assets/preview_deck.png) |
| **All Wild** | ![All Wild Deck](uno_all_wild_assets/preview_deck.png) |

</details>

---

## Struktur Proyek

```text
uno-game-main/
├── index.html                    # Markup app shell, favicon & meta PWA
├── styles.css                    # Desain Gamified Tactile, responsif & mode grafis
├── boot.js                       # Fallback loader & deteksi kesalahan awal
├── app.js                        # Mesin aturan 5 mode, UI, audio, Firebase & LiveKit
├── sw.js                         # Service Worker offline-first & precache aset (uno-v55)
├── manifest.webmanifest          # Manifest PWA fullscreen
├── card_plus_swjs_icons/         # Paket ikon PWA, maskable, Apple Touch & favicon
├── card_plus_theme_assets/       # Spritesheet WebP 20 tema & latar pre-rendered
├── card_plus_table_backgrounds/  # Latar meja full-bleed (landscape, portrait, tile)
├── card_plus_complete_assets/    # 20 avatar karakter, ikon navigasi & lencana statistik
├── card_plus_ingame_assets/      # Panah orbit, efek komik, emote, roda wild & banner
├── card_plus_sfx_assets/         # 34 efek suara WAV + SoundManager.js
├── card_plus_bgm_assets/         # 6 musik latar WAV + BGMManager.js
└── uno_*_assets/                 # 5 paket dek kartu SVG/PNG (classic, express, flip, no_mercy, all_wild)
```

---

## Menjalankan Secara Lokal

Proyek ini murni static frontend (HTML, CSS, ES Module JS) tanpa tahap build. Cukup jalankan server HTTP lokal dari root folder:

```bash
# Menggunakan Python
python -m http.server 8080

# Atau menggunakan Node.js (npx)
npx serve .
```

Lalu buka `http://localhost:8080` di browser.

> **Catatan Firebase**: Untuk memakai proyek Firebase sendiri, perbarui objek `CFG` di `app.js`, aktifkan metode login **Google** dan **Anonymous** di Firebase Authentication, tambahkan domain hosting ke *Authorized domains*, dan terapkan Firestore Rules yang sesuai.

---

## Profil Pencipta

<div align="center">
  <table>
    <tr>
      <td align="center" width="160">
        <a href="https://github.com/JubanDewan">
          <img src="https://github.com/JubanDewan.png?size=160" width="110" height="110" alt="JubanDewan" /><br />
          <strong>JubanDewan</strong>
        </a>
      </td>
      <td>
        <strong>Pencipta &amp; Pengembang Card+ Online</strong><br />
        Membangun game kartu web multiplayer realtime yang ringan, responsif di Android maupun desktop, dan langsung bisa dimainkan di browser tanpa instalasi wajib.<br /><br />
        <a href="https://www.instagram.com/jubandewan/"><img src="https://img.shields.io/badge/Instagram-@jubandewan-E4405F?style=flat-square&logo=instagram&logoColor=white" alt="Instagram" /></a>
        <a href="mailto:jubandewan@gmail.com"><img src="https://img.shields.io/badge/Email-jubandewan%40gmail.com-D72600?style=flat-square&logo=gmail&logoColor=white" alt="Email" /></a>
        <a href="https://github.com/JubanDewan"><img src="https://img.shields.io/badge/GitHub-@JubanDewan-232A4A?style=flat-square&logo=github&logoColor=white" alt="GitHub Profile" /></a>
        <a href="https://github.com/JubanDewan/uno-game"><img src="https://img.shields.io/badge/Repository-uno--game-2560CC?style=flat-square&logo=git&logoColor=white" alt="Repository" /></a>
        <a href="https://jubandewan.github.io/uno-game/"><img src="https://img.shields.io/badge/Live%20App-Card%2B%20Online-1B8346?style=flat-square&logo=googlechrome&logoColor=white" alt="Live App" /></a>
      </td>
    </tr>
  </table>
</div>
