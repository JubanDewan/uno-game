// Card+ Domino Gaple — Pure Rules Engine (28 tiles, 2–4p, 2v2, Boneyard, Deadlock, Target 100, Bonus Balak)

export const DOMINO_MODES = {
  gaple: {
    id: 'gaple',
    name: 'Gaple Individu',
    short: 'Gaple',
    maxP: 4,
    minP: 2,
    target: 100,
    team: false,
    desc: '2–4 pemain individu menuju 100 poin · 4p tanpa cadangan, 2–3p wajib ambil tumpukan.'
  },
  team2v2: {
    id: 'team2v2',
    name: 'Pasangan 2v2',
    short: '2v2',
    maxP: 4,
    minP: 4,
    target: 100,
    team: true,
    desc: '4 pemain berpasangan (duduk berseberangan) · 7 kartu habis tanpa cadangan, target 100 poin.'
  },
  quick: {
    id: 'quick',
    name: '1 Ronde Cepat',
    short: 'Cepat',
    maxP: 4,
    minP: 2,
    target: 0,
    team: false,
    desc: '2–4 pemain langsung selesai dalam 1 ronde · cocok untuk permainan singkat.'
  }
};

export const DOMINO_MODE_ORDER = ['gaple', 'team2v2', 'quick'];

export const DEFAULT_DOM_RULES = {
  opening: 'winner',   // 'winner' (ronde 2+ pemenang bebas buka) | 'balak6' (selalu buka balak 6|6)
  balakBonus: true     // true: tutup dengan kartu balak -> poin ronde ×2
};

export function normalizeDomRules(r) {
  return {
    opening: r && r.opening === 'balak6' ? 'balak6' : 'winner',
    balakBonus: r && r.balakBonus != null ? !!r.balakBonus : true
  };
}

export const mkRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function mkDominoDeck(rng = Math.random) {
  const deck = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      deck.push(`${a}${b}`);
    }
  }
  return shuffle(deck, rng);
}

export const tileA = (t) => Number(String(t)[0]) || 0;
export const tileB = (t) => Number(String(t)[1]) || 0;
export const isDouble = (t) => !!t && String(t)[0] === String(t)[1];
export const tilePips = (t) => (t ? tileA(t) + tileB(t) : 0);
export const tileLabel = (t) => (t ? `${tileA(t)}|${tileB(t)}` : '');
export const handPips = (h) => (Array.isArray(h) ? h.reduce((sum, t) => sum + tilePips(t), 0) : 0);
export const handBalakCount = (h) => (Array.isArray(h) ? h.reduce((n, t) => n + (isDouble(t) ? 1 : 0), 0) : 0);

export function handMinStats(h) {
  if (!Array.isArray(h) || !h.length) return { minPip: 0, minHalf: 0, balaks: 0 };
  let minPip = 99, minHalf = 99, balaks = 0;
  for (const t of h) {
    const a = tileA(t), b = tileB(t), p = a + b;
    if (p < minPip) minPip = p;
    if (a < minHalf) minHalf = a;
    if (a === b) balaks++;
  }
  return { minPip, minHalf, balaks };
}

export const isTeamMode = (s) => !!(s && s.mode === 'team2v2');
export const targetOf = (s) => (DOMINO_MODES[(s && s.mode) || 'gaple'] || DOMINO_MODES.gaple).target;
export const isAlive = (p) => !!p && !p.w;
export const activeActor = (s) => (s && s.status === 'playing' ? s.players[s.turn] || null : null);

export function touchTurn(s) {
  if (s && s.status === 'playing') {
    s.tSeq = (s.tSeq || 0) + 1;
    s.tAt = Date.now();
  }
}

export function countNumberOnBoard(board, num) {
  if (!Array.isArray(board) || num == null) return 0;
  let cnt = 0;
  for (const item of board) {
    if (item.l === num || item.r === num) cnt++;
  }
  return cnt;
}

export function legalSides(s, tile) {
  if (!s || !tile) return [];
  const board = s.board || [];
  if (!board.length) {
    if (s.mustTile && tile !== s.mustTile) return [];
    return ['C']; // Center opening placement
  }
  const a = tileA(tile), b = tileB(tile);
  const sides = [];
  if (a === s.leftEnd || b === s.leftEnd) sides.push('L');
  if (a === s.rightEnd || b === s.rightEnd) sides.push('R');
  return sides;
}

export function hasLegalMove(s, hand) {
  if (!s || !Array.isArray(hand)) return false;
  return hand.some((t) => legalSides(s, t).length > 0);
}

function findOpenerByBalak(players) {
  // Check 6|6 down to 0|0
  for (let d = 6; d >= 0; d--) {
    const key = `${d}${d}`;
    for (let i = 0; i < players.length; i++) {
      if (!players[i].w && players[i].hand.includes(key)) {
        return { idx: i, tile: key, isBalak: true };
      }
    }
  }
  // Fallback (rare in 2-player if all 7 doubles are in boneyard): highest pip tile, then highest side
  let best = { idx: 0, tile: '', score: -1 };
  for (let i = 0; i < players.length; i++) {
    if (players[i].w) continue;
    for (const t of players[i].hand) {
      const sc = tilePips(t) * 10 + tileB(t);
      if (sc > best.score) best = { idx: i, tile: t, score: sc };
    }
  }
  return { idx: best.idx, tile: best.tile, isBalak: false };
}

export function createDominoRoom({ hostId, hostName, hostColor, mode = 'gaple', domRules = DEFAULT_DOM_RULES, locked = false, pwHash = '', inv = '', solo = false, diff = 'normal' }) {
  const safeMode = DOMINO_MODES[mode] ? mode : 'gaple';
  const rulesObj = normalizeDomRules(domRules);
  return {
    game: 'domino',
    host: hostId,
    status: 'lobby',
    mode: safeMode,
    rules: 'standard',
    domRules: rulesObj,
    solo: !!solo,
    diff: diff || 'normal',
    pids: [hostId],
    players: [{ id: hostId, name: hostName, hand: [], c: hostColor || '#2f6fdb', team: 0 }],
    board: [],
    boneyard: [],
    leftEnd: null,
    rightEnd: null,
    anchorIdx: 0,
    mustTile: null,
    turn: 0,
    dir: 1,
    passStreak: 0,
    scores: {},
    teamScores: [0, 0],
    round: 1,
    roundPts: 0,
    roundBonus: '',
    endReason: '',
    balakMati: [],
    prevWinnerId: null,
    matchId: '',
    matchOver: false,
    lastFx: null,
    lastMove: null,
    log: '',
    winner: null,
    locked: !!locked,
    pwHash: pwHash || '',
    inv: inv || '',
    tSeq: 0,
    tAt: 0
  };
}

export function assignTeams(s) {
  if (!s || !Array.isArray(s.players)) return;
  s.players.forEach((p, idx) => {
    p.team = idx % 2; // 0 & 2 = Tim A, 1 & 3 = Tim B (sitting across!)
  });
}

export function deal(s, keepScores = false, seed = null, actorId = null) {
  if (actorId && s.host !== actorId) throw 'Hanya host yang bisa memulai';
  const n = s.players.length;
  const meta = DOMINO_MODES[s.mode] || DOMINO_MODES.gaple;
  if (n < meta.minP) throw meta.team ? 'Mode Pasangan 2v2 memerlukan tepat 4 pemain' : 'Minimal 2 pemain untuk mulai Domino';
  if (n > meta.maxP) throw `Maksimal ${meta.maxP} pemain untuk Domino`;

  const rng = seed != null ? mkRng(seed) : Math.random;
  s.game = 'domino';
  s.domRules = normalizeDomRules(s.domRules);
  assignTeams(s);

  const deck = mkDominoDeck(rng);
  const isNewMatch = !keepScores || !s.scores || s.matchOver;
  if (isNewMatch) {
    s.scores = {};
    s.teamScores = [0, 0];
    s.round = 1;
    s.prevWinnerId = null;
    s.matchId = Math.floor(rng() * 1e9).toString(36).padStart(6, '0').slice(0, 7);
    s.matchOver = false;
  } else {
    s.round = (s.round || 1) + 1;
  }
  s.players.forEach((p) => { if (s.scores[p.id] == null) s.scores[p.id] = 0; });

  s.players.forEach((p) => {
    p.hand = [];
    p.rank = 0;
    p.w = 0;
    p.l = 0;
    p.g = s.matchId;
    p.n = n;
    for (let k = 0; k < 7; k++) {
      if (deck.length) p.hand.push(deck.pop());
    }
  });

  // Format 4p -> 28 dealt, boneyard empty. Format 2-3p -> remaining tiles form boneyard.
  s.boneyard = deck;
  s.board = [];
  s.leftEnd = null;
  s.rightEnd = null;
  s.anchorIdx = 0;
  s.dir = 1;
  s.passStreak = 0;
  s.roundPts = 0;
  s.roundBonus = '';
  s.endReason = '';
  s.balakMati = [];
  s.lastMove = null;
  s.lastFx = null;
  s.winner = null;
  s.status = 'playing';

  const msP = {};
  s.players.forEach((q) => { msP[q.id] = { pl: 0, dr: 0, ps: 0, bl: 0, fin: '' }; });
  s.ms = { at: Date.now(), end: 0, turns: 0, p: msP };

  // Determine opening player & mandatory opening tile
  const useBalakOpener = s.round === 1 || s.domRules.opening === 'balak6' || !s.prevWinnerId || !s.players.some((p) => p.id === s.prevWinnerId);
  if (useBalakOpener) {
    const op = findOpenerByBalak(s.players);
    s.turn = op.idx;
    s.mustTile = op.tile;
    const starter = s.players[s.turn];
    s.log = `Ronde ${s.round} dimulai! ${starter.name} wajib membuka dengan ${op.isBalak ? 'Balak ' : ''}${tileLabel(op.tile)}`;
  } else {
    const wIdx = s.players.findIndex((p) => p.id === s.prevWinnerId);
    s.turn = wIdx >= 0 ? wIdx : 0;
    s.mustTile = null;
    const starter = s.players[s.turn];
    s.log = `Ronde ${s.round} dimulai! Pemenang ronde lalu (${starter.name}) bebas menurunkan kartu pembuka`;
  }
  touchTurn(s);
}

function advanceTurn(s) {
  const n = s.players.length;
  let g = 0;
  do {
    s.turn = ((s.turn + (s.dir || 1)) % n + n) % n;
  } while (!isAlive(s.players[s.turn]) && ++g <= n);
}

function isBoardSevenLocked(s) {
  if (!s.board || !s.board.length || (s.boneyard && s.boneyard.length > 0)) return false;
  if (s.leftEnd == null || s.rightEnd == null) return false;
  const cL = countNumberOnBoard(s.board, s.leftEnd);
  const cR = countNumberOnBoard(s.board, s.rightEnd);
  return cL >= 7 && cR >= 7;
}

function anyActivePlayerCanPlay(s) {
  return s.players.some((p) => isAlive(p) && hasLegalMove(s, p.hand));
}

function detectBalakMati(s, winnerIds) {
  const out = [];
  for (const p of s.players) {
    if (p.w || winnerIds.has(p.id)) continue;
    for (const t of p.hand) {
      if (t === '66' || t === '00') {
        out.push({ id: p.id, name: p.name, tile: t });
      }
    }
  }
  return out;
}

function finalizeRound(s, { reason, winnerPlayer = null, lastTile = '' }) {
  const active = s.players.filter(isAlive);
  const teamMode = isTeamMode(s);
  const target = targetOf(s);
  s.endReason = reason; // 'domino' | 'gaple' | 'forfeit'
  s.mustTile = null;

  let winIds = new Set();
  let primaryWinner = winnerPlayer;
  let winTeam = -1;
  let roundPts = 0;
  let bonus = '';
  let tieNote = '';

  if (reason === 'domino' && winnerPlayer) {
    if (teamMode) {
      winTeam = winnerPlayer.team;
      active.forEach((p) => { if (p.team === winTeam) winIds.add(p.id); });
      roundPts = active.reduce((sum, p) => (p.team === winTeam ? sum : sum + handPips(p.hand)), 0);
    } else {
      winIds.add(winnerPlayer.id);
      roundPts = active.reduce((sum, p) => (p.id === winnerPlayer.id ? sum : sum + handPips(p.hand)), 0);
    }
    if (s.domRules && s.domRules.balakBonus && lastTile && isDouble(lastTile) && roundPts > 0) {
      roundPts *= 2;
      bonus = 'balak2x';
    }
  } else if (reason === 'gaple') {
    if (teamMode) {
      const teamInfo = [0, 1].map((tm) => {
        const mems = active.filter((p) => p.team === tm);
        const allTiles = mems.flatMap((p) => p.hand);
        const st = handMinStats(allTiles);
        return { tm, mems, pips: handPips(allTiles), minPip: st.minPip, balaks: st.balaks, minHalf: st.minHalf, cnt: allTiles.length };
      });
      teamInfo.sort((a, b) => (a.pips - b.pips) || (a.minPip - b.minPip) || (a.balaks - b.balaks) || (a.minHalf - b.minHalf) || (a.cnt - b.cnt));
      if (teamInfo[0].pips === teamInfo[1].pips) tieNote = ' (seri bulatan, menang tie-breaker)';
      winTeam = teamInfo[0].tm;
      teamInfo[0].mems.forEach((p) => winIds.add(p.id));
      primaryWinner = teamInfo[0].mems.slice().sort((a, b) => handPips(a.hand) - handPips(b.hand))[0] || active[0];
      roundPts = teamInfo[1].pips;
    } else {
      const scored = active.map((p) => {
        const st = handMinStats(p.hand);
        return { p, pips: handPips(p.hand), minPip: st.minPip, balaks: st.balaks, minHalf: st.minHalf, cnt: p.hand.length };
      });
      scored.sort((a, b) => (a.pips - b.pips) || (a.minPip - b.minPip) || (a.balaks - b.balaks) || (a.minHalf - b.minHalf) || (a.cnt - b.cnt));
      if (scored.length >= 2 && scored[0].pips === scored[1].pips) tieNote = ' (seri bulatan, menang tie-breaker)';
      primaryWinner = scored[0].p;
      winIds.add(primaryWinner.id);
      roundPts = scored.slice(1).reduce((sum, x) => sum + x.pips, 0);
    }
  } else if (winnerPlayer) {
    primaryWinner = winnerPlayer;
    winIds.add(winnerPlayer.id);
    if (teamMode) {
      winTeam = winnerPlayer.team;
      active.forEach((p) => { if (p.team === winTeam) winIds.add(p.id); });
    }
  }

  s.scores = s.scores || {};
  s.teamScores = Array.isArray(s.teamScores) && s.teamScores.length === 2 ? s.teamScores : [0, 0];
  let newTotal = 0;

  if (teamMode && winTeam >= 0) {
    s.teamScores[winTeam] = (s.teamScores[winTeam] || 0) + roundPts;
    newTotal = s.teamScores[winTeam];
    active.forEach((p) => { s.scores[p.id] = s.teamScores[p.team] || 0; });
    active.forEach((p) => {
      p.rank = p.team === winTeam ? 1 : 2;
      p.l = p.team === winTeam ? 0 : 1;
    });
  } else {
    if (primaryWinner) {
      s.scores[primaryWinner.id] = (s.scores[primaryWinner.id] || 0) + roundPts;
      newTotal = s.scores[primaryWinner.id];
    }
    const order = active.slice().sort((a, b) => {
      const aWin = winIds.has(a.id) ? 0 : 1;
      const bWin = winIds.has(b.id) ? 0 : 1;
      if (aWin !== bWin) return aWin - bWin;
      const pa = handPips(a.hand), pb = handPips(b.hand);
      if (pa !== pb) return pa - pb;
      return handMinStats(a.hand).minPip - handMinStats(b.hand).minPip;
    });
    order.forEach((p, idx) => {
      p.rank = idx + 1;
      p.l = idx === order.length - 1 && order.length >= 2 ? 1 : 0;
    });
  }

  s.roundPts = roundPts;
  s.roundBonus = bonus;
  s.balakMati = detectBalakMati(s, winIds);
  s.prevWinnerId = primaryWinner ? primaryWinner.id : null;
  s.matchOver = reason === 'forfeit' || target <= 0 || newTotal >= target;
  s.status = 'finished';

  const winLabel = teamMode && winTeam >= 0
    ? (winTeam === 0 ? 'Tim A' : 'Tim B')
    : (primaryWinner ? primaryWinner.name : '');
  s.winner = winLabel;

  if (s.ms) {
    s.ms.end = Date.now();
    if (primaryWinner && s.ms.p && s.ms.p[primaryWinner.id] && lastTile) {
      s.ms.p[primaryWinner.id].fin = lastTile;
    }
  }

  const fxType = reason === 'gaple' ? 'gaple' : (s.balakMati.length ? 'balak_mati' : 'domino_win');
  s.lastFx = { type: fxType, by: primaryWinner ? primaryWinner.id : '', bonus, seq: (s.tSeq || 0) + 1 };

  const bonusTxt = bonus === 'balak2x' ? ' (Bonus Tutup Balak ×2!)' : '';
  const targetTxt = target > 0 ? (s.matchOver ? ` · JUARA ${newTotal}/${target} POIN!` : ` · total ${newTotal}/${target}`) : '';
  if (reason === 'domino') {
    s.log = `DOMINO! ${winLabel} menghabiskan kartu (+${roundPts} poin)${bonusTxt}${targetTxt}`;
  } else if (reason === 'gaple') {
    const winPips = teamMode && winTeam >= 0
      ? active.filter((p) => p.team === winTeam).reduce((sum, p) => sum + handPips(p.hand), 0)
      : (primaryWinner ? handPips(primaryWinner.hand) : 0);
    s.log = `GAPLE! Meja buntu · ${winLabel} menang adu bulatan (${winPips} titik)${tieNote} (+${roundPts} poin)${targetTxt}`;
  }
}

export function playTile(s, idx, side = null, actorId = null) {
  const p = s.players[s.turn];
  if (s.status !== 'playing' || !p || (actorId && p.id !== actorId)) throw 'Bukan giliranmu';
  if (!Number.isInteger(idx) || idx < 0 || idx >= p.hand.length) throw 'Pilihan kartu tidak valid';
  const tile = p.hand[idx];
  const valid = legalSides(s, tile);
  if (!valid.length) {
    if (s.mustTile && (!s.board || !s.board.length)) {
      throw `Ronde pembuka wajib dimulai dengan kartu ${tileLabel(s.mustTile)}!`;
    }
    throw `Kartu ${tileLabel(tile)} tidak cocok dengan ujung ${s.leftEnd} atau ${s.rightEnd} (pilih kartu yang sah)`;
  }

  let chosenSide = side;
  if (valid[0] === 'C') chosenSide = 'C';
  else if (!chosenSide || !valid.includes(chosenSide)) chosenSide = valid[0];

  const a = tileA(tile), b = tileB(tile), dbl = a === b;
  p.hand.splice(idx, 1);
  s.passStreak = 0;
  s.mustTile = null;

  const seq = (s.board ? s.board.length : 0) + 1;
  let placed;
  if (chosenSide === 'C') {
    placed = { t: tile, l: a, r: b, dbl, by: p.id, seq };
    s.board = [placed];
    s.anchorIdx = 0;
    s.leftEnd = placed.l;
    s.rightEnd = placed.r;
  } else if (chosenSide === 'L') {
    placed = b === s.leftEnd ? { t: tile, l: a, r: b, dbl, by: p.id, seq } : { t: tile, l: b, r: a, dbl, by: p.id, seq };
    s.board.unshift(placed);
    s.anchorIdx = (s.anchorIdx || 0) + 1;
    s.leftEnd = placed.l;
  } else {
    placed = a === s.rightEnd ? { t: tile, l: a, r: b, dbl, by: p.id, seq } : { t: tile, l: b, r: a, dbl, by: p.id, seq };
    s.board.push(placed);
    s.rightEnd = placed.r;
  }

  if (s.ms) {
    s.ms.turns = (s.ms.turns || 0) + 1;
    const ps = s.ms.p && s.ms.p[p.id];
    if (ps) {
      ps.pl = (ps.pl || 0) + 1;
      if (dbl) ps.bl = (ps.bl || 0) + 1;
    }
  }

  const isLastTile = !p.hand.length;
  const willGaple = !isLastTile && (isBoardSevenLocked(s) || ((!s.boneyard || !s.boneyard.length) && !anyActivePlayerCanPlay(s)));
  s.lastMove = {
    type: 'play',
    by: p.id,
    tile,
    side: chosenSide,
    dbl,
    boardSeq: seq,
    bigBalak: dbl && a >= 4,
    isLast: isLastTile,
    isLock: willGaple,
    seq: (s.tSeq || 0) + 1
  };
  s.lastFx = dbl ? { type: 'balak', by: p.id, tile, seq: (s.tSeq || 0) + 1 } : null;

  const sideTxt = chosenSide === 'C' ? 'sebagai pembuka' : (chosenSide === 'L' ? 'di ujung kiri' : 'di ujung kanan');
  s.log = `${p.name} menurunkan ${dbl ? 'Balak ' : ''}${tileLabel(tile)} ${sideTxt}`;

  // 1. Check Domino (hand empty)
  if (isLastTile) {
    finalizeRound(s, { reason: 'domino', winnerPlayer: p, lastTile: tile });
    return;
  }

  // 2. Check Deadlock (both ends appeared 7 times on board OR boneyard empty & nobody can play)
  if (willGaple) {
    finalizeRound(s, { reason: 'gaple', lastTile: tile });
    return;
  }

  advanceTurn(s);
  touchTurn(s);
}

export function drawTile(s, actorId = null) {
  const p = s.players[s.turn];
  if (s.status !== 'playing' || !p || (actorId && p.id !== actorId)) throw 'Bukan giliranmu';
  if (hasLegalMove(s, p.hand)) throw 'Kamu masih punya kartu yang cocok (wajib jalan!)';
  if (!s.boneyard || !s.boneyard.length) throw 'Tumpukan cadangan kosong · tekan Lewat';

  const tile = s.boneyard.pop();
  p.hand.push(tile);
  if (s.ms && s.ms.p && s.ms.p[p.id]) s.ms.p[p.id].dr = (s.ms.p[p.id].dr || 0) + 1;

  const canNow = legalSides(s, tile).length > 0;
  s.lastMove = { type: 'draw', by: p.id, canNow, rem: s.boneyard.length, seq: (s.tSeq || 0) + 1 };
  s.lastFx = null;
  s.log = canNow
    ? `${p.name} mengambil 1 kartu dari cadangan dan mendapat kartu cocok!`
    : `${p.name} mengambil 1 kartu dari cadangan (sisa ${s.boneyard.length})`;

  // If boneyard just ran out and nobody has a move, check deadlock? No — player still presses Lewat or auto-passes.
  touchTurn(s);
  return { tile, canNow };
}

export function passTurn(s, actorId = null) {
  const p = s.players[s.turn];
  if (s.status !== 'playing' || !p || (actorId && p.id !== actorId)) throw 'Bukan giliranmu';
  if (hasLegalMove(s, p.hand)) throw 'Kamu masih punya kartu yang cocok (wajib jalan!)';
  if (s.boneyard && s.boneyard.length > 0) throw 'Masih ada tumpukan cadangan · wajib ambil kartu dulu!';

  s.passStreak = (s.passStreak || 0) + 1;
  if (s.ms && s.ms.p && s.ms.p[p.id]) s.ms.p[p.id].ps = (s.ms.p[p.id].ps || 0) + 1;
  s.lastMove = { type: 'pass', by: p.id, seq: (s.tSeq || 0) + 1 };
  s.lastFx = { type: 'lewat', by: p.id, seq: (s.tSeq || 0) + 1 };
  s.log = `${p.name} lewat (ketuk meja)`;

  const activeCount = s.players.filter(isAlive).length;
  if (s.passStreak >= activeCount || isBoardSevenLocked(s) || !anyActivePlayerCanPlay(s)) {
    finalizeRound(s, { reason: 'gaple' });
    return;
  }

  advanceTurn(s);
  touchTurn(s);
}

export function autoTimeoutMove(s, expectedSeq) {
  if (!s || s.status !== 'playing' || (s.tSeq || 0) !== expectedSeq) return false;
  const actor = activeActor(s);
  if (!actor) return false;

  // 1. Play highest-pip legal tile if available
  const moves = [];
  for (let i = 0; i < actor.hand.length; i++) {
    const sides = legalSides(s, actor.hand[i]);
    if (sides.length) moves.push({ i, side: sides[0], pips: tilePips(actor.hand[i]) + (isDouble(actor.hand[i]) ? 5 : 0) });
  }
  if (moves.length) {
    moves.sort((a, b) => b.pips - a.pips);
    playTile(s, moves[0].i, moves[0].side, actor.id);
    s.log = 'Waktu habis! ' + s.log;
    return true;
  }

  // 2. Draw until playable or boneyard empty
  while (s.boneyard && s.boneyard.length > 0 && !hasLegalMove(s, actor.hand)) {
    drawTile(s, actor.id);
  }
  for (let i = 0; i < actor.hand.length; i++) {
    const sides = legalSides(s, actor.hand[i]);
    if (sides.length) {
      playTile(s, i, sides[0], actor.id);
      s.log = 'Waktu habis! ' + s.log;
      return true;
    }
  }

  // 3. Pass
  passTurn(s, actor.id);
  s.log = 'Waktu habis! ' + s.log;
  return true;
}

export function removeP(s, id) {
  const idx = s.players.findIndex((p) => p.id === id);
  if (idx < 0) return false;
  const p = s.players[idx], playing = s.status === 'playing', wasTurn = playing && s.turn === idx;
  if (playing && p.hand && p.hand.length) {
    s.boneyard = shuffle([...(s.boneyard || []), ...p.hand]);
  }
  s.players.splice(idx, 1);
  s.pids = (s.pids || []).filter((x) => x !== id);
  const n = s.players.length;
  if (!playing || !n) {
    assignTeams(s);
    s.log = `${p.name} keluar`;
    return true;
  }
  if (idx < s.turn) s.turn--;
  else if (wasTurn) s.turn = ((idx % n) + n) % n;
  s.turn = ((s.turn % n) + n) % n;

  const rest = s.players.filter(isAlive);
  if (rest.length <= 1 || isTeamMode(s)) {
    const w = rest[0] || null;
    if (w) finalizeRound(s, { reason: 'forfeit', winnerPlayer: w });
    else { s.status = 'finished'; s.matchOver = true; }
    s.log = `${p.name} keluar dari permainan${w ? ` · ${w.name} menang` : ''}`;
    return true;
  }
  s.log = `${p.name} keluar dari permainan`;
  if (wasTurn) touchTurn(s);
  return true;
}

function fmtDurShort(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60), r = s % 60;
  return m > 0 ? `${m}m ${r}d` : `${r} dtk`;
}

export function computeDominoBadges(s, viewerId = '') {
  if (!s || !Array.isArray(s.players)) return { badges: [], highlight: '', stats: [] };
  const ranked = s.players.filter((q) => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  const winner = ranked[0] || s.players[0];
  const ms = s.ms || null;
  const ws = (ms && ms.p && winner && ms.p[winner.id]) || null;
  const badges = [];
  let hi = '';

  if (s.roundBonus === 'balak2x') {
    badges.push({ id: 'balak2x', label: 'Tutup Balak ×2!', tone: 'gold', icon: 'star' });
    hi = 'Menutup ronde dengan kartu Balak dan meraih poin ganda!';
  }
  if (s.endReason === 'gaple') {
    badges.push({ id: 'gaple', label: 'Ahli Adu Bulatan', tone: 'crimson', icon: 'bolt' });
    if (!hi) hi = 'Menang dramatis saat meja buntu (Gaple)!';
  }
  if (s.balakMati && s.balakMati.length && badges.length < 3) {
    badges.push({ id: 'balak_mati', label: 'Bikin Balak Mati!', tone: 'flame', icon: 'flame' });
    if (!hi) hi = `Membuat lawan terjebak Balak Mati (${s.balakMati.map((x) => tileLabel(x.tile)).join(', ')})!`;
  }
  if (ws && (ws.dr || 0) === 0 && (ws.ps || 0) === 0 && s.endReason === 'domino' && badges.length < 3) {
    badges.push({ id: 'clean', label: 'Tanpa Lewat & Ambil', tone: 'emerald', icon: 'shield' });
    if (!hi) hi = 'Lancar menghabiskan semua kartu tanpa lewat atau ambil cadangan!';
  }
  if (!badges.length) {
    badges.push({ id: 'dom_champ', label: isTeamMode(s) ? 'Juara Pasangan 2v2' : 'Juara Domino Gaple', tone: 'gold', icon: 'crown' });
  }

  const stats = [];
  const dur = ms && ms.at ? fmtDurShort((ms.end || Date.now()) - ms.at) : '';
  if (dur) stats.push({ label: 'Durasi', value: dur });
  stats.push({ label: 'Poin Ronde', value: `+${s.roundPts || 0}` });
  const tgt = targetOf(s);
  if (tgt > 0 && winner) stats.push({ label: 'Total Skor', value: `${(s.scores && s.scores[winner.id]) || 0}/${tgt}` });
  else stats.push({ label: 'Ronde', value: `#${s.round || 1}` });

  const finTile = (ws && ws.fin) || (s.lastMove && s.lastMove.tile) || (s.board && s.board.length ? s.board[s.board.length - 1].t : '66');
  return {
    badges: badges.slice(0, 3),
    highlight: hi,
    stats: stats.slice(0, 3),
    winner,
    ranked,
    viewerWon: !!(viewerId && ranked.some((p) => p.id === viewerId && p.rank === 1)),
    finCard: finTile
  };
}
