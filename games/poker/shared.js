// Card+ Poker — Lightweight Shared Core: Constants, Pickers, Lobby, Scrollbar, Deal Anim & Menu Extras
// Zero static imports of Capsa engine, Cangkulan engine, Bot AI, Guide, or 3D FX!

export const POKER_MODES = {
  capsa: {
    id: 'capsa',
    name: 'Capsa Banting',
    short: 'Capsa',
    minP: 2,
    maxP: 4,
    cardsPerPlayer: 13,
    desc: '2–4 pemain · Standar 13 kartu (atau 17 kartu khusus 3 pemain). Habiskan kartu lebih dulu dengan kombinasi lebih kuat!'
  },
  cangkulan: {
    id: 'cangkulan',
    name: 'Cangkulan',
    short: 'Cangkulan',
    minP: 2,
    maxP: 6,
    cardsPerPlayer: 5,
    desc: '2–6 pemain · Ikuti simbol meja (2 terendah → A tertinggi), cangkul dari tumpukan jika tidak punya simbol yang cocok!'
  }
};
export const POKER_MODE_ORDER = ['capsa', 'cangkulan'];

export const DEFAULT_POKER_RULES = { dir: 1, dealMode: 'std13', peekReserve: true, showHint: false };
export function normalizePokerRules(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    dir: r.dir === -1 ? -1 : 1,
    dealMode: r.dealMode === 'deal17' ? 'deal17' : 'std13',
    peekReserve: r.peekReserve === undefined ? true : Boolean(r.peekReserve),
    showHint: Boolean(r.showHint)
  };
}
export function cardsPerPlayerFor(playerCount, pokerRules) {
  const pr = normalizePokerRules(pokerRules);
  return (playerCount === 3 && pr.dealMode === 'deal17') ? 17 : 13;
}

export const DEFAULT_CANGKULAN_CONFIG = {
  useJokers: false,
  initialHandSize: 5,
  openingMode: 'PLAYER_CHOICE',
  endMode: 'FIRST_OUT',
  emptyStockRule: 'TAKE_TABLE_CARDS',
  maxDrawPerTurn: null,
  dir: 1
};
export function normalizeCangkulanConfig(raw = {}, playerCount = 4) {
  const r = raw && typeof raw === 'object' ? raw : {};
  let handSize = Number(r.initialHandSize);
  if (![4, 5, 7].includes(handSize)) handSize = 5;
  const safePlayers = Math.max(2, Math.min(6, Number(playerCount) || 4));
  while (safePlayers * handSize > 48 && handSize > 4) handSize = handSize === 7 ? 5 : 4;
  const openingMode = r.openingMode === 'DECK_FLIP' ? 'DECK_FLIP' : 'PLAYER_CHOICE';
  const endMode = r.endMode === 'LAST_MAN_STANDING' ? 'LAST_MAN_STANDING' : 'FIRST_OUT';
  const emptyStockRule = ['TAKE_TABLE_CARDS', 'PASS', 'DISCARD_ANY_NO_WIN'].includes(r.emptyStockRule)
    ? r.emptyStockRule : 'TAKE_TABLE_CARDS';
  let maxDrawPerTurn = null;
  if (r.maxDrawPerTurn != null && r.maxDrawPerTurn !== '' && r.maxDrawPerTurn !== 0) {
    const m = Math.floor(Number(r.maxDrawPerTurn));
    if (Number.isFinite(m) && m >= 1) maxDrawPerTurn = m;
  }
  return { useJokers: false, initialHandSize: handSize, openingMode, endMode, emptyStockRule, maxDrawPerTurn, dir: r.dir === -1 ? -1 : 1 };
}

export const BOT_DIFFS = {
  easy: { n: 'Santai', d: 'Bermain kasual, cocok untuk latihan membaca kartu.' },
  normal: { n: 'Normal', d: 'Menjaga tempo bermain, memilih kartu hemat dan efisien.' },
  smart: { n: 'Pintar', d: 'Mengatur kontrol meja, membaca simbol kosong lawan, dan menghemat kartu besar.' }
};
export const BOT_DIFF_ORDER = ['easy', 'normal', 'smart'];

const SUIT_FILE = { D: 'diamonds', C: 'clubs', H: 'hearts', S: 'spades' };
const SUIT_SYM = { D: '♦', C: '♣', H: '♥', S: '♠' };
export const cardRank = (c) => (c ? String(c).slice(0, -1) : '');
export const cardSuit = (c) => (c ? String(c).slice(-1) : '');
export const cardLabel = (c) => `${cardRank(c)}${SUIT_SYM[cardSuit(c)] || ''}`;
export function cardSvgUrl(c) {
  if (!c || c === 'back') return 'poker_cards_assets/svg/back_red.svg';
  const sf = SUIT_FILE[cardSuit(c)] || 'spades';
  return `poker_cards_assets/svg/${sf}_${cardRank(c)}.svg`;
}


export const POKER_BACKS = {
  back_red: { n: 'Merah Kasino', url: 'poker_cards_assets/svg/back_red.svg' },
  back_blue: { n: 'Biru Kasino', url: 'poker_cards_assets/svg/back_blue.svg' }
};
export const POKER_BACK_ORDER = ['back_red', 'back_blue'];

export const POKER_TABLES = {
  table_domino_emerald: { n: 'Emerald' },
  table_domino_teak: { n: 'Kayu Teak' },
  table_domino_royal: { n: 'Royal' }
};
export const POKER_TABLE_ORDER = ['table_domino_emerald', 'table_domino_teak', 'table_domino_royal'];

export function getPokerBack(st) {
  const v = st && st.get ? st.get('cardplus_poker_back') : null;
  return POKER_BACKS[v] ? v : 'back_red';
}
export function setPokerBack(id, st) {
  if (!POKER_BACKS[id]) return;
  if (st && st.set) st.set('cardplus_poker_back', id);
}
export function getPokerBackUrl(st) {
  return (POKER_BACKS[getPokerBack(st)] || POKER_BACKS.back_red).url;
}
export function getPokerTable(st) {
  const v = st && st.get ? st.get('cardplus_poker_table') : null;
  return POKER_TABLES[v] ? v : 'table_domino_emerald';
}
export function setPokerTable(id, st) {
  if (!POKER_TABLES[id]) return;
  if (st && st.set) st.set('cardplus_poker_table', id);
}

export function tableBgUrl(tbId, port = innerHeight > innerWidth) {
  const id = POKER_TABLES[tbId] ? tbId : 'table_domino_emerald';
  return `card_plus_domino_assets/tables/webp/${port ? `portrait/${id}_portrait` : `landscape/${id}`}.webp`;
}

// ===== Poker Mode & Rules Picker Modal (Capsa Banting + Cangkulan) =====
export function openPokerModePicker({ forLobby = false, forSolo = false, savedPw = '', opener = null, S = null, onConfirm, ic, esc }) {
  const d = document.querySelector('#dlg');
  if (!d || d.firstChild) return;
  const curMode = forLobby && S ? (S.mode || 'capsa') : 'capsa';
  const curRules = forLobby && S ? normalizePokerRules(S.pokerRules) : { ...DEFAULT_POKER_RULES };
  const curCk = forLobby && S ? normalizeCangkulanConfig(S.config || S.cangkulanConfig, (S.players && S.players.length) || 4) : { ...DEFAULT_CANGKULAN_CONFIG };
  let selMode = POKER_MODES[curMode] ? curMode : 'capsa';
  let dir = curRules.dir;
  let dealMode = curRules.dealMode;
  let peekReserve = curRules.peekReserve;
  let showHint = curRules.showHint;
  let ckHandSize = curCk.initialHandSize;
  let ckOpening = curCk.openingMode;
  let ckEndMode = curCk.endMode;
  let ckEmpty = curCk.emptyStockRule;
  let ckMaxDraw = curCk.maxDrawPerTurn;

  const close = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    if (opener && opener.isConnected && opener.focus) opener.focus();
  };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  const pwField = (forLobby || forSolo) ? '' : `<div class="pwbox"><label class="mut" for="rpw">${ic('lock-outline')} Password room <small>(opsional)</small></label><div class="pwrow"><input id="rpw" type="password" maxlength="20" placeholder="Kosongkan jika tanpa password" autocomplete="new-password" value="${esc(savedPw)}"><button type="button" class="ib pwvis" id="rpwv" aria-label="Tampilkan password">${ic('eye')}</button></div><small class="mut">Pemain yang masuk lewat link undangan langsung masuk tanpa password.</small></div>`;

  const renderModal = () => {
    const modeCards = POKER_MODE_ORDER.map((id) => {
      const m = POKER_MODES[id];
      const cls = id === 'cangkulan' ? 'pk-ck' : 'pk-c';
      const icon = id === 'cangkulan' ? 'cards-playing-spade-multiple' : 'cards-spade';
      return `<button type="button" class="mopt ${cls} ${selMode === id ? 'cur' : ''}" data-pk-m="${id}">
        <span class="mic" aria-hidden="true">${ic(icon)}</span>
        <span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span>
        ${selMode === id ? '<span class="mact">Dipilih</span>' : ''}
      </button>`;
    }).join('');

    const capsaOptsHtml = `<div class="pk-theme-bar" style="margin-top:4px">
      <small>Pembagian Kartu (untuk 2–4 Pemain)</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${dealMode === 'std13' ? 'sel' : ''}" data-pdeal="std13">${ic('cards-outline')} Standar 13 Kartu</button>
        <button type="button" class="pk-pill ${dealMode === 'deal17' ? 'sel' : ''}" data-pdeal="deal17">${ic('cards-playing')} 17 Kartu (Khusus 3P)</button>
      </div>
      <small style="margin-top:5px;font-weight:500;opacity:.88">${dealMode === 'deal17' ? '3 pemain dapat 17 kartu/orang + 1 sisa tertutup. 2P/4P tetap 13 kartu.' : '2P: 13 kartu + 26 sisa tertutup · 3P: 13 kartu + 13 sisa tertutup · 4P: 13 kartu habis.'}</small>
      <small style="margin-top:8px">Intip Kartu Sisa Teratas (Mode 2–3 Pemain)</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${peekReserve ? 'sel' : ''}" data-ppeek="1">${ic('eye-outline')} Bisa Diintip</button>
        <button type="button" class="pk-pill ${!peekReserve ? 'sel' : ''}" data-ppeek="0">${ic('eye-off-outline')} Tertutup Penuh</button>
      </div>
      <small style="margin-top:8px">Tombol Petunjuk Kombinasi (Cari Kombinasi Sah)</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${!showHint ? 'sel' : ''}" data-phint="0">${ic('lightbulb-off-outline')} Mati (Default)</button>
        <button type="button" class="pk-pill ${showHint ? 'sel' : ''}" data-phint="1">${ic('lightbulb-on-outline')} Aktif</button>
      </div>
      <small style="margin-top:8px">Arah Putaran Giliran</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${dir === 1 ? 'sel' : ''}" data-pdir="1">${ic('rotate-right')} Searah</button>
        <button type="button" class="pk-pill ${dir === -1 ? 'sel' : ''}" data-pdir="-1">${ic('rotate-left')} Berlawanan</button>
      </div>
    </div>`;

    const cangkulanOptsHtml = `<div class="pk-theme-bar" style="margin-top:4px">
      <small>Jumlah Kartu Awal (2–6 Pemain)</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${ckHandSize === 4 ? 'sel' : ''}" data-ckh="4">4 Kartu</button>
        <button type="button" class="pk-pill ${ckHandSize === 5 ? 'sel' : ''}" data-ckh="5">5 Kartu (Default)</button>
        <button type="button" class="pk-pill ${ckHandSize === 7 ? 'sel' : ''}" data-ckh="7">7 Kartu</button>
      </div>
      <small style="margin-top:8px">Pembukaan Trik Pertama</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${ckOpening === 'PLAYER_CHOICE' ? 'sel' : ''}" data-cko="PLAYER_CHOICE">Bebas Pilih Pembuka</button>
        <button type="button" class="pk-pill ${ckOpening === 'DECK_FLIP' ? 'sel' : ''}" data-cko="DECK_FLIP">Buka 1 Kartu Dek</button>
      </div>
      <small style="margin-top:8px">Saat Stok Cangkulan Habis</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${ckEmpty === 'TAKE_TABLE_CARDS' ? 'sel' : ''}" data-cke="TAKE_TABLE_CARDS">Ambil Kartu Meja</button>
        <button type="button" class="pk-pill ${ckEmpty === 'PASS' ? 'sel' : ''}" data-cke="PASS">Pass</button>
        <button type="button" class="pk-pill ${ckEmpty === 'DISCARD_ANY_NO_WIN' ? 'sel' : ''}" data-cke="DISCARD_ANY_NO_WIN">Buang Bebas</button>
      </div>
      <small style="margin-top:8px">Kondisi Akhir Ronde</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${ckEndMode === 'FIRST_OUT' ? 'sel' : ''}" data-ckend="FIRST_OUT">1 Tercepat Menang</button>
        <button type="button" class="pk-pill ${ckEndMode === 'LAST_MAN_STANDING' ? 'sel' : ''}" data-ckend="LAST_MAN_STANDING">Sampai 1 Terakhir</button>
      </div>
      <small style="margin-top:8px">Batas Cangkul per Giliran</small>
      <div class="pk-pills">
        <button type="button" class="pk-pill ${ckMaxDraw == null ? 'sel' : ''}" data-ckm="0">Tanpa Batas</button>
        <button type="button" class="pk-pill ${ckMaxDraw === 3 ? 'sel' : ''}" data-ckm="3">Maks 3×</button>
        <button type="button" class="pk-pill ${ckMaxDraw === 5 ? 'sel' : ''}" data-ckm="5">Maks 5×</button>
      </div>
    </div>`;

    d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="pkmt"><div class="dbox mpick">
      <div class="dic" aria-hidden="true">${ic(forSolo && !forLobby ? 'robot-happy' : (selMode === 'cangkulan' ? 'cards-playing-spade-multiple' : 'cards-spade'))}</div>
      <h3 id="pkmt">${forLobby ? 'Mode &amp; Aturan Poker' : (forSolo ? 'Pilih Mode Poker · Singleplayer' : 'Buat Room Kartu Poker')}</h3>
      <p>${selMode === 'cangkulan' ? 'Atur permainan Cangkulan (2–6 pemain, 52 kartu standar 2→A, simbol setara).' : 'Atur permainan Capsa Banting (2–4 pemain, pembagian kartu & opsi petunjuk).'}</p>
      ${pwField}
      <div class="mopts">
        ${modeCards}
        ${selMode === 'cangkulan' ? cangkulanOptsHtml : capsaOptsHtml}
      </div>
      <div class="drow">
        <button type="button" id="pkno">Batal</button>
        <button type="button" class="p" id="pkgo">${ic('check-bold')} ${forLobby ? 'Simpan' : 'Lanjut'}</button>
      </div>
    </div></div>`;

    const rpw = d.querySelector('#rpw'), rpwv = d.querySelector('#rpwv');
    if (rpw && rpwv) {
      rpwv.onclick = () => {
        const show = rpw.type === 'password';
        rpw.type = show ? 'text' : 'password';
        rpwv.innerHTML = ic(show ? 'eye-off' : 'eye');
      };
    }
    const bindOpt = (sel, fn) => {
      d.querySelectorAll(sel).forEach((b) => {
        b.onclick = () => {
          if (rpw) savedPw = rpw.value;
          fn(b);
          renderModal();
        };
      });
    };
    bindOpt('[data-pk-m]', (b) => { selMode = b.dataset.pkM; });
    bindOpt('[data-pdeal]', (b) => { dealMode = b.dataset.pdeal === 'deal17' ? 'deal17' : 'std13'; });
    bindOpt('[data-ppeek]', (b) => { peekReserve = b.dataset.ppeek === '1'; });
    bindOpt('[data-phint]', (b) => { showHint = b.dataset.phint === '1'; });
    bindOpt('[data-pdir]', (b) => { dir = Number(b.dataset.pdir) === -1 ? -1 : 1; });
    bindOpt('[data-ckh]', (b) => { ckHandSize = Number(b.dataset.ckh) || 5; });
    bindOpt('[data-cko]', (b) => { ckOpening = b.dataset.cko === 'DECK_FLIP' ? 'DECK_FLIP' : 'PLAYER_CHOICE'; });
    bindOpt('[data-cke]', (b) => { ckEmpty = b.dataset.cke || 'TAKE_TABLE_CARDS'; });
    bindOpt('[data-ckend]', (b) => { ckEndMode = b.dataset.ckend === 'LAST_MAN_STANDING' ? 'LAST_MAN_STANDING' : 'FIRST_OUT'; });
    bindOpt('[data-ckm]', (b) => { const n = Number(b.dataset.ckm); ckMaxDraw = n > 0 ? n : null; });

    d.querySelector('#pkno').onclick = close;
    d.querySelector('#pkgo').onclick = () => {
      const pw = rpw ? rpw.value.trim().slice(0, 20) : '';
      close();
      onConfirm({
        mode: selMode,
        pokerRules: { dir, dealMode, peekReserve, showHint },
        cangkulanConfig: normalizeCangkulanConfig({
          initialHandSize: ckHandSize,
          openingMode: ckOpening,
          endMode: ckEndMode,
          emptyStockRule: ckEmpty,
          maxDrawPerTurn: ckMaxDraw,
          dir: 1
        }, (S && S.players && S.players.length) || 4),
        pw
      });
    };
    d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  };

  renderModal();
  document.addEventListener('keydown', kd);
  const first = d.querySelector('#pkgo');
  if (first) first.focus();
}

// ===== Dedicated Poker Lobby Page Renderer (Capsa Banting + Cangkulan) =====
export function renderPokerLobby({ S, room, pid, bar, guest, speakers, vPeers, avatar, colOf, ic, esc, st }) {
  const solo = !!S.solo, host = S.host === pid;
  const isCk = S.mode === 'cangkulan';
  const meta = POKER_MODES[S.mode] || POKER_MODES.capsa;
  const pr = normalizePokerRules(S.pokerRules);
  const np = S.players.length;
  const ckCfg = isCk ? normalizeCangkulanConfig(S.config || S.cangkulanConfig, Math.max(2, np)) : null;
  const curBack = getPokerBack(st);
  const curTable = getPokerTable(st);
  const needP = Math.max(2, meta.minP || 2);
  const canStart = np >= needP && np <= meta.maxP;

  let dealSummary = '';
  let badgesHtml = '';
  let extraLobbyCtrl = '';

  if (isCk) {
    const stockStart = Math.max(0, 52 - np * ckCfg.initialHandSize - (ckCfg.openingMode === 'DECK_FLIP' ? 1 : 0));
    const emptyTag = ckCfg.emptyStockRule === 'PASS' ? 'Stok Habis: Pass' : ckCfg.emptyStockRule === 'DISCARD_ANY_NO_WIN' ? 'Stok Habis: Buang' : 'Stok Habis: Ambil Meja';
    dealSummary = np < 2
      ? 'Butuh 2–6 pemain · 52 kartu remi standar'
      : `${np} pemain · ${ckCfg.initialHandSize} kartu/orang · ${stockStart} stok cangkulan`;
    badgesHtml = `<div class="badges">
      <span class="mbadge ck">${ic('cards-playing-spade-multiple')} Cangkulan</span>
      <span class="mbadge std">${ic('cards-outline')} ${ckCfg.initialHandSize} Kartu</span>
      <span class="mbadge std">${ic('layers-triple-outline')} ${emptyTag}</span>
      <span class="mbadge ${ckCfg.endMode === 'LAST_MAN_STANDING' ? 'hr' : 'std'}">${ckCfg.endMode === 'LAST_MAN_STANDING' ? 'Sampai 1 Terakhir' : '1 Tercepat'}</span>
      ${ckCfg.openingMode === 'DECK_FLIP' ? '<span class="mbadge hr">Buka Dek</span>' : ''}
      ${S.locked ? `<span class="mbadge lk">${ic('lock')} Terkunci</span>` : ''}
    </div>`;
  } else {
    const perP = cardsPerPlayerFor(np, pr);
    const remCnt = Math.max(0, 52 - np * perP);
    dealSummary = np < 2
      ? 'Butuh 2–4 pemain · 52 kartu remi'
      : `${np} pemain · ${perP} kartu/orang${remCnt > 0 ? ` + ${remCnt} sisa tertutup` : ' (52 habis)'} · ${Math.max(1, np - 1)}× Pass reset meja`;
    badgesHtml = `<div class="badges">
      <span class="mbadge pk">${ic('cards-spade')} ${esc(meta.name)}</span>
      ${pr.dealMode === 'deal17' ? `<span class="mbadge hr">${ic('cards-playing')} 17 Kartu (3P)</span>` : `<span class="mbadge std">${ic('cards-outline')} 13 Kartu</span>`}
      <span class="mbadge std">${ic(pr.dir === -1 ? 'rotate-left' : 'rotate-right')} ${pr.dir === -1 ? 'Berlawanan' : 'Searah'}</span>
      ${pr.showHint ? `<span class="mbadge hr">${ic('lightbulb-on-outline')} Petunjuk Aktif</span>` : ''}
      ${S.locked ? `<span class="mbadge lk">${ic('lock')} Terkunci</span>` : ''}
    </div>`;
    if (host) {
      extraLobbyCtrl = `<div class="pk-lobby-tog">
        <div><span>${ic('lightbulb-on-outline')} Petunjuk Kombinasi Capsa</span><small>${pr.showHint ? 'Tombol Petunjuk ditampilkan di meja' : 'Nonaktif (default) agar pemain belajar langsung'}</small></div>
        <button type="button" class="gtog ${pr.showHint ? 'on' : ''}" aria-pressed="${pr.showHint}" onclick="A.pokerToggleHint()"><em>${pr.showHint ? 'Aktif' : 'Mati'}</em></button>
      </div>`;
    }
  }

  const themePickerHtml = `<div class="pk-theme-bar">
    <small>Punggung Kartu Remi</small>
    <div class="pk-pills">${POKER_BACK_ORDER.map((k) => `<button type="button" class="pk-pill ${curBack === k ? 'sel' : ''}" onclick="A.pokerBack('${k}')">${POKER_BACKS[k].n}</button>`).join('')}</div>
    <small style="margin-top:7px">Meja Permainan</small>
    <div class="pk-pills">${POKER_TABLE_ORDER.map((k) => `<button type="button" class="pk-pill ${curTable === k ? 'sel' : ''}" onclick="A.pokerTable('${k}')">${POKER_TABLES[k].n}</button>`).join('')}</div>
  </div>`;

  if (solo) {
    const curDiff = S.diff || 'normal';
    const botCnt = S.players.filter((p) => p.bot).length;
    const canAdd = np < meta.maxP;
    const canRem = botCnt > 1;
    return `${bar}<div class="lgrid"><div class="card codec solo-card">
      <div class="mut" style="font-size:13px">Lobi Singleplayer · ${esc(meta.name)} (${meta.minP}–${meta.maxP} Pemain)</div>
      <div class="solo-cnt"><b>${np}<span>/${meta.maxP}</span></b><small>${esc(dealSummary)}</small></div>
      ${badgesHtml}
      <div class="solo-diff">
        <div class="mut" style="font-size:12px;margin-bottom:4px">Tingkat kesulitan Bot ${esc(meta.short)}</div>
        <div class="swseg3" role="group" aria-label="Tingkat kesulitan Bot">${BOT_DIFF_ORDER.map((k) => `<button type="button" class="gbtn ${curDiff === k ? 'sel' : ''}" aria-pressed="${curDiff === k}" onclick="A.setSoloDiff('${k}')">${BOT_DIFFS[k].n}</button>`).join('')}</div>
        <div class="mut" style="font-size:11.5px;margin-top:4px">${esc((BOT_DIFFS[curDiff] && BOT_DIFFS[curDiff].d) || '')}</div>
      </div>
      ${extraLobbyCtrl}
      <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
        <button type="button" class="p" onclick="A.addBot()" ${canAdd ? '' : 'disabled'}>${ic('robot-happy-outline')} Tambah bot</button>
        <button type="button" onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>
      </div>
      ${themePickerHtml}
    </div>
    <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${p.bot ? 'bot-pcd' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.18).toFixed(2)}s">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${p.bot ? `<span class="bot-tag">BOT</span><button type="button" class="ib bot-rm" onclick="A.removeBot('${p.id}')" aria-label="Hapus ${esc(p.name)}" ${canRem ? '' : 'disabled'}>${ic('close')}</button>` : ic('crown')}</div>`).join('')}</div>
    <button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${canStart ? '' : 'disabled'}>${ic('play')} Mulai ${esc(meta.name)} (${np}P)</button>
    <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan ${esc(meta.name)}</button></div></div>`;
  }

  const waitAnim = isCk
    ? `<div class="waitcards" aria-hidden="true"><span>A♠</span><span>K♥</span><span>Q♦</span></div>`
    : `<div class="waitcards" aria-hidden="true"><span>3♦</span><span>A♠</span><span>2♠</span></div>`;
  return `${bar}<div class="lgrid"><div class="card codec">
    <div class="mut" style="font-size:13px">Kode room · ${esc(meta.name)} (${meta.minP}–${meta.maxP} Pemain)</div>
    <div class="code">${esc(room)}</div>
    ${badgesHtml}
    <div class="mut" style="font-size:13px;margin-top:6px">Bagikan link atau kode ke temanmu · ${esc(dealSummary)}</div>
    ${S.locked ? `<div class="mut" style="font-size:12px;margin-top:3px">${ic('shield-key-outline')} Masuk lewat link undangan tidak perlu password</div>` : ''}
    ${extraLobbyCtrl}
    <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
      <button class="p" onclick="A.copyLink(this)">${ic('link-variant')} Salin link</button>
      <button class="g" onclick="A.shareLink(this)">${ic('share-variant')} Bagikan</button>
      <button onclick="A.copy(this)">${ic('content-copy')} Salin kode</button>
      ${!guest && np < meta.maxP ? `<button onclick="A.inviteModal()">${ic('account-plus')} Undang teman</button>` : ''}
      ${host ? `<button onclick="A.roomPassModal()">${ic(S.locked ? 'lock-reset' : 'lock-plus-outline')} ${S.locked ? 'Password' : 'Pasang password'}</button><button onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>` : ''}
    </div>
    ${themePickerHtml}
  </div>
  <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.25).toFixed(2)}s;cursor:pointer" onclick="A.viewProf('${p.id}')">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${p.id === S.host ? ic('crown') : ''}${vPeers.has(p.id) ? ic('microphone') : ''}</div>`).join('')}</div>
  ${host ? `${!canStart ? `<div class="waitbox">${waitAnim}</div>` : ''}<button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${canStart ? '' : 'disabled'}>${!canStart ? `Tunggu minimal ${needP} pemain (${np}/${meta.maxP})` : ic('play') + ' Mulai ' + esc(meta.name) + ' (' + np + 'P)'}</button>` : `<div class="waitbox">${waitAnim}<p class="mut" style="margin:0;text-align:center">Menunggu host memulai…</p></div>`}
  <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan ${esc(meta.name)}</button></div></div>`;
}


// ===== Shared Tabletop View Cache, Scrollbar & Throw-Origin Helpers =====
export const pkShared = {
  viewCache: {},
  lastTrickSeq: 0,
  hsRO: null,
  hsROEl: null,
  localThrowRects: null,
  localThrowCenter: null
};

export function resetPokerViewState(cleanupFxFn = null) {
  pkShared.viewCache = {};
  pkShared.lastTrickSeq = 0;
  pkShared.localThrowRects = null;
  pkShared.localThrowCenter = null;
  if (pkShared.hsRO) { try { pkShared.hsRO.disconnect(); } catch {} pkShared.hsROEl = null; }
  if (typeof cleanupFxFn === 'function') cleanupFxFn();
}

export function captureLocalPokerThrowRects(cards) {
  const map = new Map();
  (cards || []).forEach((c) => {
    const el = document.querySelector(`#pkHand .pk-hcard[data-pc="${c}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0) map.set(c, r);
    }
  });
  pkShared.localThrowRects = map;
  const h = document.querySelector('#pkHand');
  pkShared.localThrowCenter = h ? h.getBoundingClientRect() : null;
}

export function consumeLocalPokerThrowRects() {
  const out = { rects: pkShared.localThrowRects, center: pkShared.localThrowCenter };
  pkShared.localThrowRects = null;
  pkShared.localThrowCenter = null;
  return out;
}


export function bindPokerHS() {
  const h = document.querySelector('#pkHand');
  const t = document.querySelector('#pkHs');
  const i = t && t.firstElementChild;
  if (!h || !t || !i) return;

  const metrics = () => {
    const maxScroll = Math.max(0, h.scrollWidth - h.clientWidth);
    const trackW = t.clientWidth || 1;
    const rawW = h.scrollWidth > 0 ? trackW * (h.clientWidth / h.scrollWidth) : trackW;
    const thumbW = Math.max(Math.min(34, trackW * 0.5), Math.min(trackW, rawW));
    const maxThumb = Math.max(0, trackW - thumbW);
    return { maxScroll, trackW, thumbW, maxThumb };
  };
  const sync = () => {
    const { maxScroll, thumbW, maxThumb } = metrics();
    const show = maxScroll > 2;
    t.style.visibility = show ? 'visible' : 'hidden';
    t.classList.toggle('active', show);
    const ratio = show ? Math.max(0, Math.min(1, h.scrollLeft / maxScroll)) : 0;
    i.style.width = `${thumbW.toFixed(1)}px`;
    i.style.transform = `translate3d(${(ratio * maxThumb).toFixed(1)}px,0,0)`;
    t.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  };

  if (!h.dataset.pkHsBound) {
    h.dataset.pkHsBound = '1';
    h.addEventListener('scroll', sync, { passive: true });
    const onWheel = (e) => {
      const maxScroll = h.scrollWidth - h.clientWidth;
      if (maxScroll <= 2) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      h.scrollLeft += d;
    };
    h.addEventListener('wheel', onWheel, { passive: false });
    t.addEventListener('wheel', onWheel, { passive: false });

    let drag = null;
    const applyClientX = (clientX, grabOff) => {
      const { maxScroll, maxThumb } = metrics();
      if (maxScroll <= 2 || maxThumb <= 0) return;
      const tr = t.getBoundingClientRect();
      const x = Math.max(0, Math.min(maxThumb, clientX - (tr.left + t.clientLeft) - grabOff));
      h.scrollLeft = (x / maxThumb) * maxScroll;
      sync();
    };
    t.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const { maxScroll, thumbW } = metrics();
      if (maxScroll <= 2) return;
      e.preventDefault();
      e.stopPropagation();
      const ir = i.getBoundingClientRect();
      const onThumb = e.clientX >= ir.left - 6 && e.clientX <= ir.right + 6;
      const grabOff = onThumb ? (e.clientX - ir.left) : (thumbW / 2);
      drag = { pid: e.pointerId, grabOff };
      t.classList.add('drag');
      try { t.setPointerCapture(e.pointerId); } catch {}
      if (!onThumb) applyClientX(e.clientX, grabOff);
    });
    t.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      e.preventDefault();
      applyClientX(e.clientX, drag.grabOff);
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      drag = null;
      t.classList.remove('drag');
      try { if (t.hasPointerCapture(e.pointerId)) t.releasePointerCapture(e.pointerId); } catch {}
    };
    t.addEventListener('pointerup', endDrag);
    t.addEventListener('pointercancel', endDrag);
    t.addEventListener('keydown', (e) => {
      const maxScroll = h.scrollWidth - h.clientWidth;
      if (maxScroll <= 2) return;
      const step = Math.max(80, h.clientWidth * 0.35);
      if (e.key === 'ArrowRight') { e.preventDefault(); h.scrollLeft += step; }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); h.scrollLeft -= step; }
      else if (e.key === 'Home') { e.preventDefault(); h.scrollLeft = 0; }
      else if (e.key === 'End') { e.preventDefault(); h.scrollLeft = maxScroll; }
    });
  }
  if (typeof ResizeObserver === 'function') {
    if (!pkShared.hsRO) pkShared.hsRO = new ResizeObserver(() => { const tt = document.querySelector('#pkHs'); if (tt && tt._syncPkHS) tt._syncPkHS(); });
    if (pkShared.hsROEl !== h) { pkShared.hsRO.disconnect(); pkShared.hsRO.observe(h); pkShared.hsROEl = h; }
  }
  t._syncPkHS = sync;
  sync();
  requestAnimationFrame(sync);
}

export function scrollPokerCardIntoView(card) {
  if (!card) return;
  const el = document.querySelector(`#pkHand .pk-hcard[data-pc="${card}"]`);
  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

// ===== Poker Shuffle & Dealing Intro Animation (13/17 cards -> 2-4 seats) =====
let pkDealClean = null;
export function cancelPokerDealAnim() {
  if (pkDealClean) {
    try { pkDealClean(); } catch {}
    pkDealClean = null;
  }
}

export function playPokerDealAnim({ S, pid, st, playSfx, onDone }) {
  cancelPokerDealAnim();
  const finishCb = typeof onDone === 'function' ? onDone : () => {};
  const arena = document.querySelector('#pkArena');
  const handEl = document.querySelector('#pkHand');
  if (!arena || !handEl || !S || !Array.isArray(S.players) || !S.players.length) {
    finishCb();
    return;
  }
  const ar = arena.getBoundingClientRect();
  if (ar.width < 30 || ar.height < 30) { finishCb(); return; }

  const backUrl = getPokerBackUrl(st);
  const cx = ar.left + ar.width / 2;
  const cy = ar.top + ar.height / 2;
  const np = S.players.length;
  const isCk = S.mode === 'cangkulan';
  const perPlayer = isCk
    ? ((S.config && S.config.initialHandSize) || (S.players[0] && S.players[0].hand && S.players[0].hand.length) || 5)
    : (S.cardsPerPlayer || (S.players[0] && S.players[0].hand && S.players[0].hand.length) || 13);
  const visualWaves = isCk ? perPlayer : (perPlayer >= 17 ? 9 : 7);
  const stepPerWave = Math.ceil(perPlayer / visualWaves);
  const total = visualWaves * np;
  const shufMs = 280;
  const stagger = 24;
  const flyMs = 230;

  const layer = document.createElement('div');
  layer.className = 'pk-deal-layer';
  layer.setAttribute('aria-hidden', 'true');
  const stack = document.createElement('div');
  stack.className = 'pk-deal-stack';
  stack.style.left = `${cx}px`;
  stack.style.top = `${cy}px`;
  stack.innerHTML = `<img src="${backUrl}" alt="" draggable="false"><img src="${backUrl}" alt="" draggable="false">`;
  layer.appendChild(stack);
  document.body.appendChild(layer);

  document.querySelectorAll('.pk-seat[data-u] .pk-scnt').forEach((el) => { el.textContent = '0'; });
  const counts = new Map();
  S.players.forEach((p) => counts.set(p.id, 0));

  const timers = [];
  let done = false;
  const cleanup = (reveal = false) => {
    if (done) return;
    done = true;
    timers.forEach((t) => clearTimeout(t));
    layer.remove();
    pkDealClean = null;
    if (reveal) {
      S.players.forEach((p) => {
        const badge = document.querySelector(`.pk-seat[data-u="${p.id}"] .pk-scnt`);
        if (badge) badge.textContent = String((p.hand && p.hand.length) || 0);
      });
      finishCb();
      document.querySelectorAll('#pkHand .pk-hcard').forEach((el, k) => {
        el.classList.remove('pk-hdeal');
        el.style.animationDelay = `${k * 24}ms`;
        void el.offsetWidth;
        el.classList.add('pk-hdeal');
        setTimeout(() => {
          if (el.isConnected) { el.classList.remove('pk-hdeal'); el.style.animationDelay = ''; }
        }, 420 + k * 24);
      });
      const opener = S.players[S.turn];
      if (opener && opener.id !== pid) {
        const seat = document.querySelector(`.pk-seat[data-u="${opener.id}"]`);
        if (seat) {
          seat.classList.add('opener-glow');
          setTimeout(() => seat.classList.remove('opener-glow'), 950);
        }
      }
    }
  };
  pkDealClean = () => cleanup(false);

  const targetOf = (p) => {
    if (p.id === pid) {
      const hr = handEl.getBoundingClientRect();
      return { x: hr.left + hr.width / 2, y: hr.top + hr.height * 0.62 };
    }
    const av = document.querySelector(`.pk-seat[data-u="${p.id}"] .pk-sav`);
    if (av) { const r = av.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    return { x: cx, y: cy - 120 };
  };

  if (playSfx) playSfx('shuffle');
  let landed = 0;
  for (let w = 0; w < visualWaves; w++) {
    for (let i = 0; i < np; i++) {
      const idx = w * np + i;
      const p = S.players[i];
      timers.push(setTimeout(() => {
        if (done) return;
        if (idx % 5 === 0 && playSfx) playSfx('deal');
        const dst = targetOf(p);
        const fx = cx - 22, fy = cy - 33, tx = dst.x - 22, ty = dst.y - 33;
        const mx = (fx + tx) / 2 + (i % 2 === 0 ? -16 : 16);
        const my = Math.min(fy, ty) - 22;
        const rotEnd = p.id === pid ? ((w - 3) * 4) : (i % 2 === 0 ? -18 : 18);

        const card = document.createElement('div');
        card.className = 'pk-deal-fly';
        card.innerHTML = `<img src="${backUrl}" alt="" draggable="false">`;
        layer.appendChild(card);

        const anim = card.animate([
          { transform: `translate3d(${fx.toFixed(1)}px,${fy.toFixed(1)}px,0) scale(0.9) rotate(0deg)`, opacity: 0.96 },
          { transform: `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) scale(1.08) rotate(${(rotEnd * 0.5).toFixed(1)}deg)`, opacity: 1, offset: 0.5 },
          { transform: `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(0.84) rotate(${rotEnd}deg)`, opacity: 0.85 }
        ], { duration: flyMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        const onLand = () => {
          card.remove();
          if (done) return;
          if (p.id !== pid) {
            const nextC = Math.min(perPlayer, (counts.get(p.id) || 0) + stepPerWave);
            counts.set(p.id, nextC);
            const badge = document.querySelector(`.pk-seat[data-u="${p.id}"] .pk-scnt`);
            if (badge) badge.textContent = String(nextC);
          }
          landed++;
          if (landed >= total) cleanup(true);
        };
        anim.finished.then(onLand).catch(onLand);
      }, shufMs + idx * stagger));
    }
  }

  timers.push(setTimeout(() => {
    if (!done && stack.isConnected) {
      stack.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(0.65)' }], { duration: 180, fill: 'forwards' });
    }
  }, shufMs + total * stagger));

  timers.push(setTimeout(() => cleanup(true), shufMs + total * stagger + flyMs + 420));
}

// ===== Poker In-Game Hamburger Menu Theme Extras =====
export function renderPokerMenuExtras(st) {
  const curBack = getPokerBack(st);
  const curTable = getPokerTable(st);
  return `<section class="gm-card">
    <div class="gm-ch">
      <span class="gm-iic" style="background:linear-gradient(135deg,#c81e25,#7f0d14);color:#fff"><i class="mdi mdi-palette-outline" aria-hidden="true"></i></span>
      <span class="gm-itxt"><b>Punggung Kartu &amp; Meja Poker</b><small>Ganti tampilan kartu remi &amp; meja secara langsung</small></span>
    </div>
    <div class="pk-pills" style="margin-bottom:7px">${POKER_BACK_ORDER.map((k) => `<button type="button" class="pk-pill ${curBack === k ? 'sel' : ''}" onclick="A.pokerBack('${k}',true)">${POKER_BACKS[k].n}</button>`).join('')}</div>
    <div class="pk-pills">${POKER_TABLE_ORDER.map((k) => `<button type="button" class="pk-pill ${curTable === k ? 'sel' : ''}" onclick="A.pokerTable('${k}',true)">${POKER_TABLES[k].n}</button>`).join('')}</div>
  </section>`;
}
