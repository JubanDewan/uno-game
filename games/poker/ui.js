// Card+ Poker (Capsa Banting) — Mode Picker, Lobby, In-Place Tabletop UI, Dealing Anim & Menu
import {
  POKER_MODES,
  POKER_MODE_ORDER,
  DEFAULT_POKER_RULES,
  normalizePokerRules,
  cardSvgUrl,
  cardLabel,
  sortCards,
  validatePlay,
  isOneCardDanger,
  highestCardInHand,
  computePokerBadges
} from './engine.js?v=96';
import { BOT_DIFFS, BOT_DIFF_ORDER } from './bot.js?v=96';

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

// ===== Poker Mode & Rules Picker Modal (Extensible for Future Poker Modes) =====
export function openPokerModePicker({ forLobby = false, forSolo = false, savedPw = '', opener = null, S = null, onConfirm, ic, esc }) {
  const d = document.querySelector('#dlg');
  if (!d || d.firstChild) return;
  const curMode = forLobby && S ? (S.mode || 'capsa') : 'capsa';
  const curRules = forLobby && S ? normalizePokerRules(S.pokerRules) : { ...DEFAULT_POKER_RULES };
  let selMode = POKER_MODES[curMode] ? curMode : 'capsa';
  let dir = curRules.dir;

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
      return `<button type="button" class="mopt pk-c ${selMode === id ? 'cur' : ''}" data-pk-m="${id}">
        <span class="mic" aria-hidden="true">${ic('cards-spade')}</span>
        <span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span>
        ${selMode === id ? '<span class="mact">Dipilih</span>' : ''}
      </button>`;
    }).join('');

    d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="pkmt"><div class="dbox mpick">
      <div class="dic" aria-hidden="true">${ic(forSolo && !forLobby ? 'robot-happy' : 'cards-spade')}</div>
      <h3 id="pkmt">${forLobby ? 'Mode &amp; Aturan Poker' : (forSolo ? 'Pilih Mode Poker · Singleplayer' : 'Buat Room Kartu Poker')}</h3>
      <p>${forLobby ? 'Atur mode kartu Poker dan arah giliran meja.' : 'Pilih mode permainan kartu remi 52 kartu yang ingin dimainkan.'}</p>
      ${pwField}
      <div class="mopts">
        ${modeCards}
        <div class="pk-theme-bar" style="margin-top:4px">
          <small>Arah Putaran Giliran</small>
          <div class="pk-pills">
            <button type="button" class="pk-pill ${dir === 1 ? 'sel' : ''}" data-pdir="1">${ic('rotate-right')} Searah Jarum Jam</button>
            <button type="button" class="pk-pill ${dir === -1 ? 'sel' : ''}" data-pdir="-1">${ic('rotate-left')} Berlawanan Jarum Jam</button>
          </div>
        </div>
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
    d.querySelectorAll('[data-pk-m]').forEach((b) => {
      b.onclick = () => {
        if (rpw) savedPw = rpw.value;
        selMode = b.dataset.pkM;
        renderModal();
      };
    });
    d.querySelectorAll('[data-pdir]').forEach((b) => {
      b.onclick = () => {
        if (rpw) savedPw = rpw.value;
        dir = Number(b.dataset.pdir) === -1 ? -1 : 1;
        renderModal();
      };
    });
    d.querySelector('#pkno').onclick = close;
    d.querySelector('#pkgo').onclick = () => {
      const pw = rpw ? rpw.value.trim().slice(0, 20) : '';
      close();
      onConfirm({ mode: selMode, pokerRules: { dir }, pw });
    };
    d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  };

  renderModal();
  document.addEventListener('keydown', kd);
  const first = d.querySelector('#pkgo');
  if (first) first.focus();
}

// ===== Dedicated Poker Lobby Page Renderer =====
export function renderPokerLobby({ S, room, pid, bar, guest, speakers, vPeers, avatar, colOf, ic, esc, st }) {
  const solo = !!S.solo, host = S.host === pid;
  const meta = POKER_MODES[S.mode] || POKER_MODES.capsa;
  const pr = normalizePokerRules(S.pokerRules);
  const curBack = getPokerBack(st);
  const curTable = getPokerTable(st);
  const canStart = S.players.length === meta.maxP;

  const themePickerHtml = `<div class="pk-theme-bar">
    <small>Punggung Kartu Remi</small>
    <div class="pk-pills">${POKER_BACK_ORDER.map((k) => `<button type="button" class="pk-pill ${curBack === k ? 'sel' : ''}" onclick="A.pokerBack('${k}')">${POKER_BACKS[k].n}</button>`).join('')}</div>
    <small style="margin-top:7px">Meja Permainan</small>
    <div class="pk-pills">${POKER_TABLE_ORDER.map((k) => `<button type="button" class="pk-pill ${curTable === k ? 'sel' : ''}" onclick="A.pokerTable('${k}')">${POKER_TABLES[k].n}</button>`).join('')}</div>
  </div>`;

  const badgesHtml = `<div class="badges">
    <span class="mbadge pk">${ic('cards-spade')} ${esc(meta.name)}</span>
    <span class="mbadge std">${ic(pr.dir === -1 ? 'rotate-left' : 'rotate-right')} ${pr.dir === -1 ? 'Berlawanan' : 'Searah'}</span>
    ${S.locked ? `<span class="mbadge lk">${ic('lock')} Terkunci</span>` : ''}
  </div>`;

  if (solo) {
    const curDiff = S.diff || 'normal';
    return `${bar}<div class="lgrid"><div class="card codec solo-card">
      <div class="mut" style="font-size:13px">Lobi Singleplayer · Kartu Poker</div>
      <div class="solo-cnt"><b>${S.players.length}<span>/${meta.maxP}</span></b><small>52 kartu remi · 13 kartu per pemain (3♦ pembuka)</small></div>
      ${badgesHtml}
      <div class="solo-diff">
        <div class="mut" style="font-size:12px;margin-bottom:4px">Tingkat kesulitan Bot Capsa</div>
        <div class="swseg3" role="group" aria-label="Tingkat kesulitan Bot">${BOT_DIFF_ORDER.map((k) => `<button type="button" class="gbtn ${curDiff === k ? 'sel' : ''}" aria-pressed="${curDiff === k}" onclick="A.setSoloDiff('${k}')">${BOT_DIFFS[k].n}</button>`).join('')}</div>
        <div class="mut" style="font-size:11.5px;margin-top:4px">${esc((BOT_DIFFS[curDiff] && BOT_DIFFS[curDiff].d) || '')}</div>
      </div>
      <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
        <button type="button" onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>
      </div>
      ${themePickerHtml}
    </div>
    <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${p.bot ? 'bot-pcd' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.18).toFixed(2)}s">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${p.bot ? '<span class="bot-tag">BOT</span>' : ic('crown')}</div>`).join('')}</div>
    <button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${canStart ? '' : 'disabled'}>${ic('play')} Mulai ${esc(meta.name)}</button>
    <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan ${esc(meta.name)}</button></div></div>`;
  }

  const waitAnim = `<div class="waitcards" aria-hidden="true"><span>3♦</span><span>A♠</span><span>2♠</span></div>`;
  return `${bar}<div class="lgrid"><div class="card codec">
    <div class="mut" style="font-size:13px">Kode room · Kartu Poker</div>
    <div class="code">${esc(room)}</div>
    ${badgesHtml}
    <div class="mut" style="font-size:13px;margin-top:6px">Bagikan link atau kode ke temanmu · ${S.players.length}/${meta.maxP} pemain (butuh tepat 4 pemain)</div>
    ${S.locked ? `<div class="mut" style="font-size:12px;margin-top:3px">${ic('shield-key-outline')} Masuk lewat link undangan tidak perlu password</div>` : ''}
    <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
      <button class="p" onclick="A.copyLink(this)">${ic('link-variant')} Salin link</button>
      <button class="g" onclick="A.shareLink(this)">${ic('share-variant')} Bagikan</button>
      <button onclick="A.copy(this)">${ic('content-copy')} Salin kode</button>
      ${!guest && S.players.length < meta.maxP ? `<button onclick="A.inviteModal()">${ic('account-plus')} Undang teman</button>` : ''}
      ${host ? `<button onclick="A.roomPassModal()">${ic(S.locked ? 'lock-reset' : 'lock-plus-outline')} ${S.locked ? 'Password' : 'Pasang password'}</button><button onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>` : ''}
    </div>
    ${themePickerHtml}
  </div>
  <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.25).toFixed(2)}s;cursor:pointer" onclick="A.viewProf('${p.id}')">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${p.id === S.host ? ic('crown') : ''}${vPeers.has(p.id) ? ic('microphone') : ''}</div>`).join('')}</div>
  ${host ? `${!canStart ? `<div class="waitbox">${waitAnim}</div>` : ''}<button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${canStart ? '' : 'disabled'}>${!canStart ? `Tunggu ${meta.maxP} pemain (${S.players.length}/${meta.maxP})` : ic('play') + ' Mulai ' + esc(meta.name)}</button>` : `<div class="waitbox">${waitAnim}<p class="mut" style="margin:0;text-align:center">Menunggu host memulai…</p></div>`}
  <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan ${esc(meta.name)}</button></div></div>`;
}

// ===== In-Place Tabletop State & FX =====
let pkViewCache = {};
let pkLastTrickSeq = 0;

export function resetPokerViewState() {
  pkViewCache = {};
  pkLastTrickSeq = 0;
}

export function showPokerFx(fx, gfxAct = true) {
  if (!gfxAct || !fx || !fx.label) return;
  const host = document.querySelector('#pkArena');
  if (!host) return;
  const old = host.querySelector('.pk-fx-pop');
  if (old) old.remove();
  const d = document.createElement('div');
  const cls = fx.type === 'royalflush' || fx.type === 'straightflush' ? 'royal' : fx.type === 'pass' ? 'pass' : fx.type === 'clear' ? 'clear' : '';
  d.className = `pk-fx-pop ${cls}`;
  d.setAttribute('aria-hidden', 'true');
  d.textContent = fx.label;
  host.appendChild(d);
  setTimeout(() => d.remove(), 1200);
}

// ===== Dedicated Poker Tabletop Renderer (In-Place Patching!) =====
export function renderPokerGame({ el, S, room, pid, barInner, descMode, selCards, sortMode, avatarIdOf, colOf, speakers, rankBadge, ic, esc, st, IG, CA }) {
  const tableTh = getPokerTable(st);
  const isPort = innerHeight > innerWidth;
  const play = S.status === 'playing';
  const meIdx = Math.max(0, S.players.findIndex((p) => p.id === pid));
  const me = S.players[meIdx] || S.players[0];
  const cur = S.players[S.turn] || S.players[0];
  const mine = play && cur && cur.id === pid && !me.w;
  const rawHand = me ? me.hand || [] : [];
  const ordered = sortCards(rawHand, sortMode || 'rank');
  const selSet = new Set((selCards || []).filter((c) => rawHand.includes(c)));
  const cleanSel = ordered.filter((c) => selSet.has(c));

  const danger1 = mine && isOneCardDanger(S);
  const topCard = danger1 ? highestCardInHand(rawHand) : null;
  const valCheck = mine && cleanSel.length ? validatePlay(S, rawHand, cleanSel) : null;
  const canPlaySel = !!(valCheck && valCheck.ok);
  const canPass = !!(mine && S.table && !S.must3D);

  // Opponent seats (3 seats relative to viewer: left, top, right)
  const np = S.players.length;
  const posMap = ['left', 'top', 'right'];
  const passedSet = new Set(S.passedIds || []);
  const oppSeatsHtml = [];
  for (let off = 1; off < np; off++) {
    const idx = (meIdx + off) % np;
    const p = S.players[idx];
    const pos = posMap[off - 1] || 'top';
    const isTurn = play && idx === S.turn;
    const isPass = play && passedSet.has(p.id);
    const isOne = play && p.hand.length === 1;
    const aid = avatarIdOf(p);
    const avBody = aid ? `<img class="sav-av" src="${CA}/avatars/${aid}.svg" alt="" draggable="false">` : esc((p.name || '?')[0].toUpperCase());
    const sc = (S.scores && S.scores[p.id]) || 0;
    const scTxt = sc > 0 ? `+${sc}` : String(sc);
    oppSeatsHtml.push(`<div class="pk-seat ${pos} ${isTurn ? 't' : ''} ${isPass ? 'passed' : ''} ${isOne ? 'one-warn' : ''} ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}">
      <div class="pk-sav" style="--c:${colOf(p)}">${avBody}<span class="pk-scnt">${p.hand.length}</span>${isTurn ? '<span class="tcd" id="tseat" aria-hidden="true"></span>' : ''}</div>
      <div class="pk-sinfo">
        <span class="pk-snm">${esc(p.name)}</span>
        <span class="pk-smeta">${isOne ? '<span class="pk-1c-tag">1 KARTU!</span>' : isPass ? '<span class="pk-pass-tag">PASS</span>' : `<span class="pk-spts">${scTxt} pt</span>`}</span>
      </div>
    </div>`);
  }

  // Center Trick Display
  let tableHtml = '';
  const trickSeq = (S.lastMove && S.lastMove.type === 'play' && S.lastMove.seq) || 0;
  const isNewTrick = trickSeq > 0 && trickSeq !== pkLastTrickSeq;
  if (S.table && S.table.cards && S.table.cards.length) {
    const tCards = S.table.cards;
    const mid = (tCards.length - 1) / 2;
    const cardsHtml = tCards.map((c, idx) => {
      const ang = ((idx - mid) * 5.5).toFixed(1);
      const dy = (Math.abs(idx - mid) * 2.5).toFixed(1);
      return `<div class="pk-tcard" style="--tr:${ang}deg;--ty:${dy}px"><img src="${cardSvgUrl(c)}" alt="${cardLabel(c)}" draggable="false"></div>`;
    }).join('');
    const isBomb = S.table.combo && S.table.combo.cat >= 4;
    const passInfo = S.passCount > 0 ? ` · Pass ${S.passCount}/3` : '';
    tableHtml = `<div class="pk-trick-fan ${isNewTrick ? 'fresh' : ''}">${cardsHtml}</div>
      <div class="pk-tbadge ${isBomb ? 'bomb' : ''}"><span>${esc(S.table.byName)}:</span> <b>${esc(S.table.combo ? S.table.combo.label : '')}</b>${passInfo ? `<small>${passInfo}</small>` : ''}</div>
      ${danger1 ? `<div class="pk-danger-ban">${ic('alert')} Lawan berikut 1 kartu · Single wajib ${cardLabel(topCard)}</div>` : ''}`;
  } else {
    tableHtml = `<div class="pk-empty">
      <img src="${cardSvgUrl(S.must3D ? '3D' : '2S')}" alt="" draggable="false">
      <b>${S.must3D ? 'Pembuka Wajib: 3 Wajik (3♦)' : 'Kontrol Meja Bebas!'}</b>
      <small>${mine ? (S.must3D ? 'Keluarkan 3♦ sendiri atau dalam kombinasi sah (Pair, Threes, 5 Kartu).' : 'Pilih 1, 2, 3, atau 5 kartu kombinasi sah untuk memulai putaran baru.') : `Menunggu ${esc(cur.name)} membuka giliran…`}</small>
    </div>
    ${danger1 ? `<div class="pk-danger-ban">${ic('alert')} Lawan berikut 1 kartu · Single wajib ${cardLabel(topCard)}</div>` : ''}`;
  }
  if (trickSeq > 0) pkLastTrickSeq = trickSeq;

  // Status bubble (respects descMode!)
  const fullMsg = !play ? '' : mine
    ? (S.must3D ? 'Giliranmu! Wajib sertakan 3♦ (Single, Pair, Threes, atau 5 Kartu).'
      : S.table ? `Giliranmu! Kalahkan ${S.table.combo.shortLabel} (${S.table.combo.size} kartu) atau Pass.`
      : 'Kontrol Meja Bebas! Keluarkan Single, Pair, Threes, atau 5 Kartu.')
    : `Giliran ${esc(cur.name)}…`;
  const shortMsg = !play ? '' : mine
    ? (S.must3D ? 'Buka dengan 3♦' : S.table ? `Balas ${S.table.combo.size} kartu / Pass` : 'Meja bebas!')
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
      selHintTxt = 'Pilih kartu yang menyertakan 3♦ lalu tekan Banting!';
    } else if (S.table && S.table.combo) {
      selHintTxt = `Pilih ${S.table.combo.size} kartu lebih kuat dari ${S.table.combo.shortLabel}, atau tekan Petunjuk / Pass`;
    } else {
      selHintTxt = 'Pilih 1, 2, 3, atau 5 kartu lalu tekan Banting!';
    }
  } else if (play) {
    const mySc = (S.scores && S.scores[pid]) || 0;
    selHintTxt = `Kartu di tangan: ${rawHand.length} · Skor kamu: ${mySc > 0 ? '+' + mySc : mySc}`;
  }

  // Action buttons above hand
  const actsInnerHtml = `
    ${mine ? `<button type="button" class="pk-act-btn play-btn" id="pkPlayBtn" onclick="A.pokerPlay()" ${canPlaySel ? '' : 'disabled'}>${ic('cards-playing-outline')} Banting${cleanSel.length ? ` (${cleanSel.length})` : ''}</button>` : ''}
    ${mine ? `<button type="button" class="pk-act-btn pass-btn" id="pkPassBtn" onclick="A.pokerPass()" ${canPass ? '' : 'disabled'}>${ic('skip-next')} Pass</button>` : ''}
    ${mine ? `<button type="button" class="pk-act-btn hint-btn" id="pkHintBtn" onclick="A.pokerHint()" title="Cari kombinasi sah otomatis">${ic('lightbulb-on-outline')} Petunjuk</button>` : ''}
    ${cleanSel.length ? `<button type="button" class="pk-act-btn util-btn" onclick="A.pokerClear()">${ic('close')} Reset</button>` : ''}
    <button type="button" class="pk-act-btn util-btn" onclick="A.pokerSort()" title="Ganti urutan kartu">${ic('sort-variant')} ${sortMode === 'suit' ? 'Kembang' : 'Angka'}</button>`;

  // Hand cards (13 overlapping crisp SVGs)
  const handHtml = ordered.map((c) => {
    const isSel = selSet.has(c);
    const isMust = mine && S.must3D && c === '3D';
    return `<button type="button" class="pk-hcard ${isSel ? 'sel' : ''} ${isMust ? 'must3d' : ''}" data-pc="${c}" onclick="A.pokerToggle('${c}')" aria-pressed="${isSel}" aria-label="Kartu ${cardLabel(c)}">
      <img src="${cardSvgUrl(c)}" alt="${cardLabel(c)}" draggable="false">
      ${isMust && !isSel ? '<span class="pk-3d-tag">Wajib 3♦</span>' : ''}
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
    const fxImg = `${IG}/hud_overlays/${meWon ? 'banner_victory' : 'banner_defeat'}.svg`;
    const title = meWon ? `Kamu Juara Ronde ${S.round}! (+${S.roundPts || 0} poin)` : `${esc(S.winner)} Menang Ronde ${S.round}!`;

    const rowsHtml = S.players.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99)).map((p) => {
      const pen = (S.penalties && S.penalties[p.id]) || { rem: p.hand.length, mult: 0, pts: 0 };
      const sc = (S.scores && S.scores[p.id]) || 0;
      const isWin = p.rank === 1;
      const pill = isWin
        ? `<span class="pk-pen-pill w">+${pen.gain || S.roundPts || 0} pt</span>`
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

  // Mount persistent skeleton once; patch in-place so trick cards never re-animate on hand selection!
  let gmEl = el.querySelector('.pk-gm');
  if (!gmEl) {
    pkViewCache = {};
    el.innerHTML = `<div class="pk-gm">
      <div class="pk-tbg" aria-hidden="true"><img id="pkBgImg" src="${tableBgUrl(tableTh, isPort)}" alt="" draggable="false"></div>
      <div class="bar" id="gbar"></div>
      <div class="pk-arena" id="pkArena">
        <div class="pk-seats" id="pkSeats"></div>
        <div class="pk-table" id="pkTable"></div>
        <div class="pk-dir-pill" id="pkDirPill"></div>
      </div>
      <div class="pk-me" id="gme">
        <div class="pk-mehead" id="pkMeHead"></div>
        <div class="pk-sel-hint" id="pkSelHint"></div>
        <div class="pk-acts" id="pkActs"></div>
        <div class="pk-handw"><div class="pk-hand" id="pkHand"></div></div>
      </div>
    </div>
    <div id="gmov"></div>`;
    gmEl = el.querySelector('.pk-gm');
    pkViewCache.bgUrl = tableBgUrl(tableTh, isPort);
  }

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
  const tableKey = `${trickSeq}|${S.passCount}|${S.must3D ? 1 : 0}|${danger1 ? 1 : 0}|${mine ? 1 : 0}|${cur && cur.id}`;
  if (pkViewCache.tableKey !== tableKey) {
    const tEl = gmEl.querySelector('#pkTable');
    if (tEl) tEl.innerHTML = tableHtml;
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
  if (pkViewCache.fin !== finHtml) {
    const mEl = el.querySelector('#gmov');
    if (mEl) mEl.innerHTML = finHtml;
    pkViewCache.fin = finHtml;
  }
}

// ===== Poker Shuffle & Dealing Intro Animation (13 cards -> 4 seats) =====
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
  // Deal 8 rapid visual waves per player (ticks 0 -> 13 smoothly without saturating mobile DOM!)
  const visualWaves = 7;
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
            const nextC = Math.min(13, (counts.get(p.id) || 0) + 2);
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
