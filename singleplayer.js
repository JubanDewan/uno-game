// Card+ Online: Singleplayer Mode & Strategic Multi-Mode Bot AI (dedicated module)
// Supports all 5 modes (Klasik, Express, Flip!, No Mercy, All Wild), Standard & House Rules,
// and configurable bots up to each mode's maximum player limit (4 for Express, 10 for others).

export const BOT_ROSTER = [
  { id: 'bot_1', name: 'Bot Raka', c: '#e5383b' },
  { id: 'bot_2', name: 'Bot Dina', c: '#2f6fdb' },
  { id: 'bot_3', name: 'Bot Budi', c: '#27a05b' },
  { id: 'bot_4', name: 'Bot Sari', c: '#f5b700' },
  { id: 'bot_5', name: 'Bot Fajar', c: '#9b5de5' },
  { id: 'bot_6', name: 'Bot Nisa', c: '#00a896' },
  { id: 'bot_7', name: 'Bot Arya', c: '#f97316' },
  { id: 'bot_8', name: 'Bot Lila', c: '#ec4899' },
  { id: 'bot_9', name: 'Bot Dimas', c: '#0ea5e9' },
];

export const BOT_DIFFS = {
  easy: {
    n: 'Santai',
    d: 'Bot bermain santai & kasual, cocok untuk latihan atau main rileks.',
    delay: [820, 1180],
    think: { quick: [1150, 1650], mid: [1650, 2500], long: [2500, 3450] },
    stackChance: 0.35,
  },
  normal: {
    n: 'Normal',
    d: 'Bot memilih warna terbaik, menumpuk kartu, dan menarget lawan terdekat menang.',
    delay: [680, 1020],
    think: { quick: [1000, 1500], mid: [1500, 2300], long: [2300, 3150] },
    stackChance: 0.72,
  },
  smart: {
    n: 'Pintar',
    d: 'Bot taktis: hemat Wild, tekan lawan sisa sedikit kartu, dan optimalkan House Rules.',
    delay: [560, 880],
    think: { quick: [900, 1380], mid: [1380, 2100], long: [2100, 2850] },
    stackChance: 0.96,
  },
};
export const BOT_DIFF_ORDER = ['easy', 'normal', 'smart'];

export const isBotPlayer = (p) => !!(p && p.bot);

export function loadSoloDiff(storage) {
  try {
    const v = storage && storage.get ? storage.get('uno_sp_diff') : localStorage.getItem('uno_sp_diff');
    return BOT_DIFFS[v] ? v : 'normal';
  } catch {
    return 'normal';
  }
}

export function saveSoloDiff(diff, storage) {
  if (!BOT_DIFFS[diff]) return;
  try {
    if (storage && storage.set) storage.set('uno_sp_diff', diff);
    else localStorage.setItem('uno_sp_diff', diff);
  } catch {}
}

function nextBotFromRoster(players) {
  const used = new Set((players || []).map((p) => p.id));
  const tpl = BOT_ROSTER.find((b) => !used.has(b.id));
  if (tpl) return { id: tpl.id, name: tpl.name, hand: [], c: tpl.c, w: 0, bot: true };
  let k = (players || []).length + 1;
  while (used.has('bot_' + k)) k++;
  const fallback = BOT_ROSTER[(k - 1) % BOT_ROSTER.length];
  return { id: 'bot_' + k, name: `Bot #${k}`, hand: [], c: fallback.c, w: 0, bot: true };
}

export function createSingleplayerRoom({
  hostId,
  hostName,
  hostColor = '#2f6fdb',
  mode = 'classic',
  rules = 'standard',
  botCount = 3,
  diff = 'normal',
  maxPlayersOf,
}) {
  const maxP = typeof maxPlayersOf === 'function' ? maxPlayersOf(mode) : (mode === 'express' ? 4 : 10);
  const safeRules = mode === 'allwild' ? 'standard' : (rules === 'house' ? 'house' : 'standard');
  const safeDiff = BOT_DIFFS[diff] ? diff : 'normal';
  const clampedBots = Math.max(1, Math.min(maxP - 1, botCount | 0));
  const players = [{ id: hostId, name: hostName || 'Kamu', hand: [], c: hostColor, w: 0 }];
  for (let i = 0; i < clampedBots; i++) players.push(nextBotFromRoster(players));
  return {
    solo: true,
    diff: safeDiff,
    host: hostId,
    status: 'lobby',
    mode,
    rules: safeRules,
    side: 'L',
    round: 1,
    scores: {},
    roul: null,
    stk: 0,
    stkMin: 0,
    extra: 0,
    lastMulti: null,
    lastSwap: null,
    players,
    pids: players.map((p) => p.id),
    draw: [],
    discard: [],
    turn: 0,
    dir: 1,
    color: 'R',
    needCol: false,
    drew: false,
    tSeq: 0,
    tAt: 0,
    log: '',
    at: Date.now(),
  };
}

export function addBotToState(s, maxPlayersOf) {
  if (!s || !s.solo || s.status !== 'lobby') return { ok: false, reason: 'Hanya bisa menambah bot di lobi' };
  const maxP = typeof maxPlayersOf === 'function' ? maxPlayersOf(s.mode) : (s.mode === 'express' ? 4 : 10);
  if (s.players.length >= maxP) return { ok: false, reason: `Maksimal ${maxP} pemain untuk mode ini` };
  const bot = nextBotFromRoster(s.players);
  s.players.push(bot);
  s.pids = s.players.map((p) => p.id);
  return { ok: true, bot };
}

export function removeBotFromState(s, botId = null) {
  if (!s || !s.solo || s.status !== 'lobby') return { ok: false, reason: 'Hanya bisa menghapus bot di lobi' };
  const bots = s.players.filter(isBotPlayer);
  if (bots.length <= 1) return { ok: false, reason: 'Minimal 1 bot untuk bermain Singleplayer' };
  let idx = -1;
  if (botId) idx = s.players.findIndex((p) => p.id === botId && p.bot);
  if (idx < 0) {
    for (let i = s.players.length - 1; i >= 0; i--) {
      if (s.players[i].bot) { idx = i; break; }
    }
  }
  if (idx < 0) return { ok: false, reason: 'Bot tidak ditemukan' };
  const [removed] = s.players.splice(idx, 1);
  s.pids = s.players.map((p) => p.id);
  return { ok: true, bot: removed };
}

export function fillBotsToMax(s, maxPlayersOf) {
  if (!s || !s.solo || s.status !== 'lobby') return 0;
  const maxP = typeof maxPlayersOf === 'function' ? maxPlayersOf(s.mode) : (s.mode === 'express' ? 4 : 10);
  let added = 0;
  while (s.players.length < maxP) {
    s.players.push(nextBotFromRoster(s.players));
    added++;
  }
  if (added > 0) s.pids = s.players.map((p) => p.id);
  return added;
}

export function trimBotsForMode(s, mode, maxPlayersOf) {
  if (!s || !s.solo) return 0;
  const maxP = typeof maxPlayersOf === 'function' ? maxPlayersOf(mode) : (mode === 'express' ? 4 : 10);
  let removed = 0;
  while (s.players.length > maxP) {
    let idx = -1;
    for (let i = s.players.length - 1; i >= 0; i--) {
      if (s.players[i].bot) { idx = i; break; }
    }
    if (idx < 0) break;
    s.players.splice(idx, 1);
    removed++;
  }
  if (removed > 0) s.pids = s.players.map((p) => p.id);
  return removed;
}

// ===== Strategic Multi-Mode AI Decision Engine =====
function bestHandColor(s, hand, helpers, excludeIdxs = null) {
  const { face, LCOLS, DCOLS } = helpers;
  const sd = s.side || 'L';
  const pool = sd === 'D' ? DCOLS : LCOLS;
  const counts = {};
  pool.forEach((c) => { counts[c] = 0; });
  for (let i = 0; i < hand.length; i++) {
    if (excludeIdxs && excludeIdxs.has(i)) continue;
    const fc = face(hand[i], sd);
    if (fc && fc[0] !== 'W' && counts[fc[0]] != null) counts[fc[0]]++;
  }
  let best = pool[Math.floor(Math.random() * pool.length)];
  let bestN = -1;
  for (const c of pool) {
    if (counts[c] > bestN || (counts[c] === bestN && Math.random() < 0.35)) {
      bestN = counts[c];
      best = c;
    }
  }
  return best;
}

function chooseTargetOpponent(s, bot, kind, diff, helpers) {
  const { isAlive } = helpers;
  const others = s.players.filter((q) => isAlive(q) && q.id !== bot.id);
  if (!others.length) return null;
  if (diff === 'easy' && Math.random() < 0.55) {
    return others[Math.floor(Math.random() * others.length)].id;
  }
  others.sort((a, b) => a.hand.length - b.hand.length);
  if (kind === 'swap' || kind === 'target') return others[0].id;
  return others[0].id;
}

function nextAlivePlayer(s, helpers) {
  const { isAlive } = helpers;
  const n = s.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = ((s.turn + step * (s.dir || 1)) % n + n) % n;
    if (isAlive(s.players[idx])) return s.players[idx];
  }
  return null;
}

function buildHouseStack(s, bot, baseIdx, diff, helpers) {
  const { face, isStackableFace, canStackOn, isHouseRules } = helpers;
  if (!isHouseRules(s)) return [baseIdx];
  const cfg = BOT_DIFFS[diff] || BOT_DIFFS.normal;
  const sd = s.side || 'L';
  const baseRaw = bot.hand[baseIdx];
  const baseFc = face(baseRaw, sd);
  if (!isStackableFace(baseFc)) return [baseIdx];

  const mates = [];
  for (let i = 0; i < bot.hand.length; i++) {
    if (i !== baseIdx && canStackOn(s, baseRaw, bot.hand[i])) mates.push(i);
  }
  if (!mates.length) return [baseIdx];
  if (Math.random() > cfg.stackChance) return [baseIdx];

  // For No Mercy 7 (swap), avoid stacking multiple 7s if bot would run out or prefer single swap unless winning
  const idxs = [baseIdx, ...mates];
  // Choose the mate whose color best matches remaining hand to be placed on TOP (last element of idxs)
  if (idxs.length > 1) {
    const usedSet = new Set(idxs);
    const wantedCol = bestHandColor(s, bot.hand, helpers, usedSet);
    const tail = idxs.slice(1);
    const bestPos = tail.findIndex((idx) => face(bot.hand[idx], sd)[0] === wantedCol);
    if (bestPos >= 0 && bestPos !== tail.length - 1) {
      const [pick] = tail.splice(bestPos, 1);
      tail.push(pick);
    }
    return [baseIdx, ...tail];
  }
  return idxs;
}

function scoreCandidate(s, bot, idxs, diff, helpers) {
  const { face, cardValOf, isMercy, isFlip, isAllWild, isAlive } = helpers;
  const sd = s.side || 'L';
  const topRaw = bot.hand[idxs[idxs.length - 1]];
  const fc = face(topRaw, sd);
  const v = cardValOf(fc);
  const remAfter = bot.hand.length - idxs.length;

  // Winning play always wins immediately!
  if (remAfter === 0) return 1000;

  if (diff === 'easy') {
    let sc = Math.random() * 40 + idxs.length * 6;
    if (fc[0] === 'W') sc -= 12;
    return sc;
  }

  let sc = idxs.length * 16 + Math.random() * 8;
  const nxtP = nextAlivePlayer(s, helpers);
  const nxtLow = nxtP && nxtP.hand.length <= 2;
  const others = s.players.filter((q) => isAlive(q) && q.id !== bot.id);
  const minOpp = others.length ? Math.min(...others.map((q) => q.hand.length)) : 7;

  // Save Wilds unless forced or urgent
  if (fc[0] === 'W' && !isAllWild(s)) {
    sc -= diff === 'smart' ? 28 : 16;
    if (nxtLow && (fc === 'WF' || fc === 'W6' || fc === 'W0' || fc === 'WT' || fc === 'WC')) sc += 32;
  }

  // Prefer matching exact color to keep flexible options
  if (fc[0] !== 'W' && fc[0] === s.color) sc += 7;

  // Prefer Discard All ('M') when holding many cards of that color
  if (isMercy(s) && v === 'M' && fc[0] !== 'W') {
    const sameCol = bot.hand.filter((x) => face(x, sd)[0] === fc[0]).length;
    sc += sameCol * 14;
  }

  // Attack cards shine when next opponent is near UNO
  const isAttack = v === 'D' || v === 'F' || v === 'E' || v === 'A' || v === 'S' || v === 'K' || v === 'R'
    || fc === 'WF' || fc === 'WT' || fc === 'W6' || fc === 'W0' || fc === 'WR' || fc === 'WS' || fc === 'W2' || fc === 'WG';
  if (isAttack) sc += nxtLow ? 34 : 8;

  // Swap 7 / Wild Forced Swap: huge win if bot has many cards & opponent has few; penalty if bot has fewer!
  if ((isMercy(s) && fc[0] !== 'W' && v === '7') || fc === 'WX') {
    const gain = remAfter - minOpp;
    if (gain >= 2) sc += 44 + gain * 6;
    else if (gain <= -2) sc -= diff === 'smart' ? 42 : 20;
  }

  // Pass 0 in No Mercy: good when bot has more cards than average
  if (isMercy(s) && fc[0] !== 'W' && v === '0') {
    const avg = others.length ? others.reduce((a, b) => a + b.hand.length, 0) / others.length : 6;
    sc += remAfter > avg + 1 ? 26 : -10;
  }

  // Flip card: slightly exciting bonus when holding Dark/Light balance
  if (isFlip(s) && v === 'X') sc += 9;

  // Higher face values slightly preferred (good for Express/Flip scoring)
  const num = Number(v);
  if (Number.isInteger(num)) sc += num * 0.6;

  return sc;
}

export function executeBotMove(s, helpers) {
  if (!s || s.status !== 'playing') return false;
  const {
    activeActor, isAlive, ok, face, cardValOf,
    playMulti, drawCard, resolveRoulette, advWithExtra, touchTurn,
    isAllWild, isMercy, COL,
  } = helpers;

  const actor = activeActor(s);
  if (!actor || !actor.bot) return false;
  const diff = BOT_DIFFS[s.diff] ? s.diff : 'normal';

  // 1. No Mercy Wild Color Roulette
  if (s.roul && s.roul.to === actor.id) {
    const col = bestHandColor(s, actor.hand, helpers);
    resolveRoulette(s, col, actor.id);
    return true;
  }

  // 3. Opening Wild color selection
  if (s.needCol) {
    const col = bestHandColor(s, actor.hand, helpers);
    s.color = col;
    s.needCol = false;
    s.lastMulti = null;
    s.lastSwap = null;
    s.log = `${actor.name} memilih warna ${COL[col]}`;
    touchTurn(s);
    return true;
  }

  // 4. Find all legal base plays
  const playable = [];
  for (let i = 0; i < actor.hand.length; i++) {
    if (ok(s, actor.hand[i], actor.hand)) playable.push(i);
  }

  if (playable.length) {
    let bestIdxs = [playable[0]];
    let bestScore = -1e9;
    for (const idx of playable) {
      const idxs = buildHouseStack(s, actor, idx, diff, helpers);
      const sc = scoreCandidate(s, actor, idxs, diff, helpers);
      if (sc > bestScore) {
        bestScore = sc;
        bestIdxs = idxs;
      }
    }
    const topRaw = actor.hand[bestIdxs[bestIdxs.length - 1]];
    const topFc = face(topRaw, s.side || 'L');
    const usedSet = new Set(bestIdxs);
    const col = isAllWild(s) || topFc === 'WQ'
      ? 'W'
      : (topFc[0] === 'W' ? bestHandColor(s, actor.hand, helpers, usedSet) : null);
    const needTarget = topFc === 'WX' || topFc === 'WG' || (isMercy(s) && topFc[0] !== 'W' && cardValOf(topFc) === '7');
    const targetId = needTarget
      ? chooseTargetOpponent(s, actor, topFc === 'WG' ? 'target' : 'swap', diff, helpers)
      : null;
    playMulti(s, bestIdxs, col, targetId, actor.id);
    return true;
  }

  // 5. Already drew this turn and still nothing playable -> pass cleanly
  if (s.drew) {
    s.lastMulti = null;
    s.lastSwap = null;
    const kept = advWithExtra(s);
    s.log = kept ? `${actor.name} melewati (masih ada giliran ekstra!)` : `${actor.name} melewati giliran`;
    touchTurn(s);
    return true;
  }

  // 6. Draw card(s)
  drawCard(s, actor.id);
  return true;
}

// ===== Bot Turn Scheduler =====
const randRange = (min, max) => min + Math.random() * (max - min);

export function computeBotDelay(s, actor, cfg) {
  const hostP = s.players.find((p) => p.id === s.host);
  const playerHasCards = !!(hostP && !hostP.rank && !hostP.elim && hostP.hand && hostP.hand.length > 0);
  // Setelah kartu pemain habis (menang/selesai/eliminasi), jalankan bot cepat seperti biasa
  if (!playerHasCards) {
    return Math.round(randRange(220, 340));
  }
  // Saat pemain masih memegang kartu, beri jeda berpikir yang bervariasi & natural
  if (s.drew) {
    return Math.round(randRange(750, 1450));
  }
  const th = (cfg && cfg.think) || BOT_DIFFS.normal.think;
  const roll = Math.random();
  const [lo, hi] = roll < 0.28 ? th.quick : (roll < 0.78 ? th.mid : th.long);
  let ms = randRange(lo, hi);
  if (s.needCol || s.roul) ms += randRange(150, 420);
  else if (actor && actor.hand && actor.hand.length >= 9) ms += randRange(120, 360);
  else if (actor && actor.hand && actor.hand.length <= 2) ms -= randRange(120, 240);
  return Math.round(Math.max(700, Math.min(3800, ms)));
}

export function createBotRunner({ getState, activeActor, isBlocked, runBotStep }) {
  let timer = 0;
  let scheduledKey = '';

  const stop = () => {
    if (timer) { clearTimeout(timer); timer = 0; }
    scheduledKey = '';
  };

  const schedule = () => {
    const s = getState();
    if (!s || !s.solo || s.status !== 'playing') { stop(); return; }
    const actor = activeActor(s);
    if (!actor || !actor.bot) { stop(); return; }

    const key = `${s.tSeq || 0}|${s.turn}|${actor.id}|${s.drew ? 1 : 0}|${s.needCol ? 1 : 0}|${s.roul ? 1 : 0}`;
    if (timer && scheduledKey === key) return;
    stop();
    scheduledKey = key;

    const cfg = BOT_DIFFS[s.diff] || BOT_DIFFS.normal;
    const delay = computeBotDelay(s, actor, cfg);

    const attempt = () => {
      timer = 0;
      const cur = getState();
      if (!cur || !cur.solo || cur.status !== 'playing') { scheduledKey = ''; return; }
      const curAct = activeActor(cur);
      if (!curAct || !curAct.bot) { scheduledKey = ''; return; }
      if (isBlocked()) {
        timer = setTimeout(attempt, 220);
        return;
      }
      scheduledKey = '';
      runBotStep();
    };

    timer = setTimeout(attempt, isBlocked() ? delay + 340 : delay);
  };

  return { schedule, stop };
}
