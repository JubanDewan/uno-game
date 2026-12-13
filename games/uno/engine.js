// Card+ UNO — Lazy-Loaded Pure Rules Engine (Classic, Express, Flip!, No Mercy, All Wild & House Rules)

export const COL = { R:'Merah', Y:'Kuning', G:'Hijau', B:'Biru', P:'Pink', T:'Teal', U:'Ungu', O:'Oranye' };
export const LCOLS = ['R','Y','G','B'];
export const DCOLS = ['P','T','U','O'];
export const AW_ORD = { WW:0, WS:1, W2:2, WV:3, WT:4, WG:5, WF:6, WX:7 };

export const mkRng = seed => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const shuffle = (a, rng = Math.random) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const isExpress = s => !!(s && s.mode === 'express');
export const isFlip = s => !!(s && s.mode === 'flip');
export const isMercy = s => !!(s && s.mode === 'mercy');
export const isAllWild = s => !!(s && s.mode === 'allwild');
export const isHouseRules = s => !!(s && s.rules === 'house' && !isAllWild(s));
export const face = (c, side = 'L') => {
  if (!c) return '';
  const i = c.indexOf('|');
  return i < 0 ? c : (side === 'D' ? c.slice(i + 1) : c.slice(0, i));
};
export const isStackableFace = fc => !!fc && fc[0] !== 'W';
export const cardValOf = fc => (fc ? fc.slice(1) : '');

export function canStackOn(s, firstRaw, candRaw) {
  if (!isHouseRules(s) || !firstRaw || !candRaw) return false;
  const sd = s.side || 'L', f0 = face(firstRaw, sd), fc = face(candRaw, sd);
  return isStackableFace(f0) && isStackableFace(fc) && cardValOf(fc) === cardValOf(f0);
}
export function hasStackMate(s, hand, idx) {
  if (!isHouseRules(s) || !Array.isArray(hand) || idx < 0 || idx >= hand.length) return false;
  const base = hand[idx];
  if (!isStackableFace(face(base, s.side || 'L'))) return false;
  for (let j = 0; j < hand.length; j++) {
    if (j !== idx && canStackOn(s, base, hand[j])) return true;
  }
  return false;
}

export const lab = c => ({ WR:'⇄+4', W6:'+6', W0:'+10', WQ:'RL', WF:'+4', WT:'+2', WG:'◎+2', WC:'+C', WS:'⊘', W2:'⊘2', WV:'⇄', WX:'⇄S', WW:'W' }[c]
  || { S:'⊘', K:'⊘⊘', R:'⇄', D:'+2', A:'+1', E:'+5', X:'⟲', F:'+4', M:'×A' }[c.slice(1)]
  || c.slice(1));

export const valLabel = fc => ({ A:'+1', E:'+5', K:'Skip Semua', X:'Flip', M:'Discard All', F:'+4', D:'+2', S:'Skip', R:'Reverse' }[cardValOf(fc)] || lab(fc));

export const nm = (fc, col) => {
  if (fc[0] === 'W') {
    const t = { WF:'Wild Draw Four (+4)', WT:'Wild Draw Two (+2)', WC:'Wild Draw Color', WR:'Wild Reverse +4', W6:'Wild +6', W0:'Wild +10', WQ:'Wild Color Roulette', WS:'Wild Skip', W2:'Wild Skip Two', WV:'Wild Reverse', WG:'Wild Targeted Draw Two (+2)', WX:'Wild Forced Swap', WW:'Kartu Wild' }[fc] || 'Wild';
    return t + (col && COL[col] ? ' (' + COL[col] + ')' : '');
  }
  return COL[fc[0]] + ' ' + ({ A:'+1', E:'+5', K:'Skip Semua', X:'Flip', M:'Discard All', F:'+4', D:'+2', S:'Skip', R:'Reverse' }[fc.slice(1)] || lab(fc));
};

export const drawVal = fc => ({ WF:4, WT:2, WG:2, WR:4, W6:6, W0:10 }[fc] || 0) || ({ D:2, A:1, E:5, F:4 }[fc.slice(1)] || 0);

export const mkDeck = (rng = Math.random) => {
  const d = [];
  for (const c of 'RYGB') {
    d.push(c + '0');
    for (let i = 1; i < 10; i++) d.push(c + i, c + i);
    for (const v of 'SRD') d.push(c + v, c + v);
  }
  for (let i = 0; i < 4; i++) d.push('WW', 'WF');
  return shuffle(d, rng);
};
export const mkExpressDeck = (rng = Math.random) => {
  const d = [];
  for (const c of 'RYGB') {
    for (let i = 1; i < 10; i++) d.push(c + i);
    for (const v of 'ASR') d.push(c + v);
  }
  for (let i = 0; i < 4; i++) d.push('WW', 'WT');
  return shuffle(d, rng);
};
export const mkFlipDeck = (rng = Math.random) => {
  const L = [], D = [];
  for (const c of 'RYGB') {
    for (let i = 1; i < 10; i++) L.push(c + i, c + i);
    for (const v of 'ASRX') L.push(c + v, c + v);
  }
  for (let i = 0; i < 4; i++) L.push('WW', 'WT');
  for (const c of 'PTUO') {
    for (let i = 1; i < 10; i++) D.push(c + i, c + i);
    for (const v of 'EKRX') D.push(c + v, c + v);
  }
  for (let i = 0; i < 4; i++) D.push('WW', 'WC');
  shuffle(L, rng); shuffle(D, rng);
  return shuffle(L.map((l, i) => l + '|' + D[i]), rng);
};
export const mkMercyDeck = (rng = Math.random) => {
  const d = [];
  for (const c of 'RYGB') {
    for (let i = 0; i < 10; i++) d.push(c + i, c + i);
    for (const v of 'SRDM') d.push(c + v, c + v, c + v);
    for (const v of 'FK') d.push(c + v, c + v);
  }
  for (let i = 0; i < 8; i++) d.push('WR', 'WQ');
  for (let i = 0; i < 4; i++) d.push('W6', 'W0');
  return shuffle(d, rng);
};
export const mkAllWildDeck = (rng = Math.random) => {
  const d = [];
  for (let i = 0; i < 54; i++) d.push('WW');
  for (let i = 0; i < 14; i++) d.push('WS', 'WV');
  for (let i = 0; i < 10; i++) d.push('WT');
  for (let i = 0; i < 6; i++) d.push('W2', 'WF');
  for (let i = 0; i < 4; i++) d.push('WG', 'WX');
  return shuffle(d, rng);
};

export const cardPts = (fc, mode = 'flip') => {
  const v = fc.slice(1);
  if (mode === 'express') {
    if (fc === 'WW' || fc === 'WT') return 50;
    if (v === 'A' || v === 'S' || v === 'R') return 20;
    return parseInt(v, 10) || 0;
  }
  if (fc === 'WW') return 40;
  if (fc === 'WT') return 50;
  if (fc === 'WC') return 60;
  if (v === 'A') return 10;
  if (v === 'E' || v === 'S' || v === 'R' || v === 'X') return 20;
  if (v === 'K') return 30;
  return parseInt(v, 10) || 0;
};
export const handPts = (h, side, mode = 'flip') => h.reduce((sum, c) => sum + cardPts(face(c, side), mode), 0);
export const top = s => (s && s.discard ? s.discard[s.discard.length - 1] : undefined);
export const isAlive = p => !p.w && !p.elim && !p.rank;

export const ok = (s, c, hand = null) => {
  if (isAllWild(s)) return true;
  const sd = s.side || 'L', fc = face(c, sd), tf = face(top(s), sd);
  if (isMercy(s) && (s.stk || 0) > 0) {
    const dv = drawVal(fc);
    return dv > 0 && dv >= (s.stkMin || 2);
  }
  if (isExpress(s) && fc === 'WT' && s.color !== 'W' && hand) {
    if (hand.some(x => face(x, sd)[0] === s.color)) return false;
  }
  if (fc[0] === 'W' || s.color === 'W') return true;
  return fc[0] === s.color || fc.slice(1) === tf.slice(1);
};

export function stackedEffectSummary(s, idxs, hand) {
  if (!s || !Array.isArray(idxs) || !idxs.length || !Array.isArray(hand)) return { nextCol:'', eff:'' };
  const sd = s.side || 'L', k = idxs.length, faces = idxs.map(i => face(hand[i], sd)).filter(Boolean);
  if (!faces.length) return { nextCol:'', eff:'' };
  const topFc = faces[faces.length - 1], v = cardValOf(topFc), topCol = topFc[0];
  const mercy = isMercy(s), flip = isFlip(s), na = s.players.filter(isAlive).length;
  let nextCol = COL[topCol] || '';
  let eff = '';
  if (v === 'A') eff = `Lawan +${k} kartu & dilewati`;
  else if (v === 'D') eff = mercy ? `Tumpukan jadi +${(s.stk || 0) + 2 * k}` : `Lawan +${2 * k} kartu & dilewati`;
  else if (v === 'F') eff = `Tumpukan jadi +${(s.stk || 0) + 4 * k}`;
  else if (v === 'E') eff = `Lawan +${5 * k} kartu & dilewati`;
  else if (v === 'S') {
    if (na === 2) eff = k > 1 ? `Lawan lewat ${k} giliran` : 'Lawan dilewati, giliranmu lagi';
    else if (k >= na - 1) eff = k > na - 1 ? `Semua lawan dilewati (+${k - (na - 1)} giliran)` : 'Semua lawan dilewati, giliranmu lagi';
    else eff = `Lewati ${k} pemain`;
  } else if (v === 'R') {
    if (na === 2) eff = k > 1 ? `Balik arah ${k}x · ${k} giliran berturut-turut` : 'Balik arah · giliranmu lagi';
    else eff = k === 1 ? 'Arah permainan berbalik' : (k % 2 === 0 ? `Balik arah ${k}x (arah tetap)` : `Balik arah ${k}x (arah berbalik)`);
  } else if (v === 'K') eff = k > 1 ? `Lewati semua lawan ${k}x (${k} giliran)` : 'Lewati semua lawan';
  else if (v === 'X' && flip) {
    if (k % 2 === 1) { nextCol = ''; eff = `Balik meja ${k > 1 ? k + 'x ' : ''}ke ${sd === 'D' ? 'Light Side' : 'Dark Side'}`; }
    else eff = `Balik meja ${k}x (kembali ke ${sd === 'D' ? 'Dark Side' : 'Light Side'})`;
  } else if (v === 'M' && mercy) {
    const uCols = [...new Set(faces.map(f => COL[f[0]]).filter(Boolean))];
    eff = `Buang semua kartu ${uCols.join(' & ')}`;
  } else if (v === '0' && mercy) eff = k > 1 ? `Oper semua tangan ${k}x` : 'Oper semua tangan';
  else if (v === '7' && mercy && hand.length > k) eff = 'Tukar sisa kartu dengan lawan';
  return { nextCol, eff };
}

const step = s => {
  const n = s.players.length; let g = 0;
  do { s.turn = ((s.turn + s.dir) % n + n) % n; } while (!isAlive(s.players[s.turn]) && ++g <= n);
};
const adv = (s, k = 1) => { for (let i = 0; i < k; i++) step(s); s.drew = false; };
const nxt = s => {
  const n = s.players.length; let i = s.turn, g = 0;
  do { i = ((i + s.dir) % n + n) % n; } while (!isAlive(s.players[i]) && ++g <= n);
  return s.players[i];
};
function recycleDeck(s) {
  if (s.draw.length || s.discard.length <= 1) return;
  const t = s.discard.pop();
  s.draw = shuffle(s.discard);
  s.discard = [t];
}
const nextRank = s => Math.max(0, ...s.players.map(q => q.rank || 0)) + 1;
function initMatchStats(s) {
  const p = {};
  s.players.forEach(q => { p[q.id] = { dr:0, pen:0, mx:q.hand.length, pl:0, stk:0, ms:0, wld:0, fin:'', finRaw:'' }; });
  s.ms = { at:Date.now(), end:0, turns:0, flips:0, p };
}
function msOf(s, id) {
  if (!s || !s.ms || !s.ms.p || !id) return null;
  if (!s.ms.p[id]) s.ms.p[id] = { dr:0, pen:0, mx:0, pl:0, stk:0, ms:0, wld:0, fin:'', finRaw:'' };
  return s.ms.p[id];
}
export function syncMatchPeaks(s) {
  if (!s || !s.ms || !s.ms.p) return;
  s.players.forEach(q => { const ps = msOf(s, q.id); if (ps && q.hand.length > (ps.mx || 0)) ps.mx = q.hand.length; });
  if (s.status === 'finished' && !s.ms.end) s.ms.end = Date.now();
}
export function touchTurn(s) { if (s && s.status === 'playing') { s.tSeq = (s.tSeq || 0) + 1; s.tAt = Date.now(); } }
export function activeActor(s) {
  if (!s || s.status !== 'playing') return null;
  if (s.roul) return s.players.find(p => p.id === s.roul.to) || null;
  return s.players[s.turn] || null;
}

function checkMercyLimit(s, p, drawn = null) {
  if (!isMercy(s) || !isAlive(p) || p.hand.length < 25) return false;
  p.elim = true;
  if (drawn && drawn.length) p.ec = drawn.slice(0, 25);
  if (p.hand.length) { s.draw = shuffle([...s.draw, ...p.hand]); p.hand = []; }
  return true;
}
function checkMercyEnd(s) {
  const alive = s.players.filter(isAlive);
  if (alive.length > 1) return false;
  const lastAlive = alive[0];
  if (lastAlive) lastAlive.rank = nextRank(s);
  const elims = s.players.filter(q => q.elim && !q.rank).sort((a, b) => (b.elimOrd || 0) - (a.elimOrd || 0));
  elims.forEach(q => { q.rank = nextRank(s); });
  const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  if (ranked.length >= 2) ranked[ranked.length - 1].l = 1;
  s.status = 'finished'; s.stk = 0; s.stkMin = 0; s.roul = null;
  s.winner = ranked[0] ? ranked[0].name : (lastAlive ? lastAlive.name : '');
  return true;
}
function eliminateMercy(s, p, reason = false, drawn = null) {
  if (!checkMercyLimit(s, p, drawn)) return false;
  s.elimSeq = (s.elimSeq || 0) + 1;
  p.elimOrd = s.elimSeq;
  s.log += (reason ? ' · ' : '') + p.name + ' memegang 25+ kartu dan TERELIMINASI (Mercy)!';
  return checkMercyEnd(s);
}
function take(s, p, k, statKind = 'pen') {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (!s.draw.length) recycleDeck(s);
    if (s.draw.length) { const c = s.draw.pop(); p.hand.push(c); got.push(c); }
  }
  if (got.length && s.ms) {
    const ps = msOf(s, p.id);
    if (ps) {
      if (statKind === 'dr') ps.dr = (ps.dr || 0) + got.length;
      else if (statKind === 'pen') ps.pen = (ps.pen || 0) + got.length;
      if (p.hand.length > (ps.mx || 0)) ps.mx = p.hand.length;
    }
  }
  return got;
}
function takeUntilColor(s, p, col, ignoreWild = false) {
  const got = []; const sd = s.side || 'D';
  while (true) {
    if (!s.draw.length) recycleDeck(s);
    if (!s.draw.length) break;
    const c = s.draw.pop(); p.hand.push(c); got.push(c);
    const fc = face(c, sd);
    if (isMercy(s) && p.hand.length >= 25) break;
    if (fc[0] === col && (!ignoreWild || fc[0] !== 'W')) break;
  }
  if (got.length && s.ms) {
    const ps = msOf(s, p.id);
    if (ps) { ps.pen = (ps.pen || 0) + got.length; if (p.hand.length > (ps.mx || 0)) ps.mx = p.hand.length; }
  }
  return got;
}
function effClassic(s, c) {
  const v = c.slice(1), na = s.players.filter(isAlive).length;
  if (c === 'WF') { take(s, nxt(s), 4); adv(s, 2); }
  else if (v === 'D') { take(s, nxt(s), 2); adv(s, 2); }
  else if (v === 'S') adv(s, 2);
  else if (v === 'R') { s.dir *= -1; adv(s, na === 2 && isAlive(s.players[s.turn]) ? 0 : 1); }
  else adv(s);
}
function flipTable(s) {
  s.side = s.side === 'D' ? 'L' : 'D';
  s.discard.reverse(); s.draw.reverse();
  const tf = face(top(s), s.side);
  s.color = tf[0] === 'W' ? 'W' : tf[0];
  if (s.ms) s.ms.flips = (s.ms.flips || 0) + 1;
}

export function deal(s, keepScores = false, seed = null, actorId = null) {
  dealCore(s, keepScores, seed, actorId);
  syncMatchPeaks(s);
  if (s.status === 'playing') touchTurn(s);
}
function dealCore(s, keepScores = false, seed = null, actorId = null) {
  if (actorId && s.host !== actorId) throw 'Hanya host yang bisa memulai';
  if (s.players.length < 2) throw 'Minimal 2 pemain';
  const express = isExpress(s), flip = isFlip(s), mercy = isMercy(s), allwild = isAllWild(s), scored = express || flip;
  if (express && s.players.length > 4) throw 'Mode Express maksimal 4 pemain';
  const rng = seed != null ? mkRng(seed) : Math.random;
  s.game = 'uno';
  s.draw = express ? mkExpressDeck(rng) : flip ? mkFlipDeck(rng) : mercy ? mkMercyDeck(rng) : allwild ? mkAllWildDeck(rng) : mkDeck(rng);
  s.side = 'L'; s.dir = 1; s.drew = false; s.winner = null; s.pend = null; s.needCol = false; s.roundPts = 0;
  s.stk = 0; s.stkMin = 0; s.roul = null; s.elimSeq = 0; s.extra = 0; s.lastMulti = null;
  if (scored) {
    if (!keepScores || !s.scores) { s.scores = {}; s.round = 1; } else s.round = (s.round || 1) + 1;
    s.players.forEach(p => { if (s.scores[p.id] == null) s.scores[p.id] = 0; });
  }
  const gid = Math.floor(rng() * 1e9).toString(36).padStart(6, '0').slice(0, 7), initCards = express ? 5 : 7;
  s.players.forEach(p => { p.hand = []; p.rank = 0; p.w = 0; p.l = 0; p.elim = false; p.elimOrd = 0; delete p.ec; p.g = gid; p.n = s.players.length; take(s, p, initCards, ''); });
  initMatchStats(s);
  const n = s.players.length, first = (rng() * n) | 0;
  if (allwild) {
    const c = s.draw.pop();
    s.discard = [c]; s.color = 'W'; s.turn = first; s.status = 'playing';
    s.log = 'All Wild dimulai! ' + (c === 'WW' ? '' : 'Kartu pembuka ' + nm(c) + ' (aksi diabaikan) · ') + s.players[s.turn].name + ' jalan pertama';
    return;
  }
  if (express) {
    let c, g = 0; do { c = s.draw.pop(); if (c === 'WT') s.draw.unshift(c); } while (c === 'WT' && ++g < 200);
    s.discard = [c]; s.status = 'playing';
    const v = c.slice(1);
    if (c === 'WW') { s.turn = first; s.color = 'W'; s.needCol = true; s.log = 'Ronde ' + s.round + ' Express! ' + s.players[s.turn].name + ' memilih warna pembuka'; }
    else if (v === 'A') { s.color = c[0]; take(s, s.players[first], 1); s.turn = (first + 1) % n; s.log = 'Pembuka +1! ' + s.players[first].name + ' ambil 1 kartu · giliran ' + s.players[s.turn].name; }
    else if (v === 'S') { s.color = c[0]; s.turn = (first + 1) % n; s.log = 'Pembuka Skip! ' + s.players[first].name + ' dilewati · giliran ' + s.players[s.turn].name; }
    else if (v === 'R') { s.color = c[0]; s.dir = -1; s.turn = (first - 1 + n) % n; s.log = 'Pembuka Reverse! Arah dibalik · ' + s.players[s.turn].name + ' jalan pertama'; }
    else { s.color = c[0]; s.turn = first; s.log = 'Ronde ' + s.round + ' Express dimulai! ' + s.players[s.turn].name + ' jalan pertama'; }
    return;
  }
  if (mercy) {
    let c, g = 0; do { c = s.draw.pop(); if (c[0] === 'W') s.draw.unshift(c); } while (c[0] === 'W' && ++g < 200);
    s.discard = [c]; s.color = c[0]; s.status = 'playing';
    const v = c.slice(1);
    if (v === 'D') { s.turn = first; s.stk = 2; s.stkMin = 2; s.log = 'No Mercy dimulai dengan +2! ' + s.players[first].name + ' tumpuk atau ambil 2 kartu'; }
    else if (v === 'F') { s.turn = first; s.stk = 4; s.stkMin = 4; s.log = 'No Mercy dimulai dengan +4! ' + s.players[first].name + ' tumpuk atau ambil 4 kartu'; }
    else if (v === 'S') { s.turn = (first + 1) % n; s.log = 'Pembuka Skip! ' + s.players[first].name + ' dilewati · giliran ' + s.players[s.turn].name; }
    else if (v === 'K') { s.turn = first; s.log = 'Pembuka Skip Semua! ' + s.players[first].name + ' langsung jalan'; }
    else if (v === 'R') { s.dir = -1; s.turn = (first - 1 + n) % n; s.log = 'Pembuka Reverse! Arah dibalik · ' + s.players[s.turn].name + ' jalan pertama'; }
    else if (v === '0') {
      const hands = s.players.map(p => p.hand);
      s.players.forEach((p, idx) => { p.hand = hands[(idx - 1 + n) % n]; });
      s.turn = first; s.log = 'Pembuka Angka 0! Semua kartu dioper · ' + s.players[first].name + ' jalan pertama';
    } else { s.turn = first; s.log = 'No Mercy dimulai! ' + s.players[first].name + ' jalan pertama'; }
    return;
  }
  if (!flip) {
    let c, g = 0; do { c = s.draw.pop(); if (c === 'WF') s.draw.unshift(c); } while (c === 'WF' && ++g < 200);
    s.discard = [c]; s.color = c[0] === 'W' ? 'RYGB'[(rng() * 4) | 0] : c[0];
    s.turn = (first + n - 1) % n; effClassic(s, c); s.status = 'playing';
    s.log = 'Permainan dimulai! ' + s.players[s.turn].name + ' jalan pertama';
    return;
  }
  let c, g = 0; do { c = s.draw.pop(); if (face(c, 'L') === 'WT') s.draw.unshift(c); } while (face(c, 'L') === 'WT' && ++g < 200);
  s.discard = [c];
  const fc = face(c, 'L'), v = fc.slice(1);
  s.status = 'playing';
  if (fc === 'WW') { s.turn = first; s.color = 'W'; s.needCol = true; s.log = 'Ronde ' + s.round + ' dimulai! ' + s.players[s.turn].name + ' memilih warna pembuka'; }
  else if (v === 'X') { s.turn = first; flipTable(s); if (s.color === 'W') s.needCol = true; s.log = 'Kartu pembuka Flip! Semua kartu dibalik ke Dark Side · giliran ' + s.players[s.turn].name; }
  else if (v === 'A') { s.color = fc[0]; take(s, s.players[first], 1); s.turn = (first + 1) % n; s.log = 'Pembuka +1! ' + s.players[first].name + ' ambil 1 kartu · giliran ' + s.players[s.turn].name; }
  else if (v === 'S') { s.color = fc[0]; s.turn = (first + 1) % n; s.log = 'Pembuka Skip! ' + s.players[first].name + ' dilewati · giliran ' + s.players[s.turn].name; }
  else if (v === 'R') { s.color = fc[0]; s.dir = -1; s.turn = (first - 1 + n) % n; s.log = 'Pembuka Reverse! Arah dibalik · ' + s.players[s.turn].name + ' jalan pertama'; }
  else { s.color = fc[0]; s.turn = first; s.log = 'Ronde ' + s.round + ' dimulai! ' + s.players[s.turn].name + ' jalan pertama'; }
}

function finishScoredRound(s) {
  const sd = s.side || 'L', express = isExpress(s), goal = express ? 250 : 500;
  s.players.filter(isAlive).forEach(q => { q.rank = nextRank(s); });
  const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  const winner = ranked[0];
  if (ranked.length >= 2) ranked[ranked.length - 1].l = 1;
  const pts = s.players.reduce((sum, q) => (q.w || (winner && q.id === winner.id) ? sum : sum + handPts(q.hand, sd, s.mode)), 0);
  s.scores = s.scores || {};
  if (winner) s.scores[winner.id] = (s.scores[winner.id] || 0) + pts;
  s.roundPts = pts;
  s.status = 'finished'; s.winner = winner ? winner.name : ''; s.pend = null; s.needCol = false;
  const tot = winner ? (s.scores[winner.id] || 0) : 0, tag = express ? 'EXPRESS' : 'FLIP';
  s.log = tot >= goal
    ? `${s.winner} menang ronde (+${pts} poin) & JUARA ${tag} (${tot} poin)!`
    : `${s.winner} menang ronde (+${pts} poin · total ${tot}/${goal})`;
}
function finishAllWildEnd(s) {
  s.players.filter(isAlive).forEach(q => { q.rank = nextRank(s); });
  const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  if (ranked.length >= 2) ranked[ranked.length - 1].l = 1;
  s.status = 'finished'; s.extra = 0;
  s.winner = ranked[0] ? ranked[0].name : '';
  s.log = s.winner + ' menyingkirkan semua kartu dan MENANG All Wild!';
}
export function advWithExtra(s) {
  if (isAlive(s.players[s.turn]) && (s.extra || 0) > 0) { s.extra--; s.drew = false; return true; }
  s.extra = 0; adv(s, 1); return false;
}
function applyStackedSkip(s, p, k, finishedNow, na) {
  const n = s.players.length;
  if (finishedNow) {
    const skipped = []; let idx = s.turn;
    for (let j = 0; j < k; j++) {
      let g = 0; do { idx = ((idx + s.dir) % n + n) % n; } while (!isAlive(s.players[idx]) && ++g <= n);
      skipped.push(s.players[idx].name);
    }
    adv(s, 1 + k);
    s.log += ` · ${skipped.join(', ')} dilewati`;
    return;
  }
  const oppCount = Math.max(1, na - 1);
  if (k >= oppCount) {
    const skipped = []; let idx = s.turn;
    for (let j = 0; j < oppCount; j++) {
      let g = 0; do { idx = ((idx + s.dir) % n + n) % n; } while (!isAlive(s.players[idx]) && ++g <= n);
      skipped.push(s.players[idx].name);
    }
    const extraAdd = k - oppCount;
    if (extraAdd > 0) s.extra = (s.extra || 0) + extraAdd;
    s.drew = false;
    if (na === 2) {
      s.log += k > 1
        ? ` · ${skipped[0]} dilewati ${k} giliran (${p.name} dapat ${(s.extra || 0) + 1} giliran berturut-turut!)`
        : ` · ${skipped[0]} dilewati · giliran ${p.name} lagi!`;
    } else {
      s.log += extraAdd > 0
        ? ` · semua lawan (${skipped.join(', ')}) dilewati (${p.name} dapat ${(s.extra || 0) + 1} giliran berturut-turut!)`
        : ` · ${skipped.join(', ')} dilewati · giliran ${p.name} lagi!`;
    }
    return;
  }
  const skipped = []; let idx = s.turn;
  for (let j = 0; j < k; j++) {
    let g = 0; do { idx = ((idx + s.dir) % n + n) % n; } while (!isAlive(s.players[idx]) && ++g <= n);
    skipped.push(s.players[idx].name);
  }
  if ((s.extra || 0) > 0) {
    s.extra--; s.drew = false;
    s.log += ` · ${skipped.join(', ')} dilewati · giliran ekstra ${p.name}!`;
    return;
  }
  adv(s, 1 + k);
  s.log += ` · ${skipped.join(', ')} dilewati`;
}
function applyStackedReverse(s, p, k, finishedNow, na) {
  if (k % 2 === 1) s.dir *= -1;
  if (na === 2 && !finishedNow) {
    const opp = nxt(s);
    if (k > 1) s.extra = (s.extra || 0) + (k - 1);
    s.drew = false;
    s.log += k > 1
      ? ` · arah berbalik ${k}x · ${opp.name} dilewati (${p.name} dapat ${(s.extra || 0) + 1} giliran berturut-turut!)`
      : ` · arah berbalik · giliran ${p.name} lagi!`;
    return;
  }
  const kept = !finishedNow && advWithExtra(s);
  if (finishedNow) adv(s, 1);
  const dirNote = k === 1 ? 'arah permainan berbalik' : (k % 2 === 0 ? `arah berbalik ${k}x (kembali ke arah semula)` : `arah berbalik ${k}x (arah permainan berbalik)`);
  s.log += ` · ${dirNote}` + (kept ? ` · giliran ekstra ${p.name}!` : '');
}
function clearElimCache(s) { s.players.forEach(q => { if (q.ec) delete q.ec; }); }

export function play(s, i, col, swapId, actorId) { playMulti(s, [i], col, swapId, actorId); }
export function playMulti(s, idxs, col, swapId, actorId) {
  playCardsCore(s, idxs, col, swapId, actorId);
  syncMatchPeaks(s);
  if (s.status === 'playing') touchTurn(s);
}
function playCardsCore(s, rawIdxs, col, swapId, actorId) {
  const p = s.players[s.turn];
  const idxs = Array.isArray(rawIdxs) ? rawIdxs : [rawIdxs];
  if (s.status !== 'playing' || !p || p.id !== actorId || !idxs.length) throw 'Bukan giliranmu';
  if (s.roul) throw 'Selesaikan Wild Color Roulette terlebih dahulu';
  if (s.needCol) throw 'Pilih warna pembuka terlebih dahulu';
  const seen = new Set();
  for (const idx of idxs) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= p.hand.length || seen.has(idx)) throw 'Pilihan kartu tidak valid';
    seen.add(idx);
  }
  const express = isExpress(s), flip = isFlip(s), mercy = isMercy(s), allwild = isAllWild(s), sd = s.side || 'L', prevCol = s.color;
  const cards = idxs.map(idx => p.hand[idx]), faces = cards.map(c => face(c, sd));
  const c0 = cards[0], fc0 = faces[0], k = cards.length, cTop = cards[k - 1], fcTop = faces[k - 1];
  if (!ok(s, c0, p.hand)) {
    if (express && fc0 === 'WT' && prevCol !== 'W') throw 'Wild +2 hanya boleh dimainkan jika tidak punya kartu warna ' + COL[prevCol];
    throw k > 1 ? 'Kartu paling bawah harus cocok dengan kartu di meja' : 'Kartu tidak cocok';
  }
  if (k > 1) {
    if (!isHouseRules(s)) throw 'Aturan room ini hanya mengizinkan 1 kartu per giliran';
    if (!isStackableFace(fc0)) throw 'Kartu hitam atau Wild tidak bisa ditumpuk';
    const baseVal = cardValOf(fc0);
    for (let m = 1; m < k; m++) {
      if (!isStackableFace(faces[m]) || cardValOf(faces[m]) !== baseVal) throw 'Semua kartu tumpukan harus memiliki angka atau jenis aksi yang sama (bukan Wild)';
    }
  }
  clearElimCache(s);
  p.hand = p.hand.filter((_, idx) => !seen.has(idx));
  s.discard.push(...cards);
  s.color = allwild || fcTop === 'WQ' ? 'W' : (fcTop[0] === 'W' ? col : fcTop[0]);
  const v = cardValOf(fcTop);
  if (s.ms) {
    s.ms.turns = (s.ms.turns || 0) + 1;
    const ps = msOf(s, p.id);
    if (ps) {
      ps.pl = (ps.pl || 0) + k;
      if (k > 1) { ps.ms = (ps.ms || 0) + 1; if (k > (ps.stk || 0)) ps.stk = k; }
      if (fcTop[0] === 'W') ps.wld = (ps.wld || 0) + 1;
      if (!p.hand.length) { ps.fin = fcTop; ps.finRaw = cTop; }
    }
  }
  s.lastMulti = k > 1 ? { n:k, val:v, draw:0, flips:0 } : null;
  s.lastSwap = null;
  if (k === 1) s.log = p.name + ' memainkan ' + nm(fcTop, s.color);
  else {
    const colSeq = faces.map(f => COL[f[0]] || f[0]).join(' > ');
    s.log = `${p.name} menumpuk ${k}x ${valLabel(fcTop)} (${colSeq})`;
  }

  if (allwild) {
    const fc = fcTop, finishedNow = !p.hand.length;
    if (finishedNow) {
      p.rank = nextRank(s); s.extra = 0; s.log += ' dan selesai di peringkat #' + p.rank + '!';
      const rest = s.players.filter(isAlive);
      if (rest.length <= 1) {
        if (fc === 'WT' || fc === 'WF') { const target = rest[0]; if (target) take(s, target, fc === 'WF' ? 4 : 2); }
        else if (fc === 'WG') { const target = (swapId && rest.find(q => q.id === swapId)) || rest[0]; if (target) take(s, target, 2); }
        finishAllWildEnd(s); return;
      }
    }
    const na = s.players.filter(isAlive).length, keepSelf = na === 2 && !finishedNow;
    if (fc === 'WS') {
      const skipped = nxt(s);
      if (keepSelf) { s.drew = false; s.log = `${p.name} memainkan Wild Skip · ${skipped.name} dilewati · giliran ${p.name} lagi!`; }
      else { adv(s, 2); s.log += ` · ${skipped.name} dilewati`; }
      return;
    }
    if (fc === 'W2') {
      if (keepSelf) {
        const opp = nxt(s); s.extra = (s.extra || 0) + 1; s.drew = false;
        s.log = `${p.name} memainkan Wild Skip Two · ${opp.name} lewat 2 giliran (${p.name} dapat ${s.extra + 1} giliran berturut-turut!)`;
        return;
      }
      const s1 = nxt(s), n = s.players.length;
      let idx = s.players.indexOf(s1), g = 0;
      do { idx = ((idx + s.dir) % n + n) % n; } while (!isAlive(s.players[idx]) && ++g <= n);
      const s2 = s.players[idx]; s.extra = 0; adv(s, 3);
      s.log += ` · ${s1.name} & ${s2.name} dilewati` + (!finishedNow && s.players[s.turn].id === p.id ? ` · giliran ${p.name} lagi!` : '');
      return;
    }
    if (fc === 'WV') {
      s.dir *= -1;
      if (keepSelf) { s.drew = false; s.log = `${p.name} memainkan Wild Reverse · arah berbalik · giliran ${p.name} lagi!`; }
      else { adv(s, 1); s.log += ` · arah permainan berbalik`; }
      return;
    }
    if (fc === 'WT' || fc === 'WF') {
      const cnt = fc === 'WF' ? 4 : 2, target = nxt(s);
      take(s, target, cnt);
      if (keepSelf) s.drew = false; else adv(s, 2);
      s.log += ` · ${target.name} ambil ${cnt} kartu & dilewati`;
      return;
    }
    if (fc === 'WG') {
      const others = s.players.filter(q => isAlive(q) && q.id !== p.id);
      const target = others.find(q => q.id === swapId) || others[0];
      if (target) take(s, target, 2);
      const kept = advWithExtra(s);
      s.log += (target ? ` · ${target.name} ambil 2 kartu (tidak dilewati)` : '') + (kept ? ` · giliran ekstra ${p.name}!` : '');
      return;
    }
    if (fc === 'WX') {
      if (!finishedNow) {
        const others = s.players.filter(q => isAlive(q) && q.id !== p.id);
        const target = others.find(q => q.id === swapId) || others[0];
        if (target) {
          const pCnt = p.hand.length, tCnt = target.hand.length;
          const tmp = p.hand; p.hand = target.hand; target.hand = tmp;
          s.lastSwap = { kind:'swap', dir:s.dir || 1, shifts:1, moves:[{ from:p.id, to:target.id, cnt:pCnt }, { from:target.id, to:p.id, cnt:tCnt }] };
          const unoNote = p.hand.length === 1 && target.hand.length === 1 ? ' · UNO! Keduanya tersisa 1 kartu!'
            : p.hand.length === 1 ? ` · UNO! ${p.name} tersisa 1 kartu!`
            : target.hand.length === 1 ? ` · UNO! ${target.name} tersisa 1 kartu!` : '';
          s.log = `${p.name} memainkan Wild Forced Swap & menukar kartu dengan ${target.name}` + unoNote;
        }
      }
      const kept = advWithExtra(s);
      if (kept) s.log += ` · giliran ekstra ${p.name}!`;
      return;
    }
    const kept = advWithExtra(s);
    if (kept) s.log += ` · giliran ekstra ${p.name}!`;
    return;
  }

  if (express) {
    const finishedNow = !p.hand.length;
    if (finishedNow) {
      p.rank = nextRank(s); s.extra = 0; s.log += ' dan selesai di peringkat #' + p.rank + '!';
      const rest = s.players.filter(isAlive);
      if (rest.length <= 1) {
        const target = rest[0];
        if (target) { if (v === 'A') take(s, target, 1 * k); else if (fcTop === 'WT') take(s, target, 2); }
        finishScoredRound(s); return;
      }
    }
    const na = s.players.filter(isAlive).length;
    if (fcTop === 'WT') {
      const target = nxt(s); take(s, target, 2);
      s.log += ` · ${target.name} ambil 2 kartu & dilewati`;
      if (na === 2 && !finishedNow) s.drew = false;
      else if ((s.extra || 0) > 0 && !finishedNow) { s.extra--; s.drew = false; }
      else adv(s, 2);
    } else if (v === 'A') {
      const tot = 1 * k, target = nxt(s);
      if (s.lastMulti) s.lastMulti.draw = tot;
      take(s, target, tot);
      s.log += ` · ${target.name} ambil ${tot} kartu & dilewati`;
      if (na === 2 && !finishedNow) s.drew = false;
      else if ((s.extra || 0) > 0 && !finishedNow) { s.extra--; s.drew = false; }
      else adv(s, 2);
    } else if (v === 'S') applyStackedSkip(s, p, k, finishedNow, na);
    else if (v === 'R') applyStackedReverse(s, p, k, finishedNow, na);
    else {
      const kept = !finishedNow && advWithExtra(s);
      if (finishedNow) adv(s, 1);
      else if (kept) s.log += ` · giliran ekstra ${p.name}!`;
    }
    return;
  }

  if (mercy) {
    const dv = drawVal(fcTop);
    if (fcTop[0] !== 'W' && v === 'M') {
      const cols = new Set(faces.map(f => f[0]));
      const same = p.hand.filter(x => cols.has(x[0]));
      if (same.length) {
        p.hand = p.hand.filter(x => !cols.has(x[0]));
        const topCard = s.discard.pop();
        s.discard.push(...same, topCard);
        if (s.ms) { const ps = msOf(s, p.id); if (ps) { ps.pl = (ps.pl || 0) + same.length; if (!p.hand.length) { ps.fin = fcTop; ps.finRaw = cTop; } } }
        const colNames = [...cols].map(c => COL[c]).join(', ');
        s.log += ` & membuang ${same.length} kartu (${colNames}) lainnya!`;
      }
    }
    const finishedNow = !p.hand.length;
    if (finishedNow) {
      p.rank = nextRank(s); s.extra = 0; s.log += ' dan selesai di peringkat #' + p.rank + '!';
      const rest = s.players.filter(isAlive);
      if (rest.length <= 1) {
        if (dv > 0 || s.stk > 0) {
          if (fcTop === 'WR') s.dir *= -1;
          const tot = (s.stk || 0) + dv * k, target = rest[0];
          if (tot > 0 && target) { const got = take(s, target, tot); if (eliminateMercy(s, target, true, got)) return; }
        }
        checkMercyEnd(s); return;
      }
    }
    if (dv > 0) {
      if (fcTop === 'WR') s.dir *= -1;
      const addDraw = dv * k;
      if (s.lastMulti) s.lastMulti.draw = addDraw;
      s.stk = (s.stk || 0) + addDraw; s.stkMin = dv; s.extra = 0;
      adv(s, 1);
      const target = s.players[s.turn];
      s.log += ` · tumpukan menjadi +${s.stk}! Giliran ${target.name}`;
      return;
    }
    if (fcTop === 'WQ') {
      const target = nxt(s);
      s.roul = { by:p.id, byName:p.name, to:target.id, toName:target.name };
      s.extra = 0; adv(s, 1);
      s.log += ' · ' + target.name + ' harus memilih satu warna Roulette';
      return;
    }
    if (!finishedNow && fcTop[0] !== 'W' && v === '7') {
      const others = s.players.filter(q => isAlive(q) && q.id !== p.id);
      if (others.length) {
        const target = others.find(q => q.id === swapId) || others[0];
        const pCnt = p.hand.length, tCnt = target.hand.length;
        const tmp = p.hand; p.hand = target.hand; target.hand = tmp;
        s.lastSwap = { kind:'swap', dir:s.dir || 1, shifts:1, moves:[{ from:p.id, to:target.id, cnt:pCnt }, { from:target.id, to:p.id, cnt:tCnt }] };
        s.log += ` & menukar seluruh kartu dengan ${target.name}!`;
      }
      const kept = advWithExtra(s);
      if (kept) s.log += ` · giliran ekstra ${p.name}!`;
      return;
    }
    if (fcTop[0] !== 'W' && v === '0') {
      const aliveIdx = [];
      s.players.forEach((q, idx) => { if (isAlive(q)) aliveIdx.push(idx); });
      if (aliveIdx.length >= 2) {
        const hands = aliveIdx.map(idx => s.players[idx].hand);
        const m = aliveIdx.length, shift = k % m;
        if (shift > 0) {
          const moves = [];
          aliveIdx.forEach((idx, pos) => {
            const srcK = s.dir === 1 ? ((pos - shift) % m + m) % m : (pos + shift) % m;
            const srcP = s.players[aliveIdx[srcK]], dstP = s.players[idx];
            moves.push({ from:srcP.id, to:dstP.id, cnt:hands[srcK].length });
            dstP.hand = hands[srcK];
          });
          s.lastSwap = { kind:'pass', dir:s.dir || 1, shifts:shift, moves };
        }
        s.log += k > 1 ? (shift === 0 ? ` · semua pemain mengoper kartu ${k}x (kembali ke tangan semula)!` : ` · semua pemain mengoper kartu ${k}x!`) : ' · semua pemain mengoper kartu tangannya!';
      }
      const kept = !finishedNow && advWithExtra(s);
      if (finishedNow) adv(s, 1);
      else if (kept) s.log += ` · giliran ekstra ${p.name}!`;
      return;
    }
    if (fcTop[0] !== 'W' && v === 'K') {
      if (finishedNow) adv(s, 1);
      else {
        if (k > 1) s.extra = (s.extra || 0) + (k - 1);
        s.drew = false;
        s.log += k > 1 ? ` · semua lawan dilewati ${k}x (${p.name} dapat ${(s.extra || 0) + 1} giliran berturut-turut!)` : ' · semua lawan dilewati!';
      }
      return;
    }
    const na = s.players.filter(isAlive).length;
    if (fcTop[0] !== 'W' && v === 'S') { applyStackedSkip(s, p, k, finishedNow, na); return; }
    if (fcTop[0] !== 'W' && v === 'R') { applyStackedReverse(s, p, k, finishedNow, na); return; }
    const kept = !finishedNow && advWithExtra(s);
    if (finishedNow) adv(s, 1);
    else if (kept) s.log += ` · giliran ekstra ${p.name}!`;
    return;
  }

  const finishedNow = !p.hand.length;
  if (finishedNow) {
    p.rank = nextRank(s); s.extra = 0; s.log += ' dan selesai di peringkat #' + p.rank + '!';
    const rest = s.players.filter(isAlive);
    if (rest.length <= 1) {
      if (flip) {
        const target = rest[0];
        if (target) {
          if (v === 'A') take(s, target, 1 * k);
          else if (v === 'E') take(s, target, 5 * k);
          else if (fcTop === 'WT') take(s, target, 2);
          else if (fcTop === 'WC') takeUntilColor(s, target, s.color);
        }
        finishScoredRound(s); return;
      }
      if (rest[0]) { rest[0].rank = nextRank(s); rest[0].l = 1; }
      const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
      s.status = 'finished'; s.winner = ranked[0] ? ranked[0].name : p.name; return;
    }
  }
  const na = s.players.filter(isAlive).length;
  if (!flip) {
    if (fcTop === 'WF') {
      const target = nxt(s); take(s, target, 4);
      s.log += ` · ${target.name} ambil 4 kartu & dilewati`;
      if (na === 2 && !finishedNow) s.drew = false;
      else if ((s.extra || 0) > 0 && !finishedNow) { s.extra--; s.drew = false; }
      else adv(s, 2);
    } else if (v === 'D') {
      const tot = 2 * k, target = nxt(s);
      if (s.lastMulti) s.lastMulti.draw = tot;
      take(s, target, tot);
      s.log += ` · ${target.name} ambil ${tot} kartu & dilewati`;
      if (na === 2 && !finishedNow) s.drew = false;
      else if ((s.extra || 0) > 0 && !finishedNow) { s.extra--; s.drew = false; }
      else adv(s, 2);
    } else if (v === 'S') applyStackedSkip(s, p, k, finishedNow, na);
    else if (v === 'R') applyStackedReverse(s, p, k, finishedNow, na);
    else {
      const kept = !finishedNow && advWithExtra(s);
      if (finishedNow) adv(s, 1);
      else if (kept) s.log += ` · giliran ekstra ${p.name}!`;
    }
    return;
  }
  if (fcTop === 'WT' || fcTop === 'WC') {
    const target = nxt(s);
    if (fcTop === 'WT') { take(s, target, 2); s.log += ` · ${target.name} ambil 2 kartu & dilewati`; }
    else { const got = takeUntilColor(s, target, s.color); s.log += ` · ${target.name} ambil ${got.length} kartu sampai dapat ${COL[s.color]} & dilewati`; }
    if (na === 2 && !finishedNow) s.drew = false;
    else if ((s.extra || 0) > 0 && !finishedNow) { s.extra--; s.drew = false; }
    else adv(s, 2);
  } else if (v === 'A' || v === 'E') {
    const tot = (v === 'E' ? 5 : 1) * k, target = nxt(s);
    if (s.lastMulti) s.lastMulti.draw = tot;
    take(s, target, tot);
    s.log += ` · ${target.name} ambil ${tot} kartu & dilewati`;
    if (na === 2 && !finishedNow) s.drew = false;
    else if ((s.extra || 0) > 0 && !finishedNow) { s.extra--; s.drew = false; }
    else adv(s, 2);
  } else if (v === 'S') applyStackedSkip(s, p, k, finishedNow, na);
  else if (v === 'K') {
    if (finishedNow) adv(s, 1);
    else {
      if (k > 1) s.extra = (s.extra || 0) + (k - 1);
      s.drew = false;
      s.log += k > 1 ? ` · semua lawan dilewati ${k}x (${p.name} dapat ${(s.extra || 0) + 1} giliran berturut-turut!)` : ' · semua lawan dilewati!';
    }
  } else if (v === 'R') applyStackedReverse(s, p, k, finishedNow, na);
  else if (v === 'X') {
    for (let f = 0; f < k; f++) flipTable(s);
    if (s.lastMulti) s.lastMulti.flips = k;
    if (k % 2 === 0) s.color = fcTop[0];
    s.log += k > 1
      ? ` · meja dibalik ${k}x (${k % 2 === 0 ? 'kembali ke ' : 'ke '}${s.side === 'D' ? 'Dark Side' : 'Light Side'}!)`
      : ` · meja dibalik ke ${s.side === 'D' ? 'Dark Side!' : 'Light Side!'}`;
    const kept = !finishedNow && advWithExtra(s);
    if (finishedNow) adv(s, 1);
    else if (kept) s.log += ` · giliran ekstra ${p.name}!`;
  } else {
    const kept = !finishedNow && advWithExtra(s);
    if (finishedNow) adv(s, 1);
    else if (kept) s.log += ` · giliran ekstra ${p.name}!`;
  }
}

export function resolveRoulette(s, col, actorId) {
  resolveRouletteCore(s, col, actorId);
  syncMatchPeaks(s);
  if (s.status === 'playing') touchTurn(s);
}
function resolveRouletteCore(s, col, actorId) {
  const rl = s.roul;
  if (s.status !== 'playing' || !rl || rl.to !== actorId) throw 'Bukan giliranmu memilih warna roulette';
  clearElimCache(s); s.lastMulti = null; s.lastSwap = null;
  const target = s.players.find(p => p.id === rl.to);
  if (!target) throw 'Pemain tidak ditemukan';
  s.roul = null; s.color = col;
  const got = takeUntilColor(s, target, col, true);
  s.log = `${target.name} memilih ${COL[col]} di Roulette dan mengambil ${got.length} kartu`;
  if (eliminateMercy(s, target, true, got)) return;
  adv(s, 1);
}

export function removeP(s, id) {
  const actBefore = activeActor(s), wasActor = !!(actBefore && actBefore.id === id);
  const res = removePCore(s, id);
  syncMatchPeaks(s);
  if (res !== false && s.status === 'playing' && wasActor) touchTurn(s);
  return res;
}
function removePCore(s, id) {
  const i = s.players.findIndex(p => p.id === id);
  if (i < 0) return false;
  const p = s.players[i], pl = s.status === 'playing', was = pl && s.turn === i;
  if (pl && p.hand.length) s.draw = shuffle([...s.draw, ...p.hand]);
  s.players.splice(i, 1); s.pids = s.pids.filter(x => x !== id);
  if (s.roul && (s.roul.to === id || s.roul.by === id)) { s.roul = null; s.color = 'RYGB'[(Math.random() * 4) | 0]; }
  if (s.needCol && was) { s.needCol = false; s.color = s.side === 'D' ? 'P' : 'R'; }
  if (was && isMercy(s) && (s.stk || 0) > 0) { s.stk = 0; s.stkMin = 0; }
  if (was || s.players.filter(isAlive).length <= 1) s.extra = 0;
  const n = s.players.length;
  if (!pl || !n) { s.log = p.name + ' keluar'; return; }
  if (i < s.turn) s.turn--;
  else if (was) { s.turn = ((s.dir > 0 ? i : i - 1) % n + n) % n; s.drew = false; }
  s.turn = ((s.turn % n) + n) % n;
  if (isMercy(s)) {
    s.log = p.name + ' keluar dari permainan';
    if (checkMercyEnd(s)) return;
    if (!isAlive(s.players[s.turn])) step(s);
    return;
  }
  const rest = s.players.filter(isAlive);
  if (rest.length <= 1) {
    if (isExpress(s) || isFlip(s)) { finishScoredRound(s); s.log = p.name + ' keluar · ' + s.log; return; }
    if (rest[0]) { rest[0].rank = nextRank(s); if (s.players.filter(q => !q.w && q.rank).length >= 2) rest[0].l = 1; }
    const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
    s.status = 'finished'; s.pend = null; s.needCol = false; s.extra = 0;
    s.winner = ranked[0] ? ranked[0].name : p.name;
    s.log = p.name + ' keluar (menyerah)';
  } else {
    if (!isAlive(s.players[s.turn])) step(s);
    s.log = p.name + ' keluar dari permainan';
  }
}

export function drawCard(s, actorId) {
  drawCardCore(s, actorId);
  syncMatchPeaks(s);
  if (s.status === 'playing') touchTurn(s);
}
function drawCardCore(s, actorId) {
  const p = s.players[s.turn];
  if (s.status !== 'playing' || !p || p.id !== actorId || s.drew || s.needCol || s.roul) throw 'Tidak bisa mengambil kartu';
  clearElimCache(s); s.lastMulti = null; s.lastSwap = null;
  if (isMercy(s) && (s.stk || 0) > 0) {
    const tot = s.stk, got = take(s, p, tot);
    s.stk = 0; s.stkMin = 0;
    s.log = `${p.name} menerima tumpukan +${tot} kartu!`;
    if (eliminateMercy(s, p, true, got)) return;
    adv(s, 1); return;
  }
  const got = take(s, p, 1, 'dr');
  s.log = p.name + (got.length ? ' mengambil 1 kartu' : ' tidak bisa mengambil kartu (dek kosong)');
  if (isMercy(s) && eliminateMercy(s, p, true, got)) return;
  if (p.hand.some(c => ok(s, c, p.hand))) s.drew = true;
  else {
    const kept = advWithExtra(s);
    s.log = kept
      ? (p.name + (got.length ? ' mengambil 1 kartu (tidak cocok, lanjut giliran ekstra!)' : ' melanjutkan giliran ekstra!'))
      : (p.name + (got.length ? ' mengambil 1 kartu (tidak cocok, otomatis lewat)' : ' melewati giliran (dek kosong)'));
  }
}

function chooseAutoColor(s, p) {
  const cols = (s.side || 'L') === 'D' ? DCOLS : LCOLS, cnt = {};
  cols.forEach(c => { cnt[c] = 0; });
  if (p && p.hand) {
    const sd = s.side || 'L';
    for (const raw of p.hand) { const c = face(raw, sd)[0]; if (cnt[c] != null) cnt[c]++; }
  }
  let best = cols[(Math.random() * cols.length) | 0], mx = -1;
  for (const c of cols) { if (cnt[c] > mx) { mx = cnt[c]; best = c; } }
  return best;
}
function chooseAutoTarget(s, actorId) {
  const others = s.players.filter(q => isAlive(q) && q.id !== actorId);
  if (!others.length) return null;
  others.sort((a, b) => a.hand.length - b.hand.length);
  return others[0].id;
}
function autoPlayCardIdx(s, actor, idx, prefix = 'Waktu habis! ') {
  const raw = actor.hand[idx], fc = face(raw, s.side || 'L');
  const col = isAllWild(s) || fc === 'WQ' ? 'W' : (fc[0] === 'W' ? chooseAutoColor(s, actor) : null);
  const target = chooseAutoTarget(s, actor.id);
  play(s, idx, col, target, actor.id);
  const rep = actor.name + ' memainkan ';
  if (s.log && s.log.includes(rep)) s.log = prefix + s.log.replace(rep, actor.name + ' otomatis mengeluarkan ');
  else s.log = prefix + (s.log || actor.name + ' otomatis mengeluarkan kartu');
}
export function autoTimeoutMove(s, expectedSeq) {
  if (!s || s.status !== 'playing' || (s.tSeq || 0) !== expectedSeq) return false;
  const actor = activeActor(s);
  if (!actor) return false;
  if (s.roul) {
    const col = chooseAutoColor(s, actor);
    resolveRoulette(s, col, s.roul.to);
    s.log = 'Waktu habis! ' + s.log;
    return true;
  }
  if (s.needCol) {
    const col = chooseAutoColor(s, actor);
    s.color = col; s.needCol = false;
    s.log = 'Waktu habis! ' + actor.name + ' otomatis memilih warna ' + COL[col];
    touchTurn(s);
    return true;
  }
  if (s.drew) {
    const drewPlayable = [];
    for (let i = 0; i < actor.hand.length; i++) { if (ok(s, actor.hand[i], actor.hand)) drewPlayable.push(i); }
    if (drewPlayable.length) {
      autoPlayCardIdx(s, actor, drewPlayable[(Math.random() * drewPlayable.length) | 0], 'Waktu habis! ');
      return true;
    }
    advWithExtra(s);
    s.log = 'Waktu habis! ' + actor.name + ' otomatis melewati giliran';
    touchTurn(s);
    return true;
  }
  const playable = [];
  for (let i = 0; i < actor.hand.length; i++) { if (ok(s, actor.hand[i], actor.hand)) playable.push(i); }
  if (playable.length) {
    autoPlayCardIdx(s, actor, playable[(Math.random() * playable.length) | 0], 'Waktu habis! ');
    return true;
  }
  drawCard(s, actor.id);
  const curAfter = s.players[s.turn];
  if (s.status === 'playing' && s.drew && curAfter && curAfter.id === actor.id) {
    const lastIdx = curAfter.hand.length - 1;
    if (lastIdx >= 0 && ok(s, curAfter.hand[lastIdx], curAfter.hand)) {
      autoPlayCardIdx(s, curAfter, lastIdx, 'Waktu habis! ');
      return true;
    }
    advWithExtra(s);
    s.log = 'Waktu habis! ' + actor.name + ' mengambil kartu & melewati giliran';
    touchTurn(s);
    return true;
  }
  s.log = 'Waktu habis! ' + s.log;
  return true;
}

const FIN_ACT_LBL = { WW:'Wild', WF:'Wild +4', WT:'Wild +2', WC:'Wild +Color', WR:'Wild Balik +4', W6:'Wild +6', W0:'Wild +10', WQ:'Roulette', WS:'Wild Skip', W2:'Skip Two', WV:'Wild Reverse', WG:'Target +2', WX:'Swap', D:'+2', A:'+1', E:'+5', F:'+4', S:'Skip', K:'Skip Semua', R:'Reverse', X:'Flip', M:'Discard All' };
function fmtDurShort(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60), r = s % 60;
  return m > 0 ? `${m}m ${r}d` : `${r} dtk`;
}
export function computeMatchBadges(s, viewerId = '') {
  if (!s || !Array.isArray(s.players)) return { badges:[], highlight:'', stats:[] };
  const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  const winner = ranked[0] || s.players[0], ms = s.ms && typeof s.ms === 'object' ? s.ms : null, ws = (ms && ms.p && winner && ms.p[winner.id]) || null;
  const m = s.mode || 'classic', mercy = m === 'mercy', flip = m === 'flip', exp = m === 'express', aw = m === 'allwild', hr = s.rules === 'house' && !aw;
  const initC = exp ? 5 : 7, nAct = s.players.filter(q => !q.w).length || s.players.length, badges = []; let hi = '';
  if (ws) {
    if ((ws.mx || 0) >= (mercy ? 14 : 10)) { badges.push({ id:'comeback', label:mercy && ws.mx >= 20 ? 'Comeback Brutal!' : 'Comeback!', tone:'flame', icon:'flame' }); hi = `Sempat pegang ${ws.mx} kartu, tetap menang #1!`; }
    if ((ws.dr || 0) === 0 && (ws.pen || 0) === 0 && (ws.pl || 0) >= 3) { badges.push({ id:'nodraw', label:'Menang Tanpa Ambil Kartu', tone:'emerald', icon:'shield' }); if (!hi) hi = 'Sapu bersih tanpa pernah mengambil 1 kartu pun!'; }
    else if ((ws.dr || 0) === 0 && (ws.pl || 0) >= 3) { badges.push({ id:'nodeck', label:'Anti Tarik Dek', tone:'teal', icon:'shield' }); if (!hi) hi = 'Tidak pernah menarik kartu dari dek sekali pun.'; }
    if (hr && ((ws.stk || 0) >= 3 || (ws.ms || 0) >= 2)) { badges.push({ id:'stack', label:ws.stk >= 3 ? `Raja Tumpuk ${ws.stk}x` : 'Raja Tumpuk', tone:'violet', icon:'layers' }); if (!hi) hi = `Menumpuk hingga ${ws.stk} kartu sekaligus di House Rules!`; }
    if (mercy && s.players.some(q => q.elim)) { badges.push({ id:'mercy', label:'Survivor No Mercy', tone:'crimson', icon:'bolt' }); if (!hi) hi = `Bertahan saat ${s.players.filter(q => q.elim).length} lawan tereliminasi 25+ kartu.`; }
    if ((ms.turns || 0) > 0 && ms.turns <= Math.max(8, nAct * 4) && (ws.pl || 0) <= initC + 1) { badges.push({ id:'blitz', label:'Juara Kilat', tone:'sky', icon:'bolt' }); if (!hi) hi = `Menang cepat hanya dalam ${ms.turns} giliran!`; }
    const fa = ws.fin ? (ws.fin[0] === 'W' ? FIN_ACT_LBL[ws.fin] : FIN_ACT_LBL[ws.fin.slice(1)]) : '';
    if (fa && badges.length < 3) { badges.push({ id:'finisher', label:`Tutup ${fa}`, tone:'gold', icon:'star' }); if (!hi) hi = `Mengunci kemenangan dengan kartu ${fa}.`; }
    if (flip && ((s.side || 'L') === 'D' || (ms.flips || 0) >= 2) && badges.length < 3) badges.push({ id:'darkside', label:'Penguasa Dark Side', tone:'pink', icon:'moon' });
    if (!aw && (ws.wld || 0) === 0 && (ws.pl || 0) >= 4 && badges.length < 3) badges.push({ id:'nowild', label:'Murni Tanpa Wild', tone:'teal', icon:'star' });
  }
  if (!badges.length) {
    const sc = exp || flip, goal = exp ? 250 : 500, ch = sc && s.scores && Object.values(s.scores).some(v => v >= goal);
    badges.push({ id:'champ', label:ch ? (exp ? 'Juara Express!' : 'Juara Flip!') : hr ? 'Juara House Rules' : 'Juara #1', tone:'gold', icon:'crown' });
  }
  const stats = [], dur = ms && ms.at ? fmtDurShort((ms.end || Date.now()) - ms.at) : '';
  if (dur) stats.push({ label:'Durasi', value:dur });
  if (ms && ms.turns > 0) stats.push({ label:'Giliran', value:`${ms.turns}` });
  if (ws && ws.stk >= 2) stats.push({ label:'Tumpuk Maks', value:`${ws.stk}x` });
  else if (ws && ws.mx > 0) stats.push({ label:'Puncak Kartu', value:`${ws.mx}` });
  else stats.push({ label:'Pemain', value:`${nAct}` });
  while (stats.length < 3) {
    if (!stats.some(x => x.label === 'Pemain')) stats.push({ label:'Pemain', value:`${nAct}` });
    else if (!stats.some(x => x.label === 'Ronde')) stats.push({ label:'Ronde', value:`#${s.round || 1}` });
    else break;
  }
  return { badges:badges.slice(0, 3), highlight:hi, stats:stats.slice(0, 3), winner, ranked, viewerWon:!!(winner && viewerId && winner.id === viewerId), finCard:(ws && ws.finRaw) || (s.discard && s.discard[s.discard.length - 1]) || '' };
}
