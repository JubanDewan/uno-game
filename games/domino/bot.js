// Card+ Domino Gaple — Singleplayer Bot AI & Runner (Santai / Normal / Pintar)
import {
  DOMINO_MODES,
  DEFAULT_DOM_RULES,
  createDominoRoom,
  assignTeams,
  legalSides,
  hasLegalMove,
  tileA,
  tileB,
  tilePips,
  isDouble,
  countNumberOnBoard,
  playTile,
  drawTile,
  passTurn,
  activeActor,
  isTeamMode
} from './engine.js?v=102';

const BOT_POOL = [
  { name: 'Bang Jali', color: '#e5383b' },
  { name: 'Mbak Sari', color: '#27a05b' },
  { name: 'Pak RT', color: '#f59e0b' },
  { name: 'Mas Budi', color: '#7b2cbf' },
  { name: 'Teh Nia', color: '#0096c7' },
  { name: 'Kang Dedi', color: '#d63384' }
];

export const BOT_DIFFS = {
  easy: { n: 'Santai', d: 'Langkah kasual dan acak, cocok untuk belajar Gaple.' },
  normal: { n: 'Normal', d: 'Membuang kartu besar & balak lebih awal agar aman saat buntu.' },
  smart: { n: 'Pintar', d: 'Menghitung ujung kartu di papan, menjaga pilihan sendiri, & mengunci lawan.' }
};
export const BOT_DIFF_ORDER = ['easy', 'normal', 'smart'];

const DIFF_KEY = 'cardplus_domino_diff';
export function loadSoloDiff(st) {
  const v = st && st.get ? st.get(DIFF_KEY) : null;
  return BOT_DIFFS[v] ? v : 'normal';
}
export function saveSoloDiff(diff, st) {
  if (BOT_DIFFS[diff] && st && st.set) st.set(DIFF_KEY, diff);
}

function makeBot(existingPlayers) {
  const usedNames = new Set(existingPlayers.map((p) => p.name));
  const usedIds = new Set(existingPlayers.map((p) => p.id));
  const pick = BOT_POOL.find((b) => !usedNames.has(b.name)) || BOT_POOL[existingPlayers.length % BOT_POOL.length];
  let idx = existingPlayers.length;
  let id = `dbot_${idx}`;
  while (usedIds.has(id)) id = `dbot_${++idx}`;
  return { id, name: pick.name, hand: [], c: pick.color, bot: true, team: 0 };
}

export function createDominoSoloRoom({ hostId, hostName, hostColor, mode = 'gaple', domRules = DEFAULT_DOM_RULES, botCount = 3, diff = 'normal' }) {
  const s = createDominoRoom({ hostId, hostName, hostColor, mode, domRules, solo: true, diff });
  const meta = DOMINO_MODES[s.mode] || DOMINO_MODES.gaple;
  const targetBots = meta.team ? 3 : Math.max(1, Math.min(meta.maxP - 1, botCount));
  for (let i = 0; i < targetBots; i++) {
    const b = makeBot(s.players);
    s.players.push(b);
    s.pids.push(b.id);
  }
  assignTeams(s);
  return s;
}

export function addBotToState(s) {
  if (!s || !s.solo || s.status !== 'lobby') return { ok: false, reason: 'Hanya bisa diubah di lobi' };
  const meta = DOMINO_MODES[s.mode] || DOMINO_MODES.gaple;
  if (s.players.length >= meta.maxP) return { ok: false, reason: `Maksimal ${meta.maxP} pemain untuk Domino` };
  const b = makeBot(s.players);
  s.players.push(b);
  s.pids.push(b.id);
  assignTeams(s);
  return { ok: true, bot: b };
}

export function removeBotFromState(s, botId = null) {
  if (!s || !s.solo || s.status !== 'lobby') return { ok: false, reason: 'Hanya bisa diubah di lobi' };
  const meta = DOMINO_MODES[s.mode] || DOMINO_MODES.gaple;
  if (meta.team) return { ok: false, reason: 'Mode Pasangan 2v2 membutuhkan tepat 4 pemain (3 bot)' };
  const bots = s.players.filter((p) => p.bot);
  if (bots.length <= 1) return { ok: false, reason: 'Minimal 1 bot lawan' };
  const target = botId ? bots.find((b) => b.id === botId) : bots[bots.length - 1];
  if (!target) return { ok: false, reason: 'Bot tidak ditemukan' };
  s.players = s.players.filter((p) => p.id !== target.id);
  s.pids = s.pids.filter((x) => x !== target.id);
  assignTeams(s);
  return { ok: true, bot: target };
}

export function syncBotsForMode(s, mode) {
  const meta = DOMINO_MODES[mode] || DOMINO_MODES.gaple;
  let changed = 0;
  if (meta.team) {
    while (s.players.length < 4) {
      const b = makeBot(s.players);
      s.players.push(b);
      s.pids.push(b.id);
      changed++;
    }
  }
  while (s.players.length > meta.maxP) {
    const idx = s.players.map((p) => !!p.bot).lastIndexOf(true);
    if (idx < 0) break;
    const [rm] = s.players.splice(idx, 1);
    s.pids = s.pids.filter((x) => x !== rm.id);
    changed--;
  }
  assignTeams(s);
  return changed;
}

function chooseBotMove(s, actor) {
  const diff = s.diff || 'normal';
  const hand = actor.hand;
  const cands = [];
  for (let i = 0; i < hand.length; i++) {
    const t = hand[i];
    const sides = legalSides(s, t);
    for (const side of sides) {
      cands.push({ i, t, side });
    }
  }
  if (!cands.length) return null;
  if (cands.length === 1) return cands[0];
  if (diff === 'easy') {
    // 65% random, 35% highest pips
    if (Math.random() < 0.65) return cands[(Math.random() * cands.length) | 0];
  }

  // Count pip frequencies in bot's own hand
  const handNumCnt = [0, 0, 0, 0, 0, 0, 0];
  for (const t of hand) {
    const a = tileA(t), b = tileB(t);
    handNumCnt[a]++;
    if (a !== b) handNumCnt[b]++;
  }

  const scoreCand = (c) => {
    const a = tileA(c.t), b = tileB(c.t), dbl = isDouble(c.t), pips = a + b;
    let sc = pips * 2.2;
    // Prefer shedding heavy doubles early so bot doesn't suffer Balak Mati
    if (dbl) {
      // Bonus if closing on last tile with balakBonus!
      if (hand.length === 1 && s.domRules && s.domRules.balakBonus) sc += 200;
      else sc += 10 + a * 1.6;
    }
    if (diff === 'smart') {
      // Simulate resulting ends
      let newL = s.leftEnd, newR = s.rightEnd;
      if (c.side === 'C') { newL = a; newR = b; }
      else if (c.side === 'L') newL = b === s.leftEnd ? a : b;
      else newR = a === s.rightEnd ? b : a;

      // Count how many remaining tiles in our hand match newL / newR
      const remL = Math.max(0, handNumCnt[newL] - (a === newL || b === newL ? 1 : 0));
      const remR = newR === newL ? remL : Math.max(0, handNumCnt[newR] - (a === newR || b === newR ? 1 : 0));
      sc += (remL + remR) * 4.5;
      if (remL === 0 && remR === 0 && hand.length > 1) sc -= 12;

      // Board saturation awareness (count how many of newL/newR are already out)
      const boardL = countNumberOnBoard(s.board, newL) + (a === newL || b === newL ? 1 : 0);
      const boardR = countNumberOnBoard(s.board, newR) + (a === newR || b === newR ? 1 : 0);
      const myPipsAfter = hand.reduce((sum, x, idx) => (idx === c.i ? sum : sum + tilePips(x)), 0);
      if (boardL >= 7 && boardR >= 7) {
        // Would immediately lock the board! Great if my remaining pips are low, bad if high
        sc += myPipsAfter <= 12 ? 45 : -40;
      }
      // Slight bonus for matching both ends to same strong suit we own
      if (newL === newR && remL >= 2) sc += 6;
    }
    return sc + Math.random() * (diff === 'smart' ? 0.8 : 2.5);
  };

  cands.sort((x, y) => scoreCand(y) - scoreCand(x));
  return cands[0];
}

export function executeDominoBotMove(s) {
  if (!s || !s.solo || s.status !== 'playing') return false;
  const actor = activeActor(s);
  if (!actor || !actor.bot) return false;
  const mv = chooseBotMove(s, actor);
  if (mv) {
    playTile(s, mv.i, mv.side, actor.id);
    return true;
  }
  if (s.boneyard && s.boneyard.length > 0) {
    drawTile(s, actor.id);
    return true;
  }
  passTurn(s, actor.id);
  return true;
}

function computeBotDelay(s, actor) {
  if (s.lastMove && s.lastMove.type === 'draw' && s.lastMove.by === actor.id) {
    return 480 + Math.round(Math.random() * 260);
  }
  const legalCnt = actor.hand.filter((t) => legalSides(s, t).length > 0).length;
  const r = Math.random();
  let ms = legalCnt <= 1 ? 850 + r * 550 : 1150 + r * 1150;
  if (s.diff === 'smart') ms += 180;
  if (s.diff === 'easy') ms *= 0.88;
  return Math.max(650, Math.min(2800, Math.round(ms)));
}

export function createDominoBotRunner({ getState, isBlocked, runBotStep }) {
  let timer = 0;
  const stop = () => { if (timer) { clearTimeout(timer); timer = 0; } };
  const schedule = () => {
    stop();
    const s = getState();
    if (!s || !s.solo || s.status !== 'playing') return;
    const actor = activeActor(s);
    if (!actor || !actor.bot) return;
    const wait = isBlocked() ? 320 : computeBotDelay(s, actor);
    timer = setTimeout(() => {
      timer = 0;
      const cur = getState();
      if (!cur || !cur.solo || cur.status !== 'playing') return;
      const a = activeActor(cur);
      if (!a || !a.bot) return;
      if (isBlocked()) { schedule(); return; }
      runBotStep();
    }, wait);
  };
  return { schedule, stop };
}
