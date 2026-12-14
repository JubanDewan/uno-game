// Card+ Poker — Visual Rulebook & Card Combinations Guide for Capsa Banting
import { POKER_MODES, normalizePokerRules, cardSvgUrl } from './engine.js?v=100';

function fanStrip(cards) {
  return `<div class="pk-gfan">${cards.map((c) => `<img src="${cardSvgUrl(c)}" alt="${c}" draggable="false">`).join('')}</div>`;
}

export function renderPokerGuide({ mode = 'capsa', pokerRules = null } = {}) {
  const m = POKER_MODES[mode] || POKER_MODES.capsa;
  const pr = normalizePokerRules(pokerRules);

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

  return `<div class="gd-body pk-guide">
    <div class="gd-hero pk">
      <div class="gd-hero-top">
        <span class="gd-hic pk"><i class="mdi mdi-cards-spade" aria-hidden="true"></i></span>
        <div>
          <h4>${m.name} <span class="gd-act-pill">Mode Room</span></h4>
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
        <li><b>Syarat Reset Meja (Kontrol Baru):</b> Setelah seluruh lawan yang masih aktif <b>Pass</b> berurutan (<b>3× Pass</b> pada 4P, <b>2× Pass</b> pada 3P, atau <b>1× Pass</b> pada 2P), tumpukan meja dibersihkan dan pemain terakhir bebas memulai kombinasi baru (jika pemegang meja sudah habis kartu, kontrol otomatis berpindah ke pemain aktif berikutnya).</li>
        <li><b>Permainan Berlanjut (3–4 Pemain):</b> Jika masih ada lebih dari 2 pemain di meja, ronde <b>belum selesai</b> saat pemain pertama habis kartu! Pemain yang habis duluan langsung meraih peringkat (#1, #2, #3) dan aman dari penalti, sementara pemain tersisa terus bertanding hingga tinggal 1 pemain terakhir.</li>
        <li><b>Catatan Penting:</b> <b>Two Pairs</b> tidak berlaku di Capsa Banting, dan 4 kartu kembar wajib membawa 1 kartu pelengkap (total 5 kartu).</li>
      </ul>
    </div>

    <div class="pk-gbox">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <i class="mdi mdi-trophy-award" style="color:var(--Y);font-size:20px" aria-hidden="true"></i>
        <b>Aturan Meja &amp; Perhitungan Penalti Akhir</b>
      </div>
      <ul class="gd-ul" style="margin:0">
        <li><b>Aturan Meja Ini:</b> ${pr.dealMode === 'deal17' ? 'Variasi 17 Kartu (khusus 3P)' : 'Standar 13 Kartu'} · ${pr.peekReserve ? 'Intip sisa aktif' : 'Sisa tertutup penuh'} · ${pr.dir === -1 ? 'Berlawanan jarum jam (↺)' : 'Searah jarum jam (↻)'}.</li>
        <li><b>Bebas Main Saat Lawan Sisa 1 Kartu:</b> Tidak ada paksaan mengeluarkan kartu tertinggi saat lawan tersisa 1 kartu — kamu bebas menentukan strategi kombinasi atau single apa pun yang sah.</li>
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
    </section>
  </div>`;
}
