// Card+ Poker — Cangkulan Pure Deterministic Rule Engine & Bot AI
// 52 standard playing cards (no Jokers). 2 (lowest) -> A (highest = 14). All 4 suits equal (no trump).
// Strictly separated pure game logic: zero DOM/UI dependencies, 100% unit-testable & deadlock-free.

export const CANGKULAN_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const CANGKULAN_RANK_VALUE = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
  J: 11, Q: 12, K: 13, A: 14
};

export const SUIT_CODE_TO_NAME = { S: 'spades', H: 'hearts', C: 'clubs', D: 'diamonds' };
export const SUIT_NAME_TO_CODE = { spades: 'S', hearts: 'H', clubs: 'C', diamonds: 'D' };
export const SUIT_NAME_ID = { spades: 'Sekop', hearts: 'Hati', clubs: 'Keriting', diamonds: 'Wajik' };
export const SUIT_NAME_SYM = { spades: '♠', hearts: '♥', clubs: '♣', diamonds: '♦' };
export const SUIT_ORDER = ['spades', 'hearts', 'clubs', 'diamonds'];
const SUIT_CODES = ['S', 'H', 'C', 'D'];

export const DEFAULT_CANGKULAN_CONFIG = {
  useJokers: false,
  initialHandSize: 5, // 4 | 5 | 7 (invariant: players.length * initialHandSize <= 48)
  openingMode: 'PLAYER_CHOICE', // 'PLAYER_CHOICE' | 'DECK_FLIP'
  endMode: 'FIRST_OUT', // 'FIRST_OUT' | 'LAST_MAN_STANDING'
  emptyStockRule: 'TAKE_TABLE_CARDS', // 'TAKE_TABLE_CARDS' | 'PASS' | 'DISCARD_ANY_NO_WIN'
  maxDrawPerTurn: null, // null (unlimited) | positive integer (e.g. 3 or 5)
  dir: 1 // 1 = clockwise, -1 = counter-clockwise
};

export function normalizeCangkulanConfig(raw = {}, playerCount = 4) {
  const r = raw && typeof raw === 'object' ? raw : {};
  let handSize = Number(r.initialHandSize);
  if (![4, 5, 7].includes(handSize)) handSize = 5;
  const nP = Math.max(2, Math.min(6, Number(playerCount) || 4));
  // Mandatory stock-preservation invariant: players.length * initialHandSize <= 48
  while (nP * handSize > 48 && handSize > 1) handSize--;

  const openingMode = r.openingMode === 'DECK_FLIP' ? 'DECK_FLIP' : 'PLAYER_CHOICE';
  const endMode = r.endMode === 'LAST_MAN_STANDING' ? 'LAST_MAN_STANDING' : 'FIRST_OUT';
  const emptyStockRule = (r.emptyStockRule === 'PASS' || r.emptyStockRule === 'DISCARD_ANY_NO_WIN')
    ? r.emptyStockRule
    : 'TAKE_TABLE_CARDS';
  let maxDrawPerTurn = null;
  if (r.maxDrawPerTurn != null && r.maxDrawPerTurn !== '' && Number(r.maxDrawPerTurn) > 0) {
    maxDrawPerTurn = Math.max(1, Math.min(20, Math.floor(Number(r.maxDrawPerTurn))));
  }
  const dir = r.dir === -1 ? -1 : 1;
  return {
    useJokers: false,
    initialHandSize: handSize,
    openingMode,
    endMode,
    emptyStockRule,
    maxDrawPerTurn,
    dir
  };
}

// ===== Card Helpers (Compatible with '2D'..'AS' strings or { id, rank, suit, rankValue } objects) =====
export function cardIdOf(card) {
  if (!card) return '';
  return typeof card === 'string' ? card : String(card.id || '');
}
export function cardRankOf(card) {
  const id = cardIdOf(card);
  return id ? id.slice(0, -1) : '';
}
export function cardSuitCodeOf(card) {
  const id = cardIdOf(card);
  return id ? id.slice(-1) : '';
}
export function cardSuitOf(card) {
  if (card && typeof card === 'object' && card.suit) return card.suit;
  return SUIT_CODE_TO_NAME[cardSuitCodeOf(card)] || null;
}
export function cardRankValueOf(card) {
  if (card && typeof card === 'object' && typeof card.rankValue === 'number') return card.rankValue;
  return CANGKULAN_RANK_VALUE[cardRankOf(card)] || 0;
}
export function toCardObj(card) {
  const id = cardIdOf(card);
  return {
    id,
    rank: cardRankOf(id),
    suit: cardSuitOf(id),
    rankValue: cardRankValueOf(id)
  };
}
export function cangkulanCardLabel(card) {
  const r = cardRankOf(card);
  const su = cardSuitOf(card);
  return `${r}${SUIT_NAME_SYM[su] || ''}`;
}
export function cangkulanSuitLabel(suit) {
  if (!suit) return 'Bebas';
  return `${SUIT_NAME_SYM[suit] || ''} ${SUIT_NAME_ID[suit] || suit}`;
}
export function sortCangkulanHand(hand, mode = 'suit') {
  const arr = [...(hand || [])];
  if (mode === 'rank') {
    arr.sort((a, b) => (cardRankValueOf(a) - cardRankValueOf(b)) || (SUIT_ORDER.indexOf(cardSuitOf(a)) - SUIT_ORDER.indexOf(cardSuitOf(b))));
  } else {
    arr.sort((a, b) => (SUIT_ORDER.indexOf(cardSuitOf(a)) - SUIT_ORDER.indexOf(cardSuitOf(b))) || (cardRankValueOf(a) - cardRankValueOf(b)));
  }
  return arr;
}

// ===== Deterministic Seeded PRNG & Fisher-Yates Shuffle =====
function mkRng(seed) {
  let x = (Number(seed) >>> 0) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1000000) / 1000000;
  };
}

export function fisherYatesShuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

export function mkCangkulanDeck(rng = Math.random) {
  const deck = [];
  for (const sc of SUIT_CODES) {
    for (const r of CANGKULAN_RANKS) {
      deck.push(`${r}${sc}`);
    }
  }
  return fisherYatesShuffle(deck, rng);
}

// ===== State Query & Invariant Helpers =====
export function isPlayerActive(p) {
  return Boolean(p && !p.w && p.status === 'ACTIVE');
}

export function getActivePlayers(s) {
  return (s && Array.isArray(s.players)) ? s.players.filter(isPlayerActive) : [];
}

export function getPlayerById(s, playerId) {
  if (!s || !Array.isArray(s.players)) return null;
  return s.players.find((p) => p.id === playerId) || null;
}

export function countAllUniqueCards(s) {
  const set = new Set();
  let total = 0;
  const add = (c) => {
    const id = cardIdOf(c);
    total++;
    set.add(id);
  };
  (s.stockPile || []).forEach(add);
  (s.discardPile || []).forEach(add);
  (s.tableTrick || []).forEach((e) => add(e.card));
  (s.players || []).forEach((p) => (p.hand || []).forEach(add));
  return { total, unique: set.size };
}

export function touchTurn(s) {
  if (s && s.status === 'playing') {
    s.tSeq = (s.tSeq || 0) + 1;
    s.tAt = Date.now();
  }
}

function syncTurnIndex(s) {
  if (!s || !Array.isArray(s.players) || !s.currentTurnPlayerId) return;
  const idx = s.players.findIndex((p) => p.id === s.currentTurnPlayerId);
  if (idx >= 0) s.turn = idx;
}

export function nextActivePlayerId(s, fromId) {
  const order = Array.isArray(s.turnOrder) && s.turnOrder.length
    ? s.turnOrder
    : (s.players || []).map((p) => p.id);
  const n = order.length;
  if (!n) return null;
  const dir = (s.config && s.config.dir === -1) || s.dir === -1 ? -1 : 1;
  const startIdx = Math.max(0, order.indexOf(fromId));
  for (let step = 1; step <= n; step++) {
    const candId = order[((startIdx + dir * step) % n + n) % n];
    const p = getPlayerById(s, candId);
    if (isPlayerActive(p)) return candId;
  }
  return null;
}

export function activeActor(s) {
  if (!s || s.status !== 'playing') return null;
  if (s.currentTurnPlayerId) {
    const p = getPlayerById(s, s.currentTurnPlayerId);
    if (p) return p;
  }
  return s.players && s.players[s.turn] ? s.players[s.turn] : null;
}

function handRankSum(hand) {
  return (hand || []).reduce((sum, c) => sum + cardRankValueOf(c), 0);
}

// ===== Room Creation & Dealing (DEALING -> LEADING or FOLLOWING) =====
export function createCangkulanRoom({
  hostId,
  hostName,
  hostColor,
  cangkulanConfig = DEFAULT_CANGKULAN_CONFIG,
  locked = false,
  pwHash = '',
  inv = '',
  solo = false,
  diff = 'normal'
}) {
  const cfg = normalizeCangkulanConfig(cangkulanConfig, 4);
  return {
    game: 'poker',
    mode: 'cangkulan',
    solo: !!solo,
    diff: diff || 'normal',
    host: hostId,
    status: 'lobby',
    phase: 'WAITING',
    config: cfg,
    cangkulanConfig: cfg,
    pokerRules: { dir: cfg.dir, dealMode: 'std13', peekReserve: true, showHint: false },
    players: [{ id: hostId, name: hostName, hand: [], c: hostColor || '#2f6fdb', bot: false, isBot: false, status: 'ACTIVE', finishOrder: null, rank: 0, w: 0, l: 0 }],
    pids: [hostId],
    turnOrder: [hostId],
    stockPile: [],
    discardPile: [],
    tableTrick: [],
    activeSuit: null,
    trickLeaderId: null,
    currentTurnPlayerId: null,
    actedPlayerIdsInTrick: [],
    drawsThisTurn: 0,
    lastDrawnCard: null,
    stagnantTakeStreak: 0,
    turn: 0,
    dir: cfg.dir,
    scores: {},
    round: 1,
    roundPts: 0,
    prevWinnerId: null,
    matchId: '',
    lastAction: null,
    lastTrickSummary: null,
    botMemory: {},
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

export function dealCangkulan(s, keepScores = false, seed = null, actorId = null) {
  if (actorId && s.host !== actorId) throw 'Hanya host yang bisa memulai';
  const n = (s.players || []).length;
  if (n < 2 || n > 6) throw 'Mode Cangkulan memerlukan 2 hingga 6 pemain';

  const rng = seed != null ? mkRng(seed) : Math.random;
  const cfg = normalizeCangkulanConfig(s.config || s.cangkulanConfig, n);
  if (n * cfg.initialHandSize > 48) {
    throw `Kombinasi ${n} pemain × ${cfg.initialHandSize} kartu melebihi batas 48 kartu agar stok cangkulan tersisa`;
  }

  s.game = 'poker';
  s.mode = 'cangkulan';
  s.config = cfg;
  s.cangkulanConfig = cfg;
  s.dir = cfg.dir;
  s.phase = 'DEALING';

  const isNew = !keepScores || !s.scores;
  if (isNew) {
    s.scores = {};
    s.round = 1;
    s.prevWinnerId = null;
  } else {
    s.round = (s.round || 1) + 1;
  }

  s.matchId = Math.floor(rng() * 1e9).toString(36).padStart(6, '0').slice(0, 7);
  s.turnOrder = s.players.map((p) => p.id);

  // 1. Create & Fisher-Yates shuffle 52-card standard deck
  const deck = mkCangkulanDeck(rng);

  // 2. Deal initialHandSize cards to each player
  let cursor = 0;
  s.players.forEach((p) => {
    if (s.scores[p.id] == null) s.scores[p.id] = 0;
    p.hand = sortCangkulanHand(deck.slice(cursor, cursor + cfg.initialHandSize), 'suit');
    cursor += cfg.initialHandSize;
    p.status = 'ACTIVE';
    p.isBot = !!p.bot;
    p.finishOrder = null;
    p.rank = 0;
    p.w = 0;
    p.l = 0;
    p.g = s.matchId;
    p.n = n;
  });

  // 3. Remaining cards go to closed stockPile
  s.stockPile = deck.slice(cursor);
  s.discardPile = [];
  s.tableTrick = [];
  s.activeSuit = null;
  s.actedPlayerIdsInTrick = [];
  s.drawsThisTurn = 0;
  s.lastDrawnCard = null;
  s.stagnantTakeStreak = 0;
  s.winner = null;
  s.roundPts = 0;
  s.lastTrickSummary = null;
  s.lastAction = null;
  s.lastMove = null;
  s.lastFx = null;
  s.botMemory = {};
  s.stats = {};
  s.players.forEach((p) => {
    s.stats[p.id] = { tricksWon: 0, draws: 0, tableTakes: 0 };
    s.botMemory[p.id] = { missingSuits: [] };
  });

  // Choose opening player: previous round winner if present, otherwise random draw
  let openerId = (s.prevWinnerId && s.players.some((p) => p.id === s.prevWinnerId))
    ? s.prevWinnerId
    : s.players[Math.floor(rng() * n)].id;
  const opener = getPlayerById(s, openerId) || s.players[0];
  openerId = opener.id;

  s.status = 'playing';
  s.trickLeaderId = openerId;
  s.currentTurnPlayerId = openerId;
  syncTurnIndex(s);

  if (cfg.openingMode === 'DECK_FLIP' && s.stockPile.length > 0) {
    const flipped = s.stockPile.shift();
    const fSuit = cardSuitOf(flipped);
    s.tableTrick = [{
      playerId: null,
      playerName: 'Dek',
      card: flipped,
      suit: fSuit,
      rankValue: cardRankValueOf(flipped),
      eligibleToWin: false,
      order: 0
    }];
    s.activeSuit = fSuit;
    s.phase = 'FOLLOWING';
    s.log = `Ronde ${s.round} Cangkulan (${n} pemain · ${cfg.initialHandSize} kartu)! Kartu pembuka dari dek: ${cangkulanCardLabel(flipped)} (${cangkulanSuitLabel(fSuit)}). Giliran ${opener.name}!`;
  } else {
    s.phase = 'LEADING';
    s.log = `Ronde ${s.round} Cangkulan (${n} pemain · ${cfg.initialHandSize} kartu)! ${opener.name} membuka trik pertama (bebas pilih simbol).`;
  }

  touchTurn(s);
  return true;
}

// ===== Centralized Anti-Cheat & State-Machine Action Validator =====
export function hasSuitInHand(hand, suit) {
  if (!suit || !Array.isArray(hand)) return false;
  return hand.some((c) => cardSuitOf(c) === suit);
}

export function isDrawLimitReached(s) {
  const maxD = s && s.config ? s.config.maxDrawPerTurn : null;
  return maxD != null && (s.drawsThisTurn || 0) >= maxD;
}

export function validateAction(s, playerId, action) {
  if (!s || s.status !== 'playing') {
    return { ok: false, reason: 'Permainan tidak sedang berlangsung.' };
  }
  if (s.phase !== 'LEADING' && s.phase !== 'FOLLOWING') {
    return { ok: false, reason: `Aksi ditolak pada fase ${s.phase}.` };
  }
  if (!action || typeof action !== 'object' || !action.type) {
    return { ok: false, reason: 'Aksi tidak valid.' };
  }
  if (playerId !== s.currentTurnPlayerId) {
    return { ok: false, reason: 'Bukan giliranmu.' };
  }
  const p = getPlayerById(s, playerId);
  if (!p || !isPlayerActive(p)) {
    return { ok: false, reason: 'Pemain tidak aktif.' };
  }

  const type = action.type;
  const card = action.card ? cardIdOf(action.card) : '';

  // Phase LEADING: leader MUST play any 1 card from hand
  if (s.phase === 'LEADING') {
    if (playerId !== s.trickLeaderId) {
      return { ok: false, reason: 'Hanya pembuka trik yang boleh menurunkan kartu pertama.' };
    }
    if (type !== 'PLAY_CARD') {
      return { ok: false, reason: 'Pembuka trik harus menurunkan 1 kartu bebas dari tangan.' };
    }
    if (!card || !p.hand.includes(card)) {
      return { ok: false, reason: 'Kartu tidak ditemukan di tanganmu.' };
    }
    return { ok: true, mode: 'LEAD_PLAY', card };
  }

  // Phase FOLLOWING: must follow activeSuit if player holds one; otherwise draw or resolve empty stock!
  const hasMatch = hasSuitInHand(p.hand, s.activeSuit);
  if (hasMatch) {
    if (type === 'DRAW_FROM_STOCK') {
      return { ok: false, reason: `Tidak boleh mencangkul — kamu masih punya kartu ${cangkulanSuitLabel(s.activeSuit)}!` };
    }
    if (type === 'HANDLE_EMPTY_STOCK') {
      return { ok: false, reason: `Kamu masih punya kartu ${cangkulanSuitLabel(s.activeSuit)} yang wajib dimainkan!` };
    }
    if (type !== 'PLAY_CARD') {
      return { ok: false, reason: 'Aksi tidak sah saat memiliki simbol yang cocok.' };
    }
    if (!card || !p.hand.includes(card)) {
      return { ok: false, reason: 'Kartu tidak ditemukan di tanganmu.' };
    }
    if (cardSuitOf(card) !== s.activeSuit) {
      return { ok: false, reason: `Wajib mengikuti simbol ${cangkulanSuitLabel(s.activeSuit)}!` };
    }
    return { ok: true, mode: 'FOLLOW_PLAY', card };
  }

  // Player does NOT have activeSuit!
  const stockEmpty = !s.stockPile || s.stockPile.length === 0;
  const limitHit = isDrawLimitReached(s);

  if (!stockEmpty && !limitHit) {
    if (type !== 'DRAW_FROM_STOCK') {
      return { ok: false, reason: `Tidak punya simbol ${cangkulanSuitLabel(s.activeSuit)} — wajib mencangkul dari tumpukan!` };
    }
    return { ok: true, mode: 'DRAW' };
  }

  // Stock is empty OR maxDrawPerTurn reached!
  const rule = limitHit ? 'PASS' : ((s.config && s.config.emptyStockRule) || 'TAKE_TABLE_CARDS');

  if (rule === 'DISCARD_ANY_NO_WIN') {
    if (type === 'PLAY_CARD' || type === 'HANDLE_EMPTY_STOCK') {
      if (!card || !p.hand.includes(card)) {
        return { ok: false, reason: 'Pilih 1 kartu bebas di tanganmu untuk dibuang (tidak bisa menang trik).' };
      }
      return { ok: true, mode: 'EMPTY_DISCARD', card };
    }
    return { ok: false, reason: 'Stok habis: pilih 1 kartu bebas di tanganmu untuk dibuang.' };
  }

  if (type === 'HANDLE_EMPTY_STOCK') {
    return { ok: true, mode: rule === 'PASS' ? 'EMPTY_PASS' : 'EMPTY_TAKE' };
  }

  return {
    ok: false,
    reason: rule === 'PASS'
      ? 'Batas cangkul/stok habis — tekan Lewati (Pass).'
      : 'Stok cangkulan habis — wajib mengambil semua kartu meja!'
  };
}

// ===== Internal Helpers: Trick Winner, Round Over & Bot Memory =====
function recordMissingSuit(s, playerId, suit) {
  if (!suit || !playerId) return;
  if (!s.botMemory) s.botMemory = {};
  if (!s.botMemory[playerId]) s.botMemory[playerId] = { missingSuits: [] };
  if (!s.botMemory[playerId].missingSuits.includes(suit)) {
    s.botMemory[playerId].missingSuits.push(suit);
  }
}

function clearMissingSuit(s, playerId, suit) {
  if (!suit || !playerId || !s.botMemory || !s.botMemory[playerId]) return;
  s.botMemory[playerId].missingSuits = s.botMemory[playerId].missingSuits.filter((x) => x !== suit);
}

function findTrickWinnerEntry(s) {
  const eligible = (s.tableTrick || []).filter(
    (e) => e.eligibleToWin && e.suit === s.activeSuit && e.playerId
  );
  if (!eligible.length) return null;
  let best = eligible[0];
  for (let i = 1; i < eligible.length; i++) {
    if (eligible[i].rankValue > best.rankValue) best = eligible[i];
  }
  return best;
}

function determineNextLeaderFromTrick(s) {
  const eligible = (s.tableTrick || [])
    .filter((e) => e.eligibleToWin && e.suit === s.activeSuit && e.playerId)
    .sort((a, b) => b.rankValue - a.rankValue);

  // 1. Highest eligible card whose owner is still ACTIVE
  for (const e of eligible) {
    const p = getPlayerById(s, e.playerId);
    if (isPlayerActive(p)) return p.id;
  }
  // 2. Nearest ACTIVE player clockwise from the trick winner (or trickLeaderId)
  const anchorId = (eligible[0] && eligible[0].playerId) || s.trickLeaderId || s.currentTurnPlayerId;
  return nextActivePlayerId(s, anchorId);
}

function nextFinishOrder(s) {
  return Math.max(0, ...(s.players || []).map((p) => p.finishOrder || p.rank || 0)) + 1;
}

function finalizeCangkulanRound(s, winnerId) {
  // Move any remaining tableTrick cards cleanly into discardPile ONLY? No! Keep tableTrick cards intact so 52-card invariant holds & UI can see final card on table!
  const remaining = getActivePlayers(s).sort((a, b) => {
    if (a.hand.length !== b.hand.length) return a.hand.length - b.hand.length;
    return handRankSum(a.hand) - handRankSum(b.hand);
  });

  if (s.config.endMode === 'LAST_MAN_STANDING') {
    remaining.forEach((p) => {
      const ord = nextFinishOrder(s);
      p.finishOrder = ord;
      p.rank = ord;
      p.l = 1;
    });
  } else {
    // FIRST_OUT: winner is already rank 1; sort everyone else by fewest cards, then lowest total rank value
    remaining.forEach((p) => {
      const ord = nextFinishOrder(s);
      p.finishOrder = ord;
      p.rank = ord;
      p.l = 1;
    });
  }

  const ranked = s.players.filter((p) => !p.w && p.rank > 0).sort((a, b) => a.rank - b.rank);
  const champ = getPlayerById(s, winnerId) || ranked[0] || s.players[0];
  if (champ) {
    champ.rank = 1;
    champ.finishOrder = 1;
    champ.l = 0;
  }

  // Round scoring: sum of remaining cards across losers (1 pt per card) awarded to Juara #1
  let totalPts = 0;
  s.penalties = {};
  s.players.forEach((p) => {
    if (champ && p.id === champ.id) return;
    const rem = p.hand.length;
    if (rem > 0) {
      totalPts += rem;
      s.penalties[p.id] = { rem, mult: 1, pts: rem };
      s.scores[p.id] = (s.scores[p.id] || 0) - rem;
      p.l = 1;
    } else {
      s.penalties[p.id] = { rem: 0, mult: 0, pts: 0, safe: true };
      p.l = 0;
    }
  });
  if (champ) {
    s.penalties[champ.id] = { rem: 0, mult: 0, pts: 0, gain: totalPts };
    s.scores[champ.id] = (s.scores[champ.id] || 0) + totalPts;
  }

  s.phase = 'ROUND_OVER';
  s.status = 'finished';
  s.winner = champ ? champ.name : '';
  s.prevWinnerId = champ ? champ.id : null;
  s.roundPts = totalPts;
  s.currentTurnPlayerId = null;
  s.log = `${s.winner} JUARA #1 Cangkulan Ronde ${s.round}! (+${totalPts} poin)`;
  s.lastFx = { type: 'win', label: 'JUARA CANGKULAN!', by: champ ? champ.id : '', seq: (s.tSeq || 0) + 1 };
  touchTurn(s);
}

function allActiveActedInTrick(s) {
  const acted = new Set(s.actedPlayerIdsInTrick || []);
  const actives = getActivePlayers(s);
  return actives.length > 0 && actives.every((p) => acted.has(p.id));
}

function resolveTrick(s) {
  s.phase = 'TRICK_RESOLVING';
  const winEntry = findTrickWinnerEntry(s);
  const nextLeaderId = determineNextLeaderFromTrick(s);
  const winPlayer = winEntry ? getPlayerById(s, winEntry.playerId) : getPlayerById(s, nextLeaderId);
  const nextLeader = getPlayerById(s, nextLeaderId);
  const seq = (s.tSeq || 0) + 1;

  if (winPlayer && s.stats && s.stats[winPlayer.id]) {
    s.stats[winPlayer.id].tricksWon++;
  }

  const clearedCards = (s.tableTrick || []).map((e) => e.card);
  s.lastTrickSummary = {
    winnerId: winPlayer ? winPlayer.id : nextLeaderId,
    winnerName: winPlayer ? winPlayer.name : (nextLeader ? nextLeader.name : ''),
    winningCard: winEntry ? winEntry.card : (clearedCards[0] || ''),
    cards: clearedCards,
    seq
  };

  // Move all trick cards to discardPile (strictly preserves 52-card invariant!)
  s.discardPile = [...(s.discardPile || []), ...clearedCards];
  s.tableTrick = [];
  s.activeSuit = null;
  s.actedPlayerIdsInTrick = [];
  s.drawsThisTurn = 0;
  s.lastDrawnCard = null;
  s.stagnantTakeStreak = 0;
  s.trickLeaderId = nextLeaderId;
  s.currentTurnPlayerId = nextLeaderId;
  syncTurnIndex(s);
  s.phase = 'LEADING';

  const inheritNote = (winPlayer && nextLeader && winPlayer.id !== nextLeader.id)
    ? ` · hak buka diwariskan ke ${nextLeader.name}`
    : '';
  s.log = `${winPlayer ? winPlayer.name : 'Pemain'} menang trik${winEntry ? ` (${cangkulanCardLabel(winEntry.card)})` : ''}!${inheritNote} Giliran ${nextLeader ? nextLeader.name : ''} membuka simbol baru.`;

  return {
    trickResolved: true,
    trickWinnerId: winPlayer ? winPlayer.id : nextLeaderId,
    trickWinnerName: winPlayer ? winPlayer.name : '',
    nextLeaderId
  };
}

// ===== State Transition Executor (Atomic & Deterministic) =====
export function applyCangkulanAction(s, playerId, action) {
  const check = validateAction(s, playerId, action);
  if (!check.ok) throw check.reason;

  const p = getPlayerById(s, playerId);
  const seq = (s.tSeq || 0) + 1;

  // --- 1. DRAW_FROM_STOCK (Atomic 1-card draw) ---
  if (check.mode === 'DRAW') {
    const drawn = s.stockPile.shift();
    p.hand.push(drawn);
    s.drawsThisTurn = (s.drawsThisTurn || 0) + 1;
    s.lastDrawnCard = drawn;
    if (s.stats && s.stats[p.id]) s.stats[p.id].draws++;
    recordMissingSuit(s, p.id, s.activeSuit);

    const matched = cardSuitOf(drawn) === s.activeSuit;
    if (matched) clearMissingSuit(s, p.id, s.activeSuit);

    // Check if maxDrawPerTurn reached WITHOUT matching -> automatic PASS per Section 3!
    const hitLimitWithoutMatch = !matched && isDrawLimitReached(s);
    if (hitLimitWithoutMatch) {
      if (!s.actedPlayerIdsInTrick.includes(p.id)) s.actedPlayerIdsInTrick.push(p.id);
      s.drawsThisTurn = 0;
      s.lastDrawnCard = null;

      let trickRes = null;
      if (allActiveActedInTrick(s)) {
        trickRes = resolveTrick(s);
      } else {
        s.currentTurnPlayerId = nextActivePlayerId(s, p.id);
        syncTurnIndex(s);
      }
      s.lastAction = {
        type: 'DRAW_LIMIT_PASS',
        playerId: p.id,
        playerName: p.name,
        card: drawn,
        trickResolved: Boolean(trickRes),
        trickWinnerId: trickRes ? trickRes.trickWinnerId : null,
        trickWinnerName: trickRes ? trickRes.trickWinnerName : '',
        seq
      };
      s.lastMove = { type: 'cangkul_pass', by: p.id, byName: p.name, card: drawn, trickResolved: Boolean(trickRes), seq };
      s.lastFx = { type: 'pass', label: 'BATAS CANGKUL · PASS', by: p.id, seq };
      if (!trickRes) {
        s.log = `${p.name} mencapai batas cangkul (${s.config.maxDrawPerTurn}×) dan melewati giliran.`;
      }
      touchTurn(s);
      return s.lastAction;
    }

    s.lastAction = {
      type: 'DRAW_FROM_STOCK',
      playerId: p.id,
      playerName: p.name,
      card: drawn,
      matched,
      drawsThisTurn: s.drawsThisTurn,
      stockRemaining: s.stockPile.length,
      seq
    };
    s.lastMove = { type: 'cangkul_draw', by: p.id, byName: p.name, matched, drawsThisTurn: s.drawsThisTurn, seq };
    s.lastFx = null;
    s.log = matched
      ? `${p.name} mencangkul dan langsung mendapat kartu ${cangkulanSuitLabel(s.activeSuit)}!`
      : `${p.name} mencangkul 1 kartu (sisa stok: ${s.stockPile.length}).`;
    touchTurn(s);
    return s.lastAction;
  }

  // --- 2. EMPTY STOCK: TAKE_TABLE_CARDS ---
  if (check.mode === 'EMPTY_TAKE') {
    recordMissingSuit(s, p.id, s.activeSuit);
    // Compute next trick leader BEFORE clearing tableTrick!
    const nextLeaderId = determineNextLeaderFromTrick(s) || p.id;
    const takenCards = (s.tableTrick || []).map((e) => e.card);
    takenCards.forEach((c) => p.hand.push(c));
    if (s.stats && s.stats[p.id]) s.stats[p.id].tableTakes++;
    clearMissingSuit(s, p.id, s.activeSuit);

    s.tableTrick = [];
    s.activeSuit = null;
    s.actedPlayerIdsInTrick = [];
    s.drawsThisTurn = 0;
    s.lastDrawnCard = null;
    s.stagnantTakeStreak = (s.stagnantTakeStreak || 0) + 1;
    s.trickLeaderId = nextLeaderId;
    s.currentTurnPlayerId = nextLeaderId;
    syncTurnIndex(s);
    s.phase = 'LEADING';

    const nextLeader = getPlayerById(s, nextLeaderId);
    s.lastAction = {
      type: 'TAKE_TABLE_CARDS',
      playerId: p.id,
      playerName: p.name,
      takenCount: takenCards.length,
      takenCards,
      nextLeaderId,
      seq
    };
    s.lastMove = { type: 'cangkul_take', by: p.id, byName: p.name, takenCount: takenCards.length, takenCards, seq };
    s.lastFx = { type: 'take', label: `AMBIL ${takenCards.length} KARTU MEJA!`, by: p.id, seq };
    s.log = `Stok habis! ${p.name} mengambil ${takenCards.length} kartu meja. Giliran ${nextLeader ? nextLeader.name : ''} membuka trik baru.`;
    touchTurn(s);
    return s.lastAction;
  }

  // --- 3. EMPTY STOCK: PASS ---
  if (check.mode === 'EMPTY_PASS') {
    recordMissingSuit(s, p.id, s.activeSuit);
    if (!s.actedPlayerIdsInTrick.includes(p.id)) s.actedPlayerIdsInTrick.push(p.id);
    s.drawsThisTurn = 0;
    s.lastDrawnCard = null;

    let trickRes = null;
    if (allActiveActedInTrick(s)) {
      trickRes = resolveTrick(s);
    } else {
      s.currentTurnPlayerId = nextActivePlayerId(s, p.id);
      syncTurnIndex(s);
    }
    s.lastAction = {
      type: 'PASS',
      playerId: p.id,
      playerName: p.name,
      trickResolved: Boolean(trickRes),
      trickWinnerId: trickRes ? trickRes.trickWinnerId : null,
      trickWinnerName: trickRes ? trickRes.trickWinnerName : '',
      seq
    };
    s.lastMove = { type: 'cangkul_pass', by: p.id, byName: p.name, trickResolved: Boolean(trickRes), seq };
    s.lastFx = { type: 'pass', label: 'PASS', by: p.id, seq };
    if (!trickRes) s.log = `${p.name} melewati giliran (Pass).`;
    touchTurn(s);
    return s.lastAction;
  }

  // --- 4. PLAY_CARD (LEAD_PLAY | FOLLOW_PLAY | EMPTY_DISCARD) ---
  const card = check.card;
  const idx = p.hand.indexOf(card);
  p.hand.splice(idx, 1);

  const suit = cardSuitOf(card);
  const rankValue = cardRankValueOf(card);
  const isLead = check.mode === 'LEAD_PLAY';
  const eligibleToWin = check.mode !== 'EMPTY_DISCARD';

  if (isLead) {
    s.activeSuit = suit;
  } else if (check.mode === 'EMPTY_DISCARD') {
    recordMissingSuit(s, p.id, s.activeSuit);
  }

  s.tableTrick.push({
    playerId: p.id,
    playerName: p.name,
    card,
    suit,
    rankValue,
    eligibleToWin,
    order: s.tableTrick.length
  });
  if (!s.actedPlayerIdsInTrick.includes(p.id)) s.actedPlayerIdsInTrick.push(p.id);
  s.drawsThisTurn = 0;
  s.lastDrawnCard = null;

  // Check if player just emptied their hand!
  let finishedOrder = 0;
  if (p.hand.length === 0) {
    p.status = 'FINISHED';
    finishedOrder = nextFinishOrder(s);
    p.finishOrder = finishedOrder;
    p.rank = finishedOrder;
    p.l = 0;

    if (s.config.endMode === 'FIRST_OUT') {
      s.lastAction = {
        type: 'PLAY_CARD',
        playerId: p.id,
        playerName: p.name,
        card,
        suit,
        rankValue,
        eligibleToWin,
        finishedOrder,
        roundOver: true,
        seq
      };
      s.lastMove = {
        type: 'play',
        by: p.id,
        byName: p.name,
        cards: [card],
        comboType: 'single',
        cat: 0,
        label: cangkulanCardLabel(card),
        isWin: true,
        finishedRank: finishedOrder,
        trickResolved: false,
        seq
      };
      finalizeCangkulanRound(s, p.id);
      return s.lastAction;
    }

    // LAST_MAN_STANDING: if <= 1 active player remains -> ROUND_OVER immediately!
    const remActive = getActivePlayers(s);
    if (remActive.length <= 1) {
      s.lastAction = {
        type: 'PLAY_CARD',
        playerId: p.id,
        playerName: p.name,
        card,
        suit,
        rankValue,
        eligibleToWin,
        finishedOrder,
        roundOver: true,
        seq
      };
      s.lastMove = {
        type: 'play',
        by: p.id,
        byName: p.name,
        cards: [card],
        comboType: 'single',
        cat: 0,
        label: cangkulanCardLabel(card),
        isWin: true,
        finishedRank: finishedOrder,
        trickResolved: false,
        seq
      };
      const firstWinner = s.players.find((x) => x.rank === 1) || p;
      finalizeCangkulanRound(s, firstWinner.id);
      return s.lastAction;
    }
  }

  // Round still active -> check whether trick is complete or advance to next ACTIVE player!
  let trickRes = null;
  if (allActiveActedInTrick(s)) {
    trickRes = resolveTrick(s);
  } else {
    s.phase = 'FOLLOWING';
    s.currentTurnPlayerId = nextActivePlayerId(s, p.id);
    syncTurnIndex(s);
  }

  s.lastAction = {
    type: check.mode === 'EMPTY_DISCARD' ? 'DISCARD_NO_WIN' : 'PLAY_CARD',
    playerId: p.id,
    playerName: p.name,
    card,
    suit,
    rankValue,
    eligibleToWin,
    finishedOrder,
    trickResolved: Boolean(trickRes),
    trickWinnerId: trickRes ? trickRes.trickWinnerId : null,
    trickWinnerName: trickRes ? trickRes.trickWinnerName : '',
    seq
  };
  s.lastMove = {
    type: 'play',
    by: p.id,
    byName: p.name,
    cards: [card],
    comboType: 'single',
    cat: 0,
    label: cangkulanCardLabel(card),
    isWin: false,
    finishedRank: finishedOrder,
    trickResolved: Boolean(trickRes),
    trickWinnerName: trickRes ? trickRes.trickWinnerName : '',
    seq
  };

  if (finishedOrder > 0) {
    s.lastFx = { type: 'rank', label: finishedOrder === 1 ? 'JUARA #1!' : `SELESAI #${finishedOrder}!`, by: p.id, seq };
    if (!trickRes) s.log = `${p.name} HABIS KARTU dan selesai di Peringkat #${finishedOrder}! Permainan berlanjut.`;
  } else if (!trickRes) {
    s.lastFx = null;
    s.log = isLead
      ? `${p.name} membuka simbol ${cangkulanSuitLabel(suit)} dengan ${cangkulanCardLabel(card)}.`
      : check.mode === 'EMPTY_DISCARD'
        ? `${p.name} membuang ${cangkulanCardLabel(card)} (stok habis, tidak bisa menang trik).`
        : `${p.name} menurunkan ${cangkulanCardLabel(card)}.`;
  } else {
    s.lastFx = { type: 'clear', label: `${trickRes.trickWinnerName.toUpperCase()} MENANG TRIK!`, by: trickRes.trickWinnerId, seq };
  }

  touchTurn(s);
  return s.lastAction;
}

// ===== Timeout & Mid-Match Player Removal =====
export function autoTimeoutCangkulan(s, expectedSeq) {
  if (!s || s.status !== 'playing' || (s.tSeq || 0) !== expectedSeq) return false;
  const actor = activeActor(s);
  if (!actor || !isPlayerActive(actor)) return false;
  const action = chooseCangkulanBotAction(s, actor);
  if (!action) return false;
  applyCangkulanAction(s, actor.id, action);
  return true;
}

export function removeCangkulanPlayer(s, id) {
  const i = (s.players || []).findIndex((p) => p.id === id);
  if (i < 0) return false;
  const leaving = s.players[i];
  const nm = leaving.name;
  // Move leaving player's cards into discardPile to preserve total deck integrity
  if (leaving.hand && leaving.hand.length) {
    s.discardPile = [...(s.discardPile || []), ...leaving.hand];
    leaving.hand = [];
  }
  s.players.splice(i, 1);
  s.pids = s.players.map((p) => p.id);
  s.turnOrder = s.players.map((p) => p.id);
  s.actedPlayerIdsInTrick = (s.actedPlayerIdsInTrick || []).filter((x) => x !== id);

  if (s.status === 'lobby') {
    if (s.host === id && s.players.length) s.host = s.players[0].id;
    return true;
  }

  if (s.status === 'playing') {
    if (s.host === id && s.players.length) s.host = s.players[0].id;
    const rem = getActivePlayers(s);
    if (rem.length <= 1) {
      const winner = s.players.find((x) => x.rank === 1) || rem[0] || s.players[0];
      finalizeCangkulanRound(s, winner ? winner.id : null);
      s.log = `${nm} keluar dari meja · ronde Cangkulan selesai.`;
    } else {
      if (allActiveActedInTrick(s)) {
        resolveTrick(s);
      } else if (s.currentTurnPlayerId === id || !isPlayerActive(getPlayerById(s, s.currentTurnPlayerId))) {
        s.currentTurnPlayerId = rem[0].id;
        if (s.trickLeaderId === id) s.trickLeaderId = rem[0].id;
        syncTurnIndex(s);
      }
      s.log = `${nm} keluar dari meja · permainan Cangkulan berlanjut.`;
      touchTurn(s);
    }
  }
  return true;
}

// ===== Smart Bot AI Heuristics (Section 7) =====
export function chooseCangkulanBotAction(s, p) {
  if (!s || !p || !isPlayerActive(p) || !p.hand.length) return null;
  const diff = s.diff || 'normal';

  // --- LEADING ---
  if (s.phase === 'LEADING') {
    const bySuit = new Map();
    p.hand.forEach((c) => {
      const su = cardSuitOf(c);
      if (!bySuit.has(su)) bySuit.set(su, []);
      bySuit.get(su).push(c);
    });
    bySuit.forEach((arr) => arr.sort((a, b) => cardRankValueOf(a) - cardRankValueOf(b)));

    if (diff === 'easy') {
      const card = p.hand[Math.floor(Math.random() * p.hand.length)];
      return { type: 'PLAY_CARD', card };
    }

    // Endgame (2-3 cards left): clear risky short/weak suit first unless holding guaranteed Ace/King control!
    if (p.hand.length <= 3) {
      const sortedAll = [...p.hand].sort((a, b) => cardRankValueOf(b) - cardRankValueOf(a));
      // If we have an Ace (14), lead it to guarantee control on the penultimate card!
      if (cardRankValueOf(sortedAll[0]) >= 14 && p.hand.length === 2) {
        return { type: 'PLAY_CARD', card: sortedAll[0] };
      }
      // Otherwise clear singleton or weakest suit card so we don't get stuck with low cards last
      let pick = null;
      for (const [, arr] of bySuit.entries()) {
        if (arr.length === 1 && cardRankValueOf(arr[0]) <= 10) {
          if (!pick || cardRankValueOf(arr[0]) < cardRankValueOf(pick)) pick = arr[0];
        }
      }
      if (pick) return { type: 'PLAY_CARD', card: pick };
      return { type: 'PLAY_CARD', card: sortedAll[sortedAll.length - 1] };
    }

    // Check suits known to be missing by active opponents (force them to cangkul!)
    const activeOpps = getActivePlayers(s).filter((q) => q.id !== p.id);
    const missingScore = new Map();
    for (const opp of activeOpps) {
      const mem = s.botMemory && s.botMemory[opp.id] && s.botMemory[opp.id].missingSuits;
      if (Array.isArray(mem)) {
        mem.forEach((su) => missingScore.set(su, (missingScore.get(su) || 0) + 1));
      }
    }

    let bestCard = null;
    let bestScore = -Infinity;
    const stockEmpty = !s.stockPile || s.stockPile.length === 0;
    const avoidLoop = stockEmpty && (s.stagnantTakeStreak || 0) >= 4;
    for (const [su, arr] of bySuit.entries()) {
      const highest = arr[arr.length - 1];
      const hiVal = cardRankValueOf(highest);
      const oppMiss = missingScore.get(su) || 0;

      // Prefer high card (J/Q/K/A) in a medium/abundant suit (2+ cards) OR a suit opponents lack!
      // When stock is empty in TAKE_TABLE_CARDS, leading our highest card holds control and drains our hand cleanly;
      // if repeated table-takes occur, prefer suits opponents hold so tricks resolve into discardPile!
      let sc = arr.length * 4 + (avoidLoop ? -oppMiss * 18 : oppMiss * 14);
      let cand = highest;
      if (stockEmpty) {
        cand = highest;
        sc += hiVal * 2.2;
      } else if (hiVal >= 11 && arr.length >= 2) {
        sc += (hiVal - 9) * 3;
        cand = highest;
      } else if (oppMiss > 0) {
        sc += 10;
        cand = arr.length >= 2 ? arr[Math.floor(arr.length / 2)] : highest;
      } else {
        // Otherwise shed mid-low card from longest suit
        cand = arr[0];
        sc += (15 - cardRankValueOf(cand)) * 0.6;
      }
      if (diff === 'smart' && !avoidLoop) sc += oppMiss * 6;
      if (sc > bestScore) {
        bestScore = sc;
        bestCard = cand;
      }
    }
    return { type: 'PLAY_CARD', card: bestCard || p.hand[0] };
  }

  // --- FOLLOWING ---
  const matches = p.hand
    .filter((c) => cardSuitOf(c) === s.activeSuit)
    .sort((a, b) => cardRankValueOf(a) - cardRankValueOf(b));

  if (!matches.length) {
    const stockEmpty = !s.stockPile || s.stockPile.length === 0;
    const limitHit = isDrawLimitReached(s);
    if (!stockEmpty && !limitHit) {
      return { type: 'DRAW_FROM_STOCK' };
    }
    if (!limitHit && s.config && s.config.emptyStockRule === 'DISCARD_ANY_NO_WIN') {
      // Discard highest non-Ace deadweight card (or lowest card in easy mode)
      const sorted = [...p.hand].sort((a, b) => cardRankValueOf(a) - cardRankValueOf(b));
      const pick = diff === 'easy' ? sorted[0] : sorted[sorted.length - 1];
      return { type: 'HANDLE_EMPTY_STOCK', card: pick };
    }
    return { type: 'HANDLE_EMPTY_STOCK' };
  }

  // Has matching suit(s)! Check highest eligible rank currently on table
  const winEntry = findTrickWinnerEntry(s);
  const highestOnTable = winEntry ? winEntry.rankValue : 0;
  const beaters = matches.filter((c) => cardRankValueOf(c) > highestOnTable);

  if (beaters.length) {
    // Win cheaply: smallest card that strictly beats highestOnTable!
    return { type: 'PLAY_CARD', card: beaters[0] };
  }
  // Cannot win trick: dump smallest card of activeSuit!
  return { type: 'PLAY_CARD', card: matches[0] };
}

export function executeCangkulanBotMove(s) {
  if (!s || s.status !== 'playing') return false;
  const actor = activeActor(s);
  if (!actor || !actor.bot || !isPlayerActive(actor)) return false;
  const action = chooseCangkulanBotAction(s, actor);
  if (!action) return false;
  applyCangkulanAction(s, actor.id, action);
  return true;
}

export function computeCangkulanBadges(s, viewerId) {
  if (!s || s.status !== 'finished') return { badges: [], highlight: '', viewerWon: false };
  const me = getPlayerById(s, viewerId);
  const viewerWon = !!(me && me.rank === 1);
  const champ = s.players.find((p) => p.rank === 1) || s.players[0];
  const st = (s.stats && champ && s.stats[champ.id]) || {};
  const badges = [];

  if (viewerWon) badges.push({ label: 'Juara Cangkulan!', icon: 'crown', tone: 'gold' });
  if (st.draws === 0 && viewerWon) badges.push({ label: 'Anti Cangkul!', icon: 'shield', tone: 'green' });
  if ((st.tricksWon || 0) >= 4) badges.push({ label: `Raja Trik (${st.tricksWon}×)`, icon: 'bolt', tone: 'gold' });
  if (s.stockPile && s.stockPile.length === 0) badges.push({ label: 'Stok Ludes!', icon: 'flame', tone: 'fire' });

  const hi = viewerWon
    ? `Kamu Juara #1 Cangkulan Ronde ${s.round} (+${s.roundPts || 0} poin)!`
    : me && me.rank > 1 && !me.l
      ? `Kamu selesai aman di Peringkat #${me.rank}!`
      : `${s.winner || 'Pemenang'} menghabiskan seluruh kartunya terlebih dahulu.`;
  return { badges: badges.slice(0, 3), highlight: hi, viewerWon };
}
