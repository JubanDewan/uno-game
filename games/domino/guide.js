// Card+ Domino Gaple — Visual Rulebook & Card Guide (lazy-loaded with Domino)
const BASE = 'card_plus_domino_assets';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ic = (n) => `<i class="mdi mdi-${n}" aria-hidden="true"></i>`;
const tileImg = (a, b, th = 'gaple_indonesia') => `${BASE}/tiles/${th}/svg/domino_${a}_${b}.svg`;

export function renderDominoGuide({ mode = 'gaple', domRules = { opening: 'winner', balakBonus: true }, tileTheme = 'gaple_indonesia' } = {}) {
  const th = tileTheme || 'gaple_indonesia';
  const modeInfo = mode === 'team2v2'
    ? { title: 'Domino Gaple · Pasangan 2v2', desc: '4 pemain membentuk 2 tim berseberangan (Tim A vs Tim B). Semua 28 kartu habis dibagikan (7 kartu/orang), menang pertama mencapai 100 poin!', facts: [['28', 'Total Kartu'], ['7', 'Kartu Awal'], ['4 (2v2)', 'Pemain'], ['100', 'Target Poin']] }
    : mode === 'quick'
      ? { title: 'Domino Gaple · 1 Ronde Cepat', desc: '2–4 pemain langsung memperebutkan kemenangan dalam 1 ronde singkat. Cocok untuk permainan cepat!', facts: [['28', 'Total Kartu'], ['7', 'Kartu Awal'], ['2–4', 'Pemain'], ['1 Ronde', 'Format']] }
      : { title: 'Domino Gaple · Individu', desc: '2–4 pemain menyambung ujung angka sama hingga kartu habis atau meja buntu. Kumpulkan poin hingga 100!', facts: [['28', 'Total Kartu'], ['7', 'Kartu Awal'], ['2–4', 'Pemain'], ['100', 'Target Poin']] };

  const openTxt = domRules && domRules.opening === 'balak6'
    ? 'Selalu dibuka pemegang Balak 6|6 (atau balak tertinggi)'
    : 'Ronde 1 oleh pemegang Balak 6|6 · Ronde 2+ pemenang sebelumnya bebas buka';
  const balakTxt = domRules && domRules.balakBonus
    ? 'Aktif: menutup ronde dengan kartu Balak menggandakan poin ronde (×2)!'
    : 'Nonaktif: poin ronde dihitung normal tanpa pengganda balak.';

  return `<div class="gd-body dom-guide">
    <section class="gd-hero dom">
      <div class="gd-hero-top">
        <span class="gd-hic dom">${ic('cards-variant')}</span>
        <div style="min-width:0;flex:1">
          <h4>${esc(modeInfo.title)} <span class="gd-act-pill">Mode Room</span></h4>
          <p>${esc(modeInfo.desc)}</p>
        </div>
      </div>
      <div class="gd-facts">${modeInfo.facts.map(([v, l]) => `<div class="gd-fact"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      <ul class="gd-ul">
        <li><b>28 Kartu Lengkap:</b> 21 kartu dengan dua angka berbeda dan <b>7 kartu Balak</b> (angka kembar 0|0 sampai 6|6).</li>
        <li><b>Format 4 Pemain:</b> Tiap pemain mendapat 7 kartu (tumpukan cadangan kosong). Jika tidak punya jalan, langsung tekan <b>Lewat</b>.</li>
        <li><b>Format 2–3 Pemain:</b> Tiap pemain mendapat 7 kartu, sisa kartu menjadi <b>Tumpukan Cadangan</b>. Jika buntu giliran, <b>wajib mengambil 1 per 1</b> sampai cocok atau tumpukan habis sebelum Lewat.</li>
      </ul>
    </section>

    <section class="gd-rule-pill dom-rp">
      ${ic('tune-variant')}
      <div>
        <b>Aturan Meja Aktif</b><br>
        <small class="mut">• Pembuka ronde: ${esc(openTxt)}<br>• Bonus Tutup Balak: ${esc(balakTxt)}</small>
      </div>
    </section>

    <section class="gd-sec">
      <div class="gd-sec-h"><b>${ic('cards-outline')} Jenis Kartu &amp; Peletakan di Meja</b><small>Tetap 2 ujung terbuka</small></div>
      <div class="gd-list">
        <article class="gd-item">
          <div class="gd-art dom-art"><img src="${tileImg(6, 6, th)}" alt="Balak 6|6" draggable="false"></div>
          <div class="gd-txt">
            <div class="gd-ih"><b>Balak 6|6 (Pembuka Ronde 1)</b><span class="gd-tag atk">Wajib Buka</span></div>
            <p>Pada ronde pembuka, pemegang <b>6|6</b> wajib menurunkannya pertama kali. Jika bermain 2–3 orang dan 6|6 ada di cadangan, giliran jatuh ke balak tertinggi berikutnya (5|5, 4|4, dst.).</p>
          </div>
        </article>
        <article class="gd-item">
          <div class="gd-art dom-art"><img src="${tileImg(4, 4, th)}" alt="Kartu Balak" draggable="false"></div>
          <div class="gd-txt">
            <div class="gd-ih"><b>Kartu Balak (0|0 – 6|6)</b><span class="gd-tag wld">Melintang</span></div>
            <p>Diletakkan <b>melintang tegak lurus</b> sebagai penanda rantai dan <b>tidak membuka cabang baru</b> (tetap hanya 2 ujung aktif). Menutup ronde dengan balak memberi <b>Bonus ×2</b> bila aktif!</p>
          </div>
        </article>
        <article class="gd-item">
          <div class="gd-art dom-art horiz"><img src="${tileImg(2, 5, th)}" alt="Kartu Biasa" draggable="false"></div>
          <div class="gd-txt">
            <div class="gd-ih"><b>Kartu Biasa (21 Kartu)</b><span class="gd-tag act">Memanjang</span></div>
            <p>Disusun <b>memanjang mengikuti arah rantai</b> dengan angka yang sama saling menempel di ujung kiri atau kanan. Bila cocok di kedua ujung, kamu bisa memilih mau pasang di Kiri atau Kanan.</p>
          </div>
        </article>
        <article class="gd-item">
          <div class="gd-art dom-art"><img src="${tileImg(0, 0, th)}" alt="Balak Kosong" draggable="false"></div>
          <div class="gd-txt">
            <div class="gd-ih"><b>Balak 0|0 (Kosong-Kosong)</b><span class="gd-tag num">0 Titik</span></div>
            <p>Bernilai 0 bulatan saat dihitung buntu, namun tetap hati-hati terhadap <b>Balak Mati</b> jika lawan menutup permainan sementara kamu masih memegang 6|6 atau 0|0.</p>
          </div>
        </article>
      </div>
    </section>

    <section class="gd-sec">
      <div class="gd-sec-h"><b>${ic('trophy-outline')} Cara Menang, Buntu &amp; Skor</b><small>Wajib jalan &amp; adil</small></div>
      <div class="dom-gbox">
        <ul class="gd-ul" style="margin:0">
          <li><b>Domino (Kartu Habis):</b> Pemain pertama yang menghabiskan seluruh kartunya langsung memenangkan ronde.</li>
          <li><b>Buntu / Mati Jalan (Gaple!):</b> Jika kedua ujung angka sudah muncul <b>7 kali di papan</b> atau semua pemain tak punya langkah sah saat cadangan kosong, pemenang ditentukan dari <b>total bulatan sisa paling sedikit</b>.</li>
          <li><b>Aturan Seri (Tie-Breaker):</b> Jika total bulatan sama, pemenang ditentukan dari <b>kartu satuan terkecil</b>, lalu <b>jumlah balak paling sedikit</b>.</li>
          <li><b>Poin Kemenangan:</b> Pemenang memperoleh poin sebesar <b>total seluruh bulatan sisa di tangan pemain kalah</b> (di 2v2: total bulatan tim lawan) menuju target <b>100 poin</b>.</li>
          <li><b>Wajib Jalan:</b> Selama punya kartu cocok, pemain dilarang sengaja lewat atau mengambil cadangan; kartu yang tidak cocok akan otomatis ditolak.</li>
        </ul>
      </div>
    </section>
  </div>`;
}
