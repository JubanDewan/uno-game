// Card+ Domino Gaple — Dedicated Lobby, Tabletop Snake Board, SFX/FX & Pickers
import {
  DOMINO_MODES,
  DOMINO_MODE_ORDER,
  DEFAULT_DOM_RULES,
  normalizeDomRules,
  tileA,
  tileB,
  isDouble,
  tilePips,
  tileLabel,
  handPips,
  legalSides,
  hasLegalMove,
  isTeamMode,
  targetOf,
  computeDominoBadges
} from './engine.js?v=98';
import { BOT_DIFFS, BOT_DIFF_ORDER } from './bot.js?v=98';

const BASE = 'card_plus_domino_assets';

export const DOM_TILE_THEMES = {
  gaple_indonesia: { n: 'Gaple ID', sheet: `${BASE}/spritesheets/domino_gaple_indonesia_spritesheet.webp` },
  classic_ivory_color: { n: 'Gading Warna', sheet: `${BASE}/spritesheets/domino_classic_ivory_color_spritesheet.webp` },
  royal_dark_neon: { n: 'Royal Neon', sheet: `${BASE}/spritesheets/domino_royal_dark_neon_spritesheet.webp` },
  warm_wood_luxury: { n: 'Kayu Jati', sheet: `${BASE}/spritesheets/domino_warm_wood_luxury_spritesheet.webp` }
};
export const DOM_TILE_ORDER = ['gaple_indonesia', 'classic_ivory_color', 'royal_dark_neon', 'warm_wood_luxury'];

export const DOM_TABLE_THEMES = {
  table_domino_emerald: { n: 'Emerald' },
  table_domino_teak: { n: 'Kayu Teak' },
  table_domino_royal: { n: 'Royal' }
};
export const DOM_TABLE_ORDER = ['table_domino_emerald', 'table_domino_teak', 'table_domino_royal'];

// Precompute canonical 8x4 sprite grid coordinates for all 28 tiles + back
const SPRITE_POS = Object.create(null);
{
  let idx = 0;
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      const col = idx % 8, row = Math.floor(idx / 8);
      SPRITE_POS[`${a}${b}`] = `${(col * 100) / 7}% ${(row * 100) / 3}%`;
      idx++;
    }
  }
  SPRITE_POS.back = `${(4 * 100) / 7}% ${(3 * 100) / 3}%`;
}

export function getDomTileTheme(st) {
  const v = st && st.get ? st.get('cardplus_domino_theme') : null;
  return DOM_TILE_THEMES[v] ? v : 'gaple_indonesia';
}
export function setDomTileTheme(th, st) {
  if (!DOM_TILE_THEMES[th]) return;
  if (st && st.set) st.set('cardplus_domino_theme', th);
  const im = new Image(); im.decoding = 'async'; im.src = DOM_TILE_THEMES[th].sheet;
}
export function getDomTableTheme(st) {
  const v = st && st.get ? st.get('cardplus_domino_table') : null;
  return DOM_TABLE_THEMES[v] ? v : 'table_domino_emerald';
}
export function setDomTableTheme(tb, st) {
  if (!DOM_TABLE_THEMES[tb]) return;
  if (st && st.set) st.set('cardplus_domino_table', tb);
}

export function tileSvgUrl(tile, th = 'gaple_indonesia') {
  const theme = DOM_TILE_THEMES[th] ? th : 'gaple_indonesia';
  if (!tile || tile === 'back') return `${BASE}/tiles/${theme}/svg/domino_back.svg`;
  return `${BASE}/tiles/${theme}/svg/domino_${tileA(tile)}_${tileB(tile)}.svg`;
}

function spriteCss(tile, th) {
  const theme = DOM_TILE_THEMES[th] || DOM_TILE_THEMES.gaple_indonesia;
  const pos = SPRITE_POS[tile] || SPRITE_POS.back;
  return `background-image:url('${theme.sheet}');background-position:${pos}`;
}

function tableBgUrl(tbId, port = innerHeight > innerWidth) {
  const id = DOM_TABLE_THEMES[tbId] ? tbId : 'table_domino_emerald';
  return `${BASE}/tables/webp/${port ? `portrait/${id}_portrait` : `landscape/${id}`}.webp`;
}

// ===== Domino Foley WAV SFX Player =====
const sfxBufs = new Map();
let domAudioCtx = null;
let sfxPreloaded = false;
const DOM_SFX_IDS = [
  'sfx_domino_place_normal', 'sfx_domino_place_balak', 'sfx_domino_draw',
  'sfx_domino_shuffle', 'sfx_domino_select', 'sfx_domino_pass_lewat',
  'sfx_domino_gaple_lock', 'sfx_domino_win_fanfare', 'sfx_domino_lose_soft'
];

export function preloadDominoAssets(tileTheme = 'gaple_indonesia') {
  const th = DOM_TILE_THEMES[tileTheme] || DOM_TILE_THEMES.gaple_indonesia;
  const im = new Image(); im.decoding = 'async'; im.src = th.sheet;
  if (sfxPreloaded || typeof window === 'undefined') return;
  sfxPreloaded = true;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!domAudioCtx) { try { domAudioCtx = new Ctx(); } catch { return; } }
  DOM_SFX_IDS.forEach((id) => {
    fetch(`${BASE}/sfx/wav/${id}.wav`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab && domAudioCtx ? domAudioCtx.decodeAudioData(ab) : null))
      .then((buf) => { if (buf) sfxBufs.set(id, buf); })
      .catch(() => {});
  });
}

export function playDomSfx(id, { muted = false, volume = 0.85, jitter = 0.04 } = {}) {
  if (muted || !id) return;
  const buf = sfxBufs.get(id);
  if (!buf || !domAudioCtx) return;
  if (domAudioCtx.state === 'suspended') domAudioCtx.resume().catch(() => {});
  try {
    const src = domAudioCtx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * jitter;
    const g = domAudioCtx.createGain();
    g.gain.value = Math.max(0, Math.min(1, volume));
    src.connect(g); g.connect(domAudioCtx.destination);
    src.start(0);
  } catch {}
}

export function showDomFx(fxId, gfxAct = true) {
  if (!gfxAct || !fxId) return;
  const host = document.querySelector('#domArena');
  if (!host) return;
  const old = host.querySelector('.dom-fx-pop');
  if (old) old.remove();
  const d = document.createElement('div');
  d.className = 'dom-fx-pop';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<img src="${BASE}/fx/webp/${fxId}.webp" alt="" draggable="false">`;
  host.appendChild(d);
  setTimeout(() => d.remove(), 1200);
}

// ===== 2D Auto-Fitting Snake Chain Layout =====
const U = 38;       // Short tile side
const L = 76;       // Long tile side (2 * U)
const GAP = 3;      // Spacing between adjacent tiles

function spriteRotFor(tile, inVal, dir, dbl) {
  if (dbl) return (dir === 'E' || dir === 'W') ? 0 : 90;
  const a = tileA(tile);
  if (dir === 'E') return inVal === a ? 270 : 90;
  if (dir === 'W') return inVal === a ? 90 : 270;
  if (dir === 'S') return inVal === a ? 0 : 180;
  // dir === 'N'
  return inVal === a ? 180 : 0;
}

function stepArm(items, startEdgeX, startRowY, startPrevH, startDir, turnDir, maxX, isRightArm) {
  const placed = [];
  let dir = startDir;          // 'E' or 'W'
  let edgeX = startEdgeX;      // X coordinate of outer touching face
  let rowY = startRowY;        // Centerline Y of current horizontal row
  let prevH = startPrevH;      // Rendered height of previous tile (U or L)

  const placeOne = (tileObj, isSlot = false) => {
    const dbl = !!tileObj.dbl;
    const inVal = isRightArm ? tileObj.l : tileObj.r;
    const bwHoriz = dbl ? U : L;
    const bhHoriz = dbl ? L : U;

    // Check if continuing horizontally would cross the horizontal turn boundary (never turn ON a double tile)
    const wouldExceed = dir === 'E'
      ? (edgeX + GAP + bwHoriz > maxX)
      : (edgeX - GAP - bwHoriz < -maxX);

    if (wouldExceed && !dbl) {
      // Place 90-degree vertical elbow connector going turnDir ('S' for right arm, 'N' for left arm)
      const cx = dir === 'E' ? (edgeX - U / 2) : (edgeX + U / 2);
      const cy = turnDir === 'S'
        ? (rowY + prevH / 2 + GAP + L / 2)
        : (rowY - prevH / 2 - GAP - L / 2);
      const rot = isSlot ? 0 : spriteRotFor(tileObj.t, inVal, turnDir, false);
      const item = { ...tileObj, cx, cy, bw: U, bh: L, rot, dir: turnDir, isSlot };
      placed.push(item);

      // Next horizontal row reverses direction and attaches to the outer bottom/top half of this vertical connector
      const nextDir = dir === 'E' ? 'W' : 'E';
      rowY = turnDir === 'S' ? (cy + L / 2 - U / 2) : (cy - L / 2 + U / 2);
      edgeX = nextDir === 'W' ? (cx - U / 2) : (cx + U / 2);
      dir = nextDir;
      prevH = U;
      return item;
    }

    // Normal horizontal continuation
    const cx = dir === 'E' ? (edgeX + GAP + bwHoriz / 2) : (edgeX - GAP - bwHoriz / 2);
    const cy = rowY;
    const rot = isSlot ? (dbl ? 0 : 90) : spriteRotFor(tileObj.t, inVal, dir, dbl);
    const item = { ...tileObj, cx, cy, bw: bwHoriz, bh: bhHoriz, rot, dir, isSlot };
    placed.push(item);
    edgeX = dir === 'E' ? (cx + bwHoriz / 2) : (cx - bwHoriz / 2);
    prevH = bhHoriz;
    return item;
  };

  for (const it of items) placeOne(it, false);
  return { placed, nextSlot: (slotMeta) => placeOne(slotMeta, true) };
}

export function computeBoardLayout(board, anchorIdx, isPortrait, slotOpts = null) {
  if (!Array.isArray(board) || !board.length) return { tiles: [], slots: [], bounds: { minX: -60, maxX: 60, minY: -60, maxY: 60 } };
  const aIdx = Math.max(0, Math.min(board.length - 1, anchorIdx || 0));
  const anchor = board[aIdx];
  const maxX = isPortrait ? 142 : 245;

  const aBw = anchor.dbl ? U : L;
  const aBh = anchor.dbl ? L : U;
  const aRot = anchor.dbl ? 0 : (anchor.l === tileA(anchor.t) ? 270 : 90);
  const anchorPlaced = { ...anchor, cx: 0, cy: 0, bw: aBw, bh: aBh, rot: aRot, dir: 'E', idx: aIdx };

  const rightSlice = board.slice(aIdx + 1).map((x, k) => ({ ...x, idx: aIdx + 1 + k }));
  const leftSlice = board.slice(0, aIdx).reverse().map((x, k) => ({ ...x, idx: aIdx - 1 - k }));

  const rArm = stepArm(rightSlice, aBw / 2, 0, aBh, 'E', 'S', maxX, true);
  const lArm = stepArm(leftSlice, -aBw / 2, 0, aBh, 'W', 'N', maxX, false);

  const tiles = [anchorPlaced, ...lArm.placed, ...rArm.placed];
  const slots = [];
  if (slotOpts && slotOpts.showL) {
    slots.push(lArm.nextSlot({ side: 'L', dbl: !!slotOpts.dbl, label: `Kiri (${slotOpts.leftEnd})` }));
  }
  if (slotOpts && slotOpts.showR) {
    slots.push(rArm.nextSlot({ side: 'R', dbl: !!slotOpts.dbl, label: `Kanan (${slotOpts.rightEnd})` }));
  }

  let minX = Infinity, maxX2 = -Infinity, minY = Infinity, maxY2 = -Infinity;
  for (const it of [...tiles, ...slots]) {
    minX = Math.min(minX, it.cx - it.bw / 2);
    maxX2 = Math.max(maxX2, it.cx + it.bw / 2);
    minY = Math.min(minY, it.cy - it.bh / 2);
    maxY2 = Math.max(maxY2, it.cy + it.bh / 2);
  }
  return { tiles, slots, bounds: { minX, maxX: maxX2, minY, maxY: maxY2 } };
}

let domCam = null;
let domBoardKey = '';
let domSeenSeqs = new Set();
let domHadBoard = false;
let domViewCache = {};
let domLocalThrowRect = null;

export const DOM_THROW_STYLES = {
  glide: { n: 'Luncur Cepat', d: 'Batu meluncur lurus cepat lalu melambat halus tepat sebelum menempel di ujung rantai.' },
  slam: { n: 'Banting Klasik', d: 'Batu terangkat membesar lalu jatuh menghantam meja dengan getaran mikro & riak tipis.' },
  arc: { n: 'Melengkung', d: 'Batu melesat di jalur melengkung sambil berputar di udara sebelum mendarat sejajar.' },
  finisher: { n: 'Pamungkas', d: 'Jeda pendar cahaya, jejak garis kecepatan, lalu kilatan & percikan partikel saat mendarat.' }
};
export const DOM_THROW_ORDER = ['glide', 'slam', 'arc', 'finisher'];

export function resetDominoViewState() {
  domCam = null;
  domBoardKey = '';
  domSeenSeqs.clear();
  domHadBoard = false;
  domViewCache = {};
  domLocalThrowRect = null;
  document.querySelectorAll('.dom-throw-fly,.dom-ripple,.dom-flash,.dom-speed-line,.dom-spark-p').forEach((n) => n.remove());
}

export function captureLocalDomThrowRect(idx) {
  const el = document.querySelector(`#domHand .dom-htile[data-di="${idx}"]`);
  if (el) {
    const r = el.getBoundingClientRect();
    if (r.width > 0) { domLocalThrowRect = r; return; }
  }
  const h = document.querySelector('#domHand');
  domLocalThrowRect = h ? h.getBoundingClientRect() : null;
}

export function playDominoThrowAnim({ move, pid = '', st, cfg = null, animOn = true } = {}) {
  if (!move || move.type !== 'play') return;
  const isMe = move.by === pid;
  const seatEl = !isMe ? document.querySelector(`.dom-seat[data-u="${move.by}"]`) : null;
  if (seatEl) {
    seatEl.classList.remove('throwing');
    void seatEl.offsetWidth;
    seatEl.classList.add('throwing');
    setTimeout(() => { if (seatEl.isConnected) seatEl.classList.remove('throwing'); }, 540);
  }

  const fromHandRect = isMe ? domLocalThrowRect : null;
  domLocalThrowRect = null;

  const conf = cfg || { on: true, style: 'glide', autoFinisher: true };
  if (!animOn || !conf.on) return;

  const targetNode = document.querySelector(`#domStage .dom-btile[data-seq="${move.boardSeq}"]`);
  if (!targetNode) return;
  const dstRect = targetNode.getBoundingClientRect();
  if (!dstRect.width || !dstRect.height) return;

  let srcRect = fromHandRect;
  if (!isMe && seatEl) {
    const sav = seatEl.querySelector('.dom-sav') || seatEl;
    srcRect = sav.getBoundingClientRect();
  } else if (isMe && (!srcRect || !srcRect.width)) {
    const h = document.querySelector('#domHand');
    srcRect = h ? h.getBoundingClientRect() : null;
  }
  if (!srcRect || !srcRect.width) return;

  // Determine active style (auto-upgrade to Hantaman Pamungkas on big balak / game lock / last tile when enabled!)
  const isSpecial = !!(move.bigBalak || move.isLast || move.isLock);
  let style = DOM_THROW_STYLES[conf.style] ? conf.style : 'glide';
  if (conf.autoFinisher && isSpecial) style = 'finisher';

  const sc = (domCam && domCam.sc) ? domCam.sc : 0.72;
  const w = U * sc;
  const h = L * sc;
  const endCx = dstRect.left + dstRect.width / 2;
  const endCy = dstRect.top + dstRect.height / 2;
  const startCx = srcRect.left + srcRect.width / 2;
  const startCy = srcRect.top + srcRect.height / 2;
  const dx = startCx - endCx;
  const dy = startCy - endCy;
  const dist = Math.hypot(dx, dy) || 1;

  // Parse exact placed rotation from targetNode.style.transform ("rotate(90deg)")
  const rotM = String(targetNode.style.transform || '').match(/rotate\((-?\d+(?:\.\d+)?)deg\)/);
  const endRot = rotM ? Number(rotM[1]) : 0;

  const tileTh = getDomTileTheme(st);
  const svgUrl = tileSvgUrl(move.tile, tileTh);

  targetNode.classList.remove('fresh');
  targetNode.style.visibility = 'hidden';

  const fly = document.createElement('div');
  fly.className = 'dom-throw-fly';
  fly.style.left = `${(endCx - w / 2).toFixed(1)}px`;
  fly.style.top = `${(endCy - h / 2).toFixed(1)}px`;
  fly.style.width = `${w.toFixed(1)}px`;
  fly.style.height = `${h.toFixed(1)}px`;
  fly.innerHTML = `<img src="${svgUrl}" alt="" draggable="false">`;
  document.body.appendChild(fly);

  const boardEl = document.querySelector('#domBoard');
  const triggerBoardShake = () => {
    if (!boardEl || !boardEl.isConnected) return;
    boardEl.classList.remove('dom-shake');
    void boardEl.offsetWidth;
    boardEl.classList.add('dom-shake');
    setTimeout(() => { if (boardEl.isConnected) boardEl.classList.remove('dom-shake'); }, 220);
  };
  const spawnRipple = () => {
    const rp = document.createElement('div');
    rp.className = 'dom-ripple';
    rp.style.left = `${(endCx - 22).toFixed(1)}px`;
    rp.style.top = `${(endCy - 22).toFixed(1)}px`;
    document.body.appendChild(rp);
    rp.animate([
      { transform: 'scale(0.55)', opacity: 0.92 },
      { transform: 'scale(2.55)', opacity: 0 }
    ], { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }).onfinish = () => rp.remove();
  };
  const spawnFinisherImpact = () => {
    triggerBoardShake();
    spawnRipple();
    const fl = document.createElement('div');
    fl.className = 'dom-flash';
    fl.style.left = `${(endCx - 41).toFixed(1)}px`;
    fl.style.top = `${(endCy - 41).toFixed(1)}px`;
    document.body.appendChild(fl);
    fl.animate([
      { transform: 'scale(0.35)', opacity: 1 },
      { transform: 'scale(1.55)', opacity: 0.82, offset: 0.38 },
      { transform: 'scale(2.15)', opacity: 0 }
    ], { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }).onfinish = () => fl.remove();
    const count = 9;
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2 + (k % 2 ? 0.18 : -0.14);
      const rad = 34 + (k % 3) * 16;
      const sp = document.createElement('div');
      sp.className = 'dom-spark-p';
      sp.style.left = `${(endCx - 3.5).toFixed(1)}px`;
      sp.style.top = `${(endCy - 3.5).toFixed(1)}px`;
      if (k % 3 === 0) sp.style.background = '#ffffff';
      document.body.appendChild(sp);
      sp.animate([
        { transform: 'translate3d(0,0,0) scale(1.1)', opacity: 1 },
        { transform: `translate3d(${(Math.cos(ang) * rad).toFixed(1)}px,${(Math.sin(ang) * rad).toFixed(1)}px,0) scale(0.2)`, opacity: 0 }
      ], { duration: 340 + (k % 3) * 45, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }).onfinish = () => sp.remove();
    }
  };
  const spawnSpeedLines = () => {
    const angDeg = Math.atan2(endCy - startCy, endCx - startCx) * 180 / Math.PI;
    const len = Math.max(46, Math.min(180, dist * 0.65));
    const nx = -(endCy - startCy) / dist;
    const ny = (endCx - startCx) / dist;
    [-11, 0, 11].forEach((off, idx) => {
      const ln = document.createElement('div');
      ln.className = 'dom-speed-line';
      ln.style.left = `${(startCx + nx * off).toFixed(1)}px`;
      ln.style.top = `${(startCy + ny * off).toFixed(1)}px`;
      ln.style.width = `${len.toFixed(1)}px`;
      document.body.appendChild(ln);
      ln.animate([
        { transform: `rotate(${angDeg.toFixed(1)}deg) scaleX(0.15)`, opacity: 0 },
        { transform: `rotate(${angDeg.toFixed(1)}deg) translate3d(${(dist * 0.25).toFixed(1)}px,0,0) scaleX(1)`, opacity: 0.92, offset: 0.42 },
        { transform: `rotate(${angDeg.toFixed(1)}deg) translate3d(${(dist * 0.62).toFixed(1)}px,0,0) scaleX(0.25)`, opacity: 0 }
      ], { duration: 210, delay: idx * 24, easing: 'ease-out', fill: 'forwards' }).onfinish = () => ln.remove();
    });
  };

  let anim;
  const startScale = Math.max(0.75, Math.min(1.18, (srcRect.width / w) || 0.92));

  if (style === 'slam') {
    // Banting Meja Klasik: lift high & enlarge -> rapid vertical slam -> tight shadow + micro shake + ripple
    const liftX = dx * 0.32;
    const liftY = dy * 0.32 - 36;
    anim = fly.animate([
      { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${startScale.toFixed(2)}) rotate(${(endRot - 12).toFixed(1)}deg)`, filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.4))', opacity: 0.92 },
      { transform: `translate3d(${liftX.toFixed(1)}px,${liftY.toFixed(1)}px,0) scale(1.42) rotate(${(endRot + 4).toFixed(1)}deg)`, filter: 'drop-shadow(0 26px 18px rgba(0,0,0,0.46))', opacity: 1, offset: 0.56 },
      { transform: `translate3d(0,0,0) scale(0.95) rotate(${endRot}deg)`, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.42))', opacity: 1, offset: 0.88 },
      { transform: `translate3d(0,0,0) scale(1) rotate(${endRot}deg)`, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.42))', opacity: 1 }
    ], { duration: 340, easing: 'cubic-bezier(0.32, 0.04, 0.24, 1)', fill: 'forwards' });
    setTimeout(() => {
      if (targetNode.isConnected) {
        triggerBoardShake();
        spawnRipple();
      }
    }, 280);
  } else if (style === 'arc') {
    // Lemparan Melengkung dengan Putaran: quadratic Bézier curve + 180°/360° air spin
    const spinDeg = dist > 170 ? 360 : 180;
    const spinDir = dx >= 0 ? -1 : 1;
    const nx = -dy / dist, ny = dx / dist;
    const bend = Math.min(115, Math.max(46, dist * 0.38)) * (dx >= 0 ? 1 : -1);
    const ctrlX = dx / 2 + nx * bend;
    const ctrlY = dy / 2 + ny * bend - 22;
    const frames = [];
    const steps = 16;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const it = 1 - t;
      const px = it * it * dx + 2 * it * t * ctrlX;
      const py = it * it * dy + 2 * it * t * ctrlY;
      const s = 1 + 0.22 * Math.sin(Math.PI * t);
      const rot = endRot + spinDir * spinDeg * (1 - t);
      const shadY = 4 + Math.round(16 * Math.sin(Math.PI * t));
      frames.push({
        transform: `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scale(${s.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
        filter: `drop-shadow(0 ${shadY}px ${Math.round(shadY * 0.7)}px rgba(0,0,0,0.42))`,
        opacity: t < 0.08 ? 0.88 : 1
      });
    }
    anim = fly.animate(frames, { duration: 410, easing: 'cubic-bezier(0.22, 0.86, 0.28, 1)', fill: 'forwards' });
  } else if (style === 'finisher') {
    // Hantaman Pamungkas: brief charge glow -> dash with speed lines -> flash + particle burst + micro shake
    setTimeout(() => { if (fly.isConnected) spawnSpeedLines(); }, 135);
    anim = fly.animate([
      { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${startScale.toFixed(2)}) rotate(${endRot}deg)`, filter: 'drop-shadow(0 0 4px rgba(255,212,71,0.4)) brightness(1.05)', opacity: 0.95, offset: 0 },
      { transform: `translate3d(${dx.toFixed(1)}px,${(dy - 10).toFixed(1)}px,0) scale(${(startScale * 1.16).toFixed(2)}) rotate(${(endRot - 6).toFixed(1)}deg)`, filter: 'drop-shadow(0 0 18px rgba(255,212,71,0.98)) drop-shadow(0 0 8px rgba(255,107,0,0.85)) brightness(1.32)', opacity: 1, offset: 0.34 },
      { transform: `translate3d(${(dx * 0.16).toFixed(1)}px,${(dy * 0.16).toFixed(1)}px,0) scale(1.22) rotate(${(endRot + 3).toFixed(1)}deg)`, filter: 'drop-shadow(0 0 16px rgba(255,212,71,0.9)) brightness(1.25)', opacity: 1, offset: 0.78 },
      { transform: `translate3d(0,0,0) scale(0.94) rotate(${endRot}deg)`, filter: 'drop-shadow(0 0 14px rgba(255,244,196,0.95)) brightness(1.2)', opacity: 1, offset: 0.92 },
      { transform: `translate3d(0,0,0) scale(1) rotate(${endRot}deg)`, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.42)) brightness(1)', opacity: 1, offset: 1 }
    ], { duration: 390, easing: 'cubic-bezier(0.28, 0.04, 0.18, 1)', fill: 'forwards' });
    setTimeout(() => { if (targetNode.isConnected) spawnFinisherImpact(); }, 345);
  } else {
    // Luncur Cepat dan Presisi (default): fast linear acceleration -> smooth precision settle
    anim = fly.animate([
      { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${startScale.toFixed(2)}) rotate(${(endRot + (dx >= 0 ? 8 : -8)).toFixed(1)}deg)`, filter: 'drop-shadow(0 10px 10px rgba(0,0,0,0.42))', opacity: 0.92 },
      { transform: `translate3d(0,0,0) scale(1) rotate(${endRot}deg)`, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.42))', opacity: 1 }
    ], { duration: 270, easing: 'cubic-bezier(0.14, 0.92, 0.24, 1)', fill: 'forwards' });
  }

  const done = () => {
    fly.remove();
    if (targetNode.isConnected) targetNode.style.visibility = '';
  };
  anim.finished.then(done).catch(done);
}

export function fitDominoBoard(opts = {}) {
  const force = opts === true || !!(opts && opts.force);
  const wrap = document.querySelector('#domBoard');
  const stage = document.querySelector('#domStage');
  if (!wrap || !stage) return;
  const minX = Number(stage.dataset.minx), maxX = Number(stage.dataset.maxx);
  const minY = Number(stage.dataset.miny), maxY = Number(stage.dataset.maxy);
  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) return;
  const bw = wrap.clientWidth, bh = wrap.clientHeight;
  if (bw < 40 || bh < 40) return;
  const isPort = innerHeight > innerWidth;
  const pad = Math.max(10, Math.min(20, Math.floor(Math.min(bw, bh) * 0.08)));
  const cw = Math.max(80, maxX - minX), ch = Math.max(80, maxY - minY);
  const idealSc = Math.min(1.06, Math.max(0.34, Math.min((bw - pad * 2) / cw, (bh - pad * 2) / ch)));

  if (!force && domCam && domCam.bw === bw && domCam.bh === bh && domCam.isPort === isPort) {
    const l = domCam.tx + minX * domCam.sc;
    const r = domCam.tx + maxX * domCam.sc;
    const t = domCam.ty + minY * domCam.sc;
    const b = domCam.ty + maxY * domCam.sc;
    if (l >= pad - 1 && r <= bw - pad + 1 && t >= pad - 1 && b <= bh - pad + 1) {
      stage.style.transform = `translate3d(${domCam.tx.toFixed(1)}px,${domCam.ty.toFixed(1)}px,0) scale(${domCam.sc.toFixed(4)})`;
      return;
    }
    const sc = Math.min(domCam.sc, idealSc);
    const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    const tx = (bw / 2) - midX * sc;
    const ty = (bh / 2) - midY * sc;
    domCam = { bw, bh, tx, ty, sc, isPort };
    stage.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    return;
  }

  const sc = idealSc;
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
  const tx = (bw / 2) - midX * sc;
  const ty = (bh / 2) - midY * sc;
  domCam = { bw, bh, tx, ty, sc, isPort };
  stage.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
}

// ===== Domino Mode & Rules Picker Modal =====
export function openDominoModePicker({ forLobby = false, forSolo = false, savedPw = '', opener = null, S = null, onConfirm, ic, esc }) {
  const d = document.querySelector('#dlg');
  if (!d || d.firstChild) return;
  const curMode = forLobby && S ? (S.mode || 'gaple') : 'gaple';
  const curRules = forLobby && S ? normalizeDomRules(S.domRules) : { ...DEFAULT_DOM_RULES };
  let selMode = curMode;
  let opening = curRules.opening;
  let balakBonus = curRules.balakBonus;
  const tooMany2v2 = false;
  const close = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    if (opener && opener.isConnected && opener.focus) opener.focus();
  };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  const pwField = (forLobby || forSolo) ? '' : `<div class="pwbox"><label class="mut" for="rpw">${ic('lock-outline')} Password room <small>(opsional)</small></label><div class="pwrow"><input id="rpw" type="password" maxlength="20" placeholder="Kosongkan jika tanpa password" autocomplete="new-password" value="${esc(savedPw)}"><button type="button" class="ib pwvis" id="rpwv" aria-label="Tampilkan password">${ic('eye')}</button></div><small class="mut">Pemain yang masuk lewat link undangan langsung masuk tanpa password.</small></div>`;

  const renderModal = () => {
    const modeCards = DOMINO_MODE_ORDER.map((id) => {
      const m = DOMINO_MODES[id];
      const cls = id === 'team2v2' ? 'dm-t' : id === 'quick' ? 'dm-q' : 'dm-g';
      const icon = id === 'team2v2' ? 'account-group' : id === 'quick' ? 'flash' : 'cards-variant';
      return `<button type="button" class="mopt ${cls} ${selMode === id ? 'cur' : ''}" data-dm-m="${id}" ${tooMany2v2 ? 'disabled' : ''}>
        <span class="mic" aria-hidden="true">${ic(icon)}</span>
        <span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span>
        ${selMode === id ? '<span class="mact">Dipilih</span>' : ''}
      </button>`;
    }).join('');

    d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="dmt"><div class="dbox mpick">
      <div class="dic" aria-hidden="true">${ic(forSolo && !forLobby ? 'robot-happy' : 'cards-variant')}</div>
      <h3 id="dmt">${forLobby ? 'Mode &amp; Aturan Domino' : (forSolo ? 'Singleplayer · Domino Gaple' : 'Buat Room · Domino Gaple')}</h3>
      <p>${forLobby ? 'Pilih format bermain dan aturan tambahan untuk meja Domino ini.' : 'Pilih format Domino Gaple (28 kartu, 2–4 pemain) serta aturan ronde.'}</p>
      ${pwField}
      <div class="mopts">
        ${modeCards}
        <div class="dom-theme-bar" style="margin-top:4px">
          <small>Pembuka Ronde 2+ (Ronde 1 selalu Balak 6|6)</small>
          <div class="dom-pills">
            <button type="button" class="dom-pill ${opening === 'winner' ? 'sel' : ''}" data-op="winner">Pemenang Ronde Lalu (Bebas)</button>
            <button type="button" class="dom-pill ${opening === 'balak6' ? 'sel' : ''}" data-op="balak6">Kembali ke Balak 6|6</button>
          </div>
          <small style="margin-top:8px">Bonus Penutup Balak (×2 Poin Ronde)</small>
          <div class="dom-pills">
            <button type="button" class="dom-pill ${balakBonus ? 'sel' : ''}" data-bb="1">${ic('star-four-points')} Aktif (Poin ×2)</button>
            <button type="button" class="dom-pill ${!balakBonus ? 'sel' : ''}" data-bb="0">Normal (×1)</button>
          </div>
        </div>
      </div>
      <div class="drow">
        <button type="button" id="dmno">Batal</button>
        <button type="button" class="p" id="dmgo">${ic('check-bold')} ${forLobby ? 'Simpan' : 'Lanjut'}</button>
      </div>
    </div></div>`;

    const rpw = d.querySelector('#rpw'), rpwv = d.querySelector('#rpwv');
    if (rpw && rpwv) {
      rpwv.onclick = () => {
        const show = rpw.type === 'password';
        rpw.type = show ? 'text' : 'password';
        rpwv.innerHTML = ic(show ? 'eye-off' : 'eye');
      };
    }
    d.querySelectorAll('[data-dm-m]').forEach((b) => {
      b.onclick = () => {
        const pwVal = rpw ? rpw.value : savedPw;
        savedPw = pwVal;
        selMode = b.dataset.dmM;
        renderModal();
      };
    });
    d.querySelectorAll('[data-op]').forEach((b) => {
      b.onclick = () => {
        if (rpw) savedPw = rpw.value;
        opening = b.dataset.op;
        renderModal();
      };
    });
    d.querySelectorAll('[data-bb]').forEach((b) => {
      b.onclick = () => {
        if (rpw) savedPw = rpw.value;
        balakBonus = b.dataset.bb === '1';
        renderModal();
      };
    });
    d.querySelector('#dmno').onclick = close;
    d.querySelector('#dmgo').onclick = () => {
      const pw = rpw ? rpw.value.trim().slice(0, 20) : '';
      close();
      onConfirm({ mode: selMode, domRules: { opening, balakBonus }, pw });
    };
    d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  };

  renderModal();
  document.addEventListener('keydown', kd);
  const first = d.querySelector('#dmgo');
  if (first) first.focus();
}

// ===== Dedicated Domino Lobby Page Renderer =====
export function renderDominoLobby({ S, room, pid, bar, guest, speakers, vPeers, avatar, colOf, ic, esc, st }) {
  const solo = !!S.solo, host = S.host === pid;
  const meta = DOMINO_MODES[S.mode] || DOMINO_MODES.gaple;
  const dr = normalizeDomRules(S.domRules);
  const team = !!meta.team;
  const modeCls = S.mode === 'team2v2' ? 'dom2v2' : S.mode === 'quick' ? 'domq' : 'dom';
  const modeIcon = S.mode === 'team2v2' ? 'account-group' : S.mode === 'quick' ? 'flash' : 'cards-variant';
  const curTileTh = getDomTileTheme(st);
  const curTableTh = getDomTableTheme(st);
  const needPlayers = Math.max(meta.minP, 2);
  const canStart = S.players.length >= needPlayers && S.players.length <= meta.maxP;

  const themePickerHtml = `<div class="dom-theme-bar">
    <small>Gaya Batu Domino</small>
    <div class="dom-pills">${DOM_TILE_ORDER.map((k) => `<button type="button" class="dom-pill ${curTileTh === k ? 'sel' : ''}" onclick="A.domTileTheme('${k}')">${DOM_TILE_THEMES[k].n}</button>`).join('')}</div>
    <small style="margin-top:7px">Meja Domino</small>
    <div class="dom-pills">${DOM_TABLE_ORDER.map((k) => `<button type="button" class="dom-pill ${curTableTh === k ? 'sel' : ''}" onclick="A.domTableTheme('${k}')">${DOM_TABLE_THEMES[k].n}</button>`).join('')}</div>
  </div>`;

  const badgesHtml = `<div class="badges">
    <span class="mbadge ${modeCls}">${ic(modeIcon)} ${esc(meta.name)}</span>
    <span class="mbadge std">${ic('flag-checkered')} ${meta.target > 0 ? `Target ${meta.target} Poin` : '1 Ronde'}</span>
    ${dr.balakBonus ? `<span class="mbadge hr">${ic('star-four-points')} Balak ×2</span>` : ''}
    ${S.locked ? `<span class="mbadge lk">${ic('lock')} Terkunci</span>` : ''}
  </div>`;

  if (solo) {
    const botCnt = S.players.filter((p) => p.bot).length;
    const curDiff = S.diff || 'normal';
    const canAdd = !team && S.players.length < meta.maxP;
    const canRem = !team && botCnt > 1;
    return `${bar}<div class="lgrid"><div class="card codec solo-card">
      <div class="mut" style="font-size:13px">Lobi Singleplayer · Domino Gaple</div>
      <div class="solo-cnt"><b>${S.players.length}<span>/${meta.maxP}</span></b><small>${S.players.length === 4 ? '4 pemain · 7 kartu habis (tanpa cadangan)' : `${S.players.length} pemain · 7 kartu + ${28 - S.players.length * 7} cadangan`}</small></div>
      ${badgesHtml}
      <div class="solo-diff">
        <div class="mut" style="font-size:12px;margin-bottom:4px">Tingkat kesulitan Bot Domino</div>
        <div class="swseg3" role="group" aria-label="Tingkat kesulitan Bot">${BOT_DIFF_ORDER.map((k) => `<button type="button" class="gbtn ${curDiff === k ? 'sel' : ''}" aria-pressed="${curDiff === k}" onclick="A.setSoloDiff('${k}')">${BOT_DIFFS[k].n}</button>`).join('')}</div>
        <div class="mut" style="font-size:11.5px;margin-top:4px">${esc((BOT_DIFFS[curDiff] && BOT_DIFFS[curDiff].d) || '')}</div>
      </div>
      <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
        ${!team ? `<button type="button" class="p" onclick="A.addBot()" ${canAdd ? '' : 'disabled'}>${ic('robot-happy-outline')} Tambah bot</button>` : ''}
        <button type="button" onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>
      </div>
      ${themePickerHtml}
    </div>
    <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${p.bot ? 'bot-pcd' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.18).toFixed(2)}s">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${team ? `<span class="team-tag t${idx % 2}">${idx % 2 === 0 ? 'Tim A' : 'Tim B'}</span>` : ''}${p.bot ? `<span class="bot-tag">BOT</span><button type="button" class="ib bot-rm" onclick="A.removeBot('${p.id}')" aria-label="Hapus ${esc(p.name)}" ${canRem ? '' : 'disabled'}>${ic('close')}</button>` : ic('crown')}</div>`).join('')}</div>
    <button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${canStart ? '' : 'disabled'}>${ic('play')} Mulai ${esc(meta.name)}</button>
    <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan Domino</button></div></div>`;
  }

  const waitAnim = `<div class="waitcards" aria-hidden="true"><span>6|6</span><span>+</span><span>0|0</span></div>`;
  return `${bar}<div class="lgrid"><div class="card codec">
    <div class="mut" style="font-size:13px">Kode room · Domino Gaple</div>
    <div class="code">${esc(room)}</div>
    ${badgesHtml}
    <div class="mut" style="font-size:13px;margin-top:6px">Bagikan link atau kode ke temanmu · ${S.players.length}/${meta.maxP} pemain${team ? ' (butuh 4 pemain)' : ''}</div>
    ${S.locked ? `<div class="mut" style="font-size:12px;margin-top:3px">${ic('shield-key-outline')} Masuk lewat link undangan tidak perlu password</div>` : ''}
    <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
      <button class="p" onclick="A.copyLink(this)">${ic('link-variant')} Salin link</button>
      <button class="g" onclick="A.shareLink(this)">${ic('share-variant')} Bagikan</button>
      <button onclick="A.copy(this)">${ic('content-copy')} Salin kode</button>
      ${!guest && S.players.length < meta.maxP ? `<button onclick="A.inviteModal()">${ic('account-plus')} Undang teman</button>` : ''}
      ${host ? `<button onclick="A.roomPassModal()">${ic(S.locked ? 'lock-reset' : 'lock-plus-outline')} ${S.locked ? 'Password' : 'Pasang password'}</button><button onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>` : ''}
    </div>
    ${themePickerHtml}
  </div>
  <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.25).toFixed(2)}s;cursor:pointer" onclick="A.viewProf('${p.id}')">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${team ? `<span class="team-tag t${idx % 2}">${idx % 2 === 0 ? 'Tim A' : 'Tim B'}</span>` : ''}${p.id === S.host ? ic('crown') : ''}${vPeers.has(p.id) ? ic('microphone') : ''}</div>`).join('')}</div>
  ${host ? `${!canStart ? `<div class="waitbox">${waitAnim}</div>` : ''}<button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${canStart ? '' : 'disabled'}>${!canStart ? `Tunggu minimal ${needPlayers} pemain` : ic('play') + ' Mulai ' + esc(meta.name)}</button>` : `<div class="waitbox">${waitAnim}<p class="mut" style="margin:0;text-align:center">Menunggu host memulai…</p></div>`}
  <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan Domino</button></div></div>`;
}

// ===== Dedicated Domino Tabletop Game Page Renderer =====
export function renderDominoGame({ el, S, room, pid, barInner, descMode, selIdx, sortMode, avatarIdOf, colOf, speakers, vPeers, rankBadge, ic, esc, st, IG, CA }) {
  const tileTh = getDomTileTheme(st);
  const tableTh = getDomTableTheme(st);
  const isPort = innerHeight > innerWidth;
  const team = isTeamMode(S);
  const target = targetOf(S);
  const play = S.status === 'playing';
  const meIdx = Math.max(0, S.players.findIndex((p) => p.id === pid));
  const me = S.players[meIdx] || S.players[0];
  const cur = S.players[S.turn] || S.players[0];
  const mine = play && cur && cur.id === pid && !me.w;
  const hand = me ? me.hand || [] : [];
  const canPlayAny = mine && hasLegalMove(S, hand);
  const boneLen = (S.boneyard && S.boneyard.length) || 0;
  const needDraw = mine && !canPlayAny && boneLen > 0;
  const needPass = mine && !canPlayAny && boneLen === 0;

  // Sort hand indices for display (preserve original index for playTile!)
  const ordered = hand.map((t, idx) => ({ t, idx, pips: tilePips(t), dbl: isDouble(t) }));
  if (sortMode === 'balak') {
    ordered.sort((a, b) => (Number(b.dbl) - Number(a.dbl)) || (b.pips - a.pips) || (tileB(b.t) - tileB(a.t)));
  } else {
    ordered.sort((a, b) => (a.pips - b.pips) || (tileA(a.t) - tileA(b.t)) || (tileB(a.t) - tileB(b.t)));
  }

  // Validate selected tile (for choosing Left vs Right when tile fits BOTH ends)
  let activeSel = selIdx != null && selIdx >= 0 && selIdx < hand.length ? selIdx : null;
  let selSides = activeSel != null && mine ? legalSides(S, hand[activeSel]) : [];
  if (selSides.length < 2) { activeSel = null; selSides = []; }
  const showDualSlots = activeSel != null && selSides.includes('L') && selSides.includes('R');

  // Seat positions for opponents relative to viewer (meIdx)
  const np = S.players.length;
  const posMap = np === 2 ? ['top'] : np === 3 ? ['left', 'right'] : ['left', 'top', 'right'];
  const oppSeatsHtml = [];
  for (let off = 1; off < np; off++) {
    const idx = (meIdx + off) % np;
    const p = S.players[idx];
    const pos = posMap[off - 1] || 'top';
    const isTurn = play && idx === S.turn;
    const aid = avatarIdOf(p);
    const avBody = aid ? `<img class="sav-av" src="${CA}/avatars/${aid}.svg" alt="" draggable="false">` : esc((p.name || '?')[0].toUpperCase());
    const sc = (S.scores && S.scores[p.id]) || 0;
    const isPartner = team && p.team === me.team;
    oppSeatsHtml.push(`<div class="dom-seat ${pos} ${isTurn ? 't' : ''} ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}">
      <div class="dom-sav" style="--c:${colOf(p)}">${avBody}<span class="dom-scnt">${p.hand.length}</span>${isTurn ? '<span class="tcd" id="tseat" aria-hidden="true"></span>' : ''}</div>
      <div class="dom-sinfo">
        <span class="dom-snm">${esc(p.name)}</span>
        <span class="dom-smeta">${team ? `<span class="dom-tbadge t${p.team}">${isPartner ? 'REKAN' : (p.team === 0 ? 'Tim A' : 'Tim B')}</span>` : ''}${target > 0 ? `<span class="dom-spts">${sc}/${target}</span>` : `<span>${p.hand.length} kartu</span>`}</span>
      </div>
    </div>`);
  }

  // Board Snake Chain Layout (prepared for in-place DOM patching)
  const board = S.board || [];
  const boardKey = `${room || ''}:${S.matchId || ''}:${S.round || 1}`;
  if (boardKey !== domBoardKey) {
    domCam = null;
    domSeenSeqs.clear();
    domHadBoard = false;
    domBoardKey = boardKey;
  }
  const emptyHtml = !board.length ? `<div class="dom-empty">
      <img src="${tileSvgUrl(S.mustTile || '66', tileTh)}" alt="" draggable="false">
      <b>${S.mustTile ? `Pembuka Wajib: ${tileLabel(S.mustTile)}` : 'Meja Siap Dibuka!'}</b>
      <small>${mine ? (S.mustTile ? `Ketuk kartu ${tileLabel(S.mustTile)} di tanganmu untuk memulai ronde.` : 'Pilih kartu bebas dari tanganmu sebagai pembuka ronde.') : `Menunggu ${esc(cur.name)} meletakkan kartu pembuka…`}</small>
    </div>` : '';
  const layout = board.length ? computeBoardLayout(
    board,
    S.anchorIdx || 0,
    isPort,
    showDualSlots ? { showL: true, showR: true, dbl: isDouble(hand[activeSel]), leftEnd: S.leftEnd, rightEnd: S.rightEnd } : null
  ) : null;

  // End indicator pills & boneyard pill
  const endsHtml = board.length ? `<div class="dom-hud-ends">
    <span class="dom-end-chip"><img src="${BASE}/ui/svg/chain_end_left.svg" alt="" draggable="false"> Kiri <b>${S.leftEnd}</b></span>
    <span class="dom-end-chip">Kanan <b>${S.rightEnd}</b> <img src="${BASE}/ui/svg/chain_end_right.svg" alt="" draggable="false"></span>
  </div>` : '';

  const boneHudHtml = (S.players.length < 4 || boneLen > 0) ? `<div class="dom-bone-pill ${needDraw ? 'need' : ''}">
    <img src="${BASE}/ui/svg/boneyard_pile.svg" alt="" draggable="false">
    <span>Cadangan: ${boneLen}</span>
  </div>` : '';

  // Status bubble (respects descMode: normal / short / off!)
  const fullMsg = !play ? '' : mine
    ? (showDualSlots ? `Kartu ${tileLabel(hand[activeSel])} cocok di kedua ujung! Pilih Pasang Kiri (${S.leftEnd}) atau Kanan (${S.rightEnd}).`
      : S.mustTile && !board.length ? `Giliranmu! Wajib buka ronde dengan ${tileLabel(S.mustTile)}.`
      : !board.length ? 'Giliranmu! Pilih kartu bebas untuk membuka ronde.'
      : canPlayAny ? `Giliranmu! Sambung angka ${S.leftEnd} atau ${S.rightEnd}.`
      : needDraw ? `Tidak ada kartu cocok · wajib ambil dari tumpukan cadangan (sisa ${boneLen}).`
      : 'Tidak ada kartu cocok · tekan Lewat giliran.')
    : `Giliran ${esc(cur.name)}…`;

  const shortMsg = !play ? '' : mine
    ? (showDualSlots ? `Pilih Kiri (${S.leftEnd}) / Kanan (${S.rightEnd})`
      : S.mustTile && !board.length ? `Buka ${tileLabel(S.mustTile)}`
      : canPlayAny ? `Giliranmu (${S.leftEnd} · ${S.rightEnd})`
      : needDraw ? `Ambil cadangan (${boneLen})`
      : 'Tekan Lewat')
    : esc(cur.name);

  const bubHtml = descMode === 'off' ? '' : `<div class="bub ${descMode === 'short' ? 'short' : ''}">
    ${play ? '<div id="twarn" class="twarn-bar" hidden></div>' : ''}
    <b>${descMode === 'short' ? shortMsg : fullMsg}</b>
    ${descMode === 'normal' ? `<small>${esc(S.log || '')}</small>` : ''}
    ${play ? '<div class="tbar" aria-hidden="true"><i id="tbarf"></i></div>' : ''}
  </div>`;

  // Action bar above player's hand
  const myPips = handPips(hand);
  const myScore = (S.scores && S.scores[pid]) || 0;
  const actsInnerHtml = `
    ${showDualSlots ? `<button type="button" class="dom-act-btn side-btn" onclick="A.domPlace(${activeSel},'L')">${ic('arrow-left-bold')} Kiri (${S.leftEnd})</button><button type="button" class="dom-act-btn side-btn" onclick="A.domPlace(${activeSel},'R')">Kanan (${S.rightEnd}) ${ic('arrow-right-bold')}</button><button type="button" class="dom-act-btn util-btn" onclick="A.domCancel()">Batal</button>` : ''}
    ${needDraw ? `<button type="button" class="dom-act-btn draw-btn" onclick="A.domDraw()"><img src="${BASE}/ui/svg/btn_boneyard_draw.svg" alt="" draggable="false"> Ambil Cadangan (${boneLen})</button>` : ''}
    ${needPass ? `<button type="button" class="dom-act-btn pass-btn" onclick="A.domPass()"><img src="${BASE}/ui/svg/btn_pass_lewat.svg" alt="" draggable="false"> Lewat Giliran</button>` : ''}
    <span class="dom-pip-badge" title="Total bulatan di tanganmu">Titik: <b>${myPips}</b>${target > 0 ? ` · Skor: <b>${myScore}/${target}</b>` : ''}</span>
    <button type="button" class="dom-act-btn util-btn" onclick="A.domSort()" title="Urutkan kartu di tangan"><img src="${BASE}/ui/svg/btn_sort_pips.svg" alt="" draggable="false"> ${sortMode === 'balak' ? 'Balak' : 'Urut'}</button>`;

  // Player hand tiles
  const handHtml = ordered.map(({ t, idx, dbl }) => {
    const sides = mine ? legalSides(S, t) : [];
    const playable = sides.length > 0;
    const isMust = playable && S.mustTile === t && !board.length;
    const isSel = activeSel === idx;
    const both = playable && sides.length === 2;
    const cls = !mine ? '' : isSel ? 'on sel' : isMust ? 'on must' : playable ? 'on' : 'off';
    return `<button type="button" class="dom-htile ${cls}" data-di="${idx}" onclick="A.domTap(${idx},this)" aria-label="Kartu ${tileLabel(t)}${dbl ? ' Balak' : ''}${playable ? ' bisa dimainkan' : ''}">
      <div class="dom-sp" style="${spriteCss(t, tileTh)}"></div>
      ${dbl ? `<img class="dom-balak-star" src="${BASE}/ui/svg/badge_balak_star.svg" alt="" draggable="false">` : ''}
      ${both && !isSel ? '<span class="dom-both-tag">2 Ujung</span>' : ''}
    </button>`;
  }).join('');

  // Finished Round / Match Victory Modal
  let finHtml = '';
  if (S.status === 'finished') {
    const info = computeDominoBadges(S, pid);
    const finBadgeIc = { crown: 'crown', flame: 'fire', bolt: 'flash', shield: 'shield-check', star: 'star' };
    const badgesHtml = info.badges.length
      ? `<div class="fbadges">${info.badges.map((b) => `<span class="fbadge ${b.tone}">${ic(finBadgeIc[b.icon] || 'star')} ${esc(b.label)}</span>`).join('')}</div>${info.highlight ? `<p class="fhi">${esc(info.highlight)}</p>` : ''}`
      : '';
    const meWon = info.viewerWon;
    const fxImg = S.endReason === 'gaple' ? `${BASE}/fx/webp/fx_gaple.webp` : (meWon ? `${BASE}/fx/webp/fx_domino_win.webp` : `${IG}/hud_overlays/banner_defeat.svg`);
    const title = S.matchOver
      ? (meWon ? (team ? 'Tim Kamu Juara Domino 2v2!' : 'Kamu Juara Domino Gaple!') : `${esc(S.winner)} Juara Domino!`)
      : (meWon ? `Menang Ronde ${S.round}! (+${S.roundPts} poin)` : `Ronde ${S.round} Dimenangkan ${esc(S.winner)}`);

    const rowsHtml = S.players.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99)).map((p) => {
      const pips = handPips(p.hand);
      const sc = (S.scores && S.scores[p.id]) || 0;
      const isWin = p.rank === 1;
      const hasBm = (S.balakMati || []).some((x) => x.id === p.id);
      const tilesMini = p.hand.length
        ? p.hand.map((t) => `<span class="dom-mini-tile" style="${spriteCss(t, tileTh)}" title="${tileLabel(t)}"></span>`).join('')
        : `<span class="mut" style="font-size:12px;font-weight:700;color:var(--G)">${ic('check-circle')} Kartu habis (Domino!)</span>`;
      return `<li class="dom-fin-row ${isWin ? 'win' : ''}">
        <div class="dom-fin-top">
          ${rankBadge(p.rank || 1)}
          <b>${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</b>
          ${team ? `<span class="team-tag t${p.team}">${p.team === 0 ? 'Tim A' : 'Tim B'}</span>` : ''}
          ${hasBm ? '<span class="dom-bm-pill">Balak Mati</span>' : ''}
          <span class="dom-fin-pts">${pips} titik${target > 0 ? ` · ${sc}/${target}` : ''}</span>
        </div>
        <div class="dom-fin-tiles">${tilesMini}</div>
      </li>`;
    }).join('');

    const solo = !!S.solo;
    const isHost = S.host === pid;
    const acts = isHost
      ? `<div class="row" style="justify-content:center;flex-wrap:wrap">
          ${!S.matchOver ? `<button class="p" data-sfx="none" onclick="A.nextRound(this)">${ic('play')} Ronde Berikutnya</button>` : ''}
          <button class="${!S.matchOver ? '' : 'p'}" onclick="A.again()">${!S.matchOver ? (solo ? 'Atur Bot' : 'Ke Lobi') : 'Main Lagi'}</button>
          <button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button>
          <button onclick="A.leave()">${solo ? 'Keluar' : 'Tutup room'}</button>
        </div>`
      : `<p class="mut" style="font-size:13px;margin:0 0 8px">Menunggu host melanjutkan…</p>
        <div class="row" style="justify-content:center;flex-wrap:wrap">
          <button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button>
          <button onclick="A.leave()">Keluar</button>
        </div>`;

    finHtml = `<div class="ov" id="finov"><div>
      <img class="finban" src="${fxImg}" alt="" draggable="false">
      <h2 style="margin:0 0 5px">${title}</h2>
      <p class="mut" style="margin:0 0 8px">${esc(S.log || '')}</p>
      ${badgesHtml}
      <ul class="dom-fin-list">${rowsHtml}</ul>
      <div class="fin-acts">${acts}</div>
    </div></div>`;
  }

  // Mount persistent Domino tabletop skeleton once; patch in-place so existing board tiles NEVER re-animate!
  let gmEl = el.querySelector('.dom-gm');
  if (!gmEl) {
    domViewCache = {};
    el.innerHTML = `<div class="dom-gm">
      <div class="dom-tbg" aria-hidden="true"><img id="domBgImg" src="${tableBgUrl(tableTh, isPort)}" alt="" draggable="false"></div>
      <div class="bar" id="gbar"></div>
      <div class="dom-arena" id="domArena">
        <div class="dom-seats" id="domSeats"></div>
        <div class="dom-board" id="domBoard"></div>
        <div id="domEndsWrap"></div>
        <div id="domBoneWrap"></div>
      </div>
      <div class="dom-me" id="gme">
        <div class="dom-mehead" id="domMeHead"></div>
        <div class="dom-acts" id="domActs"></div>
        <div class="dom-handw"><div class="dom-hand" id="domHand"></div></div>
      </div>
    </div>
    <div id="gmov"></div>`;
    gmEl = el.querySelector('.dom-gm');
    domViewCache.bgUrl = tableBgUrl(tableTh, isPort);
  }

  const bgUrl = tableBgUrl(tableTh, isPort);
  if (domViewCache.bgUrl !== bgUrl) {
    const bgImg = gmEl.querySelector('#domBgImg');
    if (bgImg) bgImg.src = bgUrl;
    domViewCache.bgUrl = bgUrl;
  }
  if (domViewCache.bar !== barInner) {
    const barEl = gmEl.querySelector('#gbar');
    if (barEl) barEl.innerHTML = barInner;
    domViewCache.bar = barInner;
  }
  const seatsHtml = oppSeatsHtml.join('');
  if (domViewCache.seats !== seatsHtml) {
    const seatsEl = gmEl.querySelector('#domSeats');
    if (seatsEl) seatsEl.innerHTML = seatsHtml;
    domViewCache.seats = seatsHtml;
  }
  if (domViewCache.ends !== endsHtml) {
    const ew = gmEl.querySelector('#domEndsWrap');
    if (ew) ew.innerHTML = endsHtml;
    domViewCache.ends = endsHtml;
  }
  if (domViewCache.bone !== boneHudHtml) {
    const bwEl = gmEl.querySelector('#domBoneWrap');
    if (bwEl) bwEl.innerHTML = boneHudHtml;
    domViewCache.bone = boneHudHtml;
  }

  const gmeEl = gmEl.querySelector('#gme');
  if (gmeEl) gmeEl.className = `dom-me ${mine ? 't' : ''} desc-${descMode}`;
  const meHeadHtml = `${bubHtml}${play ? `<div id="ttimer" class="ttimer" aria-live="polite" title="Sisa waktu giliran">${ic('timer-outline')}<span></span></div>` : ''}`;
  if (domViewCache.meHead !== meHeadHtml) {
    const mhEl = gmEl.querySelector('#domMeHead');
    if (mhEl) mhEl.innerHTML = meHeadHtml;
    domViewCache.meHead = meHeadHtml;
  }
  if (domViewCache.acts !== actsInnerHtml) {
    const actsEl = gmEl.querySelector('#domActs');
    if (actsEl) actsEl.innerHTML = actsInnerHtml;
    domViewCache.acts = actsInnerHtml;
  }
  if (domViewCache.hand !== handHtml) {
    const handEl = gmEl.querySelector('#domHand');
    if (handEl) {
      const prevScroll = handEl.scrollLeft;
      handEl.innerHTML = handHtml;
      handEl.scrollLeft = prevScroll;
    }
    domViewCache.hand = handHtml;
  }

  // Patch Domino Board in-place: keep existing .dom-btile nodes untouched, only animate brand-new tile!
  const boardEl = gmEl.querySelector('#domBoard');
  if (boardEl) {
    if (!board.length) {
      domCam = null;
      domSeenSeqs.clear();
      domHadBoard = false;
      if (domViewCache.empty !== emptyHtml || boardEl.querySelector('#domStage')) {
        boardEl.innerHTML = emptyHtml;
        domViewCache.empty = emptyHtml;
      }
    } else {
      domViewCache.empty = null;
      let stage = boardEl.querySelector('#domStage');
      if (!stage) {
        boardEl.innerHTML = '<div class="dom-stage" id="domStage"></div>';
        stage = boardEl.querySelector('#domStage');
      }
      stage.dataset.minx = String(layout.bounds.minX);
      stage.dataset.maxx = String(layout.bounds.maxX);
      stage.dataset.miny = String(layout.bounds.minY);
      stage.dataset.maxy = String(layout.bounds.maxY);

      const existingMap = new Map();
      stage.querySelectorAll('.dom-btile[data-seq]').forEach((node) => {
        existingMap.set(node.dataset.seq, node);
      });
      stage.querySelectorAll('.dom-slot').forEach((s) => s.remove());

      const wantSeqs = new Set(layout.tiles.map((t) => String(t.seq)));
      existingMap.forEach((node, seqKey) => {
        if (!wantSeqs.has(seqKey)) {
          node.remove();
          existingMap.delete(seqKey);
        }
      });

      const themeObj = DOM_TILE_THEMES[tileTh] || DOM_TILE_THEMES.gaple_indonesia;
      for (const t of layout.tiles) {
        const seqKey = String(t.seq);
        const leftPx = `${(t.cx - U / 2).toFixed(1)}px`;
        const topPx = `${(t.cy - L / 2).toFixed(1)}px`;
        const rotTf = `rotate(${t.rot}deg)`;
        let node = existingMap.get(seqKey);
        if (node) {
          if (node.style.left !== leftPx) node.style.left = leftPx;
          if (node.style.top !== topPx) node.style.top = topPx;
          if (node.style.transform !== rotTf) node.style.transform = rotTf;
          if (node.dataset.th !== tileTh || node.dataset.t !== t.t) {
            const sp = node.firstElementChild;
            if (sp) {
              sp.style.backgroundImage = `url('${themeObj.sheet}')`;
              sp.style.backgroundPosition = SPRITE_POS[t.t] || SPRITE_POS.back;
            }
            node.dataset.th = tileTh;
            node.dataset.t = t.t;
          }
        } else {
          node = document.createElement('div');
          const shouldAnim = (domHadBoard && !domSeenSeqs.has(seqKey)) || (!domHadBoard && board.length === 1 && !domSeenSeqs.has(seqKey));
          node.className = shouldAnim ? 'dom-btile fresh' : 'dom-btile';
          node.dataset.seq = seqKey;
          node.dataset.t = t.t;
          node.dataset.th = tileTh;
          node.style.left = leftPx;
          node.style.top = topPx;
          node.style.width = `${U}px`;
          node.style.height = `${L}px`;
          node.style.transform = rotTf;
          const sp = document.createElement('div');
          sp.className = 'dom-sp';
          sp.style.backgroundImage = `url('${themeObj.sheet}')`;
          sp.style.backgroundPosition = SPRITE_POS[t.t] || SPRITE_POS.back;
          if (shouldAnim) {
            sp.addEventListener('animationend', () => node.classList.remove('fresh'), { once: true });
          }
          node.appendChild(sp);
          stage.appendChild(node);
        }
        domSeenSeqs.add(seqKey);
      }
      domHadBoard = true;

      for (const sl of layout.slots) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dom-slot';
        btn.setAttribute('onclick', `A.domPlace(${activeSel},'${sl.side}')`);
        btn.setAttribute('aria-label', `Pasang di ujung ${sl.side === 'L' ? 'Kiri' : 'Kanan'}`);
        const tf = `rotate(${sl.rot}deg)`;
        const unrot = `rotate(${-sl.rot}deg)`;
        btn.style.left = `${(sl.cx - U / 2).toFixed(1)}px`;
        btn.style.top = `${(sl.cy - L / 2).toFixed(1)}px`;
        btn.style.width = `${U}px`;
        btn.style.height = `${L}px`;
        btn.style.setProperty('--slot-tf', tf);
        btn.style.transform = tf;
        const slotImg = sl.dbl ? `${BASE}/ui/svg/slot_drop_double.svg` : `${BASE}/ui/svg/slot_drop_valid.svg`;
        btn.innerHTML = `<img src="${slotImg}" alt="" draggable="false"><span class="dom-slot-lbl" style="--lbl-unrot:${unrot}">${esc(sl.label)}</span>`;
        stage.appendChild(btn);
      }

      fitDominoBoard({ force: false });
      if (boardEl.clientWidth < 40 || boardEl.clientHeight < 40) {
        requestAnimationFrame(() => fitDominoBoard({ force: false }));
      }
    }
  }

  if (domViewCache.fin !== finHtml) {
    const movEl = el.querySelector('#gmov');
    if (movEl) movEl.innerHTML = finHtml;
    domViewCache.fin = finHtml;
  }
}

// ===== Domino In-Game Menu Customizer Snippet (Tile, Table & Throw Style) =====
export function renderDominoMenuExtras(st, throwCfg = null) {
  const curTileTh = getDomTileTheme(st);
  const curTableTh = getDomTableTheme(st);
  const curThrow = (throwCfg && throwCfg.style) || 'glide';
  const throwOn = !throwCfg || throwCfg.on !== false;
  return `<section class="gm-card">
    <div class="gm-ch">
      <span class="gm-iic" style="background:linear-gradient(135deg,#0f9d58,#065f46);color:#fff"><i class="mdi mdi-palette-outline" aria-hidden="true"></i></span>
      <span class="gm-itxt"><b>Tampilan Batu &amp; Meja Domino</b><small>Ganti tema batu &amp; alas meja secara langsung</small></span>
    </div>
    <div class="dom-pills" style="margin-bottom:7px">${DOM_TILE_ORDER.map((k) => `<button type="button" class="dom-pill ${curTileTh === k ? 'sel' : ''}" onclick="A.domTileTheme('${k}',true)">${DOM_TILE_THEMES[k].n}</button>`).join('')}</div>
    <div class="dom-pills" style="margin-bottom:9px">${DOM_TABLE_ORDER.map((k) => `<button type="button" class="dom-pill ${curTableTh === k ? 'sel' : ''}" onclick="A.domTableTheme('${k}',true)">${DOM_TABLE_THEMES[k].n}</button>`).join('')}</div>
    <div class="mut" style="font-size:11.5px;font-weight:700;margin-bottom:5px">Gaya Lempar Batu Domino${throwOn ? '' : ' (Nonaktif)'}</div>
    <div class="dom-pills">${DOM_THROW_ORDER.map((k) => `<button type="button" class="dom-pill ${throwOn && curThrow === k ? 'sel' : ''}" onclick="A.domThrowStyle('${k}',true)">${DOM_THROW_STYLES[k].n}</button>`).join('')}</div>
  </section>`;
}

// ===== Domino Tabletop Shuffle & Deal Intro Animation =====
let domDealClean = null;
export function cancelDominoDealAnim() {
  if (domDealClean) {
    try { domDealClean(); } catch {}
    domDealClean = null;
  }
}

export function playDominoDealAnim({ S, pid, st, muted = false, volume = 0.85, onDone }) {
  cancelDominoDealAnim();
  const finishCb = typeof onDone === 'function' ? onDone : () => {};
  const boardEl = document.querySelector('#domBoard');
  const handEl = document.querySelector('#domHand');
  if (!boardEl || !handEl || !S || !Array.isArray(S.players) || !S.players.length) {
    finishCb();
    return;
  }
  const br = boardEl.getBoundingClientRect();
  if (br.width < 30 || br.height < 30) {
    finishCb();
    return;
  }

  const th = getDomTileTheme(st);
  const backUrl = tileSvgUrl('back', th);
  const cx = br.left + br.width / 2;
  const cy = br.top + br.height / 2;
  const np = S.players.length;
  const perPlayer = Math.max(1, Math.min(7, (S.players[0] && S.players[0].hand && S.players[0].hand.length) || 7));
  const total = perPlayer * np;
  const stagger = np >= 4 ? 26 : 34;
  const shufMs = 310;
  const flyMs = 250;

  const layer = document.createElement('div');
  layer.className = 'dom-deal-layer';
  layer.setAttribute('aria-hidden', 'true');

  const stack = document.createElement('div');
  stack.className = 'dom-deal-stack';
  stack.style.left = `${cx}px`;
  stack.style.top = `${cy}px`;
  stack.innerHTML = `<img src="${backUrl}" alt="" draggable="false"><img src="${backUrl}" alt="" draggable="false">`;
  layer.appendChild(stack);
  document.body.appendChild(layer);

  // Zero out opponent count badges so they tick up as each tile arrives
  const counts = new Map();
  document.querySelectorAll('.dom-seat[data-u] .dom-scnt').forEach((el) => {
    el.textContent = '0';
  });
  S.players.forEach((p) => counts.set(p.id, 0));

  const timers = [];
  let done = false;
  const cleanup = (reveal = false) => {
    if (done) return;
    done = true;
    timers.forEach((t) => clearTimeout(t));
    layer.remove();
    domDealClean = null;
    if (reveal) {
      // Restore accurate seat counts
      S.players.forEach((p) => {
        const badge = document.querySelector(`.dom-seat[data-u="${p.id}"] .dom-scnt`);
        if (badge) badge.textContent = String((p.hand && p.hand.length) || 0);
      });
      finishCb();
      // Staggered reveal on player hand tiles
      document.querySelectorAll('#domHand .dom-htile').forEach((el, k) => {
        el.classList.remove('dom-hdeal');
        el.style.animationDelay = `${k * 34}ms`;
        void el.offsetWidth;
        el.classList.add('dom-hdeal');
        setTimeout(() => {
          if (el.isConnected) {
            el.classList.remove('dom-hdeal');
            el.style.animationDelay = '';
          }
        }, 520 + k * 34);
      });
      // Spotlight round opener (Balak 6|6 holder or previous winner)
      const opener = S.players[S.turn];
      if (opener && opener.id !== pid) {
        const seat = document.querySelector(`.dom-seat[data-u="${opener.id}"]`);
        if (seat) {
          seat.classList.add('opener-glow');
          setTimeout(() => seat.classList.remove('opener-glow'), 950);
        }
      }
    }
  };
  domDealClean = () => cleanup(false);

  const targetOfPlayer = (p) => {
    if (p.id === pid) {
      const hr = handEl.getBoundingClientRect();
      return { x: hr.left + hr.width / 2, y: hr.top + hr.height * 0.62 };
    }
    const av = document.querySelector(`.dom-seat[data-u="${p.id}"] .dom-sav`);
    if (av) {
      const ar = av.getBoundingClientRect();
      return { x: ar.left + ar.width / 2, y: ar.top + ar.height / 2 };
    }
    return { x: cx, y: cy - 120 };
  };

  let landed = 0;
  for (let r = 0; r < perPlayer; r++) {
    for (let i = 0; i < np; i++) {
      const idx = r * np + i;
      const p = S.players[i];
      const delay = shufMs + idx * stagger;
      timers.push(setTimeout(() => {
        if (done) return;
        if (idx % 4 === 0) playDomSfx('sfx_domino_draw', { muted, volume: volume * 0.42, jitter: 0.08 });
        const dst = targetOfPlayer(p);
        const fx = cx - 18, fy = cy - 36;
        const tx = dst.x - 18, ty = dst.y - 36;
        const mx = (fx + tx) / 2 + (i % 2 === 0 ? -16 : 16);
        const my = Math.min(fy, ty) - 24;
        const rotEnd = p.id === pid ? ((r - 3) * 4) : (i % 2 === 0 ? -18 : 18);

        const tile = document.createElement('div');
        tile.className = 'dom-deal-fly';
        tile.innerHTML = `<img src="${backUrl}" alt="" draggable="false">`;
        layer.appendChild(tile);

        const anim = tile.animate([
          { transform: `translate3d(${fx.toFixed(1)}px,${fy.toFixed(1)}px,0) scale(0.92) rotate(0deg)`, opacity: 0.96 },
          { transform: `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) scale(1.1) rotate(${(rotEnd * 0.5).toFixed(1)}deg)`, opacity: 1, offset: 0.52 },
          { transform: `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(0.84) rotate(${rotEnd}deg)`, opacity: 0.85 }
        ], { duration: flyMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        const onLand = () => {
          tile.remove();
          if (done) return;
          if (p.id !== pid) {
            const nextC = (counts.get(p.id) || 0) + 1;
            counts.set(p.id, nextC);
            const badge = document.querySelector(`.dom-seat[data-u="${p.id}"] .dom-scnt`);
            if (badge) badge.textContent = String(nextC);
          }
          landed++;
          if (landed >= total) cleanup(true);
        };
        anim.finished.then(onLand).catch(onLand);
      }, delay));
    }
  }

  // Slide leftover central stack to Boneyard pill (2-3 players) or fade out (4 players)
  const stackOutDelay = shufMs + total * stagger;
  timers.push(setTimeout(() => {
    if (done || !stack.isConnected) return;
    const boneEl = document.querySelector('#domBoneWrap .dom-bone-pill');
    if (S.boneyard && S.boneyard.length > 0 && boneEl) {
      const br2 = boneEl.getBoundingClientRect();
      const dx = (br2.left + br2.width / 2) - cx;
      const dy = (br2.top + br2.height / 2) - cy;
      stack.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${dy.toFixed(1)}px)) scale(0.55)`, opacity: 0 }
      ], { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
    } else {
      stack.animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(0.7)' }], { duration: 180, fill: 'forwards' });
    }
  }, stackOutDelay));

  // Safety watchdog so dealing can never hang
  timers.push(setTimeout(() => cleanup(true), shufMs + total * stagger + flyMs + 420));
}
