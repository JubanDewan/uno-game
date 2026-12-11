// Card+ Online: Visual Rulebook & Card Guide (lazy-loaded module)
// Automatically opens the room's active mode + ruleset (Standard / House Rules)
// and displays real SVG card artwork alongside per-card rules for all 5 modes.

export const MODE_ORDER = ['classic', 'express', 'flip', 'mercy', 'allwild'];

const GUIDE_DATA = {
  classic: {
    name: 'Card+ Klasik',
    short: 'Klasik',
    icon: 'cards',
    cls: 'cl',
    tagline: 'Permainan kartu klasik 108 kartu yang santai, seru, dan mudah dipelajari.',
    facts: [
      ['108', 'Kartu Dek'],
      ['7', 'Kartu Awal'],
      ['10', 'Maks. Pemain'],
      ['0 Kartu', 'Syarat Menang'],
    ],
    basics: [
      'Cocokkan warna atau angka/simbol dengan kartu teratas di meja. Jika tidak ada yang cocok, ambil 1 kartu dari dek.',
      'Pemain pertama yang menghabiskan seluruh kartu di tangan memenangkan permainan.',
    ],
    hrSample: [
      'uno_classic_assets/svg/red_7.svg',
      'uno_classic_assets/svg/blue_7.svg',
      'uno_classic_assets/svg/green_7.svg',
    ],
    sections: [
      {
        title: 'Daftar Kartu & Fungsinya',
        cards: [
          {
            img: 'uno_classic_assets/svg/red_7.svg',
            name: 'Kartu Angka (0–9)',
            tag: 'Angka',
            tone: 'num',
            desc: 'Kartu dasar dalam 4 warna (Merah, Kuning, Hijau, Biru). Mainkan jika warnanya atau angkanya cocok dengan kartu teratas di meja.',
          },
          {
            img: 'uno_classic_assets/svg/blue_skip.svg',
            name: 'Skip (⊘)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Melewati giliran 1 pemain berikutnya. Jika tersisa 2 pemain, kamu langsung mendapat giliran lagi.',
          },
          {
            img: 'uno_classic_assets/svg/green_reverse.svg',
            name: 'Reverse (⇄)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Membalik arah putaran giliran meja. Jika hanya tersisa 2 pemain, Reverse berfungsi seperti Skip (giliranmu lagi).',
          },
          {
            img: 'uno_classic_assets/svg/yellow_draw2.svg',
            name: 'Draw Two (+2)',
            tag: 'Hukuman',
            tone: 'atk',
            desc: 'Memaksa pemain berikutnya mengambil 2 kartu dari dek sekaligus melewati gilirannya.',
          },
          {
            img: 'uno_classic_assets/svg/wild.svg',
            name: 'Wild (Bebas Warna)',
            tag: 'Wild',
            tone: 'wld',
            desc: 'Bisa dimainkan kapan saja di giliranmu untuk mengganti warna aktif meja (Merah, Kuning, Hijau, atau Biru).',
          },
          {
            img: 'uno_classic_assets/svg/wild_draw4.svg',
            name: 'Wild Draw Four (+4)',
            tag: 'Wild',
            tone: 'atk',
            desc: 'Ganti warna aktif meja sekaligus memaksa pemain berikutnya mengambil 4 kartu dan gilirannya dilewati.',
          },
        ],
      },
    ],
  },

  express: {
    name: 'Card+ Express',
    short: 'Express',
    icon: 'flash',
    cls: 'ex',
    tagline: 'Versi kilat dengan dek ringkas 56 kartu, 5 kartu awal, dan kejar skor 250 poin!',
    facts: [
      ['56', 'Kartu Dek'],
      ['5', 'Kartu Awal'],
      ['4', 'Maks. Pemain'],
      ['250 Poin', 'Target Juara'],
    ],
    basics: [
      'Dirancang untuk pertandingan cepat maksimal 4 pemain tanpa kartu angka 0.',
      'Pemenang ronde mendapat poin dari sisa kartu semua lawan (Angka = nilai angka, Aksi = 20 poin, Wild / Wild +2 = 50 poin).',
      'Pemain pertama yang mencapai total 250 poin keluar sebagai Juara Card+ Express!',
    ],
    hrSample: [
      'uno_express_assets/svg/red_5.svg',
      'uno_express_assets/svg/blue_5.svg',
      'uno_express_assets/svg/green_5.svg',
    ],
    sections: [
      {
        title: 'Daftar Kartu & Fungsinya',
        cards: [
          {
            img: 'uno_express_assets/svg/blue_5.svg',
            name: 'Kartu Angka (1–9)',
            tag: 'Angka',
            tone: 'num',
            desc: 'Cocokkan warna atau angka di meja. Di mode Express tidak ada angka 0 agar ritme permainan lebih cepat.',
          },
          {
            img: 'uno_express_assets/svg/red_draw1.svg',
            name: 'Draw One (+1)',
            tag: 'Hukuman',
            tone: 'atk',
            desc: 'Kartu khas Express! Pemain berikutnya wajib mengambil 1 kartu dari dek dan gilirannya dilewati.',
          },
          {
            img: 'uno_express_assets/svg/green_skip.svg',
            name: 'Skip (⊘)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Melewati giliran 1 pemain berikutnya (pada 2 pemain, giliran langsung kembali ke kamu).',
          },
          {
            img: 'uno_express_assets/svg/yellow_reverse.svg',
            name: 'Reverse (⇄)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Membalik arah giliran meja. Pada 2 pemain, berfungsi seperti Skip.',
          },
          {
            img: 'uno_express_assets/svg/wild.svg',
            name: 'Wild (Bebas Warna)',
            tag: 'Wild',
            tone: 'wld',
            desc: 'Dapat dimainkan kapan saja untuk memilih warna aktif berikutnya (bernilai 50 poin jika tersisa di tangan lawan).',
          },
          {
            img: 'uno_express_assets/svg/wild_draw2.svg',
            name: 'Wild Draw Two (+2)',
            tag: 'Wild',
            tone: 'atk',
            desc: 'Pilih warna baru & paksa lawan berikutnya ambil 2 kartu lalu dilewati. Syarat Express: hanya boleh dimainkan jika kamu tidak punya kartu dengan warna meja saat ini.',
          },
        ],
      },
    ],
  },

  flip: {
    name: 'Card+ Flip!',
    short: 'Flip!',
    icon: 'sync',
    cls: 'fl',
    tagline: '112 kartu dua sisi: Light Side yang ramah dan Dark Side dengan aksi jauh lebih tajam!',
    facts: [
      ['112', 'Kartu 2 Sisi'],
      ['7', 'Kartu Awal'],
      ['10', 'Maks. Pemain'],
      ['500 Poin', 'Target Juara'],
    ],
    basics: [
      'Permainan dimulai dari sisi Light. Begitu kartu Flip dimainkan, SELURUH kartu di tangan, dek, dan meja dibalik ke sisi Dark (atau kembali ke Light).',
      'Pemenang ronde mendapat skor dari sisa kartu lawan sesuai sisi yang aktif saat ronde berakhir. Pemain pertama mencapai 500 poin menjadi Juara!',
    ],
    hrSample: [
      'uno_flip_assets/svg/light/light_red_flip.svg',
      'uno_flip_assets/svg/light/light_blue_flip.svg',
      'uno_flip_assets/svg/light/light_green_flip.svg',
    ],
    sections: [
      {
        title: 'Sisi Light (Terang)',
        sub: 'Warna aktif: Merah, Kuning, Hijau, Biru',
        tone: 'light',
        cards: [
          {
            img: 'uno_flip_assets/svg/light/light_red_7.svg',
            name: 'Angka Light (1–9)',
            tag: 'Light',
            tone: 'num',
            desc: 'Kartu angka biasa di sisi terang. Cocokkan warna atau angkanya dengan kartu di meja.',
          },
          {
            img: 'uno_flip_assets/svg/light/light_blue_draw1.svg',
            name: 'Draw One (+1)',
            tag: 'Hukuman',
            tone: 'atk',
            desc: 'Pemain berikutnya mengambil 1 kartu dan gilirannya dilewati.',
          },
          {
            img: 'uno_flip_assets/svg/light/light_green_skip.svg',
            name: 'Skip (⊘)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Melewati giliran 1 pemain berikutnya.',
          },
          {
            img: 'uno_flip_assets/svg/light/light_yellow_reverse.svg',
            name: 'Reverse (⇄)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Membalik arah putaran giliran meja (pada 2 pemain berfungsi seperti Skip).',
          },
          {
            img: 'uno_flip_assets/svg/light/light_red_flip.svg',
            name: 'Flip (⟲)',
            tag: 'Flip!',
            tone: 'flp',
            desc: 'Membalik seluruh kartu di meja, dek, dan tangan semua pemain ke Sisi Dark yang jauh lebih ganas!',
          },
          {
            img: 'uno_flip_assets/svg/light/light_wild.svg',
            name: 'Wild Light',
            tag: 'Wild',
            tone: 'wld',
            desc: 'Bebas memilih salah satu warna Light (Merah, Kuning, Hijau, atau Biru).',
          },
          {
            img: 'uno_flip_assets/svg/light/light_wild_draw2.svg',
            name: 'Wild Draw Two (+2)',
            tag: 'Wild',
            tone: 'atk',
            desc: 'Pilih warna Light baru; pemain berikutnya langsung mengambil 2 kartu dan gilirannya dilewati.',
          },
        ],
      },
      {
        title: 'Sisi Dark (Gelap)',
        sub: 'Warna aktif: Pink, Teal, Ungu, Oranye',
        tone: 'dark',
        cards: [
          {
            img: 'uno_flip_assets/svg/dark/dark_pink_8.svg',
            name: 'Angka Dark (1–9)',
            tag: 'Dark',
            tone: 'drk',
            desc: 'Kartu angka di sisi gelap dengan 4 warna neon: Pink, Teal, Ungu, dan Oranye.',
          },
          {
            img: 'uno_flip_assets/svg/dark/dark_teal_draw5.svg',
            name: 'Draw Five (+5)',
            tag: 'Brutal',
            tone: 'atk',
            desc: 'Pemain berikutnya langsung mengambil 5 kartu sekaligus dan gilirannya dilewati!',
          },
          {
            img: 'uno_flip_assets/svg/dark/dark_purple_skip_everyone.svg',
            name: 'Skip Everyone (⊘⊘)',
            tag: 'Dark',
            tone: 'drk',
            desc: 'Melewati SEMUA lawan di meja sekaligus — langsung giliranmu main lagi!',
          },
          {
            img: 'uno_flip_assets/svg/dark/dark_orange_reverse.svg',
            name: 'Reverse Dark (⇄)',
            tag: 'Dark',
            tone: 'drk',
            desc: 'Membalik arah giliran di sisi gelap (pada 2 pemain langsung giliranmu lagi).',
          },
          {
            img: 'uno_flip_assets/svg/dark/dark_pink_flip.svg',
            name: 'Flip Dark (⟲)',
            tag: 'Flip!',
            tone: 'flp',
            desc: 'Membalik seluruh kartu di meja dan tangan pemain kembali ke Sisi Light.',
          },
          {
            img: 'uno_flip_assets/svg/dark/dark_wild.svg',
            name: 'Wild Dark',
            tag: 'Wild',
            tone: 'wld',
            desc: 'Bebas memilih salah satu warna Dark (Pink, Teal, Ungu, atau Oranye).',
          },
          {
            img: 'uno_flip_assets/svg/dark/dark_wild_draw_color.svg',
            name: 'Wild Draw Color (+C)',
            tag: 'Brutal',
            tone: 'atk',
            desc: 'Pilih 1 warna Dark; pemain berikutnya wajib terus mengambil kartu dari dek sampai mendapat warna pilihanmu, lalu dilewati!',
          },
        ],
      },
    ],
  },

  mercy: {
    name: 'Card+ No Mercy',
    short: 'No Mercy',
    icon: 'fire',
    cls: 'nm',
    tagline: 'Mode paling brutal! 168 kartu, tumpuk hukuman +, tukar/oper tangan, dan gugur jika 25+ kartu!',
    facts: [
      ['168', 'Kartu Brutal'],
      ['7', 'Kartu Awal'],
      ['10', 'Maks. Pemain'],
      ['25+ Gugur', 'Aturan Mercy'],
    ],
    basics: [
      'Aturan Mercy (Eliminasi): Siapa pun yang memegang 25 kartu atau lebih langsung GUGUR dari permainan! Kamu bisa menang dengan menghabiskan kartu atau menjadi pemain terakhir yang bertahan.',
      'Tumpuk Hukuman (+): Kartu tambah (+2, +4, ⇄+4, +6, +10) bisa dibalas lawan dengan kartu tambah bernilai sama atau lebih besar. Jika tidak bisa membalas, ambil seluruh total tumpukan!',
    ],
    hrSample: [
      'uno_no_mercy_assets/svg/red_draw2.svg',
      'uno_no_mercy_assets/svg/blue_draw2.svg',
      'uno_no_mercy_assets/svg/yellow_draw2.svg',
    ],
    sections: [
      {
        title: 'Kartu Angka & Efek Khusus 0 / 7',
        cards: [
          {
            img: 'uno_no_mercy_assets/svg/blue_0.svg',
            name: 'Angka 0 · Pass All',
            tag: 'Khusus',
            tone: 'flp',
            desc: 'Saat angka 0 dimainkan, SEMUA pemain di meja mengoper seluruh kartu di tangannya ke pemain berikutnya searah giliran!',
          },
          {
            img: 'uno_no_mercy_assets/svg/red_7.svg',
            name: 'Angka 7 · Swap Hands',
            tag: 'Khusus',
            tone: 'flp',
            desc: 'Pilih 1 lawan mana saja untuk menukar seluruh isi kartu tanganmu dengannya — cocok untuk mencuri tangan yang sisa sedikit!',
          },
          {
            img: 'uno_no_mercy_assets/svg/green_5.svg',
            name: 'Angka Lain (1–6, 8, 9)',
            tag: 'Angka',
            tone: 'num',
            desc: 'Kartu angka biasa tanpa efek khusus. Cocokkan warna atau angkanya dengan kartu di meja.',
          },
        ],
      },
      {
        title: 'Kartu Aksi & Hukuman Berwarna',
        cards: [
          {
            img: 'uno_no_mercy_assets/svg/green_discard_all.svg',
            name: 'Discard All (×A)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Buang SEMUA kartu lain di tanganmu yang berwarna sama sekaligus dalam satu giliran!',
          },
          {
            img: 'uno_no_mercy_assets/svg/yellow_skip.svg',
            name: 'Skip (⊘)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Melewati giliran 1 pemain berikutnya.',
          },
          {
            img: 'uno_no_mercy_assets/svg/red_skip_everyone.svg',
            name: 'Skip Everyone (⊘⊘)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Melewati semua lawan sekaligus sehingga langsung giliranmu lagi!',
          },
          {
            img: 'uno_no_mercy_assets/svg/blue_reverse.svg',
            name: 'Reverse (⇄)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Membalik arah putaran giliran meja (pada 2 pemain berfungsi seperti Skip).',
          },
          {
            img: 'uno_no_mercy_assets/svg/yellow_draw2.svg',
            name: 'Draw Two (+2)',
            tag: 'Tumpuk +',
            tone: 'atk',
            desc: 'Menambah +2 ke tumpukan hukuman. Lawan berikutnya harus membalas dengan +2, +4, +6, atau +10 — atau mengambil seluruh tumpukan.',
          },
          {
            img: 'uno_no_mercy_assets/svg/red_draw4.svg',
            name: 'Draw Four (+4 Berwarna)',
            tag: 'Tumpuk +',
            tone: 'atk',
            desc: 'Menambah +4 ke tumpukan hukuman sesuai warnanya. Hanya bisa dibalas kartu +4, +6, atau +10.',
          },
        ],
      },
      {
        title: 'Kartu Wild Brutal No Mercy',
        cards: [
          {
            img: 'uno_no_mercy_assets/svg/wild_reverse_draw4.svg',
            name: 'Wild Reverse Draw Four (⇄+4)',
            tag: 'Wild Brutal',
            tone: 'atk',
            desc: 'Pilih warna baru, balik arah giliran meja, lalu kirim tumpukan +4 ke pemain berikutnya searah putaran baru (bisa dibalas +4/+6/+10).',
          },
          {
            img: 'uno_no_mercy_assets/svg/wild_draw6.svg',
            name: 'Wild Draw Six (+6)',
            tag: 'Wild Brutal',
            tone: 'atk',
            desc: 'Pilih warna baru dan tambahkan +6 ke tumpukan hukuman! Hanya bisa dibalas +6 atau +10.',
          },
          {
            img: 'uno_no_mercy_assets/svg/wild_draw10.svg',
            name: 'Wild Draw Ten (+10)',
            tag: 'Wild Brutal',
            tone: 'atk',
            desc: 'Kartu hukuman terbesar! Pilih warna baru dan tambahkan +10 ke tumpukan (hanya bisa dibalas +10 lagi).',
          },
          {
            img: 'uno_no_mercy_assets/svg/wild_color_roulette.svg',
            name: 'Wild Color Roulette (RL)',
            tag: 'Roulette',
            tone: 'wld',
            desc: 'Pemain berikutnya wajib memilih 1 warna lalu terus mengambil kartu dari dek sampai mendapat warna tersebut (kartu Wild tidak dihitung) & dilewati!',
          },
        ],
      },
    ],
  },

  allwild: {
    name: 'Card+ All Wild',
    short: 'All Wild',
    icon: 'cards-playing',
    cls: 'aw',
    tagline: '112 kartu semuanya Wild! Tanpa perlu cocokkan warna atau angka — murni adu kartu aksi!',
    facts: [
      ['112', 'Semua Wild'],
      ['7', 'Kartu Awal'],
      ['10', 'Maks. Pemain'],
      ['Bebas Warna', 'Aturan Main'],
    ],
    basics: [
      'Setiap kartu di dek adalah Wild dan bisa dimainkan kapan saja tanpa perlu mencocokkan warna atau angka.',
      'Mode All Wild selalu menggunakan Aturan Biasa (1 kartu per giliran). Fokus strategi ada pada waktu memainkan kartu aksi!',
    ],
    noHouse: true,
    sections: [
      {
        title: 'Daftar Kartu & Fungsinya',
        cards: [
          {
            img: 'uno_all_wild_assets/svg/wild.svg',
            name: 'Wild Biasa',
            tag: 'Dasar',
            tone: 'wld',
            desc: 'Kartu Wild standar tanpa efek aksi khusus. Dimainkan untuk mengurangi jumlah kartu tangan lalu giliran lanjut normal.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_reverse.svg',
            name: 'Wild Reverse (⇄)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Membalik arah putaran giliran meja. Pada 2 pemain, langsung giliranmu lagi.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_skip.svg',
            name: 'Wild Skip (⊘)',
            tag: 'Aksi',
            tone: 'act',
            desc: 'Melewati giliran 1 pemain berikutnya.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_skip_two.svg',
            name: 'Wild Skip Two (⊘2)',
            tag: 'Aksi',
            tone: 'flp',
            desc: 'Melewati 2 pemain berikutnya sekaligus! Jika hanya tersisa 2 pemain, kamu mendapat 2 giliran berturut-turut.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_draw2.svg',
            name: 'Wild Draw Two (+2)',
            tag: 'Hukuman',
            tone: 'atk',
            desc: 'Pemain berikutnya wajib mengambil 2 kartu dari dek dan gilirannya dilewati.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_draw4.svg',
            name: 'Wild Draw Four (+4)',
            tag: 'Hukuman',
            tone: 'atk',
            desc: 'Pemain berikutnya wajib mengambil 4 kartu dari dek dan gilirannya dilewati.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_targeted_draw2.svg',
            name: 'Wild Targeted Draw Two (◎+2)',
            tag: 'Target',
            tone: 'atk',
            desc: 'Pilih SIAPA SAJA di meja untuk mengambil 2 kartu! Berbeda dari +2 biasa, giliran pemain target tidak dilewati.',
          },
          {
            img: 'uno_all_wild_assets/svg/wild_forced_swap.svg',
            name: 'Wild Forced Swap (⇄S)',
            tag: 'Tukar',
            tone: 'flp',
            desc: 'Wajib memilih 1 lawan di meja untuk menukar seluruh isi kartu tanganmu dengannya!',
          },
        ],
      },
    ],
  },
};

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ic = (n) => `<i class="mdi mdi-${n}" aria-hidden="true"></i>`;

function renderHouseRulesBox(mode, roomMode, roomHouse) {
  const d = GUIDE_DATA[mode] || GUIDE_DATA.classic;
  if (d.noHouse) {
    return `<div class="gd-rule-pill std">${ic('cards-outline')}<span><b>Aturan Biasa:</b> Mode All Wild selalu dimainkan 1 kartu per giliran (tidak menggunakan House Rules).</span></div>`;
  }
  const isActiveHere = roomHouse && mode === roomMode;
  const sample = (d.hrSample && d.hrSample.length === 3)
    ? d.hrSample
    : ['uno_classic_assets/svg/red_7.svg', 'uno_classic_assets/svg/blue_7.svg', 'uno_classic_assets/svg/green_7.svg'];

  const visual = `<div class="gd-hr-vis" aria-hidden="true">
    <div class="gd-hr-stack">
      <img src="${sample[0]}" alt="" width="44" height="66" draggable="false">
      <img src="${sample[1]}" alt="" width="44" height="66" draggable="false">
      <img src="${sample[2]}" alt="" width="44" height="66" draggable="false">
    </div>
    <div class="gd-hr-cap">
      <span><b>Bawah</b> cocok meja</span>
      <span class="gd-hr-ar">${ic('arrow-right')}</span>
      <span><b>Atas</b> tentukan warna!</span>
    </div>
  </div>`;

  const body = `${visual}
    <ul class="gd-ul">
      <li>Keluarkan <b>beberapa kartu sekaligus</b> asalkan memiliki <b>angka atau jenis aksi yang sama</b>, meski warnanya berbeda.</li>
      <li>Berlaku untuk kartu angka &amp; kartu aksi berwarna (<b>tidak berlaku</b> untuk kartu hitam atau Wild).</li>
      <li><b>Efek kartu aksi ditumpuk</b> sesuai jumlah kartu (mis. 2× +2 menjadi +4, 2× Skip melewati 2 pemain, 2× Flip membalik 2 kali).</li>
      <li><b>Kartu paling bawah</b> harus cocok dengan kartu di meja; <b>warna kartu paling atas</b> menentukan warna aktif berikutnya.</li>
      <li>Kartu yang bisa ditumpuk otomatis ditandai badge <b>×2 / ×3</b> di sudut kanan atas tanganmu.</li>
    </ul>`;

  if (isActiveHere) {
    return `<section class="gd-hr active">
      <div class="gd-hr-head">${ic('layers-triple')} <b>House Rules Aktif di Room Ini</b><span class="gd-act-pill">Aktif</span></div>
      ${body}
    </section>`;
  }

  const activeStdNote = (!roomHouse && mode === roomMode)
    ? `<div class="gd-rule-pill std">${ic('cards-outline')}<span><b>Aturan Aktif: Biasa</b> — Setiap giliran mengeluarkan 1 kartu yang cocok dengan meja.</span></div>`
    : '';

  return `${activeStdNote}<details class="gd-hr-fold"${roomHouse ? ' open' : ''}>
    <summary>${ic('layers-triple')}<div class="gd-hr-st"><b>Aturan Tambahan: House Rules</b><small>Tumpuk banyak kartu sekaligus</small></div></summary>
    <div class="gd-hr-in">${body}</div>
  </details>`;
}

export function renderGuideBody({ viewMode = 'classic', roomMode = 'classic', roomHouse = false } = {}) {
  const m = GUIDE_DATA[viewMode] ? viewMode : 'classic';
  const d = GUIDE_DATA[m];

  const tabs = `<div class="gd-tabs" role="tablist" aria-label="Pilih panduan mode">${MODE_ORDER.map((id) => {
    const item = GUIDE_DATA[id];
    const sel = id === m;
    const isRoom = id === roomMode;
    return `<button type="button" role="tab" class="gd-tab ${item.cls} ${sel ? 'sel' : ''}" aria-selected="${sel}" onclick="A.guideTab('${id}')">${ic(item.icon)}<span>${item.short}</span>${isRoom ? '<i class="gd-dot" title="Mode room saat ini"></i>' : ''}</button>`;
  }).join('')}</div>`;

  const hero = `<section class="gd-hero ${d.cls}">
    <div class="gd-hero-top">
      <span class="gd-hic" aria-hidden="true">${m === 'allwild' ? '<img src="card_plus_ingame_assets/svg/color_indicators/wild_wheel_light.svg" alt="" width="28" height="28">' : ic(d.icon)}</span>
      <div>
        <h4>${esc(d.name)}${m === roomMode ? ' <span class="gd-act-pill">Mode Room</span>' : ''}</h4>
        <p>${esc(d.tagline)}</p>
      </div>
    </div>
    <div class="gd-facts">${d.facts.map(([v, l]) => `<div class="gd-fact"><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('')}</div>
    <ul class="gd-ul gd-basics">${d.basics.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
  </section>`;

  const rulesBox = renderHouseRulesBox(m, roomMode, roomHouse);

  const sections = d.sections.map((sec, sIdx) => `<section class="gd-sec ${sec.tone || ''}">
    <div class="gd-sec-h">
      <b>${sec.tone === 'dark' ? ic('moon-waning-crescent') + ' ' : sec.tone === 'light' ? ic('white-balance-sunny') + ' ' : ic('cards-playing-outline') + ' '}${esc(sec.title)}</b>
      ${sec.sub ? `<small>${esc(sec.sub)}</small>` : ''}
    </div>
    <div class="gd-list">${sec.cards.map((c, cIdx) => `<article class="gd-item">
      <div class="gd-art"><img src="${c.img}" alt="${esc(c.name)}" width="58" height="87"${sIdx === 0 && cIdx < 4 ? '' : ' loading="lazy"'} draggable="false"></div>
      <div class="gd-txt">
        <div class="gd-ih"><b>${esc(c.name)}</b><span class="gd-tag ${c.tone}">${esc(c.tag)}</span></div>
        <p>${esc(c.desc)}</p>
      </div>
    </article>`).join('')}</div>
  </section>`).join('');

  return `${tabs}<div class="gd-body">${hero}${rulesBox}${sections}</div>`;
}
