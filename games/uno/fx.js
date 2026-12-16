// Card+ UNO — Lazy-Loaded Gameplay FX, Card Throw, Dealing Animation & 4-Phase GPU Swap/Pass Choreography
import { ellTable, ellPt, layoutTable, animRing, bindHS, seatDestRect, getRingState } from './ui.js?v=102';

const $ = (s) => document.querySelector(s);
const rect = (q) => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); };
const cwv = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')) || 58;

let drawTimers = [], finHold = false;
let swapLockUntil = 0, activeSwapClean = null, activePrevClean = null, swapHoldRing = false, deferredRingTa = null;

export const isFinHold = () => finHold;
export const hasSwapHoldRing = () => swapHoldRing;
export const hasActiveSwap = () => !!activeSwapClean;

export function setSwapHold(ta) {
  swapHoldRing = true;
  deferredRingTa = ta;
}

export function clearDrawTimers() {
  drawTimers.forEach(clearTimeout);
  drawTimers = [];
  finHold = false;
}

function later(fn, ms) {
  const id = setTimeout(fn, ms);
  drawTimers.push(id);
  return id;
}

export function isSwapLocked(swapCfg) {
  return !!(swapCfg && swapCfg.lock && performance.now() < swapLockUntil);
}

export function clearSwapPreview() {
  if (activePrevClean) { try { activePrevClean(); } catch {} activePrevClean = null; }
}

export function clearSwapAnim(keepRingHold = false) {
  swapLockUntil = 0;
  if (!keepRingHold) { swapHoldRing = false; deferredRingTa = null; }
  if (activeSwapClean) { const fn = activeSwapClean; activeSwapClean = null; try { fn(); } catch {} }
}

export function flushDeferredRing({ room, S, pid, followOn, GFX, tableBgSrc }) {
  const hadHold = swapHoldRing, dta = deferredRingTa;
  swapHoldRing = false; deferredRingTa = null;
  if (hadHold && room && S && S.status === 'playing' && getRingState().ringSeen) {
    animRing(dta, { S, pid, followOn, GFX, tableBgSrc });
  }
}

export function fly(from, to, html, delay, after, dur = 280, animOn = true) {
  if (!animOn || !from || !to || !from.width || !to.width) { after && after(); return; }
  const w = document.createElement('div'); w.innerHTML = html; const c = w.firstChild;
  c.classList.add('throw-fly');
  c.style.cssText += `;position:fixed;left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;margin:0;z-index:50;pointer-events:none;font-size:${to.width * 0.42}px;will-change:transform`;
  document.body.appendChild(c);
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2;
  c.animate([{ transform: `translate3d(${dx}px,${dy}px,0) scale(${from.width / to.width}) rotate(-10deg)` }, { transform: 'translate3d(0,0,0)' }], { duration: dur, delay, easing: 'cubic-bezier(.18,.86,.24,1)', fill: 'backwards' }).onfinish = () => { c.remove(); after && after(); };
}

export function throwCard({ from, t, c, col, side = 'L', mode = null, card, animOn = true }) {
  if (!animOn) return;
  const d = $('#disc'); if (!from || !t || !d || !from.width) return;
  const dr = d.getBoundingClientRect(); if (!dr.width) return;
  const w = document.createElement('div');
  w.className = 'throw-fly';
  w.style.cssText = `position:fixed;left:${dr.left}px;top:${dr.top}px;width:${dr.width}px;height:${dr.height}px;perspective:520px;pointer-events:none;z-index:50`;
  w.innerHTML = card(c, col, 'dtop', '', side, mode);
  const k = w.firstChild;
  k.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;font-size:${getComputedStyle(t).fontSize};will-change:transform`;
  document.body.appendChild(w); t.style.visibility = 'hidden';
  const dx = from.left + from.width / 2 - (dr.left + dr.width / 2), dy = from.top + from.height / 2 - (dr.top + dr.height / 2), sc = Math.max(0.38, from.width / dr.width);
  k.animate([
    { transform: `translate3d(${dx}px,${dy}px,0) scale(${sc}) rotateZ(-22deg) rotateX(42deg)` },
    { transform: `translate3d(${dx * 0.28}px,${dy * 0.28 - 26}px,96px) scale(${(1 + sc) / 2 + 0.1}) rotateZ(-6deg) rotateX(22deg)`, offset: 0.52 },
    { transform: t.dataset.rest || 'none' }
  ], { duration: 320, easing: 'cubic-bezier(.18,.88,.26,1)', fill: 'backwards' }).onfinish = () => { w.remove(); if (t.isConnected) t.style.visibility = ''; };
}

export function bumpSeatCnt(cntEl, val, mercy) {
  if (!cntEl) return;
  cntEl.textContent = String(val);
  if (!cntEl.classList.contains('sw-pcnt')) cntEl.className = 'cnt' + (mercy && val >= 25 ? ' out' : mercy && val >= 20 ? ' warn' : '');
  if (cntEl.animate) cntEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.32)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
}

export function showTableFx(rel, txt = '', sq = false, { IG, gfxAct = true, esc } = {}) {
  if (!gfxAct) return;
  const tbl = $('#tbl'); if (!tbl) return;
  const old = tbl.querySelector('.afx-pop'); if (old) old.remove();
  const d = document.createElement('div'); d.className = 'afx-pop' + (sq ? ' sq' : ''); d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<img src="${IG}/${rel}" alt="" draggable="false">${txt ? `<span class="afx-txt">${esc ? esc(txt) : txt}</span>` : ''}`;
  tbl.appendChild(d);
  setTimeout(() => d.remove(), 1160);
}

export function triggerCardFx(fc, mercy, lm = null, opts = {}) {
  if (!fc) return;
  if (fc[0] === 'W') {
    const wm = {
      WR: ['arrows/arrow_reverse_burst.svg', '', 1],
      W0: ['action_fx/fx_draw_burst.svg', '+10'],
      W6: ['action_fx/fx_draw_burst.svg', '+6'],
      WF: ['action_fx/fx_draw_burst.svg', '+4'],
      WT: ['action_fx/fx_draw_burst.svg', '+2'],
      WG: ['action_fx/fx_draw_burst.svg', '+2'],
      WC: ['action_fx/fx_draw_burst.svg', '+C'],
      WS: ['action_fx/fx_skip.svg', ''],
      W2: ['action_fx/fx_skip.svg', ''],
      WV: ['action_fx/fx_reverse.svg', ''],
      WX: ['arrows/arrow_swap_hands.svg', '', 1]
    }[fc];
    if (wm) showTableFx(wm[0], wm[1], !!wm[2], opts);
    return;
  }
  const v = fc.slice(1), n = lm && lm.n > 1 ? lm.n : 1;
  if (lm && lm.draw > 0) { showTableFx('action_fx/fx_draw_burst.svg', '+' + lm.draw, false, opts); return; }
  const vm = {
    S: ['action_fx/fx_skip.svg', n > 1 ? n + 'x' : ''],
    K: ['action_fx/fx_skip_everyone.svg', n > 1 ? n + 'x' : ''],
    R: ['action_fx/fx_reverse.svg', n > 1 ? n + 'x' : ''],
    M: ['action_fx/fx_discard_all.svg', n > 1 ? n + 'x' : ''],
    A: ['action_fx/fx_draw_burst.svg', '+' + n],
    D: ['action_fx/fx_draw_burst.svg', '+' + (2 * n)],
    F: ['action_fx/fx_draw_burst.svg', '+' + (4 * n)],
    E: ['action_fx/fx_draw_burst.svg', '+' + (5 * n)]
  }[v];
  if (vm) showTableFx(vm[0], vm[1], false, opts);
  else if (mercy && v === '0') showTableFx('arrows/arrow_pass_circle.svg', n > 1 ? n + 'x' : '', true, opts);
  else if (mercy && v === '7') showTableFx('arrows/arrow_swap_hands.svg', '', true, opts);
}

// ===== 4-Phase GPU Swap / Pass Choreography =====
function playSwapPhaseSfx(phase, arg, { mute, SWAP_CFG, SM, BGM }) {
  if (mute || !SWAP_CFG.sfx) return;
  try {
    if (phase === 'gather') { try { SM.play('card_shuffle', { volume: 0.42, pitch: 1.26 }); } catch {} }
    const ctx = (SM && SM.ctx) || (BGM && BGM.ctx);
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, vol = (SM ? SM.masterVolume : 0.85);
    if (phase === 'gather') {
      const len = Math.floor(ctx.sampleRate * 0.13), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = 2.4;
      flt.frequency.setValueAtTime(1100, now); flt.frequency.exponentialRampToValueAtTime(3000, now + 0.12);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol * 0.16, now + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination); src.start(now); src.stop(now + 0.14);
    } else if (phase === 'flight') {
      const dur = Math.max(0.22, Math.min(0.55, (arg && arg.dur ? arg.dur : 400) / 1000 * 0.86));
      const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = arg && arg.style === 'ghost' ? 3.4 : 1.9;
      flt.frequency.setValueAtTime(280, now);
      flt.frequency.exponentialRampToValueAtTime(arg && arg.style === 'ghost' ? 1350 : 960, now + dur * 0.48);
      flt.frequency.exponentialRampToValueAtTime(290, now + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol * 0.18, now + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination); src.start(now); src.stop(now + dur + 0.02);
      if (arg && arg.style === 'vortex') {
        const osc = ctx.createOscillator(), og = ctx.createGain(); osc.type = 'sine';
        osc.frequency.setValueAtTime(180, now); osc.frequency.exponentialRampToValueAtTime(420, now + dur * 0.5); osc.frequency.exponentialRampToValueAtTime(195, now + dur);
        og.gain.setValueAtTime(0.0001, now); og.gain.linearRampToValueAtTime(vol * 0.08, now + dur * 0.42); og.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(og); og.connect(ctx.destination); osc.start(now); osc.stop(now + dur + 0.02);
      }
    } else if (phase === 'impact') {
      const o1 = ctx.createOscillator(), g1 = ctx.createGain(); o1.type = 'sine';
      o1.frequency.setValueAtTime(160, now); o1.frequency.exponentialRampToValueAtTime(56, now + 0.11);
      g1.gain.setValueAtTime(0.0001, now); g1.gain.linearRampToValueAtTime(vol * 0.22, now + 0.01); g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      o1.connect(g1); g1.connect(ctx.destination); o1.start(now); o1.stop(now + 0.13);
      const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'triangle';
      o2.frequency.setValueAtTime(540, now + 0.01); o2.frequency.exponentialRampToValueAtTime(240, now + 0.065);
      g2.gain.setValueAtTime(0.0001, now + 0.01); g2.gain.linearRampToValueAtTime(vol * 0.11, now + 0.018); g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      o2.connect(g2); g2.connect(ctx.destination); o2.start(now + 0.01); o2.stop(now + 0.08);
    } else if (phase === 'reveal') {
      const delta = typeof arg === 'number' ? arg : 0;
      for (let k = 0; k < 3; k++) {
        setTimeout(() => { try { SM.play('card_hover', { volume: 0.4, pitch: 1.05 + k * 0.09 }); } catch {} }, k * 30);
      }
      const notes = delta < 0 ? [523.25, 659.25, 783.99] : delta > 0 ? [311.13, 261.63, 220] : [440, 587.33];
      notes.forEach((f, idx) => {
        const t0 = now + 0.04 + idx * (delta > 0 ? 0.065 : 0.045), o = ctx.createOscillator(), g = ctx.createGain();
        o.type = delta > 0 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol * (delta > 0 ? 0.11 : 0.09), t0 + 0.016); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.24);
      });
    }
  } catch {}
}

function mkProxyStack(cnt, backUrl, compact, showBadge) {
  const el = document.createElement('div');
  el.className = 'sw-stack' + (compact ? ' sm' : '');
  const bCls = cnt <= 3 ? ' small' : cnt >= 8 ? ' heavy' : '';
  const imgTag = backUrl ? `<img src="${backUrl}" alt="" draggable="false">` : '';
  el.innerHTML = `<span class="sw-lift" aria-hidden="true"></span><span class="sw-c sw-c1">${imgTag}</span><span class="sw-c sw-c2">${imgTag}</span><span class="sw-c sw-c3">${imgTag}</span>${showBadge && cnt > 0 ? `<span class="sw-badge${bCls}">&times;${cnt}</span>` : ''}`;
  return el;
}

function sampleMoveKeyframes(m, opts) {
  const { style, dir, centerPt, ellipse, w, h, compact } = opts;
  const hw = w / 2, hh = h / 2, p0 = m.fromPt, p1 = m.toPt, dx = p1.x - p0.x, dy = p1.y - p0.y, dist = Math.hypot(dx, dy) || 1;
  const frames = [], N = 18;
  const ptAt = (t) => {
    if (style === 'arc') {
      const nx = -dy / dist, ny = dx / dist, bend = Math.min(compact ? 56 : 128, Math.max(compact ? 34 : 50, dist * 0.38));
      const cx = (p0.x + p1.x) / 2 + nx * bend, cy = (p0.y + p1.y) / 2 + ny * bend, it = 1 - t;
      return { x: it * it * p0.x + 2 * it * t * cx + t * t * p1.x, y: it * it * p0.y + 2 * it * t * cy + t * t * p1.y, sc: 1 + 0.13 * Math.sin(Math.PI * t), rot: Math.sin(Math.PI * t) * 12 * (dx >= 0 ? 1 : -1) };
    }
    if (style === 'vortex') {
      const R = Math.min(compact ? 24 : 46, Math.max(compact ? 14 : 26, dist * 0.18));
      const a0 = Math.atan2(p0.y - centerPt.y, p0.x - centerPt.x);
      const spin = Math.PI * (dir || 1);
      const ex0 = centerPt.x + Math.cos(a0) * R, ey0 = centerPt.y + Math.sin(a0) * R;
      const ex1 = centerPt.x + Math.cos(a0 + spin) * R, ey1 = centerPt.y + Math.sin(a0 + spin) * R;
      if (t < 0.32) { const k = t / 0.32, e = k * k; return { x: p0.x + (ex0 - p0.x) * e, y: p0.y + (ey0 - p0.y) * e, sc: 1 + 0.15 * k, rot: 14 * k * (dir || 1) }; }
      if (t <= 0.68) { const k = (t - 0.32) / 0.36, ang = a0 + spin * k; return { x: centerPt.x + Math.cos(ang) * R, y: centerPt.y + Math.sin(ang) * R, sc: 1.15, rot: (14 + 180 * k) * (dir || 1) }; }
      const k = (t - 0.68) / 0.32, e = 1 - (1 - k) * (1 - k);
      return { x: ex1 + (p1.x - ex1) * e, y: ey1 + (p1.y - ey1) * e, sc: 1.15 - 0.15 * k, rot: (194 - 14 * k) * (dir || 1) };
    }
    if (style === 'ghost') {
      return { x: p0.x + dx * t, y: p0.y + dy * t, sc: 1 + 0.08 * Math.sin(Math.PI * t), rot: 9 * Math.sin(Math.PI * t) * (dx >= 0 ? 1 : -1) };
    }
    if (ellipse && typeof m.fromU === 'number' && typeof m.toU === 'number') {
      const sd = ellipse.screenDir || 1;
      let du = sd > 0 ? ((m.toU - m.fromU) % 1 + 1) % 1 : -(((m.fromU - m.toU) % 1 + 1) % 1);
      if (Math.abs(du) < 0.001) du = sd;
      const u = m.fromU + du * t;
      const [ox, oy] = ellPt(u, ellipse.a, ellipse.b, ellipse.cum);
      let x = ellipse.cx + ox, y = ellipse.cy + oy;
      if (t < 0.16) { const b = t / 0.16; x = p0.x + (x - p0.x) * b; y = p0.y + (y - p0.y) * b; }
      else if (t > 0.84) { const b = (1 - t) / 0.16; x = p1.x + (x - p1.x) * b; y = p1.y + (y - p1.y) * b; }
      const [ox2, oy2] = ellPt(u + 0.015 * sd, ellipse.a, ellipse.b, ellipse.cum);
      const lean = Math.max(-14, Math.min(14, (ox2 - ox) * 0.55));
      return { x, y, sc: 1 + 0.12 * Math.sin(Math.PI * t), rot: lean * Math.sin(Math.PI * t) };
    }
    const nx = -dy / dist, ny = dx / dist, bend = Math.min(compact ? 36 : 84, dist * 0.25) * (dir || 1);
    const cx = (p0.x + p1.x) / 2 + nx * bend, cy = (p0.y + p1.y) / 2 + ny * bend, it = 1 - t;
    return { x: it * it * p0.x + 2 * it * t * cx + t * t * p1.x, y: it * it * p0.y + 2 * it * t * cy + t * t * p1.y, sc: 1 + 0.12 * Math.sin(Math.PI * t), rot: 11 * Math.sin(Math.PI * t) * (dir || 1) };
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = ptAt(t);
    frames.push({ transform: `translate3d(${(p.x - hw).toFixed(1)}px,${(p.y - hh).toFixed(1)}px,0) scale(${p.sc.toFixed(3)}) rotate(${p.rot.toFixed(1)}deg)` });
  }
  return frames;
}

export function playSwapVisual(opts, deps) {
  const { GFX, SWAP_CFG, SWAP_SPEEDS, mute, SM, BGM } = deps;
  const sfxDep = { mute, SWAP_CFG, SM, BGM };
  const {
    layerHost, isFixed = true, kind = 'swap', dir = 1, moves = [], centerPt, ellipse = null, backImg = '',
    localHandEl = null, localOriginPt = null, localOldCnt = 0, localNewCnt = 0,
    seatMap = new Map(), ringEl = null, tblEl = null, compact = false, onDone = null, lockInput = false
  } = opts;
  if (!layerHost || !moves.length) { onDone && onDone(); return () => {}; }
  const reduced = !GFX.anim;
  const mul = (SWAP_SPEEDS[SWAP_CFG.speed] || SWAP_SPEEDS.normal).mul;
  const style = kind === 'swap' ? SWAP_CFG.swapStyle : SWAP_CFG.passStyle;
  const timers = [], nodes = [], cleanEls = [];
  const wait = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  let finished = false;
  const layer = document.createElement('div');
  layer.className = 'swap-fx-layer' + (isFixed ? ' fixed' : '');
  layer.setAttribute('aria-hidden', 'true');
  layerHost.appendChild(layer);
  nodes.push(layer);
  const cleanup = (cancelled = false) => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    nodes.forEach((n) => { if (n && n.isConnected) n.remove(); });
    cleanEls.forEach(([el, cls]) => { if (el && el.isConnected) el.classList.remove(cls); });
    if (localHandEl && localHandEl.isConnected) localHandEl.classList.remove('sw-hidden');
    if (lockInput) {
      swapLockUntil = 0;
      const gme = $('#gme'); if (gme) gme.classList.remove('swap-locked');
    }
    onDone && onDone(cancelled);
  };
  const cancel = () => cleanup(true);

  if (reduced) {
    seatMap.forEach((info) => {
      if (info.sav) { info.sav.classList.add('sw-glow'); cleanEls.push([info.sav, 'sw-glow']); }
      if (info.cnt) bumpSeatCnt(info.cnt, info.newCnt, info.mercy);
    });
    if (localHandEl && localHandEl.animate) localHandEl.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    playSwapPhaseSfx('impact', null, sfxDep);
    wait(() => cleanup(false), 240);
    return cancel;
  }

  const dGather = Math.round(200 * mul);
  const dFlight = Math.round((style === 'ghost' ? 340 : style === 'vortex' ? 450 : 410) * mul);
  const dImpact = Math.round(140 * mul);
  const dReveal = Math.round(240 * mul);
  const stagger = (kind === 'pass' && style === 'wave') ? Math.min(45, Math.max(26, Math.round(38 * mul * Math.min(1, 7 / Math.max(1, moves.length))))) : 0;
  const maxDelay = stagger * Math.max(0, moves.length - 1);
  const totalDur = dGather + maxDelay + dFlight + dImpact + (localHandEl && SWAP_CFG.reveal ? dReveal : 40);

  if (lockInput && SWAP_CFG.lock) {
    swapLockUntil = performance.now() + totalDur + 70;
    const gme = $('#gme'); if (gme) { gme.classList.add('swap-locked'); cleanEls.push([gme, 'swap-locked']); }
  }

  const glowCls = kind === 'swap' && style === 'ghost' ? 'sw-ghost-glow' : 'sw-glow';
  seatMap.forEach((info) => {
    if (info.sav) { info.sav.classList.add(glowCls); cleanEls.push([info.sav, glowCls]); }
    if (info.cnt && typeof info.oldCnt === 'number') info.cnt.textContent = String(info.oldCnt);
  });
  if (localHandEl) localHandEl.classList.add('sw-hidden');
  playSwapPhaseSfx('gather', null, sfxDep);

  const swW = compact ? 30 : 46, swH = compact ? 45 : 69;
  const gatherNodes = [];
  if (localHandEl && localOriginPt && localOldCnt > 0) {
    const nG = Math.min(localOldCnt, compact ? 4 : 6), spread = compact ? 16 : 30;
    for (let g = 0; g < nG; g++) {
      const gc = document.createElement('div');
      gc.className = 'sw-gather-c' + (compact ? ' sm' : '');
      if (backImg) gc.innerHTML = `<img src="${backImg}" alt="" draggable="false">`;
      layer.appendChild(gc); gatherNodes.push(gc);
      const off = (g - (nG - 1) / 2) * spread;
      const sx = localOriginPt.x - swW / 2 + off, sy = localOriginPt.y - swH / 2 + Math.abs(off) * 0.08;
      const ex = localOriginPt.x - swW / 2, ey = localOriginPt.y - swH / 2;
      gc.animate([
        { transform: `perspective(520px) translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) rotate(${(off * 0.28).toFixed(1)}deg) rotateY(0deg) scale(1)`, opacity: 1 },
        { transform: `perspective(520px) translate3d(${ex.toFixed(1)}px,${ey.toFixed(1)}px,0) rotate(0deg) rotateY(180deg) scale(.86)`, opacity: 0.95 }
      ], { duration: dGather, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    }
  }

  wait(() => {
    gatherNodes.forEach((n) => n.remove());
    playSwapPhaseSfx('flight', { dur: dFlight, style }, sfxDep);

    if (kind === 'pass') {
      if (tblEl) { tblEl.classList.add('sw-pass-glow'); cleanEls.push([tblEl, 'sw-pass-glow']); }
      if (ringEl && ringEl.animate) {
        ringEl.animate([{ transform: 'rotate(0deg) scale(1)' }, { transform: `rotate(${(dir || 1) * 110}deg) scale(1.16)`, offset: 0.5 }, { transform: `rotate(${(dir || 1) * 180}deg) scale(1)` }], { duration: dFlight + maxDelay, easing: 'ease-in-out' });
      }
    }

    if (kind === 'swap' && style === 'ghost' && moves.length >= 2) {
      const a = moves[0].fromPt, b = moves[0].toPt, len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      const beam = document.createElement('div');
      beam.className = 'sw-beam' + (compact ? ' sm' : '');
      beam.style.width = len.toFixed(1) + 'px';
      layer.appendChild(beam);
      beam.animate([
        { transform: `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(0)`, opacity: 0 },
        { transform: `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(1)`, opacity: 0.95, offset: 0.28 },
        { transform: `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(1)`, opacity: 0.85, offset: 0.72 },
        { transform: `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(0)`, opacity: 0 }
      ], { duration: dFlight + 80, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => beam.remove();
    }

    if (kind === 'swap' && style === 'arc' && moves.length >= 2) {
      const mx = (moves[0].fromPt.x + moves[0].toPt.x) / 2, my = (moves[0].fromPt.y + moves[0].toPt.y) / 2;
      wait(() => {
        const cr = document.createElement('div');
        cr.className = 'sw-cross' + (compact ? ' sm' : '');
        cr.innerHTML = '<span>&#8644;</span>';
        layer.appendChild(cr);
        cr.animate([
          { transform: `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%) scale(.45)`, opacity: 0 },
          { transform: `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%) scale(1.18)`, opacity: 1, offset: 0.38 },
          { transform: `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%) scale(.88)`, opacity: 0 }
        ], { duration: Math.round(220 * mul), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = () => cr.remove();
      }, Math.round(dFlight * 0.42));
    }

    if (kind === 'swap' && style === 'vortex') {
      wait(() => {
        const vr = document.createElement('div');
        vr.className = 'sw-vortex' + (compact ? ' sm' : '');
        layer.appendChild(vr);
        vr.animate([
          { transform: `translate3d(${centerPt.x.toFixed(1)}px,${centerPt.y.toFixed(1)}px,0) translate(-50%,-50%) scale(.45) rotate(0deg)`, opacity: 0 },
          { transform: `translate3d(${centerPt.x.toFixed(1)}px,${centerPt.y.toFixed(1)}px,0) translate(-50%,-50%) scale(1.12) rotate(${180 * (dir || 1)}deg)`, opacity: 0.92, offset: 0.5 },
          { transform: `translate3d(${centerPt.x.toFixed(1)}px,${centerPt.y.toFixed(1)}px,0) translate(-50%,-50%) scale(.6) rotate(${360 * (dir || 1)}deg)`, opacity: 0 }
        ], { duration: Math.round(dFlight * 0.68), easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => vr.remove();
      }, Math.round(dFlight * 0.22));
    }

    let impactSoundPlayed = false;
    moves.forEach((m, mi) => {
      const delay = mi * stagger;
      const frames = sampleMoveKeyframes(m, { style, dir, centerPt, ellipse, w: swW, h: swH, compact });
      const stack = mkProxyStack(m.cnt, backImg, compact, SWAP_CFG.badge);
      layer.appendChild(stack);
      const lift = stack.querySelector('.sw-lift');
      if (lift) lift.animate([{ opacity: 0.22 }, { opacity: 1, offset: 0.5 }, { opacity: 0.28 }], { duration: dFlight, delay, easing: 'ease-in-out', fill: 'both' });

      if (kind === 'swap' && style === 'ghost') {
        for (let tIdx = 1; tIdx <= 2; tIdx++) {
          const tr = mkProxyStack(0, backImg, compact, false);
          tr.classList.add('sw-trail');
          layer.appendChild(tr);
          const trFrames = frames.map((f, idx) => ({ ...f, opacity: idx === 0 || idx === frames.length - 1 ? 0 : (tIdx === 1 ? 0.42 : 0.2) }));
          tr.animate(trFrames, { duration: dFlight, delay: delay + tIdx * 34, easing: 'cubic-bezier(.25,.08,.2,1)', fill: 'both' }).onfinish = () => tr.remove();
        }
      }

      const anim = stack.animate(frames, {
        duration: dFlight,
        delay,
        easing: style === 'vortex' ? 'linear' : style === 'ghost' ? 'cubic-bezier(.22,.08,.18,1)' : 'cubic-bezier(.34,.04,.22,1)',
        fill: 'both'
      });

      anim.onfinish = () => {
        if (finished) { stack.remove(); return; }
        if (!impactSoundPlayed) { impactSoundPlayed = true; playSwapPhaseSfx('impact', null, sfxDep); }
        const dstInfo = seatMap.get(m.toId);
        if (dstInfo && dstInfo.cnt) bumpSeatCnt(dstInfo.cnt, dstInfo.newCnt, dstInfo.mercy);
        const lx = (m.toPt.x - swW / 2).toFixed(1), ly = (m.toPt.y - swH / 2).toFixed(1);
        stack.animate([
          { transform: `translate3d(${lx}px,${ly}px,0) scale(1.06)`, opacity: 1 },
          { transform: `translate3d(${lx}px,${ly}px,0) scale(.91)`, opacity: 1, offset: 0.48 },
          { transform: `translate3d(${lx}px,${ly}px,0) scale(1.04)`, opacity: 0 }
        ], { duration: dImpact, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }).onfinish = () => stack.remove();
      };
    });
  }, dGather);

  const revealAt = dGather + maxDelay + dFlight + Math.round(dImpact * 0.65);
  wait(() => {
    if (localHandEl && localHandEl.isConnected) {
      localHandEl.classList.remove('sw-hidden');
      if (SWAP_CFG.reveal) {
        const cards = [...localHandEl.querySelectorAll('.c')].slice(0, 14);
        if (cards.length) {
          const hr = localHandEl.getBoundingClientRect();
          const hcx = hr.left + hr.width / 2;
          const rects = cards.map((c) => c.getBoundingClientRect());
          const cardStag = Math.min(26, Math.max(16, Math.round(200 * mul / Math.max(1, cards.length))));
          cards.forEach((c, idx) => {
            const cr = rects[idx], dxC = hcx - (cr.left + cr.width / 2);
            c.animate([
              { transform: `perspective(640px) translate3d(${dxC.toFixed(1)}px,16px,0) scale(.84) rotateY(-88deg)`, opacity: 0.15 },
              { transform: 'perspective(640px) translate3d(0,0,0) scale(1) rotateY(0deg)', opacity: 1 }
            ], { duration: dReveal, delay: idx * cardStag, easing: 'cubic-bezier(.22,1.22,.36,1)', fill: 'backwards' });
          });
        }
      }
      playSwapPhaseSfx('reveal', localNewCnt - localOldCnt, sfxDep);
    }
  }, revealAt);

  wait(() => cleanup(false), totalDur + 40);
  return cancel;
}

export function runSwapAnim(prev, next, sw, deps) {
  const { pid, SWAP_CFG, isMercy, followOn, backSrc, tableBgSrc, onFlushRing } = deps;
  clearSwapAnim(true);
  if (!sw || !Array.isArray(sw.moves) || !sw.moves.length || !SWAP_CFG.on) return false;
  const tbl = $('#tbl'); if (!tbl) return false;
  const rs = getRingState();
  const m = rs.tblM && rs.tblM.t.isConnected ? rs.tblM : layoutTable(tableBgSrc);
  const tblR = tbl.getBoundingClientRect();
  const handEl = $('.hand');
  const handR = handEl && handEl.offsetWidth ? handEl.getBoundingClientRect() : null;
  const seatPts = new Map(), seatMap = new Map(), seatU = new Map();
  const mercy = isMercy(next);
  const oldById = new Map(prev.players.map((p) => [p.id, p]));
  const newById = new Map(next.players.map((p) => [p.id, p]));
  const involved = new Set();
  sw.moves.forEach((mv) => { involved.add(mv.from); involved.add(mv.to); });
  involved.forEach((uid) => {
    const sxEl = tbl.querySelector(`.sx[data-u="${uid}"]`);
    const sav = sxEl && sxEl.querySelector('.sav');
    const cnt = sxEl && sxEl.querySelector('.cnt');
    if (sav) { const r = sav.getBoundingClientRect(); seatPts.set(uid, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }
    if (sxEl && m && m.n) seatU.set(uid, (((+sxEl.dataset.r / m.n + rs.ringRot / 360) % 1) + 1) % 1);
    const op = oldById.get(uid), np2 = newById.get(uid);
    seatMap.set(uid, { sav, cnt, oldCnt: op ? op.hand.length : 0, newCnt: np2 ? np2.hand.length : 0, mercy });
  });
  const localInvolved = involved.has(pid) && !!handR;
  const localOrigin = handR ? { x: handR.left + handR.width / 2, y: handR.top + handR.height * 0.46 } : null;
  const ptOf = (uid) => (uid === pid && localOrigin) ? localOrigin : (seatPts.get(uid) || { x: tblR.left + tblR.width / 2, y: tblR.top + tblR.height / 2 });
  let ordered = sw.moves.slice();
  if (sw.kind === 'pass' && SWAP_CFG.passStyle === 'wave') {
    const np = next.players.length, startI = prev.turn || 0, stepD = sw.dir === -1 ? -1 : 1;
    const rankOf = new Map();
    for (let k = 0; k < np; k++) {
      const pObj = next.players[((startI + k * stepD) % np + np) % np];
      if (pObj) rankOf.set(pObj.id, k);
    }
    ordered.sort((a, b) => (rankOf.get(a.from) ?? 99) - (rankOf.get(b.from) ?? 99));
  }
  const moves = ordered.map((mv) => ({ fromId: mv.from, toId: mv.to, cnt: mv.cnt, fromPt: ptOf(mv.from), toPt: ptOf(mv.to), fromU: seatU.get(mv.from), toU: seatU.get(mv.to) }));
  const centerPt = { x: tblR.left + tblR.width / 2, y: tblR.top + tblR.height / 2 };
  const ellipse = sw.kind === 'pass' && m ? { cx: tblR.left + m.W / 2, cy: tblR.top + m.H / 2, a: m.a, b: m.b, cum: m.cum, screenDir: (followOn ? -1 : 1) * (sw.dir || 1) } : null;
  const oldMe = oldById.get(pid), newMe = newById.get(pid);
  const myOut = moves.find((x) => x.fromId === pid), myIn = moves.find((x) => x.toId === pid);
  let doneHandled = false;
  const myClean = playSwapVisual({
    layerHost: document.body, isFixed: true, kind: sw.kind, dir: sw.dir || 1, moves, centerPt, ellipse,
    backImg: backSrc(next, false),
    localHandEl: localInvolved ? handEl : null,
    localOriginPt: localInvolved ? localOrigin : null,
    localOldCnt: myOut ? myOut.cnt : (oldMe ? oldMe.hand.length : 0),
    localNewCnt: myIn ? myIn.cnt : (newMe ? newMe.hand.length : 0),
    seatMap, ringEl: tbl.querySelector('.ringb'), tblEl: tbl, compact: false, lockInput: true,
    onDone: (cancelled) => {
      if (doneHandled) return;
      doneHandled = true;
      if (activeSwapClean === myClean) activeSwapClean = null;
      if (!cancelled && onFlushRing) onFlushRing();
    }
  }, deps);
  activeSwapClean = myClean;
  return true;
}

export function runSwapPreview(kind = 'swap', deps) {
  const { SWAP_CFG, toast } = deps;
  if (activePrevClean) { try { activePrevClean(); } catch {} activePrevClean = null; }
  const box = $('#sw-prev'); if (!box) return;
  if (!SWAP_CFG.on) { toast('Aktifkan animasi tukar kartu dulu untuk melihat pratinjau'); return; }
  const br = box.getBoundingClientRect();
  const seatNodes = [...box.querySelectorAll('.sw-pseat')];
  if (seatNodes.length < 4) return;
  const pts = {}, seatMap = new Map();
  const baseCounts = kind === 'swap' ? { p0: 2, p1: 5, p2: 11, p3: 6 } : { p0: 3, p1: 8, p2: 2, p3: 10 };
  const nextCounts = kind === 'swap' ? { p0: 11, p1: 5, p2: 2, p3: 6 } : { p0: 10, p1: 3, p2: 8, p3: 2 };
  const involvedPrev = new Set(kind === 'swap' ? ['p0', 'p2'] : ['p0', 'p1', 'p2', 'p3']);
  seatNodes.forEach((el) => {
    const id = el.dataset.sp, r = el.getBoundingClientRect();
    pts[id] = { x: r.left - br.left + r.width / 2, y: r.top - br.top + r.height / 2 };
    const cntEl = el.querySelector('.sw-pcnt');
    if (involvedPrev.has(id)) seatMap.set(id, { sav: el, cnt: cntEl, oldCnt: baseCounts[id], newCnt: nextCounts[id], mercy: false });
  });
  const handEl = box.querySelector('.sw-phand');
  const hr = handEl ? handEl.getBoundingClientRect() : null;
  const localOrigin = hr ? { x: hr.left - br.left + hr.width / 2, y: hr.top - br.top + hr.height / 2 } : pts.p0;
  const cx = br.width / 2, cy = br.height * 0.44, a = br.width * 0.37, b = br.height * 0.31, cum = ellTable(a, b);
  const moves = kind === 'swap'
    ? [
      { fromId: 'p0', toId: 'p2', fromPt: localOrigin, toPt: pts.p2, cnt: baseCounts.p0 },
      { fromId: 'p2', toId: 'p0', fromPt: pts.p2, toPt: localOrigin, cnt: baseCounts.p2 }
    ]
    : [
      { fromId: 'p0', toId: 'p1', fromPt: localOrigin, toPt: pts.p1, cnt: baseCounts.p0, fromU: 0, toU: 0.25 },
      { fromId: 'p1', toId: 'p2', fromPt: pts.p1, toPt: pts.p2, cnt: baseCounts.p1, fromU: 0.25, toU: 0.5 },
      { fromId: 'p2', toId: 'p3', fromPt: pts.p2, toPt: pts.p3, cnt: baseCounts.p2, fromU: 0.5, toU: 0.75 },
      { fromId: 'p3', toId: 'p0', fromPt: pts.p3, toPt: localOrigin, cnt: baseCounts.p3, fromU: 0.75, toU: 1 }
    ];
  activePrevClean = playSwapVisual({
    layerHost: box, isFixed: false, kind, dir: 1, moves,
    centerPt: { x: cx, y: cy },
    ellipse: kind === 'pass' ? { cx, cy, a, b, cum, screenDir: 1 } : null,
    backImg: 'uno_no_mercy_assets/svg/back.svg',
    localHandEl: handEl, localOriginPt: localOrigin,
    localOldCnt: baseCounts.p0, localNewCnt: nextCounts.p0,
    seatMap, ringEl: box.querySelector('.sw-pring'), tblEl: box, compact: true, lockInput: false,
    onDone: () => { activePrevClean = null; }
  }, deps);
}

// ===== UNO Dealing Intro Animation =====
export function runUnoDealAnim({ S, pid, GFX, isExpress, backCard, card, sfx, onDone }) {
  const pile = rect('#dp'), np = S.players.length, w = cwv() * 0.5;
  if (!pile) { onDone && onDone(); return; }
  document.querySelectorAll('.sx .cnt').forEach((e) => { if (!e.querySelector('.mdi')) e.textContent = '0'; });
  const initCards = isExpress(S) ? 5 : 7;
  const per = initCards * np, gap = Math.max(20, Math.min(52, 1200 / per)), cnt = Array(np).fill(0);
  let landed = 0, done = false;
  const finishDeal = () => {
    if (done) return;
    done = true;
    const el = $('#app');
    if (el) el.classList.remove('dealing', 'dealrun');
    S.players.forEach((p, i) => { const c = $(`.sx[data-p="${i}"] .cnt`); if (c && !c.querySelector('.mdi') && !p.rank && !p.elim) c.textContent = p.hand.length; });
    document.querySelectorAll('.hand .c').forEach((e, k) => { e.style.animation = `cpop .35s ${k * 45}ms cubic-bezier(.2,.9,.3,1.5) backwards`; setTimeout(() => { e.style.animation = ''; }, 900 + k * 45); });
    const t = $('#disc .c:last-child');
    if (t && S.discard.length) throwCard({ from: rect('#dp'), t, c: S.discard[S.discard.length - 1], col: S.color === 'W' ? '' : S.color, side: S.side || 'L', mode: S.mode, card, animOn: GFX.anim });
    sfx('play');
    onDone && onDone();
  };
  setTimeout(finishDeal, per * gap + 900);
  sfx('deal');
  if (per * gap > 750) setTimeout(() => sfx('deal'), 560);
  const target = (i) => {
    const me = S.players[i].id === pid, r = me ? rect('.hand') : rect(`.sx[data-p="${i}"] .sav`);
    if (!r) return null;
    const cx = r.left + r.width / 2, cy = me ? r.top + r.height * 0.72 : r.top + r.height / 2;
    return { left: cx - w / 2, top: cy - w * 0.75, width: w, height: w * 1.5 };
  };
  for (let r = 0; r < initCards; r++) {
    for (let i = 0; i < np; i++) {
      const k = r * np + i;
      fly(pile, target(i), backCard(S, 'mini', '', false), k * gap, () => {
        landed++;
        const c = $(`.sx[data-p="${i}"] .cnt`);
        if (c) c.textContent = ++cnt[i];
        if (landed >= per) finishDeal();
      }, 230, GFX.anim);
    }
  }
}

// ===== UNO State-Diff FX Handler =====
export function runUnoFx(a, b, deps) {
  const {
    pid, GFX, SWAP_CFG, SWAP_SPEEDS, mute, SM, BGM, IG, ic, esc,
    isFlip, isMercy, isAllWild, face, card, backCard, backSrc, cardActionId,
    sfx, sfxCardAction, followOn, tableBgSrc, getLastRect, clearLastRect, onFlushRing
  } = deps;
  const fxOpts = { IG, gfxAct: GFX.act, esc };
  const me = b.players.findIndex((p) => p.id === pid), ap = a.turn, sd = b.side || 'L', mercy = isMercy(b), allwild = isAllWild(b);
  if (a.players.length !== b.players.length) {
    sfx(b.players.length > a.players.length ? 'join' : 'leave');
    if (b.status === 'finished' && me >= 0 && b.players[me].rank) setTimeout(sfx, 300, b.players[me].l || b.players[me].elim ? 'lose' : 'win');
    return;
  }
  const recycled = b.draw.length > a.draw.length && a.discard.length > 2 && b.discard.length <= 2;
  if (recycled) sfx('shuffle');
  if (a.needCol && !b.needCol && ap !== me) sfx('wild_col');
  if (a.roul && !b.roul) { sfx('roulette'); showTableFx('color_indicators/color_roulette_wheel.svg', '', true, fxOpts); }
  if (!a.roul && b.roul && b.roul.to === pid) setTimeout(sfx, 260, 'urgent');
  const lm = b.lastMulti && b.lastMulti.n > 1 ? b.lastMulti : null;
  const flipped = isFlip(b) && a.side && b.side && a.side !== b.side;
  const multiFlip = isFlip(b) && !!(lm && lm.flips > 0);
  const cardPlayed = b.discard.length > a.discard.length || (b.discard.length === 1 && a.discard.length > 1 && !b.drew && a.players[ap] && b.players[ap] && b.players[ap].hand.length !== a.players[ap].hand.length);
  const lastDisc = cardPlayed && b.discard.length ? face(b.discard[b.discard.length - 1], sd) : '';
  const isSwapPlay = lastDisc === 'WX' || (mercy && lastDisc && lastDisc[0] !== 'W' && (lastDisc.slice(1) === '7' || lastDisc.slice(1) === '0'));
  const hasSwapAnim = !!(b.lastSwap && SWAP_CFG.on && b.status === 'playing');
  if (b.status !== 'playing') clearSwapAnim();
  if (flipped || multiFlip) {
    sfx('play');
    setTimeout(() => sfxCardAction('flip', { flipToSide: b.side === 'D' ? 'dark' : 'light' }), 70);
    setTimeout(() => showTableFx('action_fx/fx_flip.svg', multiFlip && lm.flips > 1 ? lm.flips + 'x' : '', false, fxOpts), 80);
    if (GFX.anim) { const gm = $('.gm'); if (gm) { gm.classList.add('flipping'); setTimeout(() => gm.classList.remove('flipping'), 460); } }
    clearLastRect();
  } else if (cardPlayed && b.discard.length) {
    const raw = b.discard[b.discard.length - 1], fc = lastDisc, t = $('#disc .c:last-child');
    const lr = getLastRect();
    const from = ap === me && lr ? lr : rect(`.sx[data-p="${ap}"] .sav`);
    clearLastRect();
    if (lm && lm.n > 1) {
      const visN = Math.min(lm.n, 4, b.discard.length), discRect = rect('#disc');
      for (let j = 0; j < visN - 1; j++) {
        const cRaw = b.discard[b.discard.length - visN + j];
        later(() => {
          sfx('play');
          if (from && discRect) fly(from, discRect, card(cRaw, '', '', '', sd, b.mode), 0, null, 210, GFX.anim);
        }, j * 50);
      }
      later(() => {
        throwCard({ from, t, c: raw, col: b.color === 'W' ? '' : b.color, side: sd, mode: b.mode, card, animOn: GFX.anim });
        sfx('play');
      }, (visN - 1) * 50);
    } else {
      throwCard({ from, t, c: raw, col: b.color === 'W' ? '' : b.color, side: sd, mode: b.mode, card, animOn: GFX.anim });
      sfx('play');
    }
    const actId = cardActionId(fc, mercy);
    const skipWildDup = actId === 'wild' && (allwild || ap === me);
    if (actId && !skipWildDup && !(hasSwapAnim && (actId === 'swap' || actId === 'pass_all' || actId === 'wild_forced_swap'))) setTimeout(() => sfxCardAction(actId), 75);
    if (!hasSwapAnim || !isSwapPlay) setTimeout(() => triggerCardFx(fc, mercy, lm, fxOpts), 85);
  }
  if (hasSwapAnim) runSwapAnim(a, b, b.lastSwap, { pid, GFX, SWAP_CFG, SWAP_SPEEDS, mute, SM, BGM, isMercy, followOn, backSrc, tableBgSrc, onFlushRing });

  const drawTasks = [];
  b.players.forEach((p, i) => {
    const o = a.players[i]; if (!o) return;
    const justElim = p.elim && !o.elim;
    if (justElim) {
      const cards = Array.isArray(p.ec) && p.ec.length ? p.ec : Array(Math.max(1, 25 - o.hand.length)).fill('');
      drawTasks.push({ i, p, o, cards, g: cards.length, elim: true });
    } else {
      const g = p.hand.length - o.hand.length;
      if (g > 0 && !isSwapPlay) drawTasks.push({ i, p, o, cards: p.hand.slice(o.hand.length), g, elim: false });
    }
    if (!justElim && p.hand.length === 1 && (o.hand.length > 1 || lastDisc === 'WX')) setTimeout(sfx, 180, 'uno');
  });
  let maxEnd = 0;
  const needHold = drawTasks.some((t) => t.elim) || (b.status === 'finished' && drawTasks.some((t) => t.g >= 2));
  if (needHold && b.status === 'finished') {
    finHold = true;
    const fo = $('#finov'); if (fo) fo.style.display = 'none';
  }
  drawTasks.forEach(({ i, p, o, cards, g, elim }) => {
    const gap = g <= 4 ? 115 : g <= 10 ? 85 : Math.max(55, Math.round(950 / g)), flyDur = 230;
    const seatEl = document.querySelector(`.sx[data-p="${i}"]`), cntEl = seatEl && seatEl.querySelector('.cnt');
    if (seatEl && elim) {
      seatEl.classList.remove('elim');
      if (cntEl) { cntEl.className = 'cnt' + (mercy && o.hand.length >= 20 ? ' warn' : ''); cntEl.textContent = String(o.hand.length); }
    } else if (cntEl) {
      cntEl.textContent = String(o.hand.length);
    }
    if (i === me && elim) {
      const sp = $('.spec'), handEl = $('.hand');
      if (sp) sp.style.display = 'none';
      if (handEl) {
        const prevHtml = o.hand.map((c, idx) => card(c, '', '', idx ? 'style="margin-left:8px"' : '', sd, b.mode)).join('');
        const newHtml = cards.map((c, k) => c ? card(c, '', '', `data-ed="${k}" style="margin-left:8px;visibility:hidden"`, sd, b.mode) : backCard(b, '', `data-ed="${k}" style="margin-left:8px;visibility:hidden"`, false)).join('');
        handEl.innerHTML = prevHtml + newHtml; bindHS(GFX.anim);
      }
    } else if (i === me && !elim) {
      for (let k = 0; k < g; k++) {
        const t = document.querySelector(`.hand [data-i="${p.hand.length - g + k}"]`);
        if (t) t.style.visibility = 'hidden';
      }
    }
    for (let k = 0; k < g; k++) {
      later(() => {
        sfx('draw', { jitter: 0.04 });
        const nextCnt = o.hand.length + k + 1;
        if (mercy && nextCnt >= 20 && nextCnt < 25) sfx(nextCnt >= 23 ? 'urgent' : 'tick');
        if (i === me) {
          const t = elim ? document.querySelector(`.hand [data-ed="${k}"]`) : document.querySelector(`.hand [data-i="${p.hand.length - g + k}"]`);
          if (t) {
            t.scrollIntoView({ block: 'nearest', inline: 'center' });
            const cHtml = cards[k] ? card(cards[k], '', '', '', sd, b.mode) : backCard(b, '', '', false);
            fly(rect('#dp'), t.getBoundingClientRect(), cHtml, 0, () => {
              t.style.visibility = '';
              t.style.animation = 'cpop .24s ease-out';
              bumpSeatCnt(cntEl, nextCnt, mercy);
            }, flyDur, GFX.anim);
          } else bumpSeatCnt(cntEl, nextCnt, mercy);
        } else {
          const dst = seatDestRect(i, b, pid, followOn);
          if (dst) fly(rect('#dp'), dst, backCard(b, 'mini', '', false), 0, () => bumpSeatCnt(cntEl, nextCnt, mercy), flyDur, GFX.anim);
          else bumpSeatCnt(cntEl, nextCnt, mercy);
        }
      }, k * gap);
    }
    const finishAt = (g - 1) * gap + flyDur;
    if (elim) {
      maxEnd = Math.max(maxEnd, finishAt + 560);
      later(() => {
        sfx(i === me ? 'lose' : 'catch');
        if (seatEl) {
          seatEl.classList.add('elim');
          const sav = seatEl.querySelector('.sav');
          if (sav && sav.animate) sav.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 360 });
          if (cntEl) { cntEl.className = 'cnt out'; cntEl.innerHTML = ic('skull'); }
        }
        if (i === me) {
          const handEl = $('.hand'), sp = $('.spec');
          if (handEl && handEl.animate) {
            handEl.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(14px)' }], { duration: 260, fill: 'forwards' }).onfinish = () => {
              handEl.getAnimations().forEach((x) => x.cancel());
              handEl.innerHTML = ''; bindHS(GFX.anim);
              if (sp) sp.style.display = '';
            };
          } else { if (handEl) { handEl.innerHTML = ''; bindHS(GFX.anim); } if (sp) sp.style.display = ''; }
        }
      }, finishAt + 420);
    } else {
      maxEnd = Math.max(maxEnd, finishAt + 120);
      later(() => {
        if (cntEl && !p.elim && !p.rank) cntEl.textContent = String(p.hand.length);
        if (i === me) for (let k = 0; k < g; k++) { const t = document.querySelector(`.hand [data-i="${p.hand.length - g + k}"]`); if (t) t.style.visibility = ''; }
      }, finishAt + 80);
    }
  });
  if (finHold) {
    later(() => { finHold = false; const fo = $('#finov'); if (fo) fo.style.display = ''; }, maxEnd + 160);
  }
  const mp = b.players[me], mo = a.players[me];
  if (b.players.some((p, i) => i !== me && !p.hand.length && !p.elim && a.players[i] && a.players[i].hand.length)) setTimeout(sfx, 180, 'uno');
  if (b.status === 'finished') { if (mp && mp.rank) later(() => sfx(mp.l || mp.elim ? 'lose' : 'win'), finHold ? maxEnd + 140 : 280); }
  else if (mp && mo && !mp.hand.length && !mp.elim && mo.hand.length) setTimeout(sfx, 260, 'win');
  else if (b.turn === me && a.turn !== me) setTimeout(sfx, 160, 'turn');
}
