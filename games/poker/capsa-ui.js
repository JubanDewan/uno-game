// Card+ Poker (Capsa Banting) — Lazy-Loaded Tabletop Renderer & Reserve Peek Popover
import {
  normalizePokerRules,
  cardSvgUrl,
  cardLabel,
  cardFullName,
  sortCards,
  validatePlay,
  activePlayers,
  passesNeededToClear,
  computePokerBadges
} from './engine.js?v=102';
import {
  getPokerBackUrl,
  getPokerTable,
  tableBgUrl,
  bindPokerHS,
  pkShared
} from './shared.js?v=102';

function isSpecialGoldCombo(cards, comboType, cat) {
  const t = String(comboType || '').toLowerCase();
  if (t === 'royalflush' || t === 'straightflush' || t === 'fourofakind' || cat >= 4) return true;
  return Array.isArray(cards) && cards.some((c) => String(c).slice(0, -1) === '2');
}

export function renderCapsaGame(ctx) {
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
  if (trickSeq > 0) pkShared.lastTrickSeq = trickSeq;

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
    pkShared.viewCache = {};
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
    pkShared.viewCache.bgUrl = tableBgUrl(tableTh, isPort);
  }

  gmEl.classList.remove('is-ck');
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
  const dirTxt = S.dir === -1 ? '↺ Berlawanan' : '↻ Searah';
  if (pkShared.viewCache.dir !== dirTxt) {
    const dEl = gmEl.querySelector('#pkDirPill');
    if (dEl) dEl.textContent = dirTxt;
    pkShared.viewCache.dir = dirTxt;
  }
  if (pkShared.viewCache.reserve !== reserveHtml) {
    const rEl = gmEl.querySelector('#pkReserveWrap');
    if (rEl) rEl.innerHTML = reserveHtml;
    pkShared.viewCache.reserve = reserveHtml;
  }
  const tableKey = `${trickSeq}|${rawPile.length}|${S.passCount}|${needPass}|${S.must3D ? 1 : 0}|${reqCard}|${mine ? 1 : 0}|${cur && cur.id}|${S.status}`;
  if (pkShared.viewCache.tableKey !== tableKey) {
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
            const isSpecGold = isSpecialGoldCombo(rCards, rec.combo && rec.combo.type, (rec.combo && rec.combo.cat) || 0);
            const cardsHtml = rCards.map((c, idx) => {
              const ang = ((idx - mid) * 5.6).toFixed(1);
              const dy = (Math.abs(idx - mid) * 2.6).toFixed(1);
              return `<div class="pk-tcard${isSpecGold ? ' special-gold' : ''}" data-tc="${c}" style="--tr:${ang}deg;--ty:${dy}px"><img src="${cardSvgUrl(c)}" alt="${cardLabel(c)}" draggable="false"></div>`;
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
    pkShared.viewCache.tableKey = tableKey;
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
