// Card+ Poker — Tabbed Visual Rulebook & Guide (Capsa Banting + Cangkulan)
import { POKER_MODES, POKER_MODE_ORDER, normalizePokerRules, cardSvgUrl } from './engine.js?v=101';
import { normalizeCangkulanConfig } from './cangkulan.js?v=101';

function fanStrip(cards) {
  return `<div class="pk-gfan">${cards.map((c) => `<img src="${cardSvgUrl(c)}" alt="${c}" draggable="false">`).join('')}</div>`;
}

function renderCapsaGuide(pr, isRoomMode) {
  const combos = [
    {
      name: 'Single (1 Kartu)',
      tag: '1 Kartu',
      cards: ['3D', 'AS', '2S'],
      desc: 'Satu kartu tunggal. Dikalahkan oleh angka lebih tinggi (3 terlemah → 2 terkuat), atau angka sama dengan kembang lebih tinggi (♦ < ♣ < ♥ < ♠). 3♦ terlemah mutlak, 2♠ terkuat mutlak.'
    },
    {
      name: 'Pair (2 Kartu Kembar)',
      tag: '2 Kartu',
      cards: ['9D', '9S'],
      desc: 'Dua kartu berangka sama. Pair angka lebih besar menang; jika angkanya sama, pemilik kembang Sekop (♠) menang.'
    },
    {
      name: 'Threes (3 Kartu Kembar)',
      tag: '3 Kartu',
      cards: ['QD', 'QC', 'QS'],
      desc: 'Tiga kartu berangka sama. Hanya bisa dikalahkan oleh Threes dengan nilai angka yang lebih tinggi.'
    },
    {
      name: 'Straight (Urutan 5 Kartu)',
      tag: '5 Kartu · #1',
      cards: ['4D', '5C', '6H', '7S', '8D'],
      desc: 'Lima kartu berurutan dengan kembang acak. Kekuatan ditentukan oleh kartu tertinggi dalam urutan (10-J-Q-K-A tertinggi).'
    },
    {
      name: 'Flush (5 Kembang Seragam)',
      tag: '5 Kartu · #2',
      cards: ['3H', '6H', '9H', 'JH', 'KH'],
      desc: 'Lima kartu dengan kembang seragam namun tidak berurutan. Pemenang ditentukan oleh peringkat kembang terlebih dahulu (♦ < ♣ < ♥ < ♠), baru nilai kartu tertinggi.'
    },
    {
      name: 'Full House (3 + 2)',
      tag: '5 Kartu · #3',
      cards: ['KD', 'KC', 'KH', '7D', '7S'],
      desc: 'Gabungan tiga kartu berangka sama ditambah sepasang kartu berangka sama. Kekuatan ditentukan sepenuhnya oleh nilai kelompok tiga kartu tersebut.'
    },
    {
      name: 'Four of a Kind (4 + 1 Pelengkap)',
      tag: '5 Kartu · #4',
      cards: ['AD', 'AC', 'AH', 'AS', '5D'],
      desc: 'Empat kartu berangka sama ditambah 1 kartu pelengkap bebas (tidak boleh keluar 4 kartu sendirian). Kekuatan ditentukan oleh nilai empat kartu kembarnya.'
    },
    {
      name: 'Straight Flush & Royal Flush',
      tag: '5 Kartu · Terkuat',
      cards: ['10S', 'JS', 'QS', 'KS', 'AS'],
      desc: 'Lima kartu berurutan sekaligus kembang seragam! Susunan tertinggi adalah 10-J-Q-K-A seragam (Royal Flush) yang mengalahkan semua kombinasi 5 kartu lainnya.'
    }
  ];

  return `<div class="gd-hero pk">
    <div class="gd-hero-top">
      <span class="gd-hic pk"><i class="mdi mdi-cards-spade" aria-hidden="true"></i></span>
      <div>
        <h4>Capsa Banting ${isRoomMode ? '<span class="gd-act-pill">Mode Room</span>' : ''}</h4>
        <p>2–4 pemain · 52 kartu remi tanpa Joker. Habiskan seluruh kartumu di tangan paling dulu!</p>
      </div>
    </div>
    <div class="gd-facts">
      <div class="gd-fact"><b>52</b><small>Kartu Remi</small></div>
      <div class="gd-fact"><b>13 / 17</b><small>Kartu Awal</small></div>
      <div class="gd-fact"><b>2–4</b><small>Pemain</small></div>
      <div class="gd-fact"><b>Terendah</b><small>Pembuka</small></div>
    </div>
    <ul class="gd-ul">
      <li><b>Urutan Angka (Terendah → Tertinggi):</b> 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, A, <b>2</b> (2 paling kuat, 3 paling lemah).</li>
      <li><b>Urutan Kembang (Terendah → Tertinggi):</b> <b>♦ Wajik</b> &lt; <b>♣ Keriting</b> &lt; <b>♥ Hati</b> &lt; <b>♠ Sekop</b>.</li>
      <li><b>Pembagian 2–4 Pemain:</b> <b>Standar 13 Kartu</b> membagi 13 kartu per orang (sisa 26 kartu di 2P atau 13 kartu di 3P diletakkan tertutup di samping meja, dan kartu teratas bisa diintip). <b>Variasi 17 Kartu (khusus 3P)</b> membagi 51 kartu (17/orang) + 1 sisa tertutup.</li>
      <li><b>Langkah Pembuka Dinamis:</b> Pemegang <b>3♦</b> wajib membuka ronde. Jika 3♦ berada di tumpukan sisa tertutup, giliran pertama otomatis jatuh ke pemegang kartu terendah yang beredar (<b>3♣ → 3♥ → 3♠ → 4♦…</b>) dan wajib menyertakannya.</li>
      <li><b>Syarat Reset Meja (Kontrol Baru):</b> Setelah seluruh lawan yang masih aktif <b>Pass</b> berurutan, tumpukan meja dibersihkan dan pemain terakhir bebas memulai kombinasi baru (jika pemegang meja sudah habis kartu, kontrol berpindah ke pemain aktif berikutnya).</li>
      <li><b>Permainan Berlanjut (3–4 Pemain):</b> Jika masih ada lebih dari 2 pemain, ronde <b>belum selesai</b> saat pemain pertama habis kartu. Pemain yang habis duluan meraih peringkat (#1, #2, #3) aman tanpa penalti, dan ronde terus berjalan hingga tersisa 1 pemain terakhir.</li>
    </ul>
  </div>

  <div class="pk-gbox">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
      <i class="mdi mdi-trophy-award" style="color:var(--Y);font-size:20px" aria-hidden="true"></i>
      <b>Aturan Meja &amp; Perhitungan Penalti Akhir</b>
    </div>
    <ul class="gd-ul" style="margin:0">
      <li><b>Aturan Meja Ini:</b> ${pr.dealMode === 'deal17' ? 'Variasi 17 Kartu (khusus 3P)' : 'Standar 13 Kartu'} · ${pr.peekReserve ? 'Intip sisa aktif' : 'Sisa tertutup penuh'} · Petunjuk kombinasi: <b>${pr.showHint ? 'Aktif' : 'Mati (Belajar Mandiri)'}</b>.</li>
      <li><b>Penalti 1–9 kartu sisa:</b> <b>1 poin</b> penalti per kartu (×1).</li>
      <li><b>Penalti 10–12 kartu sisa:</b> Digandakan menjadi <b>2 poin</b> per kartu (×2).</li>
      <li><b>Penalti 13+ kartu sisa:</b> Dilipatgandakan menjadi <b>3 poin</b> per kartu (×3; misal 13 kartu = 39 poin).</li>
    </ul>
  </div>

  <section class="gd-sec">
    <div class="gd-sec-h"><b>Kombinasi Kartu Sah</b><small>Dari Terlemah → Terkuat</small></div>
    <div class="pk-glist">
      ${combos.map((c) => `<div class="pk-gitem">
        ${fanStrip(c.cards)}
        <div class="pk-gtxt">
          <div class="pk-ghead"><b>${c.name}</b><span class="pk-gtag">${c.tag}</span></div>
          <p class="mut" style="margin:3px 0 0;font-size:12.5px">${c.desc}</p>
        </div>
      </div>`).join('')}
    </div>
  </section>`;
}

function renderCangkulanGuide(cfg, isRoomMode) {
  const emptyLbl = cfg.emptyStockRule === 'PASS'
    ? 'Pass (Lewati Giliran)'
    : cfg.emptyStockRule === 'DISCARD_ANY_NO_WIN'
      ? 'Buang 1 Kartu Bebas (Tidak Menang Trik)'
      : 'Ambil Semua Kartu Meja';
  const endLbl = cfg.endMode === 'LAST_MAN_STANDING'
    ? 'Lanjut Sampai 1 Terakhir'
    : '1 Tercepat Menang (First Out)';

  return `<div class="gd-hero pk">
    <div class="gd-hero-top">
      <span class="gd-hic" style="background:linear-gradient(135deg,#0f766e,#115e59);color:#fff"><i class="mdi mdi-cards-playing-spade-multiple" aria-hidden="true"></i></span>
      <div>
        <h4>Cangkulan ${isRoomMode ? '<span class="gd-act-pill">Mode Room</span>' : ''}</h4>
        <p>2–6 pemain · 52 kartu remi standar. Ikuti simbol kartu di meja, cangkul tumpukan bila tidak punya, dan habiskan kartumu lebih dulu!</p>
      </div>
    </div>
    <div class="gd-facts">
      <div class="gd-fact"><b>52</b><small>Kartu Remi</small></div>
      <div class="gd-fact"><b>${cfg.initialHandSize}</b><small>Kartu Awal</small></div>
      <div class="gd-fact"><b>2–6</b><small>Pemain</small></div>
      <div class="gd-fact"><b>2 → A</b><small>Urutan Nilai</small></div>
    </div>
    <ul class="gd-ul">
      <li><b>Hierarki Nilai Kartu (Terendah → Tertinggi):</b> <b>2</b> (terendah), 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, <b>A</b> (tertinggi = 14).</li>
      <li><b>Simbol Setara (Tanpa Truf):</b> ♠ Sekop, ♥ Hati, ♣ Keriting, dan ♦ Wajik memiliki kekuatan <b>sama rata</b>. Pemenang trik murni ditentukan oleh angka tertinggi pada simbol wajib.</li>
      <li><b>Membuka Trik:</b> Pembuka trik bebas mengeluarkan 1 kartu simbol apa saja (atau mengikuti simbol kartu yang dibuka dari dek jika mode <b>Buka dari Dek</b> aktif).</li>
      <li><b>Wajib Ikuti Simbol &amp; Cangkul:</b> Jika punya simbol yang sama dengan meja, kamu <b>wajib</b> menurunkan salah satu kartu bersimbol tersebut (nilainya bebas lebih besar atau lebih kecil) dan tidak boleh mencangkul. Jika tidak punya, kamu wajib <b>mencangkul</b> dari tumpukan hingga menemukan simbol cocok atau stok habis!</li>
      <li><b>Menang Trik:</b> Setelah semua pemain aktif menyelesaikan giliran, pemilik nilai tertinggi pada simbol wajib memenangkan trik, kartu meja dibuang ke tumpukan mati, dan pemenang berhak membuka simbol trik berikutnya.</li>
    </ul>
  </div>

  <div class="pk-gbox">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
      <i class="mdi mdi-cog-outline" style="color:var(--Y);font-size:20px" aria-hidden="true"></i>
      <b>Aturan Meja Cangkulan Ini</b>
    </div>
    <ul class="gd-ul" style="margin:0">
      <li><b>Kartu Awal:</b> <b>${cfg.initialHandSize} kartu</b> per pemain (sisa kartu menjadi tumpukan cangkulan tertutup).</li>
      <li><b>Pembuka Trik 1:</b> <b>${cfg.openingMode === 'DECK_FLIP' ? 'Buka 1 Kartu dari Dek' : 'Bebas Pilihan Pembuka'}</b>.</li>
      <li><b>Saat Stok Cangkulan Habis:</b> <b>${emptyLbl}</b>.</li>
      <li><b>Batas Cangkul / Giliran:</b> <b>${cfg.maxDrawPerTurn ? `Maksimal ${cfg.maxDrawPerTurn}× (lalu otomatis Pass)` : 'Tanpa Batas (sampai cocok / stok habis)'}</b>.</li>
      <li><b>Kondisi Akhir Ronde:</b> <b>${endLbl}</b>.</li>
    </ul>
  </div>

  <section class="gd-sec">
    <div class="gd-sec-h"><b>Contoh Urutan Nilai &amp; Trik</b><small>Simbol Wajib: ♠ Sekop</small></div>
    <div class="pk-glist">
      <div class="pk-gitem">
        ${fanStrip(['2S', '7S', 'JS', 'KS', 'AS'])}
        <div class="pk-gtxt">
          <div class="pk-ghead"><b>Urutan Kekuatan Cangkulan</b><span class="pk-gtag">2 (Terendah) → A (Terkuat)</span></div>
          <p class="mut" style="margin:3px 0 0;font-size:12.5px">Berbeda dari Capsa Banting, di Cangkulan angka <b>2 adalah kartu terendah</b> dan <b>As (A) adalah kartu terkuat</b>!</p>
        </div>
      </div>
      <div class="pk-gitem">
        ${fanStrip(['5H', 'QH', 'AH'])}
        <div class="pk-gtxt">
          <div class="pk-ghead"><b>Resolusi Trik Simbol Sama</b><span class="pk-gtag">A♥ Menang Trik</span></div>
          <p class="mut" style="margin:3px 0 0;font-size:12.5px">Semua pemain yang punya ♥ wajib menurunkan ♥. Pemilik <b>A♥</b> memenangkan trik dan memimpin giliran berikutnya.</p>
        </div>
      </div>
    </div>
  </section>`;
}

export function renderPokerGuide({ viewMode = null, mode = 'capsa', pokerRules = null, cangkulanConfig = null } = {}) {
  const roomMode = POKER_MODES[mode] ? mode : 'capsa';
  const activeTab = POKER_MODES[viewMode] ? viewMode : roomMode;
  const pr = normalizePokerRules(pokerRules);
  const ck = normalizeCangkulanConfig(cangkulanConfig, 4);

  const tabsHtml = `<div class="gd-tabs" role="tablist" aria-label="Pilih panduan mode Poker">
    ${POKER_MODE_ORDER.map((id) => {
      const m = POKER_MODES[id];
      const sel = id === activeTab;
      const isRm = id === roomMode;
      const icName = id === 'cangkulan' ? 'cards-playing-spade-multiple' : 'cards-spade';
      return `<button type="button" class="gd-tab ${id === 'cangkulan' ? 'ck' : 'pk'} ${sel ? 'sel' : ''}" role="tab" aria-selected="${sel}" onclick="A.pokerGuideTab('${id}')"><i class="mdi mdi-${icName}" aria-hidden="true"></i> ${m.name}${isRm ? ' <span class="gd-dot" title="Mode Room"></span>' : ''}</button>`;
    }).join('')}
  </div>`;

  const body = activeTab === 'cangkulan'
    ? renderCangkulanGuide(ck, roomMode === 'cangkulan')
    : renderCapsaGuide(pr, roomMode === 'capsa');

  return `<div class="gd-body pk-guide">${tabsHtml}${body}</div>`;
}
