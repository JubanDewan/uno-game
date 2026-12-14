// Card+ Poker (Capsa Banting & Cangkulan) — Mode Picker, Lobby, Tabletop UI, Dealing Anim & Menu
import {
  POKER_MODES,
  POKER_MODE_ORDER,
  DEFAULT_POKER_RULES,
  normalizePokerRules,
  cardsPerPlayerFor,
  cardSvgUrl,
  cardLabel,
  cardFullName,
  sortCards,
  validatePlay,
  activePlayers,
  passesNeededToClear,
  computePokerBadges
} from './engine.js?v=101';
import {
  DEFAULT_CANGKULAN_CONFIG,
  normalizeCangkulanConfig,
  cardSuitOf,
  cardRankValueOf,
  cangkulanCardLabel,
  cangkulanSuitLabel,
  SUIT_NAME_SYM,
  SUIT_NAME_ID,
  sortCangkulanHand,
  hasSuitInHand,
  isDrawLimitReached,
  getActivePlayers as getCangkulanActivePlayers,
  computeCangkulanBadges
} from './cangkulan.js?v=101';
import { BOT_DIFFS, BOT_DIFF_ORDER } from './bot.js?v=101';
import {
  playCapsaThrowFX,
  playCangkulanDrawAnim,
  playCangkulanPlayAnim,
  showCapsaStatusBanner,
  cleanupCapsaFX,
  detectCapsaTier
} from './capsa-fx.js?v=101';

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

function tableBgUrl(tbId, port = innerHeight > innerWidth) {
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

// ===== In-Place Tabletop State, Scrollbar & Throw/Stack Animations =====
let pkViewCache = {};
let pkLastTrickSeq = 0;
let pkHsRO = null;
let pkHsROEl = null;
let pkLocalThrowRects = null;
let pkLocalThrowCenter = null;

export function resetPokerViewState() {
  pkViewCache = {};
  pkLastTrickSeq = 0;
  pkLocalThrowRects = null;
  pkLocalThrowCenter = null;
  if (pkHsRO) { try { pkHsRO.disconnect(); } catch {} pkHsROEl = null; }
  cleanupCapsaFX();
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
  pkLocalThrowRects = map;
  const h = document.querySelector('#pkHand');
  pkLocalThrowCenter = h ? h.getBoundingClientRect() : null;
}

function bindPokerHS() {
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
    if (!pkHsRO) pkHsRO = new ResizeObserver(() => { const tt = document.querySelector('#pkHs'); if (tt && tt._syncPkHS) tt._syncPkHS(); });
    if (pkHsROEl !== h) { pkHsRO.disconnect(); pkHsRO.observe(h); pkHsROEl = h; }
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

export function playPokerThrowAnim({
  byId,
  byName = '',
  cards = [],
  comboType = '',
  cat = 0,
  isWin = false,
  finishedRank = 0,
  pid = '',
  animOn = true,
  fxAct = true,
  audioMuted,
  audioVolume
} = {}) {
  const localRects = byId === pid ? pkLocalThrowRects : null;
  const localFallback = byId === pid ? pkLocalThrowCenter : null;
  pkLocalThrowRects = null;
  pkLocalThrowCenter = null;
  return playCapsaThrowFX({
    byId,
    byName,
    cards,
    comboType,
    cat,
    isWin,
    finishedRank,
    pid,
    localRects,
    localFallback,
    animOn,
    fxAct,
    audioMuted,
    audioVolume
  });
}

export function playPokerSweepAnim(prevHistory = [], animOn = true) {
  if (!animOn || !Array.isArray(prevHistory) || !prevHistory.length) return;
  const tbl = document.querySelector('#pkTable');
  if (!tbl) return;
  const r = tbl.getBoundingClientRect();
  if (!r.width) return;

  const ghost = document.createElement('div');
  ghost.className = 'pk-sweep-ghost';
  ghost.style.left = `${(r.left + r.width / 2).toFixed(1)}px`;
  ghost.style.top = `${(r.top + r.height * 0.42).toFixed(1)}px`;
  ghost.style.transform = 'translate(-50%,-50%)';
  const topRec = prevHistory[prevHistory.length - 1];
  const cards = (topRec && topRec.cards) || [];
  ghost.innerHTML = `<div style="display:flex;align-items:center;justify-content:center">${cards.map((c, idx) => `<div class="pk-tcard" style="margin-left:${idx ? -20 : 0}px"><img src="${cardSvgUrl(c)}" alt="" draggable="false"></div>`).join('')}</div>`;
  document.body.appendChild(ghost);
  const anim = ghost.animate([
    { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 0.95 },
    { transform: 'translate(-50%,-50%) translate3d(-110px,-68px,0) scale(0.68) rotate(-22deg)', opacity: 0 }
  ], { duration: 340, easing: 'cubic-bezier(0.32, 0, 0.67, 0)', fill: 'forwards' });
  anim.finished.then(() => ghost.remove()).catch(() => ghost.remove());
}

export function showPokerFx(fx, gfxAct = true) {
  if (!gfxAct || !fx || !fx.label) return;
  showCapsaStatusBanner(fx, gfxAct);
}

export function playCangkulanThrow({ byId, card, pid = '', isWin = false, finishedRank = 0, animOn = true, fxAct = true, audioMuted, audioVolume } = {}) {
  const localRect = byId === pid && pkLocalThrowRects ? pkLocalThrowRects.get(card) : null;
  pkLocalThrowRects = null;
  pkLocalThrowCenter = null;
  const isHighCard = cardRankValueOf(card) >= 13;
  return playCangkulanPlayAnim({ byId, card, pid, isWin, finishedRank, isHighCard, animOn, fxAct, audioMuted, audioVolume, localRect });
}

export function playCangkulanDraw({ byId, pid = '', st, animOn = true } = {}) {
  return playCangkulanDrawAnim({ byId, pid, backUrl: getPokerBackUrl(st), animOn });
}

// ===== Dedicated Poker Tabletop Renderer (Dispatches Capsa Banting & Cangkulan In-Place!) =====
export function renderPokerGame(ctx) {
  if (ctx && ctx.S && ctx.S.mode === 'cangkulan') {
    return renderCangkulanGame(ctx);
  }
  const { el, S, room, pid, barInner, descMode, selCards, sortMode, avatarIdOf, colOf, speakers, rankBadge, ic, esc, st, IG, CA } = ctx;
  const tableTh = getPokerTable(st);
  const isPort = innerHeight > innerWidth;
  const play = S.status === 'playing';
  const meIdx = Math.max(0, S.players.findIndex((p) => p.id === pid));
  const me = S.players[meIdx] || S.players[0];
  const cur = S.players[S.turn] || S.players[0];
  const meDone = play && me && me.rank > 0;
  const mine = play && cur && cur.id === pid && !me.w && !meDone;
  const rawHand = me ? me.hand || [] : [];
  const ordered = sortCards(rawHand, sortMode || 'rank');
  const selSet = new Set((selCards || []).filter((c) => rawHand.includes(c)));
  const cleanSel = ordered.filter((c) => selSet.has(c));

  const valCheck = mine && cleanSel.length ? validatePlay(S, rawHand, cleanSel) : null;
  const canPlaySel = !!(valCheck && valCheck.ok);
  const canPass = !!(mine && S.table && !S.must3D);

  // Opponent seats (2p: top | 3p: left & right | 4p: left, top, right)
  const np = S.players.length;
  const posMap = np === 2 ? ['top'] : np === 3 ? ['left', 'right'] : ['left', 'top', 'right'];
  const needPass = passesNeededToClear(S);
  const aliveCount = activePlayers(S).length;
  const reqCard = S.mustCard || '3D';
  const reqLbl = cardLabel(reqCard);
  const pr = normalizePokerRules(S.pokerRules);
  const reserve = Array.isArray(S.reserve) ? S.reserve : [];
  const canPeek = play && reserve.length > 0 && pr.peekReserve;
  const backUrl = getPokerBackUrl(st);
  const passedSet = new Set(S.passedIds || []);
  const oppSeatsHtml = [];
  for (let off = 1; off < np; off++) {
    const idx = (meIdx + off) % np;
    const p = S.players[idx];
    const pos = posMap[off - 1] || 'top';
    const isDone = play && p.rank > 0;
    const isTurn = play && !isDone && idx === S.turn;
    const isPass = play && !isDone && passedSet.has(p.id);
    const aid = avatarIdOf(p);
    const avBody = aid ? `<img class="sav-av" src="${CA}/avatars/${aid}.svg" alt="" draggable="false">` : esc((p.name || '?')[0].toUpperCase());
    const sc = (S.scores && S.scores[p.id]) || 0;
    const scTxt = sc > 0 ? `+${sc}` : String(sc);
    const cntLbl = isDone ? `#${p.rank}` : String(p.hand.length);
    const metaTag = isDone
      ? `<span class="pk-done-tag">${p.rank === 1 ? 'JUARA #1' : `SELESAI #${p.rank}`}</span>`
      : isPass
        ? '<span class="pk-pass-tag">PASS</span>'
        : `<span class="pk-spts">${scTxt} pt</span>`;
    oppSeatsHtml.push(`<div class="pk-seat ${pos} ${isTurn ? 't' : ''} ${isPass ? 'passed' : ''} ${isDone ? 'done' : ''} ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}">
      <div class="pk-sav" style="--c:${colOf(p)}">${avBody}<span class="pk-scnt">${cntLbl}</span>${isTurn ? '<span class="tcd" id="tseat" aria-hidden="true"></span>' : ''}</div>
      <div class="pk-sinfo">
        <span class="pk-snm">${esc(p.name)}</span>
        <span class="pk-smeta">${metaTag}</span>
      </div>
    </div>`);
  }

  // Center Trick Stack Display (At most 2 layers in DOM: previous recedes in 3D, older pruned for clean memory!)
  const trickSeq = (S.lastMove && S.lastMove.type === 'play' && S.lastMove.seq) || 0;
  const rawPile = (Array.isArray(S.history) && S.history.length)
    ? S.history
    : (S.table && S.table.cards && S.table.cards.length ? [S.table] : []);
  const visiblePile = rawPile.slice(-2);
  const hasTableCards = !!(visiblePile.length && S.table && S.table.cards && S.table.cards.length);
  const emptyTableHtml = `<div class="pk-empty">
    <img src="${cardSvgUrl(S.must3D ? reqCard : '2S')}" alt="" draggable="false">
    <div><b>${S.must3D ? `Pembuka Wajib: ${cardFullName(reqCard)} (${reqLbl})` : 'Kontrol Meja Bebas!'}</b>
    <small style="display:block;margin-top:2px">${mine ? (S.must3D ? `Keluarkan ${reqLbl} sendiri atau dalam kombinasi sah (Pair, Threes, 5 Kartu).` : 'Pilih 1, 2, 3, atau 5 kartu kombinasi sah untuk memulai putaran baru.') : `Menunggu ${esc(cur.name)} membuka giliran…`}</small></div>
  </div>`;
  if (trickSeq > 0) pkLastTrickSeq = trickSeq;

  // Closed reserve deck on side of table (2-3 players) with optional top-card peek!
  const reserveHtml = reserve.length > 0
    ? (canPeek
      ? `<button type="button" class="pk-reserve peekable" id="pkReserveBtn" onclick="A.pokerPeek()" title="Ketuk untuk mengintip kartu sisa teratas (tidak dibagikan)">
          <span class="pk-res-stack"><img src="${backUrl}" alt="" draggable="false"><img src="${backUrl}" alt="" draggable="false"></span>
          <span class="pk-res-txt"><b>Sisa · ${reserve.length}</b><small>${ic('eye-outline')} Intip atas</small></span>
        </button>`
      : `<div class="pk-reserve" title="Kartu sisa tertutup hingga ronde selesai">
          <span class="pk-res-stack"><img src="${backUrl}" alt="" draggable="false"><img src="${backUrl}" alt="" draggable="false"></span>
          <span class="pk-res-txt"><b>Sisa · ${reserve.length}</b><small>Tertutup</small></span>
        </div>`)
    : '';

  // Status bubble (respects descMode!)
  const fullMsg = !play ? '' : mine
    ? (S.must3D ? `Giliranmu! Wajib sertakan ${reqLbl} (Single, Pair, Threes, atau 5 Kartu).`
      : S.table ? `Giliranmu! Kalahkan ${S.table.combo.shortLabel} (${S.table.combo.size} kartu) atau Pass.`
      : 'Kontrol Meja Bebas! Keluarkan Single, Pair, Threes, atau 5 Kartu.')
    : `Giliran ${esc(cur.name)}…`;
  const shortMsg = !play ? '' : mine
    ? (S.must3D ? `Buka dengan ${reqLbl}` : S.table ? `Balas ${S.table.combo.size} kartu / Pass` : 'Meja bebas!')
    : esc(cur.name);
  const bubHtml = descMode === 'off' ? '' : `<div class="bub ${descMode === 'short' ? 'short' : ''}">
    ${play ? '<div id="twarn" class="twarn-bar" hidden></div>' : ''}
    <b>${descMode === 'short' ? shortMsg : fullMsg}</b>
    ${descMode === 'normal' ? `<small>${esc(S.log || '')}</small>` : ''}
    ${play ? '<div class="tbar" aria-hidden="true"><i id="tbarf"></i></div>' : ''}
  </div>`;

  // Selection status hint line
  let selHintCls = '';
  let selHintTxt = '';
  if (play && mine) {
    if (cleanSel.length) {
      if (valCheck && valCheck.ok) {
        selHintCls = 'ok';
        selHintTxt = `✓ ${valCheck.combo.label} · siap dibanting!`;
      } else {
        selHintCls = 'err';
        selHintTxt = (valCheck && valCheck.reason) || 'Kombinasi belum sah';
      }
    } else if (S.must3D) {
      selHintTxt = `Pilih kartu yang menyertakan ${reqLbl} lalu tekan Banting!`;
    } else if (S.table && S.table.combo) {
      selHintTxt = pr.showHint
        ? `Pilih ${S.table.combo.size} kartu lebih kuat dari ${S.table.combo.shortLabel}, atau tekan Petunjuk / Pass`
        : `Pilih ${S.table.combo.size} kartu lebih kuat dari ${S.table.combo.shortLabel}, atau tekan Pass`;
    } else {
      selHintTxt = 'Pilih 1, 2, 3, atau 5 kartu lalu tekan Banting!';
    }
  } else if (play && meDone) {
    selHintCls = 'ok';
    selHintTxt = `Kamu sudah selesai di Peringkat #${me.rank} · ${aliveCount} pemain masih bertanding`;
  } else if (play) {
    const mySc = (S.scores && S.scores[pid]) || 0;
    selHintTxt = `Kartu di tangan: ${rawHand.length} · Skor kamu: ${mySc > 0 ? '+' + mySc : mySc}`;
  }

  // Action buttons above hand (Hint button ONLY shown when lobby setting showHint is enabled!)
  const actsInnerHtml = meDone ? '' : `
    ${mine ? `<button type="button" class="pk-act-btn play-btn" id="pkPlayBtn" onclick="A.pokerPlay()" ${canPlaySel ? '' : 'disabled'}>${ic('cards-playing-outline')} Banting${cleanSel.length ? ` (${cleanSel.length})` : ''}</button>` : ''}
    ${mine ? `<button type="button" class="pk-act-btn pass-btn" id="pkPassBtn" onclick="A.pokerPass()" ${canPass ? '' : 'disabled'}>${ic('skip-next')} Pass</button>` : ''}
    ${mine && pr.showHint ? `<button type="button" class="pk-act-btn hint-btn" id="pkHintBtn" onclick="A.pokerHint()" title="Cari kombinasi sah otomatis">${ic('lightbulb-on-outline')} Petunjuk</button>` : ''}
    ${cleanSel.length ? `<button type="button" class="pk-act-btn util-btn" onclick="A.pokerClear()">${ic('close')} Reset</button>` : ''}
    <button type="button" class="pk-act-btn util-btn" onclick="A.pokerSort()" title="Ganti urutan kartu">${ic('sort-variant')} ${sortMode === 'suit' ? 'Kembang' : 'Angka'}</button>`;

  // Hand cards (13 or 17 crisp unstacked SVGs, or celebratory spectator banner once finished!)
  const handHtml = meDone
    ? `<div class="pk-done-banner">${ic('trophy')} <span><b>${me.rank === 1 ? 'Juara #1!' : `Selesai Peringkat #${me.rank}!`}</b> Menyaksikan ${aliveCount} pemain menyelesaikan ronde…</span></div>`
    : ordered.map((c) => {
      const isSel = selSet.has(c);
      const isMust = mine && S.must3D && c === reqCard;
      return `<button type="button" class="pk-hcard ${isSel ? 'sel' : ''} ${isMust ? 'must3d' : ''}" data-pc="${c}" onclick="A.pokerToggle('${c}')" aria-pressed="${isSel}" aria-label="Kartu ${cardLabel(c)}">
        <img src="${cardSvgUrl(c)}" alt="${cardLabel(c)}" draggable="false">
        ${isMust && !isSel ? `<span class="pk-3d-tag">Wajib ${reqLbl}</span>` : ''}
      </button>`;
    }).join('');

  // Finished Round Overlay with Exact Penalty Multiplier Breakdown (x1 / x2 / x3)
  let finHtml = '';
  if (S.status === 'finished') {
    const info = computePokerBadges(S, pid);
    const finBadgeIc = { crown: 'crown', flame: 'fire', bolt: 'flash', shield: 'shield-check', star: 'star' };
    const badgesHtml = info.badges.length
      ? `<div class="fbadges">${info.badges.map((b) => `<span class="fbadge ${b.tone}">${ic(finBadgeIc[b.icon] || 'star')} ${esc(b.label)}</span>`).join('')}</div>${info.highlight ? `<p class="fhi">${esc(info.highlight)}</p>` : ''}`
      : '';
    const meWon = info.viewerWon;
    const meSafe = !!(me && me.rank > 1 && !me.l);
    const fxImg = `${IG}/hud_overlays/${(meWon || meSafe) ? 'banner_victory' : 'banner_defeat'}.svg`;
    const title = meWon
      ? `Kamu Juara #1 Ronde ${S.round}! (+${S.roundPts || 0} poin)`
      : meSafe
        ? `Kamu Selesai Peringkat #${me.rank}! (Aman)`
        : `${esc(S.winner)} Juara #1 Ronde ${S.round}!`;

    const rowsHtml = S.players.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99)).map((p) => {
      const pen = (S.penalties && S.penalties[p.id]) || { rem: p.hand.length, mult: 0, pts: 0 };
      const sc = (S.scores && S.scores[p.id]) || 0;
      const isWin = p.rank === 1;
      const isSafe = !isWin && (pen.safe || p.hand.length === 0);
      const pill = isWin
        ? `<span class="pk-pen-pill w">+${pen.gain || S.roundPts || 0} pt</span>`
        : isSafe
          ? '<span class="pk-pen-pill safe">Aman · 0 pt</span>'
          : `<span class="pk-pen-pill m${pen.mult || 1}">-${pen.pts} pt (×${pen.mult || 1})</span>`;
      const cardsMini = p.hand.length
        ? sortCards(p.hand, 'rank').map((c) => `<img src="${cardSvgUrl(c)}" alt="${cardLabel(c)}" title="${cardLabel(c)}" draggable="false">`).join('')
        : `<span class="mut" style="font-size:12px;font-weight:700;color:var(--G)">${ic('check-circle')} Habis 0 kartu!</span>`;
      return `<li class="pk-fin-row ${isWin ? 'win' : ''}">
        <div class="pk-fin-top">
          ${rankBadge(p.rank || 1)}
          <b>${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</b>
          ${pill}
          <span class="mut" style="font-size:11.5px;font-weight:700">Total ${sc > 0 ? '+' + sc : sc}</span>
        </div>
        <div class="pk-fin-cards">${cardsMini}</div>
      </li>`;
    }).join('');

    const solo = !!S.solo;
    const isHost = S.host === pid;
    const acts = isHost
      ? `<div class="row" style="justify-content:center;flex-wrap:wrap">
          <button class="p" data-sfx="none" onclick="A.nextRound(this)">${ic('play')} Ronde Berikutnya</button>
          <button onclick="A.again()">${solo ? 'Atur Bot' : 'Ke Lobi'}</button>
          <button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button>
          <button onclick="A.leave()">${solo ? 'Keluar' : 'Tutup room'}</button>
        </div>`
      : `<p class="mut" style="font-size:13px;margin:0 0 8px">Menunggu host memulai ronde berikutnya…</p>
        <div class="row" style="justify-content:center;flex-wrap:wrap">
          <button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button>
          <button onclick="A.leave()">Keluar</button>
        </div>`;

    finHtml = `<div class="ov" id="finov"><div>
      <img class="finban" src="${fxImg}" alt="" draggable="false">
      <h2 style="margin:0 0 5px">${title}</h2>
      <p class="mut" style="margin:0 0 8px">${esc(S.log || '')}</p>
      ${badgesHtml}
      <ul class="pk-fin-list">${rowsHtml}</ul>
      <div class="fin-acts">${acts}</div>
    </div></div>`;
  }

  // Mount persistent skeleton once; isolate shaking table board from stable HUD containers!
  let gmEl = el.querySelector('.pk-gm');
  if (!gmEl) {
    pkViewCache = {};
    el.innerHTML = `<div class="pk-gm">
      <div class="pk-tbg" aria-hidden="true"><div class="pk-tbg-inner" id="pkBgInner"><img id="pkBgImg" src="${tableBgUrl(tableTh, isPort)}" alt="" draggable="false"></div></div>
      <div class="bar" id="gbar"></div>
      <div class="pk-arena" id="pkArena">
        <div class="pk-seats" id="pkSeats"></div>
        <div class="pk-board-shake" id="pkBoardShake">
          <div class="pk-table" id="pkTable"></div>
        </div>
        <div id="pkReserveWrap"></div>
        <div class="pk-dir-pill" id="pkDirPill"></div>
      </div>
      <div class="pk-me" id="gme">
        <div class="pk-mehead" id="pkMeHead"></div>
        <div class="pk-sel-hint" id="pkSelHint"></div>
        <div class="pk-acts" id="pkActs"></div>
        <div class="pk-handw"><div class="pk-hand" id="pkHand"></div></div>
        <div class="hs pk-hs" id="pkHs" role="scrollbar" aria-label="Geser kartu tangan" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><i></i></div>
      </div>
    </div>
    <div id="gmov"></div>`;
    gmEl = el.querySelector('.pk-gm');
    pkViewCache.bgUrl = tableBgUrl(tableTh, isPort);
  }

  gmEl.classList.remove('is-ck');
  const bgUrl = tableBgUrl(tableTh, isPort);
  if (pkViewCache.bgUrl !== bgUrl) {
    const bi = gmEl.querySelector('#pkBgImg');
    if (bi) bi.src = bgUrl;
    pkViewCache.bgUrl = bgUrl;
  }
  if (pkViewCache.bar !== barInner) {
    const bEl = gmEl.querySelector('#gbar');
    if (bEl) bEl.innerHTML = barInner;
    pkViewCache.bar = barInner;
  }
  const seatsHtml = oppSeatsHtml.join('');
  if (pkViewCache.seats !== seatsHtml) {
    const sEl = gmEl.querySelector('#pkSeats');
    if (sEl) sEl.innerHTML = seatsHtml;
    pkViewCache.seats = seatsHtml;
  }
  const dirTxt = S.dir === -1 ? '↺ Berlawanan' : '↻ Searah';
  if (pkViewCache.dir !== dirTxt) {
    const dEl = gmEl.querySelector('#pkDirPill');
    if (dEl) dEl.textContent = dirTxt;
    pkViewCache.dir = dirTxt;
  }
  if (pkViewCache.reserve !== reserveHtml) {
    const rEl = gmEl.querySelector('#pkReserveWrap');
    if (rEl) rEl.innerHTML = reserveHtml;
    pkViewCache.reserve = reserveHtml;
  }
  const tableKey = `${trickSeq}|${rawPile.length}|${S.passCount}|${needPass}|${S.must3D ? 1 : 0}|${reqCard}|${mine ? 1 : 0}|${cur && cur.id}|${S.status}`;
  if (pkViewCache.tableKey !== tableKey) {
    const tEl = gmEl.querySelector('#pkTable');
    if (tEl) {
      if (!hasTableCards) {
        tEl.innerHTML = emptyTableHtml;
      } else {
        let pileEl = tEl.querySelector('#pkPile');
        if (!pileEl) {
          tEl.innerHTML = '<div class="pk-pile-stage" id="pkPile"></div><div class="pk-tbadge" id="pkTbadge"></div>';
          pileEl = tEl.querySelector('#pkPile');
        }
        // Patch 3D layers in-place: previous active layer smoothly recedes (.top -> .under), older 2nd-behind pruned from DOM!
        const keepSeqs = new Set(visiblePile.map((rec, lIdx) => String(rec.seq || lIdx)));
        pileEl.querySelectorAll('.pk-trick-layer').forEach((node) => {
          if (!keepSeqs.has(node.dataset.lseq)) node.remove();
        });
        visiblePile.forEach((rec, lIdx) => {
          const seqStr = String(rec.seq || lIdx);
          const isTop = lIdx === visiblePile.length - 1;
          let layerNode = pileEl.querySelector(`.pk-trick-layer[data-lseq="${seqStr}"]`);
          if (layerNode) {
            layerNode.classList.toggle('top', isTop);
            layerNode.classList.toggle('under', !isTop);
          } else {
            const rCards = rec.cards || [];
            const mid = (rCards.length - 1) / 2;
            const tierMeta = detectCapsaTier({
              cards: rCards,
              comboType: rec.combo && rec.combo.type,
              cat: rec.combo && rec.combo.cat,
              isWin: isTop && S.status === 'finished',
              finishedRank: isTop && S.lastMove && S.lastMove.seq === rec.seq ? (S.lastMove.finishedRank || 0) : 0
            });
            const cardsHtml = rCards.map((c, idx) => {
              const ang = ((idx - mid) * 5.6).toFixed(1);
              const dy = (Math.abs(idx - mid) * 2.6).toFixed(1);
              return `<div class="pk-tcard${tierMeta.isSpecialGold ? ' special-gold' : ''}" data-tc="${c}" style="--tr:${ang}deg;--ty:${dy}px"><img src="${cardSvgUrl(c)}" alt="${cardLabel(c)}" draggable="false"></div>`;
            }).join('');
            layerNode = document.createElement('div');
            layerNode.className = `pk-trick-layer ${isTop ? 'top' : 'under'}`;
            layerNode.dataset.lseq = seqStr;
            layerNode.innerHTML = cardsHtml;
            pileEl.appendChild(layerNode);
          }
        });

        const isBomb = S.table.combo && S.table.combo.cat >= 4;
        const passInfo = S.passCount > 0 ? ` · Pass ${S.passCount}/${needPass}` : '';
        const stkBadge = rawPile.length > 1 ? `<span class="pk-stk-cnt">Tumpukan ×${rawPile.length}</span>` : '';
        const bdgEl = tEl.querySelector('#pkTbadge');
        if (bdgEl) {
          bdgEl.className = `pk-tbadge ${isBomb ? 'bomb' : ''}`;
          bdgEl.innerHTML = `<span>${esc(S.table.byName)}:</span> <b>${esc(S.table.combo ? S.table.combo.label : '')}</b>${stkBadge}${passInfo ? `<small>${passInfo}</small>` : ''}`;
        }
      }
    }
    pkViewCache.tableKey = tableKey;
  }

  const gmeEl = gmEl.querySelector('#gme');
  if (gmeEl) gmeEl.className = `pk-me ${mine ? 't' : ''} desc-${descMode}`;
  const meHeadHtml = `${bubHtml}${play ? `<div id="ttimer" class="ttimer" aria-live="polite" title="Sisa waktu giliran">${ic('timer-outline')}<span></span></div>` : ''}`;
  if (pkViewCache.meHead !== meHeadHtml) {
    const mhEl = gmEl.querySelector('#pkMeHead');
    if (mhEl) mhEl.innerHTML = meHeadHtml;
    pkViewCache.meHead = meHeadHtml;
  }
  const shKey = `${selHintCls}|${selHintTxt}`;
  if (pkViewCache.selHint !== shKey) {
    const shEl = gmEl.querySelector('#pkSelHint');
    if (shEl) { shEl.className = `pk-sel-hint ${selHintCls}`; shEl.textContent = selHintTxt; }
    pkViewCache.selHint = shKey;
  }
  if (pkViewCache.acts !== actsInnerHtml) {
    const aEl = gmEl.querySelector('#pkActs');
    if (aEl) aEl.innerHTML = actsInnerHtml;
    pkViewCache.acts = actsInnerHtml;
  }
  if (pkViewCache.hand !== handHtml) {
    const hEl = gmEl.querySelector('#pkHand');
    if (hEl) {
      const prevScroll = hEl.scrollLeft;
      hEl.innerHTML = handHtml;
      hEl.scrollLeft = prevScroll;
    }
    pkViewCache.hand = handHtml;
  }
  bindPokerHS();
  if (pkViewCache.fin !== finHtml) {
    const mEl = el.querySelector('#gmov');
    if (mEl) mEl.innerHTML = finHtml;
    pkViewCache.fin = finHtml;
  }
}

// ===== Dedicated Cangkulan Tabletop Renderer (2-6 Players, Follow-Suit & Stock Pile!) =====
function renderCangkulanGame({ el, S, room, pid, barInner, descMode, sortMode, avatarIdOf, colOf, speakers, rankBadge, ic, esc, st, IG, CA }) {
  const tableTh = getPokerTable(st);
  const isPort = innerHeight > innerWidth;
  const play = S.status === 'playing';
  const cfg = normalizeCangkulanConfig(S.config || S.cangkulanConfig, (S.players && S.players.length) || 4);
  const meIdx = Math.max(0, S.players.findIndex((p) => p.id === pid));
  const me = S.players[meIdx] || S.players[0];
  const cur = S.players.find((p) => p.id === S.currentTurnPlayerId) || S.players[S.turn] || S.players[0];
  const meDone = play && me && (me.status === 'FINISHED' || me.rank > 0);
  const mine = play && cur && cur.id === pid && !me.w && !meDone;
  const rawHand = me ? me.hand || [] : [];
  const ckSort = sortMode === 'rank' ? 'rank' : 'suit';
  const ordered = sortCangkulanHand(rawHand, ckSort);
  const backUrl = getPokerBackUrl(st);
  const stockCount = (S.stockPile && S.stockPile.length) || 0;
  const discardCount = (S.discardPile && S.discardPile.length) || 0;
  const activeSuit = S.activeSuit || null;
  const hasMatch = S.phase === 'FOLLOWING' ? hasSuitInHand(rawHand, activeSuit) : true;
  const limitHit = isDrawLimitReached(S);
  const mustDraw = mine && S.phase === 'FOLLOWING' && !hasMatch && stockCount > 0 && !limitHit;
  const mustEmptyAct = mine && S.phase === 'FOLLOWING' && !hasMatch && (stockCount === 0 || limitHit);
  const emptyRule = limitHit ? 'PASS' : cfg.emptyStockRule;
  const canFreeDiscard = mustEmptyAct && emptyRule === 'DISCARD_ANY_NO_WIN';
  const aliveCount = getCangkulanActivePlayers(S).length;

  // Opponent seats supporting 2 to 6 players cleanly!
  const np = S.players.length;
  const posMap = np === 2 ? ['top']
    : np === 3 ? ['left', 'right']
      : np === 4 ? ['left', 'top', 'right']
        : np === 5 ? ['left', 'top-left', 'top-right', 'right']
          : ['left', 'top-left', 'top', 'top-right', 'right'];
  const actedSet = new Set(S.actedPlayerIdsInTrick || []);
  const oppSeatsHtml = [];
  for (let off = 1; off < np; off++) {
    const idx = (meIdx + off) % np;
    const p = S.players[idx];
    const pos = posMap[off - 1] || 'top';
    const isDone = play && (p.status === 'FINISHED' || p.rank > 0);
    const isTurn = play && !isDone && cur && cur.id === p.id;
    const isActed = play && !isDone && actedSet.has(p.id);
    const aid = avatarIdOf(p);
    const avBody = aid ? `<img class="sav-av" src="${CA}/avatars/${aid}.svg" alt="" draggable="false">` : esc((p.name || '?')[0].toUpperCase());
    const sc = (S.scores && S.scores[p.id]) || 0;
    const scTxt = sc > 0 ? `+${sc}` : String(sc);
    const cntLbl = isDone ? `#${p.rank || p.finishOrder}` : String(p.hand.length);
    const metaTag = isDone
      ? `<span class="pk-done-tag">${(p.rank || p.finishOrder) === 1 ? 'JUARA #1' : `SELESAI #${p.rank || p.finishOrder}`}</span>`
      : isActed
        ? '<span class="pk-pass-tag">TURUN</span>'
        : `<span class="pk-spts">${scTxt} pt</span>`;
    oppSeatsHtml.push(`<div class="pk-seat ${pos} ${isTurn ? 't' : ''} ${isDone ? 'done' : ''} ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}">
      <div class="pk-sav" style="--c:${colOf(p)}">${avBody}<span class="pk-scnt">${cntLbl}</span>${isTurn ? '<span class="tcd" id="tseat" aria-hidden="true"></span>' : ''}</div>
      <div class="pk-sinfo">
        <span class="pk-snm">${esc(p.name)}</span>
        <span class="pk-smeta">${metaTag}</span>
      </div>
    </div>`);
  }

  // Active Suit indicator pill
  const isRedSuit = activeSuit === 'hearts' || activeSuit === 'diamonds';
  const suitPillHtml = activeSuit
    ? `<div class="ck-suit-pill ${isRedSuit ? 'red' : 'blk'}" id="ckSuitPill"><span>Simbol Wajib:</span><span class="ck-sym">${SUIT_NAME_SYM[activeSuit]}</span><b>${SUIT_NAME_ID[activeSuit]}</b></div>`
    : `<div class="ck-suit-pill free" id="ckSuitPill">${ic('cards-playing-outline')} <span>Bebas Pilih Simbol</span></div>`;

  // Interactive Stock Pile (Cangkulan) + Table Trick Cards
  const stockBtnHtml = `<button type="button" class="ck-stock-btn ${mustDraw ? 'must-draw' : ''} ${stockCount === 0 ? 'empty' : ''}" id="ckStockBtn" ${mustDraw ? 'onclick="A.cangkulDraw()"' : 'disabled'} title="${mustDraw ? 'Ketuk untuk mencangkul 1 kartu dari tumpukan' : 'Sisa tumpukan cangkulan'}">
    <span class="ck-stock-cards">${stockCount > 0 ? `<img src="${backUrl}" alt="" draggable="false"><img src="${backUrl}" alt="" draggable="false">` : ''}</span>
    <span class="ck-stock-lbl">Cangkul · ${stockCount}</span>
    <span class="ck-stock-sub">${mustDraw ? 'Ketuk cangkul!' : stockCount === 0 ? 'Stok habis' : 'Tertutup'}</span>
  </button>`;

  const trick = Array.isArray(S.tableTrick) ? S.tableTrick : [];
  let highestVal = -1;
  trick.forEach((e) => {
    if (e.eligibleToWin && e.suit === activeSuit && e.rankValue > highestVal) highestVal = e.rankValue;
  });

  let trickZoneHtml = '';
  if (trick.length) {
    const itemsHtml = trick.map((e) => {
      const isWinHi = e.eligibleToWin && e.suit === activeSuit && e.rankValue === highestVal && e.playerId != null;
      const who = e.playerId == null ? 'Dek' : (e.playerId === pid ? 'Kamu' : (e.playerName || 'Pemain'));
      return `<div class="ck-titem ${isWinHi ? 'win' : ''}">
        <div class="ck-tcard ${isWinHi ? 'lead-hi' : ''} ${!e.eligibleToWin ? 'no-win' : ''}" data-tc="${e.card}">
          <img src="${cardSvgUrl(e.card)}" alt="${cangkulanCardLabel(e.card)}" draggable="false">
        </div>
        <span class="ck-twho">${esc(who)}${!e.eligibleToWin && e.playerId ? ' ✕' : ''}</span>
      </div>`;
    }).join('');
    trickZoneHtml = `<div class="ck-trick-row" id="pkPile">${itemsHtml}</div>`;
  } else {
    const lastWinNote = S.lastTrickSummary && S.lastTrickSummary.winnerName
      ? `<div class="ck-last-note">Trik lalu: ${esc(S.lastTrickSummary.winnerName)} menang (${cangkulanCardLabel(S.lastTrickSummary.winningCard)})</div>`
      : '';
    trickZoneHtml = `<div class="pk-empty" id="pkPile" style="min-width:170px;padding:10px 14px">
      ${lastWinNote}
      <div><b>${mine ? 'Giliranmu Membuka Trik!' : `Menunggu ${esc(cur.name)} membuka trik…`}</b>
      <small style="display:block;margin-top:2px">${mine ? 'Ketuk 1 kartu bebas di tanganmu untuk menentukan simbol wajib.' : 'Simbol wajib ditentukan oleh kartu pertama.'}</small></div>
    </div>`;
  }

  const tableInnerHtml = `${suitPillHtml}<div class="ck-stage-row">${stockBtnHtml}${trickZoneHtml}</div>`;

  // Status bubble
  const fullMsg = !play ? '' : meDone
    ? `Kamu selesai Peringkat #${me.rank || me.finishOrder}!`
    : mine
      ? (S.phase === 'LEADING'
        ? 'Giliranmu membuka trik! Ketuk 1 kartu bebas di tanganmu.'
        : hasMatch
          ? `Giliranmu! Wajib turunkan kartu ${cangkulanSuitLabel(activeSuit)}.`
          : mustDraw
            ? `Tidak punya ${cangkulanSuitLabel(activeSuit)}! Ketuk Cangkul Kartu (${stockCount} sisa).`
            : emptyRule === 'TAKE_TABLE_CARDS'
              ? 'Stok habis & tidak punya simbol cocok! Ambil kartu meja.'
              : emptyRule === 'DISCARD_ANY_NO_WIN'
                ? 'Stok habis! Ketuk 1 kartu bebas untuk dibuang (tidak bisa menang trik).'
                : 'Stok/batas cangkul tercapai · tekan Lewati (Pass).')
      : `Giliran ${esc(cur.name)}…`;
  const shortMsg = !play ? '' : meDone ? `Selesai #${me.rank || me.finishOrder}` : mine
    ? (S.phase === 'LEADING' ? 'Buka trik bebas' : hasMatch ? `Ikuti ${SUIT_NAME_SYM[activeSuit]}` : mustDraw ? 'Cangkul kartu!' : emptyRule === 'TAKE_TABLE_CARDS' ? 'Ambil kartu meja' : emptyRule === 'DISCARD_ANY_NO_WIN' ? 'Buang 1 kartu bebas' : 'Pass')
    : esc(cur.name);
  const bubHtml = descMode === 'off' ? '' : `<div class="bub ${descMode === 'short' ? 'short' : ''}">
    ${play ? '<div id="twarn" class="twarn-bar" hidden></div>' : ''}
    <b>${descMode === 'short' ? shortMsg : fullMsg}</b>
    ${descMode === 'normal' ? `<small>${esc(S.log || '')}</small>` : ''}
    ${play ? '<div class="tbar" aria-hidden="true"><i id="tbarf"></i></div>' : ''}
  </div>`;

  let selHintCls = '';
  let selHintTxt = '';
  if (play && meDone) {
    selHintCls = 'ok';
    selHintTxt = `Kamu selesai Peringkat #${me.rank || me.finishOrder} · ${aliveCount} pemain tersisa`;
  } else if (play && mine) {
    if (S.phase === 'LEADING') { selHintCls = 'ok'; selHintTxt = 'Ketuk kartu mana saja untuk membuka simbol trik!'; }
    else if (hasMatch) { selHintCls = 'ok'; selHintTxt = `Ketuk kartu ${cangkulanSuitLabel(activeSuit)} yang menyala untuk diturunkan`; }
    else if (mustDraw) { selHintCls = 'err'; selHintTxt = `Tidak punya ${cangkulanSuitLabel(activeSuit)} · ketuk Cangkul Kartu${cfg.maxDrawPerTurn ? ` (${S.drawsThisTurn || 0}/${cfg.maxDrawPerTurn})` : ''}`; }
    else if (canFreeDiscard) { selHintCls = 'err'; selHintTxt = 'Stok habis! Ketuk 1 kartu bebas untuk dibuang (tak bisa menang trik)'; }
    else if (emptyRule === 'TAKE_TABLE_CARDS') { selHintCls = 'err'; selHintTxt = `Stok habis! Wajib ambil ${trick.length} kartu di meja`; }
    else { selHintCls = 'err'; selHintTxt = 'Tekan Lewati (Pass) untuk melanjutkan giliran'; }
  } else if (play) {
    const mySc = (S.scores && S.scores[pid]) || 0;
    selHintTxt = `Kartu di tangan: ${rawHand.length} · Skor kamu: ${mySc > 0 ? '+' + mySc : mySc}`;
  }

  const actsInnerHtml = meDone ? '' : `
    ${mustDraw ? `<button type="button" class="pk-act-btn ck-draw-btn" id="ckDrawBtn" onclick="A.cangkulDraw()">${ic('cards-outline')} Cangkul Kartu (${stockCount})</button>` : ''}
    ${mustEmptyAct && emptyRule === 'TAKE_TABLE_CARDS' ? `<button type="button" class="pk-act-btn ck-take-btn" id="ckEmptyBtn" onclick="A.cangkulEmpty()">${ic('hand-back-left-outline')} Ambil ${trick.length} Kartu Meja</button>` : ''}
    ${mustEmptyAct && emptyRule === 'PASS' ? `<button type="button" class="pk-act-btn pass-btn" id="ckEmptyBtn" onclick="A.cangkulEmpty()">${ic('skip-next')} Lewati (Pass)</button>` : ''}
    <button type="button" class="pk-act-btn util-btn" onclick="A.pokerSort()" title="Urutkan kartu">${ic('sort-variant')} ${ckSort === 'suit' ? 'Kembang' : 'Angka'}</button>`;

  const handHtml = meDone
    ? `<div class="pk-done-banner">${ic('trophy')} <span><b>${(me.rank || me.finishOrder) === 1 ? 'Juara #1!' : `Selesai Peringkat #${me.rank || me.finishOrder}!`}</b> Menyaksikan ${aliveCount} pemain menyelesaikan ronde…</span></div>`
    : ordered.map((c) => {
      const canPlay = mine && (S.phase === 'LEADING' || canFreeDiscard || (S.phase === 'FOLLOWING' && hasMatch && cardSuitOf(c) === activeSuit));
      const isNewMatch = canPlay && S.lastDrawnCard === c;
      const cls = !mine ? '' : canPlay ? (isNewMatch ? 'ck-ok ck-drawn' : 'ck-ok') : 'ck-dim';
      return `<button type="button" class="pk-hcard ${cls}" data-pc="${c}" ${canPlay ? `onclick="A.cangkulPlay('${c}')"` : 'disabled'} aria-label="Kartu ${cangkulanCardLabel(c)}">
        <img src="${cardSvgUrl(c)}" alt="${cangkulanCardLabel(c)}" draggable="false">
        ${isNewMatch ? '<span class="pk-3d-tag">Cocok!</span>' : ''}
      </button>`;
    }).join('');

  // Finished Round Modal
  let finHtml = '';
  if (S.status === 'finished') {
    const info = computeCangkulanBadges(S, pid);
    const finBadgeIc = { crown: 'crown', flame: 'fire', bolt: 'flash', shield: 'shield-check', star: 'star' };
    const badgesHtml = info.badges.length
      ? `<div class="fbadges">${info.badges.map((b) => `<span class="fbadge ${b.tone}">${ic(finBadgeIc[b.icon] || 'star')} ${esc(b.label)}</span>`).join('')}</div>${info.highlight ? `<p class="fhi">${esc(info.highlight)}</p>` : ''}`
      : '';
    const meWon = info.viewerWon;
    const meSafe = !!(me && me.rank > 1 && !me.l);
    const fxImg = `${IG}/hud_overlays/${(meWon || meSafe) ? 'banner_victory' : 'banner_defeat'}.svg`;
    const title = meWon
      ? `Kamu Juara #1 Cangkulan! (+${S.roundPts || 0} poin)`
      : meSafe
        ? `Kamu Selesai Peringkat #${me.rank}! (Aman)`
        : `${esc(S.winner)} Juara #1 Cangkulan!`;

    const rowsHtml = S.players.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99)).map((p) => {
      const pen = (S.penalties && S.penalties[p.id]) || { rem: p.hand.length, pts: p.hand.length };
      const sc = (S.scores && S.scores[p.id]) || 0;
      const isWin = p.rank === 1;
      const isSafe = !isWin && (pen.safe || p.hand.length === 0);
      const pill = isWin
        ? `<span class="pk-pen-pill w">+${pen.gain || S.roundPts || 0} pt</span>`
        : isSafe
          ? '<span class="pk-pen-pill safe">Aman · 0 pt</span>'
          : `<span class="pk-pen-pill m1">-${pen.pts} pt (${pen.rem} kartu)</span>`;
      const cardsMini = p.hand.length
        ? sortCangkulanHand(p.hand, 'suit').map((c) => `<img src="${cardSvgUrl(c)}" alt="${cangkulanCardLabel(c)}" draggable="false">`).join('')
        : `<span class="mut" style="font-size:12px;font-weight:700;color:var(--G)">${ic('check-circle')} Habis 0 kartu!</span>`;
      return `<li class="pk-fin-row ${isWin ? 'win' : ''}">
        <div class="pk-fin-top">
          ${rankBadge(p.rank || 1)}
          <b>${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</b>
          ${pill}
          <span class="mut" style="font-size:11.5px;font-weight:700">Total ${sc > 0 ? '+' + sc : sc}</span>
        </div>
        <div class="pk-fin-cards">${cardsMini}</div>
      </li>`;
    }).join('');

    const solo = !!S.solo;
    const isHost = S.host === pid;
    const acts = isHost
      ? `<div class="row" style="justify-content:center;flex-wrap:wrap">
          <button class="p" data-sfx="none" onclick="A.nextRound(this)">${ic('play')} Ronde Berikutnya</button>
          <button onclick="A.again()">${solo ? 'Atur Bot' : 'Ke Lobi'}</button>
          <button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button>
          <button onclick="A.leave()">${solo ? 'Keluar' : 'Tutup room'}</button>
        </div>`
      : `<p class="mut" style="font-size:13px;margin:0 0 8px">Menunggu host memulai ronde berikutnya…</p>
        <div class="row" style="justify-content:center;flex-wrap:wrap">
          <button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button>
          <button onclick="A.leave()">Keluar</button>
        </div>`;

    finHtml = `<div class="ov" id="finov"><div>
      <img class="finban" src="${fxImg}" alt="" draggable="false">
      <h2 style="margin:0 0 5px">${title}</h2>
      <p class="mut" style="margin:0 0 8px">${esc(S.log || '')}</p>
      ${badgesHtml}
      <ul class="pk-fin-list">${rowsHtml}</ul>
      <div class="fin-acts">${acts}</div>
    </div></div>`;
  }

  let gmEl = el.querySelector('.pk-gm');
  if (!gmEl) {
    pkViewCache = {};
    el.innerHTML = `<div class="pk-gm is-ck">
      <div class="pk-tbg" aria-hidden="true"><div class="pk-tbg-inner" id="pkBgInner"><img id="pkBgImg" src="${tableBgUrl(tableTh, isPort)}" alt="" draggable="false"></div></div>
      <div class="bar" id="gbar"></div>
      <div class="pk-arena" id="pkArena">
        <div class="pk-seats" id="pkSeats"></div>
        <div class="pk-board-shake" id="pkBoardShake">
          <div class="pk-table" id="pkTable"></div>
        </div>
        <div id="pkReserveWrap"></div>
        <div class="pk-dir-pill" id="pkDirPill"></div>
      </div>
      <div class="pk-me" id="gme">
        <div class="pk-mehead" id="pkMeHead"></div>
        <div class="pk-sel-hint" id="pkSelHint"></div>
        <div class="pk-acts" id="pkActs"></div>
        <div class="pk-handw"><div class="pk-hand" id="pkHand"></div></div>
        <div class="hs pk-hs" id="pkHs" role="scrollbar" aria-label="Geser kartu tangan" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><i></i></div>
      </div>
    </div>
    <div id="gmov"></div>`;
    gmEl = el.querySelector('.pk-gm');
    pkViewCache.bgUrl = tableBgUrl(tableTh, isPort);
  }
  gmEl.classList.add('is-ck');

  const bgUrl = tableBgUrl(tableTh, isPort);
  if (pkViewCache.bgUrl !== bgUrl) {
    const bi = gmEl.querySelector('#pkBgImg');
    if (bi) bi.src = bgUrl;
    pkViewCache.bgUrl = bgUrl;
  }
  if (pkViewCache.bar !== barInner) {
    const bEl = gmEl.querySelector('#gbar');
    if (bEl) bEl.innerHTML = barInner;
    pkViewCache.bar = barInner;
  }
  const seatsHtml = oppSeatsHtml.join('');
  if (pkViewCache.seats !== seatsHtml) {
    const sEl = gmEl.querySelector('#pkSeats');
    if (sEl) sEl.innerHTML = seatsHtml;
    pkViewCache.seats = seatsHtml;
  }
  const dirTxt = `Buangan · ${discardCount}`;
  if (pkViewCache.dir !== dirTxt) {
    const dEl = gmEl.querySelector('#pkDirPill');
    if (dEl) dEl.textContent = dirTxt;
    pkViewCache.dir = dirTxt;
  }
  if (pkViewCache.reserve !== '') {
    const rEl = gmEl.querySelector('#pkReserveWrap');
    if (rEl) rEl.innerHTML = '';
    pkViewCache.reserve = '';
  }
  const ckTableKey = `ck|${S.tSeq || 0}|${S.phase}|${activeSuit || ''}|${stockCount}|${trick.length}|${mustDraw ? 1 : 0}|${mine ? 1 : 0}|${S.status}`;
  if (pkViewCache.tableKey !== ckTableKey) {
    const tEl = gmEl.querySelector('#pkTable');
    if (tEl) tEl.innerHTML = tableInnerHtml;
    pkViewCache.tableKey = ckTableKey;
  }

  const gmeEl = gmEl.querySelector('#gme');
  if (gmeEl) gmeEl.className = `pk-me ${mine ? 't' : ''} desc-${descMode}`;
  const meHeadHtml = `${bubHtml}${play ? `<div id="ttimer" class="ttimer" aria-live="polite" title="Sisa waktu giliran">${ic('timer-outline')}<span></span></div>` : ''}`;
  if (pkViewCache.meHead !== meHeadHtml) {
    const mhEl = gmEl.querySelector('#pkMeHead');
    if (mhEl) mhEl.innerHTML = meHeadHtml;
    pkViewCache.meHead = meHeadHtml;
  }
  const shKey = `${selHintCls}|${selHintTxt}`;
  if (pkViewCache.selHint !== shKey) {
    const shEl = gmEl.querySelector('#pkSelHint');
    if (shEl) { shEl.className = `pk-sel-hint ${selHintCls}`; shEl.textContent = selHintTxt; }
    pkViewCache.selHint = shKey;
  }
  if (pkViewCache.acts !== actsInnerHtml) {
    const aEl = gmEl.querySelector('#pkActs');
    if (aEl) aEl.innerHTML = actsInnerHtml;
    pkViewCache.acts = actsInnerHtml;
  }
  if (pkViewCache.hand !== handHtml) {
    const hEl = gmEl.querySelector('#pkHand');
    if (hEl) {
      const prevScroll = hEl.scrollLeft;
      hEl.innerHTML = handHtml;
      hEl.scrollLeft = prevScroll;
    }
    pkViewCache.hand = handHtml;
  }
  bindPokerHS();
  if (pkViewCache.fin !== finHtml) {
    const mEl = el.querySelector('#gmov');
    if (mEl) mEl.innerHTML = finHtml;
    pkViewCache.fin = finHtml;
  }
}

// ===== Reserve Top Card Peek Popover (2-3 Players) =====
let pkPeekTimer = 0;
export function togglePokerReservePeek(S, st) {
  const arena = document.querySelector('#pkArena');
  if (!arena || !S || !Array.isArray(S.reserve) || !S.reserve.length) return false;
  const pr = normalizePokerRules(S.pokerRules);
  if (!pr.peekReserve) return false;
  const old = arena.querySelector('.pk-peek-pop');
  if (old) {
    clearTimeout(pkPeekTimer);
    old.remove();
    return false;
  }
  const topCard = S.reserve[0];
  const backUrl = getPokerBackUrl(st);
  const pop = document.createElement('div');
  pop.className = 'pk-peek-pop';
  pop.setAttribute('role', 'status');
  pop.innerHTML = `<div class="pk-peek-card">
      <div class="pk-peek-face back"><img src="${backUrl}" alt="" draggable="false"></div>
      <div class="pk-peek-face front"><img src="${cardSvgUrl(topCard)}" alt="${cardLabel(topCard)}" draggable="false"></div>
    </div>
    <div class="pk-peek-cap"><b>Intip Sisa Teratas: ${cardLabel(topCard)}</b><small>Hanya intip · tidak masuk tangan (${S.reserve.length} kartu sisa)</small></div>`;
  pop.onclick = () => { clearTimeout(pkPeekTimer); pop.remove(); };
  arena.appendChild(pop);
  requestAnimationFrame(() => pop.classList.add('open'));
  clearTimeout(pkPeekTimer);
  pkPeekTimer = setTimeout(() => {
    if (!pop.isConnected) return;
    pop.classList.remove('open');
    setTimeout(() => pop.remove(), 220);
  }, 2400);
  return true;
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
