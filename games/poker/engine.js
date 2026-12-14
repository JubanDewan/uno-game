// Card+ Poker — Capsa Banting (Big Two) Pure Rules Engine (52 Standard Cards, No Joker)

export const POKER_MODES = {
  capsa: {
    id: 'capsa',
    name: 'Capsa Banting',
    short: 'Capsa',
    minP: 2,
    maxP: 4,
    desc: '2–4 pemain · Standar 13 kartu (atau 17 kartu khusus 3 pemain). Habiskan kartu lebih dulu dengan kombinasi lebih kuat!'
  }
};
export const POKER_MODE_ORDER = ['capsa'];

export const DEFAULT_POKER_RULES = {
  dir: 1, // 1 = Searah jarum jam, -1 = Berlawanan jarum jam
  dealMode: 'std13', // 'std13' (13 kartu utk 2-4p) | 'deal17' (17 kartu khusus 3p)
  peekReserve: true // Izinkan mengintip kartu sisa teratas
};

export function normalizePokerRules(r) {
  return {
    dir: r && r.dir === -1 ? -1 : 1,
    dealMode: r && r.dealMode === 'deal17' ? 'deal17' : 'std13',
    peekReserve: r && r.peekReserve === false ? false : true
  };
}

export function cardsPerPlayerFor(playerCount, pokerRules) {
  const pr = normalizePokerRules(pokerRules);
  if (playerCount === 3 && pr.dealMode === 'deal17') return 17;
  return 13;
}

// Capsa Banting Rank Order: 3 (lowest = 0) -> 2 (highest = 12)
export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const RANK_IDX = Object.fromEntries(RANKS.map((r, i) => [r, i]));

// Capsa Banting Suit Order: Wajik (♦=0) < Keriting (♣=1) < Hati (♥=2) < Sekop (♠=3)
export const SUITS = ['D', 'C', 'H', 'S'];
export const SUIT_IDX = { D: 0, C: 1, H: 2, S: 3 };
export const SUIT_NAME = { D: 'Wajik', C: 'Keriting', H: 'Hati', S: 'Sekop' };
export const SUIT_SYM = { D: '♦', C: '♣', H: '♥', S: '♠' };
export const SUIT_FILE = { D: 'diamonds', C: 'clubs', H: 'hearts', S: 'spades' };

// Poker linear rank value used strictly for Straight sequences (A=1/14, 2..10, J=11, Q=12, K=13, A=14)
// Ensures 10-J-Q-K-A (high 14 = Royal Flush) is the highest Straight / Straight Flush!
const STRAIGHT_NUM = { A: 14, K: 13, Q: 12, J: 11, '10': 10, '9': 9, '8': 8, '7': 7, '6': 6, '5': 5, '4': 4, '3': 3, '2': 2 };

export const FIVE_CAT = {
  straight: 1,
  flush: 2,
  fullhouse: 3,
  fourofakind: 4,
  straightflush: 5
};

export const COMBO_NAMES = {
  single: 'Single',
  pair: 'Pair',
  threes: 'Threes',
  straight: 'Straight',
  flush: 'Flush',
  fullhouse: 'Full House',
  fourofakind: 'Four of a Kind',
  straightflush: 'Straight Flush',
  royalflush: 'Royal Flush'
};

export function cardRank(c) {
  return c ? String(c).slice(0, -1) : '';
}
export function cardSuit(c) {
  return c ? String(c).slice(-1) : '';
}
export function rankIdx(c) {
  const v = RANK_IDX[cardRank(c)];
  return v != null ? v : -1;
}
export function suitIdx(c) {
  const v = SUIT_IDX[cardSuit(c)];
  return v != null ? v : -1;
}
// Absolute Capsa Banting single-card power: 0 = 3♦ (weakest), 51 = 2♠ (strongest)
export function cardVal(c) {
  return rankIdx(c) * 4 + suitIdx(c);
}
export function cardLabel(c) {
  if (!c) return '';
  const r = cardRank(c), s = cardSuit(c);
  return `${r}${SUIT_SYM[s] || s}`;
}
export function cardFullName(c) {
  if (!c) return '';
  const r = cardRank(c), s = cardSuit(c);
  return `${r} ${SUIT_NAME[s] || s}`;
}
export function cardSvgUrl(c) {
  if (!c) return 'poker_cards_assets/svg/back_red.svg';
  const r = cardRank(c), s = SUIT_FILE[cardSuit(c)];
  if (!s || !r) return 'poker_cards_assets/svg/back_red.svg';
  return `poker_cards_assets/svg/${s}_${r}.svg`;
}

export function sortCards(cards, mode = 'rank') {
  const arr = [...(cards || [])];
  if (mode === 'suit') {
    arr.sort((a, b) => (suitIdx(a) - suitIdx(b)) || (rankIdx(a) - rankIdx(b)));
  } else {
    arr.sort((a, b) => cardVal(a) - cardVal(b));
  }
  return arr;
}

function mkRng(seed) {
  let x = (Number(seed) >>> 0) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1000000) / 1000000;
  };
}

function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

export function mkPokerDeck(rng = Math.random) {
  const deck = [];
  for (const r of RANKS) {
    for (const s of SUITS) {
      deck.push(`${r}${s}`);
    }
  }
  return shuffle(deck, rng);
}

// Check if 5 cards form a valid Straight (no wrap-around like J-Q-K-A-2)
// Returns { highNum, highSuit, highCard } or null
function detectStraight(cards) {
  if (cards.length !== 5) return null;
  const nums = cards.map((c) => ({ c, n: STRAIGHT_NUM[cardRank(c)], s: suitIdx(c) }));
  // Duplicate rank cannot be straight
  const uniq = new Set(nums.map((x) => x.n));
  if (uniq.size !== 5) return null;

  // Normal ascending run (covers 2-3-4-5-6 up to 10-J-Q-K-A)
  const asc = [...nums].sort((a, b) => a.n - b.n);
  if (asc[4].n - asc[0].n === 4) {
    return { highNum: asc[4].n, highSuit: asc[4].s, highCard: asc[4].c };
  }
  // Wheel straight: A-2-3-4-5 (Ace low = 1, high card = 5)
  if (asc[0].n === 2 && asc[1].n === 3 && asc[2].n === 4 && asc[3].n === 5 && asc[4].n === 14) {
    return { highNum: 5, highSuit: asc[3].s, highCard: asc[3].c };
  }
  return null;
}

// Classify 1, 2, 3, or 5 cards into a Capsa Banting combination (returns null if invalid!)
export function classifyHand(rawCards) {
  if (!Array.isArray(rawCards)) return null;
  const n = rawCards.length;
  if (n !== 1 && n !== 2 && n !== 3 && n !== 5) return null;
  // Ensure distinct cards
  if (new Set(rawCards).size !== n) return null;
  for (const c of rawCards) {
    if (rankIdx(c) < 0 || suitIdx(c) < 0) return null;
  }
  const cards = sortCards(rawCards, 'rank');

  if (n === 1) {
    const c = cards[0];
    return {
      size: 1,
      type: 'single',
      cat: 0,
      label: `Single · ${cardLabel(c)}`,
      shortLabel: cardLabel(c),
      cmp: [rankIdx(c), suitIdx(c)],
      cards
    };
  }

  if (n === 2) {
    if (rankIdx(cards[0]) !== rankIdx(cards[1])) return null;
    const r = rankIdx(cards[0]);
    const hiSuit = Math.max(suitIdx(cards[0]), suitIdx(cards[1]));
    return {
      size: 2,
      type: 'pair',
      cat: 0,
      label: `Pair · ${cardRank(cards[0])}`,
      shortLabel: `Pair ${cardRank(cards[0])}`,
      cmp: [r, hiSuit],
      cards
    };
  }

  if (n === 3) {
    if (rankIdx(cards[0]) !== rankIdx(cards[1]) || rankIdx(cards[1]) !== rankIdx(cards[2])) return null;
    const r = rankIdx(cards[0]);
    return {
      size: 3,
      type: 'threes',
      cat: 0,
      label: `Threes · ${cardRank(cards[0])}`,
      shortLabel: `Threes ${cardRank(cards[0])}`,
      cmp: [r],
      cards
    };
  }

  // 5-card combinations (Two Pairs is explicitly invalid in Capsa Banting!)
  const counts = new Map();
  for (const c of cards) {
    const r = rankIdx(c);
    counts.set(r, (counts.get(r) || 0) + 1);
  }
  const groups = [...counts.entries()].sort((a, b) => (b[1] - a[1]) || (b[0] - a[0]));
  const sameSuit = cards.every((c) => suitIdx(c) === suitIdx(cards[0]));
  const str = detectStraight(cards);

  // 5. Straight Flush / Royal Flush (strongest 5-card hand!)
  if (sameSuit && str) {
    const isRoyal = str.highNum === 14;
    const sIdx = suitIdx(cards[0]);
    return {
      size: 5,
      type: isRoyal ? 'royalflush' : 'straightflush',
      cat: FIVE_CAT.straightflush,
      label: isRoyal ? `Royal Flush ${SUIT_SYM[cardSuit(cards[0])]}` : `Straight Flush · ${cardLabel(str.highCard)}`,
      shortLabel: isRoyal ? 'Royal Flush!' : 'Straight Flush',
      cmp: [str.highNum, sIdx],
      cards
    };
  }

  // 4. Four of a Kind (4 same rank + 1 kicker; strength = quad rank)
  if (groups[0][1] === 4) {
    const quadR = groups[0][0];
    return {
      size: 5,
      type: 'fourofakind',
      cat: FIVE_CAT.fourofakind,
      label: `Four of a Kind · ${RANKS[quadR]}`,
      shortLabel: `4 of a Kind ${RANKS[quadR]}`,
      cmp: [quadR],
      cards
    };
  }

  // 3. Full House (3 same rank + 2 same rank; strength = triple rank)
  if (groups[0][1] === 3 && groups[1] && groups[1][1] === 2) {
    const tripR = groups[0][0];
    return {
      size: 5,
      type: 'fullhouse',
      cat: FIVE_CAT.fullhouse,
      label: `Full House · ${RANKS[tripR]}`,
      shortLabel: `Full House ${RANKS[tripR]}`,
      cmp: [tripR],
      cards
    };
  }

  // 2. Flush (same suit, not straight; suit rank FIRST, then highest card ranks descending!)
  if (sameSuit) {
    const sIdx = suitIdx(cards[0]);
    const descRanks = cards.map(rankIdx).sort((a, b) => b - a);
    return {
      size: 5,
      type: 'flush',
      cat: FIVE_CAT.flush,
      label: `Flush ${SUIT_NAME[cardSuit(cards[0])]} (${SUIT_SYM[cardSuit(cards[0])]})`,
      shortLabel: `Flush ${SUIT_SYM[cardSuit(cards[0])]}`,
      cmp: [sIdx, ...descRanks],
      cards
    };
  }

  // 1. Straight (5 consecutive ranks, mixed suits; highest rank in sequence, tie-break by top card suit)
  if (str) {
    return {
      size: 5,
      type: 'straight',
      cat: FIVE_CAT.straight,
      label: `Straight · ${cardLabel(str.highCard)}`,
      shortLabel: `Straight ${cardRank(str.highCard)}`,
      cmp: [str.highNum, str.highSuit],
      cards
    };
  }

  return null;
}

function cmpArr(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] != null ? a[i] : -1;
    const vb = b[i] != null ? b[i] : -1;
    if (va !== vb) return va - vb;
  }
  return 0;
}

export function beats(candidate, tableCombo) {
  if (!candidate) return false;
  if (!tableCombo) return true;
  if (candidate.size !== tableCombo.size) return false;
  if (candidate.size === 5 && candidate.cat !== tableCombo.cat) {
    return candidate.cat > tableCombo.cat;
  }
  return cmpArr(candidate.cmp, tableCombo.cmp) > 0;
}

export function nextSeatIdx(s, fromIdx = s.turn) {
  const n = (s && s.players && s.players.length) || 4;
  const dir = (s && s.dir === -1) ? -1 : 1;
  return (fromIdx + dir + n) % n;
}

export function isOneCardDanger(s) {
  if (!s || s.status !== 'playing' || !Array.isArray(s.players) || s.players.length < 2) return false;
  const nxt = s.players[nextSeatIdx(s, s.turn)];
  return !!(nxt && !nxt.w && Array.isArray(nxt.hand) && nxt.hand.length === 1);
}

export function highestCardInHand(hand) {
  if (!Array.isArray(hand) || !hand.length) return null;
  let best = hand[0];
  for (let i = 1; i < hand.length; i++) {
    if (cardVal(hand[i]) > cardVal(best)) best = hand[i];
  }
  return best;
}

// Validate a candidate selection against the live Capsa Banting state!
// Returns { ok, combo?, reason? }
export function validatePlay(s, playerHand, selectedCards) {
  if (!Array.isArray(selectedCards) || !selectedCards.length) {
    return { ok: false, reason: 'Pilih 1, 2, 3, atau 5 kartu terlebih dahulu.' };
  }
  // Ensure every selected card is in hand
  const handSet = new Set(playerHand || []);
  for (const c of selectedCards) {
    if (!handSet.has(c)) return { ok: false, reason: 'Kartu tidak ditemukan di tanganmu.' };
  }
  if (selectedCards.length === 4) {
    return { ok: false, reason: '4 kartu tidak sah di Capsa Banting (Four of a Kind butuh 1 kartu pelengkap, Two Pairs tidak berlaku).' };
  }
  const combo = classifyHand(selectedCards);
  if (!combo) {
    if (selectedCards.length === 5) return { ok: false, reason: '5 kartu tidak membentuk Straight, Flush, Full House, Four of a Kind, atau Straight Flush.' };
    if (selectedCards.length === 2) return { ok: false, reason: 'Pair harus 2 kartu dengan angka yang sama.' };
    if (selectedCards.length === 3) return { ok: false, reason: 'Threes harus 3 kartu dengan angka yang sama.' };
    return { ok: false, reason: 'Kombinasi kartu tidak sah.' };
  }
  const reqCard = s.mustCard || '3D';
  if (s.must3D && !selectedCards.includes(reqCard)) {
    return { ok: false, reason: `Langkah pembuka wajib menyertakan ${cardFullName(reqCard)} (${cardLabel(reqCard)})!` };
  }
  if (s.table && s.table.combo) {
    if (combo.size !== s.table.combo.size) {
      return { ok: false, reason: `Harus membalas dengan ${s.table.combo.size} kartu (sama seperti di meja).` };
    }
    if (!beats(combo, s.table.combo)) {
      return { ok: false, reason: `${combo.shortLabel} belum cukup kuat mengalahkan ${s.table.combo.shortLabel} di meja.` };
    }
  }
  // Aturan Peringatan Satu Kartu: jika pemain tepat berikutnya sisa 1 kartu & main Single -> wajib kartu tunggal tertinggi!
  if (combo.size === 1 && isOneCardDanger(s)) {
    const top = highestCardInHand(playerHand);
    if (top && selectedCards[0] !== top) {
      return {
        ok: false,
        reason: `Peringatan 1 Kartu! Lawan berikutnya sisa 1 kartu — jika main Single, wajib keluarkan kartu tertinggimu (${cardLabel(top)})!`
      };
    }
  }
  return { ok: true, combo };
}

// Penalty rules strictly per specification:
// 1-9 cards -> 1 pt/card | 10-12 cards -> 2 pts/card | 13 cards -> 3 pts/card
export function calcPenalty(remCount) {
  const n = Math.max(0, Number(remCount) || 0);
  if (n === 0) return { mult: 0, pts: 0 };
  if (n >= 13) return { mult: 3, pts: n * 3 };
  if (n >= 10) return { mult: 2, pts: n * 2 };
  return { mult: 1, pts: n };
}

export const activeActor = (s) => (s && s.status === 'playing' ? s.players[s.turn] || null : null);

export function touchTurn(s) {
  if (s && s.status === 'playing') {
    s.tSeq = (s.tSeq || 0) + 1;
    s.tAt = Date.now();
  }
}

export function createPokerRoom({ hostId, hostName, hostColor, mode = 'capsa', pokerRules = DEFAULT_POKER_RULES, locked = false, pwHash = '', inv = '', solo = false, diff = 'normal' }) {
  const safeMode = POKER_MODES[mode] ? mode : 'capsa';
  const pr = normalizePokerRules(pokerRules);
  return {
    game: 'poker',
    host: hostId,
    status: 'lobby',
    mode: safeMode,
    rules: 'standard',
    pokerRules: pr,
    solo: !!solo,
    diff: diff || 'normal',
    pids: [hostId],
    players: [{ id: hostId, name: hostName, hand: [], c: hostColor || '#2f6fdb' }],
    table: null,
    history: [],
    reserve: [],
    cardsPerPlayer: 13,
    passCount: 0,
    passedIds: [],
    must3D: false,
    mustCard: '3D',
    turn: 0,
    dir: pr.dir,
    scores: {},
    round: 1,
    roundPts: 0,
    penalties: {},
    matchId: '',
    lastMove: null,
    lastFx: null,
    stats: {},
    log: '',
    winner: null,
    locked: !!locked,
    pwHash: pwHash || '',
    inv: inv || '',
    tSeq: 0,
    tAt: 0
  };
}

export function deal(s, keepScores = false, seed = null, actorId = null) {
  if (actorId && s.host !== actorId) throw 'Hanya host yang bisa memulai';
  const n = s.players.length;
  const meta = POKER_MODES[s.mode] || POKER_MODES.capsa;
  if (n < meta.minP || n > meta.maxP) throw `Mode ${meta.name} memerlukan ${meta.minP} hingga ${meta.maxP} pemain`;

  const rng = seed != null ? mkRng(seed) : Math.random;
  s.game = 'poker';
  s.pokerRules = normalizePokerRules(s.pokerRules);
  s.dir = s.pokerRules.dir;

  const isNew = !keepScores || !s.scores;
  if (isNew) {
    s.scores = {};
    s.round = 1;
  } else {
    s.round = (s.round || 1) + 1;
  }
  s.matchId = Math.floor(rng() * 1e9).toString(36).padStart(6, '0').slice(0, 7);
  s.players.forEach((p) => { if (s.scores[p.id] == null) s.scores[p.id] = 0; });

  const perPlayer = cardsPerPlayerFor(n, s.pokerRules);
  const deck = mkPokerDeck(rng);
  let openerIdx = 0;
  let lowestCard = null;
  let lowestVal = Infinity;
  s.players.forEach((p, idx) => {
    const hand = sortCards(deck.slice(idx * perPlayer, (idx + 1) * perPlayer), 'rank');
    p.hand = hand;
    p.rank = 0;
    p.w = 0;
    p.l = 0;
    p.g = s.matchId;
    p.n = n;
    for (const c of hand) {
      const v = cardVal(c);
      if (v < lowestVal) {
        lowestVal = v;
        lowestCard = c;
        openerIdx = idx;
      }
    }
  });

  s.cardsPerPlayer = perPlayer;
  s.reserve = deck.slice(n * perPlayer);
  s.status = 'playing';
  s.turn = openerIdx;
  s.table = null;
  s.history = [];
  s.passCount = 0;
  s.passedIds = [];
  s.mustCard = lowestCard || '3D';
  s.must3D = true;
  s.winner = null;
  s.roundPts = 0;
  s.penalties = {};
  s.lastMove = null;
  s.lastFx = null;
  s.stats = {};
  s.players.forEach((p) => {
    s.stats[p.id] = { passes: 0, fives: 0, royal: 0, sf: 0, four: 0, played2S: 0 };
  });

  const opener = s.players[openerIdx];
  const resNote = s.reserve.length ? ` · ${s.reserve.length} kartu sisa tertutup` : '';
  s.log = `Ronde ${s.round} (${n} pemain · ${perPlayer} kartu${resNote})! ${opener.name} memegang ${cardLabel(s.mustCard)} dan wajib membuka giliran.`;
  touchTurn(s);
}

export function playCards(s, selectedCards, actorId = null) {
  if (!s || s.status !== 'playing') return false;
  const p = s.players[s.turn];
  if (!p) return false;
  if (actorId && p.id !== actorId) throw 'Bukan giliranmu';

  const check = validatePlay(s, p.hand, selectedCards);
  if (!check.ok) throw check.reason;

  const { combo } = check;
  const rmSet = new Set(combo.cards);
  p.hand = p.hand.filter((c) => !rmSet.has(c));

  const nextSeq = (s.tSeq || 0) + 1;
  const playRec = { by: p.id, byName: p.name, cards: combo.cards, combo, seq: nextSeq };
  s.table = playRec;
  s.history = [...(s.history || []).slice(-7), playRec];
  s.passCount = 0;
  s.passedIds = [];
  s.must3D = false;

  if (!s.stats) s.stats = {};
  if (!s.stats[p.id]) s.stats[p.id] = { passes: 0, fives: 0, royal: 0, sf: 0, four: 0, played2S: 0 };
  const ps = s.stats[p.id];
  if (combo.size === 5) ps.fives++;
  if (combo.type === 'royalflush') ps.royal++;
  if (combo.type === 'straightflush') ps.sf++;
  if (combo.type === 'fourofakind') ps.four++;
  if (combo.cards.includes('2S')) ps.played2S++;

  const isWin = p.hand.length === 0;
  s.lastMove = { type: 'play', by: p.id, byName: p.name, cards: combo.cards, comboType: combo.type, cat: combo.cat || 0, label: combo.shortLabel, isWin, seq: nextSeq };
  s.lastFx = (combo.type === 'royalflush' || combo.type === 'straightflush' || combo.type === 'fourofakind' || combo.type === 'fullhouse')
    ? { type: combo.type, label: combo.shortLabel, by: p.id, seq: nextSeq }
    : null;

  // Check win condition (hand empty!)
  if (p.hand.length === 0) {
    finishRound(s, p);
    return true;
  }

  const warnOne = p.hand.length === 1 ? ' · SISA 1 KARTU!' : '';
  s.log = `${p.name} membanting ${combo.label}${warnOne}`;
  s.turn = nextSeatIdx(s, s.turn);
  touchTurn(s);
  return true;
}

export function passTurn(s, actorId = null) {
  if (!s || s.status !== 'playing') return false;
  const p = s.players[s.turn];
  if (!p) return false;
  if (actorId && p.id !== actorId) throw 'Bukan giliranmu';
  if (!s.table || s.must3D) throw 'Kamu sedang memegang kontrol meja — tidak bisa Pass!';

  s.passCount = (s.passCount || 0) + 1;
  if (!Array.isArray(s.passedIds)) s.passedIds = [];
  if (!s.passedIds.includes(p.id)) s.passedIds.push(p.id);
  if (s.stats && s.stats[p.id]) s.stats[p.id].passes++;

  const ownerId = s.table.by;
  const ownerIdx = s.players.findIndex((x) => x.id === ownerId);

  // 3 players passed consecutively -> New Table Control!
  if (s.passCount >= s.players.length - 1) {
    const owner = s.players[ownerIdx >= 0 ? ownerIdx : nextSeatIdx(s, s.turn)];
    const prevPile = (s.history && s.history.length) ? s.history.slice(-6) : (s.table ? [s.table] : []);
    s.table = null;
    s.history = [];
    s.passCount = 0;
    s.passedIds = [];
    s.turn = ownerIdx >= 0 ? ownerIdx : nextSeatIdx(s, s.turn);
    s.lastMove = { type: 'clear', by: p.id, nextBy: owner.id, nextByName: owner.name, clearedCount: prevPile.length, seq: (s.tSeq || 0) + 1 };
    s.lastFx = { type: 'clear', label: 'KONTROL MEJA BARU', by: owner.id, seq: (s.tSeq || 0) + 1 };
    s.log = `Semua lawan Pass! ${owner.name} memegang kontrol meja baru (bebas keluar kartu).`;
    touchTurn(s);
    return true;
  }

  s.lastMove = { type: 'pass', by: p.id, seq: (s.tSeq || 0) + 1 };
  s.lastFx = { type: 'pass', label: 'PASS', by: p.id, seq: (s.tSeq || 0) + 1 };
  s.log = `${p.name} memilih Pass (${s.passCount}/${s.players.length - 1})`;
  s.turn = nextSeatIdx(s, s.turn);
  touchTurn(s);
  return true;
}

function finishRound(s, winner) {
  s.status = 'finished';
  s.winner = winner.name;
  s.penalties = {};
  let totalPen = 0;

  const losers = s.players.filter((x) => x.id !== winner.id);
  losers.forEach((p) => {
    const pen = calcPenalty(p.hand.length);
    s.penalties[p.id] = { rem: p.hand.length, mult: pen.mult, pts: pen.pts };
    totalPen += pen.pts;
  });
  s.penalties[winner.id] = { rem: 0, mult: 0, pts: 0, gain: totalPen };
  s.roundPts = totalPen;

  if (!s.scores) s.scores = {};
  s.scores[winner.id] = (s.scores[winner.id] || 0) + totalPen;
  losers.forEach((p) => {
    const pen = s.penalties[p.id].pts;
    s.scores[p.id] = (s.scores[p.id] || 0) - pen;
  });

  // Assign ranks 1..4 (winner = 1; losers sorted by fewest remaining cards, then lowest top card)
  winner.rank = 1;
  winner.l = 0;
  losers.sort((a, b) => {
    if (a.hand.length !== b.hand.length) return a.hand.length - b.hand.length;
    const ha = highestCardInHand(a.hand), hb = highestCardInHand(b.hand);
    return (ha ? cardVal(ha) : 0) - (hb ? cardVal(hb) : 0);
  });
  losers.forEach((p, idx) => {
    p.rank = idx + 2;
    p.l = 1;
  });

  const tripleVictims = losers.filter((p) => p.hand.length >= 13).length;
  const doubleVictims = losers.filter((p) => p.hand.length >= 10 && p.hand.length <= 12).length;
  const extraTxt = tripleVictims > 0 ? ` · ${tripleVictims} lawan kena ×3!` : doubleVictims > 0 ? ` · ${doubleVictims} lawan kena ×2!` : '';
  s.log = `${winner.name} HABIS KARTU dan menang Ronde ${s.round}! (+${totalPen} poin${extraTxt})`;
  s.lastFx = { type: 'win', label: 'MENANG!', by: winner.id, seq: (s.tSeq || 0) + 1 };
  touchTurn(s);
}

// Generate all valid combinations from a hand (for Hints & Bot AI)
export function generateLegalMoves(s, hand) {
  if (!Array.isArray(hand) || !hand.length) return [];
  const sorted = sortCards(hand, 'rank');
  const needSize = s.table && s.table.combo ? s.table.combo.size : 0;
  const moves = [];

  const pushIfValid = (cards) => {
    const res = validatePlay(s, sorted, cards);
    if (res.ok) moves.push(res.combo);
  };

  // Group by rank & suit
  const byRank = new Map();
  const bySuit = new Map();
  for (const c of sorted) {
    const r = rankIdx(c), su = suitIdx(c);
    if (!byRank.has(r)) byRank.set(r, []);
    byRank.get(r).push(c);
    if (!bySuit.has(su)) bySuit.set(su, []);
    bySuit.get(su).push(c);
  }

  // 1. Singles
  if (needSize === 0 || needSize === 1) {
    for (const c of sorted) pushIfValid([c]);
  }

  // 2. Pairs
  if (needSize === 0 || needSize === 2) {
    for (const grp of byRank.values()) {
      if (grp.length < 2) continue;
      // Add lowest pair, highest pair (with strongest suit), and pair containing 3D if needed
      for (let i = 0; i < grp.length; i++) {
        for (let j = i + 1; j < grp.length; j++) {
          pushIfValid([grp[i], grp[j]]);
        }
      }
    }
  }

  // 3. Threes
  if (needSize === 0 || needSize === 3) {
    for (const grp of byRank.values()) {
      if (grp.length < 3) continue;
      for (let i = 0; i < grp.length; i++) {
        for (let j = i + 1; j < grp.length; j++) {
          for (let k = j + 1; k < grp.length; k++) {
            pushIfValid([grp[i], grp[j], grp[k]]);
          }
        }
      }
    }
  }

  // 4. Five-card hands (Straight, Flush, Full House, Four of a Kind, Straight Flush)
  if ((needSize === 0 || needSize === 5) && sorted.length >= 5) {
    const seenKeys = new Set();
    const try5 = (arr) => {
      const k = sortCards(arr, 'rank').join(',');
      if (seenKeys.has(k)) return;
      seenKeys.add(k);
      pushIfValid(arr);
    };

    // 4a. Straights & Straight Flushes
    const byNum = new Map();
    for (const c of sorted) {
      const num = STRAIGHT_NUM[cardRank(c)];
      if (!byNum.has(num)) byNum.set(num, []);
      byNum.get(num).push(c);
      if (num === 14) {
        if (!byNum.has(1)) byNum.set(1, []);
        byNum.get(1).push(c);
      }
    }
    for (let start = 1; start <= 10; start++) {
      const slots = [];
      let okSeq = true;
      for (let k = 0; k < 5; k++) {
        const list = byNum.get(start + k);
        if (!list || !list.length) { okSeq = false; break; }
        slots.push(list);
      }
      if (!okSeq) continue;
      // Same-suit straight flush check first
      for (const su of SUITS) {
        const sf = slots.map((list) => list.find((c) => cardSuit(c) === su));
        if (sf.every(Boolean)) try5(sf);
      }
      // Pick lowest-suit combo, highest-top-suit combo, and opening-card combo
      const reqCard = s.mustCard || '3D';
      const lowPick = slots.map((l) => l[0]);
      try5(lowPick);
      const hiTopPick = slots.map((l, idx) => (idx === 4 ? l[l.length - 1] : l[0]));
      try5(hiTopPick);
      if (s.must3D) {
        const pReq = slots.map((l) => l.find((c) => c === reqCard) || l[0]);
        if (pReq.includes(reqCard)) try5(pReq);
      }
    }

    // 4b. Flushes (per suit with >= 5 cards)
    const reqCard = s.mustCard || '3D';
    for (const grp of bySuit.values()) {
      if (grp.length < 5) continue;
      const g = sortCards(grp, 'rank');
      // Lowest 5, highest 5, and required opening card + lowest 4
      try5(g.slice(0, 5));
      try5(g.slice(-5));
      if (g.length >= 6) try5([g[0], g[1], g[2], g[3], g[g.length - 1]]);
      if (s.must3D && g.includes(reqCard)) {
        const rest = g.filter((c) => c !== reqCard);
        try5([reqCard, ...rest.slice(0, 4)]);
      }
    }

    // 4c. Full Houses (trip + pair; ensure reqCard included when opening)
    const trips = [];
    const pairs = [];
    for (const [r, grp] of byRank.entries()) {
      if (grp.length >= 3) {
        trips.push({ r, cards: grp.slice(0, 3) });
        if (s.must3D && grp.includes(reqCard) && !grp.slice(0, 3).includes(reqCard)) {
          trips.push({ r, cards: [reqCard, ...grp.filter((c) => c !== reqCard).slice(0, 2)] });
        }
      }
      if (grp.length >= 2) {
        pairs.push({ r, cards: grp.slice(0, 2) });
        if (s.must3D && grp.includes(reqCard) && !grp.slice(0, 2).includes(reqCard)) {
          pairs.push({ r, cards: [reqCard, ...grp.filter((c) => c !== reqCard).slice(0, 1)] });
        }
      }
    }
    for (const tr of trips) {
      for (const pr of pairs) {
        if (pr.r === tr.r) continue;
        try5([...tr.cards, ...pr.cards]);
      }
    }

    // 4d. Four of a Kind (4 same rank + lowest kicker / opening card kicker)
    for (const [r, grp] of byRank.entries()) {
      if (grp.length === 4) {
        const others = sorted.filter((c) => rankIdx(c) !== r);
        if (others.length) {
          try5([...grp, others[0]]);
          if (s.must3D && others.includes(reqCard)) try5([...grp, reqCard]);
        }
      }
    }
  }

  // Sort weakest -> strongest
  moves.sort((a, b) => {
    if (a.size !== b.size) return a.size - b.size;
    if (a.cat !== b.cat) return a.cat - b.cat;
    return cmpArr(a.cmp, b.cmp);
  });
  return moves;
}

export function autoTimeoutMove(s, expectedSeq) {
  if (!s || s.status !== 'playing' || (s.tSeq || 0) !== expectedSeq) return false;
  const actor = activeActor(s);
  if (!actor) return false;
  if (s.table && !s.must3D) {
    return passTurn(s, actor.id);
  }
  const legal = generateLegalMoves(s, actor.hand);
  if (legal.length) {
    return playCards(s, legal[0].cards, actor.id);
  }
  return false;
}

export function removeP(s, id) {
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0) return false;
  const nm = s.players[i].name;
  s.players.splice(i, 1);
  s.pids = s.players.map((p) => p.id);
  if (s.status === 'lobby') {
    if (s.host === id && s.players.length) s.host = s.players[0].id;
    return true;
  }
  if (s.status === 'playing') {
    // Capsa Banting requires 4 players — if someone quits mid-round, end round gracefully
    s.status = 'finished';
    s.winner = s.players.length ? s.players[0].name : nm;
    s.log = `${nm} keluar dari meja · ronde Capsa Banting dihentikan.`;
    s.players.forEach((p, idx) => { p.rank = idx + 1; });
  }
  return true;
}

export function computePokerBadges(s, viewerId) {
  if (!s || s.status !== 'finished') return { badges: [], highlight: '', viewerWon: false };
  const me = s.players.find((p) => p.id === viewerId);
  const viewerWon = !!(me && me.rank === 1);
  const wPlayer = s.players.find((p) => p.rank === 1) || s.players[0];
  const st = (s.stats && wPlayer && s.stats[wPlayer.id]) || {};
  const badges = [];

  if (viewerWon) badges.push({ label: 'Juara Capsa!', icon: 'crown', tone: 'gold' });
  const penVals = Object.values(s.penalties || {});
  if (penVals.some((x) => x.mult === 3)) {
    badges.push({ label: 'Sapubersih ×3!', icon: 'flame', tone: 'fire' });
  } else if (penVals.some((x) => x.mult === 2)) {
    badges.push({ label: 'Banting ×2!', icon: 'bolt', tone: 'gold' });
  }
  if (st.royal > 0) badges.push({ label: 'Royal Flush!', icon: 'star', tone: 'purple' });
  else if (st.sf > 0) badges.push({ label: 'Straight Flush!', icon: 'star', tone: 'purple' });
  else if (st.four > 0) badges.push({ label: 'Four of a Kind!', icon: 'flame', tone: 'fire' });
  else if (st.passes === 0 && viewerWon) badges.push({ label: 'Tanpa Pass!', icon: 'shield', tone: 'green' });

  const hi = viewerWon
    ? `Kamu menang Ronde ${s.round} dan meraih +${s.roundPts || 0} poin!`
    : `${s.winner || 'Pemenang'} menghabiskan seluruh ${s.cardsPerPlayer || 13} kartu terlebih dahulu.`;
  return { badges: badges.slice(0, 3), highlight: hi, viewerWon };
}
