// Card+ Domino Gaple — Lazy-Loaded FX, 4 Throw Styles, Foley SFX & Dealing Animation
import {
  DOM_TILE_THEMES,
  DOM_THROW_STYLES,
  getDomTileTheme,
  tileSvgUrl,
  getDomCamScale
} from './ui.js?v=102';

const BASE = 'card_plus_domino_assets';
const U = 38;
const L = 76;

// ===== Domino Foley WAV SFX Player =====
const sfxBufs = new Map();
let domAudioCtx = null;
let sfxPreloaded = false;
const DOM_SFX_IDS = [
  'sfx_domino_place_normal', 'sfx_domino_place_balak', 'sfx_domino_draw',
  'sfx_domino_shuffle', 'sfx_domino_select', 'sfx_domino_pass_lewat',
  'sfx_domino_gaple_lock', 'sfx_domino_win_fanfare', 'sfx_domino_lose_soft'
];

export function preloadDominoSfx(tileTheme = 'gaple_indonesia') {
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
  if (!sfxPreloaded) preloadDominoSfx();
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

// ===== 4 Configurable Domino Throw Animations =====
let domLocalThrowRect = null;

export function clearDomThrowFX() {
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

  const isSpecial = !!(move.bigBalak || move.isLast || move.isLock);
  let style = DOM_THROW_STYLES[conf.style] ? conf.style : 'glide';
  if (conf.autoFinisher && isSpecial) style = 'finisher';

  const sc = getDomCamScale();
  const w = U * sc;
  const h = L * sc;
  const endCx = dstRect.left + dstRect.width / 2;
  const endCy = dstRect.top + dstRect.height / 2;
  const startCx = srcRect.left + srcRect.width / 2;
  const startCy = srcRect.top + srcRect.height / 2;
  const dx = startCx - endCx;
  const dy = startCy - endCy;
  const dist = Math.hypot(dx, dy) || 1;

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
      S.players.forEach((p) => {
        const badge = document.querySelector(`.dom-seat[data-u="${p.id}"] .dom-scnt`);
        if (badge) badge.textContent = String((p.hand && p.hand.length) || 0);
      });
      finishCb();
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

  timers.push(setTimeout(() => cleanup(true), shufMs + total * stagger + flyMs + 420));
}
