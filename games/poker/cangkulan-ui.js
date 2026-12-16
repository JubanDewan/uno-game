// Card+ Poker (Cangkulan) — Lazy-Loaded 2-6 Player Tabletop Renderer
import {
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
} from './cangkulan.js?v=102';
import {
  cardSvgUrl,
  getPokerBackUrl,
  getPokerTable,
  tableBgUrl,
  bindPokerHS,
  pkShared
} from './shared.js?v=102';

// ===== Dedicated Cangkulan Tabletop Renderer (2-6 Players, Follow-Suit & Stock Pile!) =====
export function renderCangkulanGame({ el, S, room, pid, barInner, descMode, sortMode, avatarIdOf, colOf, speakers, rankBadge, ic, esc, st, IG, CA }) {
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
    pkShared.viewCache = {};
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
    pkShared.viewCache.bgUrl = tableBgUrl(tableTh, isPort);
  }
  gmEl.classList.add('is-ck');

  const bgUrl = tableBgUrl(tableTh, isPort);
  if (pkShared.viewCache.bgUrl !== bgUrl) {
    const bi = gmEl.querySelector('#pkBgImg');
    if (bi) bi.src = bgUrl;
    pkShared.viewCache.bgUrl = bgUrl;
  }
  if (pkShared.viewCache.bar !== barInner) {
    const bEl = gmEl.querySelector('#gbar');
    if (bEl) bEl.innerHTML = barInner;
    pkShared.viewCache.bar = barInner;
  }
  const seatsHtml = oppSeatsHtml.join('');
  if (pkShared.viewCache.seats !== seatsHtml) {
    const sEl = gmEl.querySelector('#pkSeats');
    if (sEl) sEl.innerHTML = seatsHtml;
    pkShared.viewCache.seats = seatsHtml;
  }
  const dirTxt = `Buangan · ${discardCount}`;
  if (pkShared.viewCache.dir !== dirTxt) {
    const dEl = gmEl.querySelector('#pkDirPill');
    if (dEl) dEl.textContent = dirTxt;
    pkShared.viewCache.dir = dirTxt;
  }
  if (pkShared.viewCache.reserve !== '') {
    const rEl = gmEl.querySelector('#pkReserveWrap');
    if (rEl) rEl.innerHTML = '';
    pkShared.viewCache.reserve = '';
  }
  const ckTableKey = `ck|${S.tSeq || 0}|${S.phase}|${activeSuit || ''}|${stockCount}|${trick.length}|${mustDraw ? 1 : 0}|${mine ? 1 : 0}|${S.status}`;
  if (pkShared.viewCache.tableKey !== ckTableKey) {
    const tEl = gmEl.querySelector('#pkTable');
    if (tEl) tEl.innerHTML = tableInnerHtml;
    pkShared.viewCache.tableKey = ckTableKey;
  }

  const gmeEl = gmEl.querySelector('#gme');
  if (gmeEl) gmeEl.className = `pk-me ${mine ? 't' : ''} desc-${descMode}`;
  const meHeadHtml = `${bubHtml}${play ? `<div id="ttimer" class="ttimer" aria-live="polite" title="Sisa waktu giliran">${ic('timer-outline')}<span></span></div>` : ''}`;
  if (pkShared.viewCache.meHead !== meHeadHtml) {
    const mhEl = gmEl.querySelector('#pkMeHead');
    if (mhEl) mhEl.innerHTML = meHeadHtml;
    pkShared.viewCache.meHead = meHeadHtml;
  }
  const shKey = `${selHintCls}|${selHintTxt}`;
  if (pkShared.viewCache.selHint !== shKey) {
    const shEl = gmEl.querySelector('#pkSelHint');
    if (shEl) { shEl.className = `pk-sel-hint ${selHintCls}`; shEl.textContent = selHintTxt; }
    pkShared.viewCache.selHint = shKey;
  }
  if (pkShared.viewCache.acts !== actsInnerHtml) {
    const aEl = gmEl.querySelector('#pkActs');
    if (aEl) aEl.innerHTML = actsInnerHtml;
    pkShared.viewCache.acts = actsInnerHtml;
  }
  if (pkShared.viewCache.hand !== handHtml) {
    const hEl = gmEl.querySelector('#pkHand');
    if (hEl) {
      const prevScroll = hEl.scrollLeft;
      hEl.innerHTML = handHtml;
      hEl.scrollLeft = prevScroll;
    }
    pkShared.viewCache.hand = handHtml;
  }
  bindPokerHS();
  if (pkShared.viewCache.fin !== finHtml) {
    const mEl = el.querySelector('#gmov');
    if (mEl) mEl.innerHTML = finHtml;
    pkShared.viewCache.fin = finHtml;
  }
}
