// Card+ Poker — Lazy Singleplayer Bot AI & Realistic Thinking Runner (Zero static engine imports!)
import {
  POKER_MODES,
  DEFAULT_POKER_RULES,
  normalizePokerRules,
  DEFAULT_CANGKULAN_CONFIG,
  normalizeCangkulanConfig,
  BOT_DIFFS,
  BOT_DIFF_ORDER
} from './shared.js?v=102';

export { BOT_DIFFS, BOT_DIFF_ORDER };

const POKER_BOTS = [
  { name: 'Bos Hendra', c: '#dc2626', av: 'avatar_fox_teal' },
  { name: 'Kak Nadia', c: '#7c3aed', av: 'avatar_cat_lavender' },
  { name: 'Om Bima', c: '#0d9488', av: 'avatar_shiba_sunny' },
  { name: 'Mbak Sinta', c: '#ea580c', av: 'avatar_bunny_peach' },
  { name: 'Bang Raka', c: '#2563eb', av: 'avatar_panda_mint' }
];

export function loadSoloDiff(st) {
  const v = st && st.get ? st.get('cardplus_poker_diff') : null;
  return BOT_DIFFS[v] ? v : 'normal';
}
export function saveSoloDiff(diff, st) {
  if (BOT_DIFFS[diff] && st && st.set) st.set('cardplus_poker_diff', diff);
}

export function createPokerSoloRoom({
  hostId,
  hostName,
  hostColor,
  mode = 'capsa',
  pokerRules = DEFAULT_POKER_RULES,
  cangkulanConfig = DEFAULT_CANGKULAN_CONFIG,
  botCount = null,
  diff = 'normal',
  engineMod = null,
  cangkulanMod = null
}) {
  const safeMode = POKER_MODES[mode] ? mode : 'capsa';
  const safeDiff = BOT_DIFFS[diff] ? diff : 'normal';
  if (safeMode === 'cangkulan') {
    const cnt = Math.max(1, Math.min(5, botCount == null ? 3 : (Number(botCount) || 3)));
    const base = cangkulanMod.createCangkulanRoom({
      hostId,
      hostName,
      hostColor,
      cangkulanConfig: normalizeCangkulanConfig(cangkulanConfig, cnt + 1),
      solo: true,
      diff: safeDiff
    });
    for (let idx = 0; idx < cnt; idx++) {
      const b = POKER_BOTS[idx % POKER_BOTS.length];
      const id = `pbot_${idx + 1}`;
      base.players.push({ id, name: b.name, hand: [], c: b.c, bot: true, isBot: true, av: b.av, status: 'ACTIVE', finishOrder: null, rank: 0, w: 0, l: 0 });
      base.pids.push(id);
      base.turnOrder.push(id);
    }
    return base;
  }

  const normRules = normalizePokerRules(pokerRules);
  const base = engineMod.createPokerRoom({
    hostId,
    hostName,
    hostColor,
    mode: safeMode,
    pokerRules: normRules,
    solo: true,
    diff: safeDiff
  });
  const defBots = normRules.dealMode === 'deal17' ? 2 : 3;
  const cnt = Math.max(1, Math.min(3, botCount == null ? defBots : (Number(botCount) || defBots)));
  for (let idx = 0; idx < cnt; idx++) {
    const b = POKER_BOTS[idx];
    const id = `pbot_${idx + 1}`;
    base.players.push({ id, name: b.name, hand: [], c: b.c, bot: true, av: b.av });
    base.pids.push(id);
  }
  return base;
}

export function addBotToState(s) {
  if (!s || !s.solo || s.status !== 'lobby') return { ok: false, reason: 'Hanya bisa menambah bot di lobi' };
  const meta = POKER_MODES[s.mode] || POKER_MODES.capsa;
  if (s.players.length >= meta.maxP) return { ok: false, reason: `Maksimal ${meta.maxP} pemain untuk ${meta.name}` };
  const used = new Set(s.players.map((p) => p.name));
  const pick = POKER_BOTS.find((b) => !used.has(b.name)) || POKER_BOTS[s.players.length % POKER_BOTS.length];
  let n = 1;
  while (s.pids.includes(`pbot_${n}`)) n++;
  const id = `pbot_${n}`;
  s.players.push({ id, name: pick.name, hand: [], c: pick.c, bot: true, isBot: true, av: pick.av, status: 'ACTIVE', finishOrder: null, rank: 0, w: 0, l: 0 });
  s.pids.push(id);
  if (Array.isArray(s.turnOrder)) s.turnOrder.push(id);
  return { ok: true };
}

export function removeBotFromState(s, botId = null) {
  if (!s || !s.solo || s.status !== 'lobby') return { ok: false, reason: 'Hanya bisa menghapus bot di lobi' };
  const bots = s.players.filter((p) => p.bot);
  if (bots.length <= 1) return { ok: false, reason: 'Minimal 1 bot diperlukan (2 pemain)' };
  const target = botId ? s.players.findIndex((p) => p.id === botId && p.bot) : s.players.findLastIndex((p) => p.bot);
  if (target < 0) return { ok: false, reason: 'Bot tidak ditemukan' };
  const [rm] = s.players.splice(target, 1);
  s.pids = s.pids.filter((x) => x !== rm.id);
  if (Array.isArray(s.turnOrder)) s.turnOrder = s.turnOrder.filter((x) => x !== rm.id);
  return { ok: true };
}

export function trimBotsForPokerMode(s, mode) {
  const meta = POKER_MODES[mode] || POKER_MODES.capsa;
  let trimmed = 0;
  while (s.players.length > meta.maxP) {
    const idx = s.players.findLastIndex((p) => p.bot);
    if (idx < 0) break;
    const [rm] = s.players.splice(idx, 1);
    s.pids = s.pids.filter((x) => x !== rm.id);
    if (Array.isArray(s.turnOrder)) s.turnOrder = s.turnOrder.filter((x) => x !== rm.id);
    trimmed++;
  }
  return trimmed;
}

function chooseBotMove(s, p, eng) {
  const diff = (s && s.diff) || 'normal';
  const legal = eng.generateLegalMoves(s, p.hand);
  const canPass = !!(s.table && !s.must3D);
  if (!legal.length) return { action: 'pass' };

  const winMove = legal.find((m) => m.cards.length === p.hand.length);
  if (winMove) return { action: 'play', cards: winMove.cards };

  if (diff === 'easy') {
    if (canPass && s.table.combo.size === 1 && s.table.combo.cmp[0] >= 11 && Math.random() < 0.35) {
      return { action: 'pass' };
    }
    const pool = legal.slice(0, Math.min(4, legal.length));
    return { action: 'play', cards: pool[Math.floor(Math.random() * pool.length)].cards };
  }

  const freeLead = !s.table;
  const activeOpps = s.players.filter((x) => x.id !== p.id && eng.isActive(x));
  const minOppCards = activeOpps.length ? Math.min(...activeOpps.map((x) => x.hand.length)) : 13;

  if (freeLead) {
    const fives = legal.filter((m) => m.size === 5);
    if (fives.length) {
      const nonBombs = fives.filter((m) => m.cat <= 3);
      if (nonBombs.length) return { action: 'play', cards: nonBombs[0].cards };
      if (p.hand.length <= 7 || minOppCards <= 3) return { action: 'play', cards: fives[0].cards };
    }
    const threes = legal.filter((m) => m.size === 3 && m.cmp[0] < 11);
    if (threes.length) return { action: 'play', cards: threes[0].cards };
    const pairs = legal.filter((m) => m.size === 2 && m.cmp[0] < 11);
    if (pairs.length && p.hand.length >= 4) return { action: 'play', cards: pairs[0].cards };
    const singles = legal.filter((m) => m.size === 1);
    if (singles.length) return { action: 'play', cards: singles[0].cards };
    return { action: 'play', cards: legal[0].cards };
  }

  const best = legal[0];
  if (diff === 'smart' && canPass && minOppCards >= 5 && p.hand.length >= 6) {
    const burnsTwo = best.cards.some((c) => eng.rankIdx(c) === 12);
    if (burnsTwo && s.table.combo.size <= 2 && s.table.combo.cmp[0] < 10) {
      const nonTwo = legal.find((m) => !m.cards.some((c) => eng.rankIdx(c) === 12));
      if (nonTwo) return { action: 'play', cards: nonTwo.cards };
      if (Math.random() < 0.55) return { action: 'pass' };
    }
    if (best.size === 5 && best.cat >= 4 && s.table.combo.cat <= 2 && Math.random() < 0.45) {
      return { action: 'pass' };
    }
  }

  return { action: 'play', cards: best.cards };
}

export function executePokerBotMove(s, { engineMod = null, cangkulanMod = null } = {}) {
  if (!s || s.status !== 'playing') return false;
  if (s.mode === 'cangkulan') return cangkulanMod ? cangkulanMod.executeCangkulanBotMove(s) : false;
  if (!engineMod) return false;
  const actor = engineMod.activeActor(s);
  if (!actor || !actor.bot) return false;
  const move = chooseBotMove(s, actor, engineMod);
  if (move.action === 'play' && move.cards) {
    return engineMod.playCards(s, move.cards, actor.id);
  }
  return engineMod.passTurn(s, actor.id);
}

export function createPokerBotRunner({ getState, isBlocked, runBotStep }) {
  let timer = null;
  let lastSeq = -1;
  const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const actorOf = (s) => {
    if (!s || s.status !== 'playing' || !Array.isArray(s.players)) return null;
    if (s.mode === 'cangkulan' && s.currentTurnPlayerId) {
      return s.players.find((p) => p.id === s.currentTurnPlayerId) || null;
    }
    return s.players[s.turn] || null;
  };
  const delayFor = (s) => {
    const human = s && s.players && s.players.find((p) => !p.bot);
    if (!human || !human.hand || !human.hand.length || human.rank > 0) return 380;
    if (s.mode === 'cangkulan' && s.lastAction && s.lastAction.type === 'DRAW_FROM_STOCK' && s.lastAction.playerId === s.currentTurnPlayerId) {
      // Snappy cadence when a bot is mid-cangkul streak!
      return 430;
    }
    const base = s.diff === 'easy' ? 1140 : s.diff === 'smart' ? 880 : 980;
    const jitter = Math.floor(Math.random() * 620) - 160;
    return Math.max(540, base + jitter);
  };
  const schedule = () => {
    const s = getState();
    if (!s || !s.solo || s.status !== 'playing') { clear(); lastSeq = -1; return; }
    const actor = actorOf(s);
    if (!actor || !actor.bot) { clear(); lastSeq = -1; return; }
    if (isBlocked && isBlocked()) {
      clear();
      timer = setTimeout(() => { timer = null; schedule(); }, 220);
      return;
    }
    const seq = s.tSeq || 0;
    if (timer && lastSeq === seq) return;
    clear();
    lastSeq = seq;
    timer = setTimeout(() => {
      timer = null;
      const cur = getState();
      if (!cur || !cur.solo || cur.status !== 'playing') return;
      if (isBlocked && isBlocked()) { schedule(); return; }
      const act = actorOf(cur);
      if (!act || !act.bot) return;
      runBotStep();
    }, delayFor(s));
  };
  return { schedule, stop: () => { clear(); lastSeq = -1; } };
}
