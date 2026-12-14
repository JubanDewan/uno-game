// Card+ Poker — Capsa Banting Singleplayer Bot AI & Realistic Thinking Runner
import {
  POKER_MODES,
  DEFAULT_POKER_RULES,
  normalizePokerRules,
  cardVal,
  rankIdx,
  activeActor,
  isOneCardDanger,
  generateLegalMoves,
  createPokerRoom,
  playCards,
  passTurn
} from './engine.js?v=99';

export const BOT_DIFFS = {
  easy: { n: 'Santai', d: 'Bermain kasual, cocok untuk latihan membaca kombinasi Capsa.' },
  normal: { n: 'Normal', d: 'Menghabiskan kombinasi 5 kartu lebih awal dan menyimpan kartu 2.' },
  smart: { n: 'Pintar', d: 'Menjaga kontrol meja, menghemat bom & kartu 2, serta menjaga lawan sisa 1 kartu.' }
};
export const BOT_DIFF_ORDER = ['easy', 'normal', 'smart'];

const POKER_BOTS = [
  { name: 'Bos Hendra', c: '#dc2626', av: 'avatar_fox_teal' },
  { name: 'Kak Nadia', c: '#7c3aed', av: 'avatar_cat_lavender' },
  { name: 'Om Bima', c: '#0d9488', av: 'avatar_shiba_sunny' }
];

export function loadSoloDiff(st) {
  const v = st && st.get ? st.get('cardplus_poker_diff') : null;
  return BOT_DIFFS[v] ? v : 'normal';
}
export function saveSoloDiff(diff, st) {
  if (BOT_DIFFS[diff] && st && st.set) st.set('cardplus_poker_diff', diff);
}

export function createPokerSoloRoom({ hostId, hostName, hostColor, mode = 'capsa', pokerRules = DEFAULT_POKER_RULES, botCount = null, diff = 'normal' }) {
  const safeMode = POKER_MODES[mode] ? mode : 'capsa';
  const normRules = normalizePokerRules(pokerRules);
  const base = createPokerRoom({
    hostId,
    hostName,
    hostColor,
    mode: safeMode,
    pokerRules: normRules,
    solo: true,
    diff: BOT_DIFFS[diff] ? diff : 'normal'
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
  s.players.push({ id, name: pick.name, hand: [], c: pick.c, bot: true, av: pick.av });
  s.pids.push(id);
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
  return { ok: true };
}

function chooseBotMove(s, p) {
  const diff = (s && s.diff) || 'normal';
  const legal = generateLegalMoves(s, p.hand);
  const canPass = !!(s.table && !s.must3D);
  if (!legal.length) return { action: 'pass' };

  // Immediate winning play!
  const winMove = legal.find((m) => m.cards.length === p.hand.length);
  if (winMove) return { action: 'play', cards: winMove.cards };

  // Easy: mostly pick low legal moves, occasional pass on high tables
  if (diff === 'easy') {
    if (canPass && s.table.combo.size === 1 && s.table.combo.cmp[0] >= 11 && Math.random() < 0.35) {
      return { action: 'pass' };
    }
    const pool = legal.slice(0, Math.min(4, legal.length));
    return { action: 'play', cards: pool[Math.floor(Math.random() * pool.length)].cards };
  }

  const freeLead = !s.table;
  const danger1 = isOneCardDanger(s);
  const minOppCards = Math.min(...s.players.filter((x) => x.id !== p.id).map((x) => x.hand.length));

  // Leading a free table (or opening with 3D): prefer 5-card combos, then Threes, then Pairs, then Singles!
  if (freeLead) {
    const fives = legal.filter((m) => m.size === 5);
    if (fives.length) {
      // Save Four of a Kind / Straight Flush when hand is still large unless it's opening or smart exit
      const nonBombs = fives.filter((m) => m.cat <= 3);
      if (nonBombs.length) return { action: 'play', cards: nonBombs[0].cards };
      if (p.hand.length <= 7 || minOppCards <= 3) return { action: 'play', cards: fives[0].cards };
    }
    const threes = legal.filter((m) => m.size === 3 && m.cmp[0] < 11);
    if (threes.length) return { action: 'play', cards: threes[0].cards };
    const pairs = legal.filter((m) => m.size === 2 && m.cmp[0] < 11);
    if (pairs.length && (danger1 || p.hand.length >= 4)) return { action: 'play', cards: pairs[0].cards };
    // Avoid giving cheap single when next player has 1 card — engine already enforces highest single if single chosen
    const singles = legal.filter((m) => m.size === 1);
    if (singles.length) return { action: 'play', cards: singles[0].cards };
    return { action: 'play', cards: legal[0].cards };
  }

  // Responding to an active table combination
  const best = legal[0]; // weakest beating combo

  // Smart bot conserves 2s / high pairs early unless an opponent is close to winning
  if (diff === 'smart' && canPass && minOppCards >= 5 && p.hand.length >= 6) {
    const burnsTwo = best.cards.some((c) => rankIdx(c) === 12);
    if (burnsTwo && s.table.combo.size <= 2 && s.table.combo.cmp[0] < 10) {
      // If we have a non-2 beating option, use it; otherwise strategically pass
      const nonTwo = legal.find((m) => !m.cards.some((c) => rankIdx(c) === 12));
      if (nonTwo) return { action: 'play', cards: nonTwo.cards };
      if (Math.random() < 0.55) return { action: 'pass' };
    }
    if (best.size === 5 && best.cat >= 4 && s.table.combo.cat <= 2 && Math.random() < 0.45) {
      return { action: 'pass' };
    }
  }

  return { action: 'play', cards: best.cards };
}

export function executePokerBotMove(s) {
  if (!s || s.status !== 'playing') return false;
  const actor = activeActor(s);
  if (!actor || !actor.bot) return false;
  const move = chooseBotMove(s, actor);
  if (move.action === 'play' && move.cards) {
    return playCards(s, move.cards, actor.id);
  }
  return passTurn(s, actor.id);
}

export function createPokerBotRunner({ getState, isBlocked, runBotStep }) {
  let timer = null;
  let lastSeq = -1;
  const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const delayFor = (s) => {
    const human = s && s.players && s.players.find((p) => !p.bot);
    if (!human || !human.hand || !human.hand.length) return 420;
    const base = s.diff === 'easy' ? 1180 : s.diff === 'smart' ? 920 : 1040;
    const jitter = Math.floor(Math.random() * 680) - 180;
    return Math.max(580, base + jitter);
  };
  const schedule = () => {
    const s = getState();
    if (!s || !s.solo || s.status !== 'playing') { clear(); lastSeq = -1; return; }
    const actor = activeActor(s);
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
      const act = activeActor(cur);
      if (!act || !act.bot) return;
      runBotStep();
    }, delayFor(s));
  };
  return { schedule, stop: () => { clear(); lastSeq = -1; } };
}
