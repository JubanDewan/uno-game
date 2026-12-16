// Card+ UNO — Lazy-Loaded Mode/Rules Picker, Lobby, Tabletop Renderer, Elliptical Layout, Scrollbar & Drag-to-Play

const RX = 40;
const RY = 38;
let ellC = { k: '', cum: null };
let tblM = null, tblRO = null, tblROEl = null, tblRaf = 0;
let hsRO = null, hsROEl = null;
let ringRot = 0, ringRaf = 0, ringSeen = false, ringSpinning = false;
let gameDomCache = {};
let dragSt = null, suppressTapUntil = 0, dragBound = false;
let dragCtxGetter = null;

const $ = (s) => document.querySelector(s);
const rect = (q) => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); };
const cwv = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')) || 58;

export function ellTable(a, b) {
  const k = Math.round(a) + 'x' + Math.round(b);
  if (ellC.k === k) return ellC.cum;
  const N = 360, cum = [0];
  let x0 = 0, y0 = b;
  for (let i = 1; i <= N; i++) {
    const f = Math.PI / 2 + i / N * 2 * Math.PI, x = a * Math.cos(f), y = b * Math.sin(f);
    cum.push(cum[i - 1] + Math.hypot(x - x0, y - y0));
    x0 = x; y0 = y;
  }
  ellC = { k, cum };
  return cum;
}

export function ellPt(u, a, b, cum) {
  const L = cum[cum.length - 1], s = (((u % 1) + 1) % 1) * L;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= s) lo = m; else hi = m;
  }
  const t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
  const f = Math.PI / 2 + ((lo + t) / (cum.length - 1)) * 2 * Math.PI;
  return [a * Math.cos(f), b * Math.sin(f)];
}

export function getRingState() {
  return { ringRot, ringSeen, ringSpinning, tblM };
}

export function resetUnoViewState({ keepRingSeen = false } = {}) {
  gameDomCache = {};
  cancelAnimationFrame(ringRaf);
  ringSpinning = false;
  if (!keepRingSeen) ringSeen = false;
  if (hsRO) { hsRO.disconnect(); hsROEl = null; }
  cancelCardDrag();
}

export function clearUnoDomCache() {
  gameDomCache = {};
}

export function setRingSeenFalse() {
  ringSeen = false;
}

export function isTapSuppressed() {
  return performance.now() < suppressTapUntil;
}

// ===== Drag-to-Play (Geser Kartu ke Atas) =====
function clearDragClasses(st) {
  const d = $('#disc'); if (d) d.classList.remove('drag-active', 'drop-ready');
  const h = $('.hand'); if (h) h.classList.remove('dragging-hand');
  if (st && st.el && st.el.isConnected) st.el.classList.remove('dragging');
}

export function cancelCardDrag() {
  if (!dragSt) return;
  const st = dragSt; dragSt = null;
  if (st.ghost) st.ghost.remove();
  clearDragClasses(st);
}

export function bindUnoCardDrag(getCtx) {
  dragCtxGetter = getCtx;
  if (dragBound) return;
  dragBound = true;

  document.addEventListener('pointerdown', (e) => {
    if (!dragCtxGetter) return;
    if (e.button && e.button !== 0) return;
    const c = dragCtxGetter();
    if (!c || c.isSwapLocked() || c.hasModalOpen()) return;
    if (!c.canStartDrag()) return;
    const el = e.target && e.target.closest && e.target.closest('.hand .c.on,.hand .c.sel');
    if (!el) return;
    const idx = Number(el.dataset.i);
    if (!Number.isInteger(idx)) return;
    cancelCardDrag();
    dragSt = { el, idx, pid: e.pointerId, x0: e.clientX, y0: e.clientY, lastY: e.clientY, lastT: performance.now(), vy: 0, mode: 'pending', ghost: null, r: el.getBoundingClientRect(), ready: false };
  }, { passive: true });

  document.addEventListener('pointermove', (e) => {
    if (!dragSt || e.pointerId !== dragSt.pid || !dragCtxGetter) return;
    const c = dragCtxGetter();
    const st = dragSt, dx = e.clientX - st.x0, dy = e.clientY - st.y0, now = performance.now(), dt = Math.max(8, now - st.lastT);
    st.vy = (e.clientY - st.lastY) / dt; st.lastY = e.clientY; st.lastT = now;
    if (st.mode === 'pending') {
      if (Math.hypot(dx, dy) < 16) return;
      if (dy < -14 && Math.abs(dy) >= Math.abs(dx) * 1.15) {
        st.mode = 'drag';
        st.r = st.el.getBoundingClientRect();
        const g = st.el.cloneNode(true);
        g.classList.remove('on', 'off', 'sel', 'stk-cand');
        g.classList.add('drag-card');
        g.removeAttribute('onclick'); g.removeAttribute('onkeydown'); g.removeAttribute('role'); g.removeAttribute('tabindex');
        const selCards = c.getSelCards();
        if (selCards.length > 1 && selCards.includes(st.idx)) {
          g.querySelectorAll('.sord').forEach((x) => x.remove());
          const b = document.createElement('span'); b.className = 'sord top'; b.textContent = selCards.length + 'x'; g.appendChild(b);
        }
        g.style.cssText = `position:fixed;left:${st.r.left}px;top:${st.r.top}px;width:${st.r.width}px;height:${st.r.height}px;margin:0;z-index:65;pointer-events:none;font-size:${getComputedStyle(st.el).fontSize}`;
        document.body.appendChild(g);
        st.ghost = g;
        st.el.classList.add('dragging');
        const d = $('#disc'); if (d) d.classList.add('drag-active');
        const h = $('.hand'); if (h) h.classList.add('dragging-hand');
        try { st.el.setPointerCapture(e.pointerId); } catch {}
        c.sfx('hover', { pitch: 1.1, volume: 0.7 });
      } else {
        dragSt = null; return;
      }
    }
    if (st.mode !== 'drag' || !st.ghost) return;
    const rot = Math.max(-16, Math.min(16, dx * 0.085));
    const prog = Math.max(0, Math.min(1, -dy / 130));
    const sc = 1.08 + prog * 0.14;
    st.ghost.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
    const d = $('#disc'), dr = d && d.getBoundingClientRect();
    let nearDisc = false;
    if (dr && dr.width) {
      const cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
      const rad = Math.max(dr.width, dr.height) * 0.95 + 42;
      nearDisc = Math.hypot(e.clientX - cx, e.clientY - cy) <= rad;
    }
    const thresh = -Math.min(92, innerHeight * 0.135);
    const isReady = nearDisc || dy <= thresh || (st.vy < -0.55 && dy < -34);
    if (isReady !== st.ready) {
      st.ready = isReady;
      st.ghost.classList.toggle('ready', isReady);
      if (d) d.classList.toggle('drop-ready', isReady);
      if (isReady) {
        c.sfx('select', { volume: 0.35, pitch: 1.18 });
        try { if (navigator.vibrate) navigator.vibrate(14); } catch {}
      }
    }
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (dragSt && dragSt.mode === 'drag') e.preventDefault();
  }, { passive: false });

  const endCardDrag = (e) => {
    if (!dragSt || e.pointerId !== dragSt.pid || !dragCtxGetter) return;
    const c = dragCtxGetter();
    const st = dragSt; dragSt = null;
    if (st.mode !== 'drag') return;
    suppressTapUntil = performance.now() + 360;
    const dy = e.clientY - st.y0;
    const willPlay = e.type === 'pointerup' && (st.ready || (st.vy < -0.5 && dy < -30));
    const d = $('#disc'); if (d) d.classList.remove('drag-active', 'drop-ready');
    const h = $('.hand'); if (h) h.classList.remove('dragging-hand');
    if (willPlay) {
      const dropRect = st.ghost ? st.ghost.getBoundingClientRect() : st.r;
      if (st.ghost) st.ghost.remove();
      if (st.el && st.el.isConnected) st.el.classList.remove('dragging');
      c.onDragPlay(st.idx, dropRect);
      return;
    }
    const g = st.ghost;
    if (g && c.isAnimOn() && g.animate) {
      const from = g.style.transform || 'none';
      g.animate([{ transform: from }, { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)' }], { duration: 180, easing: 'cubic-bezier(.2,.9,.3,1.25)', fill: 'forwards' }).onfinish = () => {
        g.remove(); if (st.el && st.el.isConnected) st.el.classList.remove('dragging');
      };
    } else {
      if (g) g.remove(); if (st.el && st.el.isConnected) st.el.classList.remove('dragging');
    }
  };
  document.addEventListener('pointerup', endCardDrag, { passive: true });
  document.addEventListener('pointercancel', endCardDrag, { passive: true });
}

// ===== Hand Scrollbar, Combo Mate Hover Preview & Offscreen Edge Indicators =====
export function bindHS(animOn = true) {
  const h = $('.hand'), t = $('.hs'), i = t && t.firstChild;
  if (!h || !i) return;
  const hw = h.parentElement && h.parentElement.classList.contains('handw') ? h.parentElement : null;
  const indL = hw && hw.querySelector('.hand-ind.left'), indR = hw && hw.querySelector('.hand-ind.right');
  let hoverCard = null;
  const updateMateEdges = () => {
    if (!indL || !indR) return;
    const isSel = !!h.querySelector('.c.sel');
    const targets = isSel ? h.querySelectorAll('.c.stk-cand') : h.querySelectorAll('.c.cmb-mate');
    if (!targets.length || h.scrollWidth - h.clientWidth <= 2) {
      indL.hidden = true; indR.hidden = true;
      if (hw) hw.classList.remove('edge-l', 'edge-r', 'edge-sel', 'edge-hov');
      return;
    }
    const hr = h.getBoundingClientRect();
    let lc = 0, rc = 0;
    targets.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.right < hr.left + 16) lc++;
      else if (r.left > hr.right - 16) rc++;
    });
    const modeCls = isSel ? 'sel' : 'hov';
    indL.dataset.mode = modeCls; indR.dataset.mode = modeCls;
    indL.hidden = !lc; indR.hidden = !rc;
    if (lc) { indL.innerHTML = `<span class="hi-ar" aria-hidden="true">←</span>+${lc} lagi`; indL.setAttribute('aria-label', `Geser ke kiri, ada ${lc} kartu pasangan lagi`); }
    if (rc) { indR.innerHTML = `+${rc} lagi<span class="hi-ar" aria-hidden="true">→</span>`; indR.setAttribute('aria-label', `Geser ke kanan, ada ${rc} kartu pasangan lagi`); }
    if (hw) {
      hw.classList.toggle('edge-l', lc > 0);
      hw.classList.toggle('edge-r', rc > 0);
      hw.classList.toggle('edge-sel', isSel && (lc > 0 || rc > 0));
      hw.classList.toggle('edge-hov', !isSel && (lc > 0 || rc > 0));
    }
  };
  const clearHoverMates = () => {
    if (!hoverCard && !h.querySelector('.c.cmb-mate')) return;
    hoverCard = null;
    h.querySelectorAll('.c.cmb-mate').forEach((el) => el.classList.remove('cmb-mate'));
    updateMateEdges();
  };
  const setHoverMates = (cardEl) => {
    if (cardEl === hoverCard) return;
    h.querySelectorAll('.c.cmb-mate').forEach((el) => el.classList.remove('cmb-mate'));
    hoverCard = cardEl || null;
    if (hoverCard && !h.querySelector('.c.sel')) {
      const sv = hoverCard.dataset.sv;
      if (sv) {
        h.querySelectorAll('.c[data-sv]').forEach((el) => {
          if (el !== hoverCard && el.dataset.sv === sv) el.classList.add('cmb-mate');
        });
      }
    }
    updateMateEdges();
  };
  const metrics = () => {
    const maxScroll = Math.max(0, h.scrollWidth - h.clientWidth);
    const trackW = t.clientWidth || 1;
    const rawW = h.scrollWidth > 0 ? trackW * (h.clientWidth / h.scrollWidth) : trackW;
    const thumbW = Math.max(Math.min(34, trackW * 0.5), Math.min(trackW, rawW));
    const maxThumb = Math.max(0, trackW - thumbW);
    return { maxScroll, trackW, thumbW, maxThumb };
  };
  const u = () => {
    const { maxScroll, thumbW, maxThumb } = metrics();
    const show = maxScroll > 2;
    t.style.visibility = show ? 'visible' : 'hidden';
    t.classList.toggle('active', show);
    const ratio = show ? Math.max(0, Math.min(1, h.scrollLeft / maxScroll)) : 0;
    i.style.width = thumbW.toFixed(1) + 'px';
    i.style.transform = `translate3d(${(ratio * maxThumb).toFixed(1)}px,0,0)`;
    t.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    updateMateEdges();
  };
  if (!h.dataset.hsBound) {
    h.dataset.hsBound = '1';
    h.addEventListener('scroll', u, { passive: true });
    h.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const c = e.target && e.target.closest ? e.target.closest('.c.has-cmb') : null;
      if (c && h.contains(c)) setHoverMates(c);
      else if (hoverCard) clearHoverMates();
    });
    h.addEventListener('pointerout', (e) => {
      if (e.pointerType === 'touch' || !hoverCard) return;
      const rel = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.c.has-cmb') : null;
      if (!rel || !h.contains(rel)) clearHoverMates();
    });
    h.addEventListener('pointerleave', clearHoverMates);
    h.addEventListener('pointerdown', clearHoverMates, { passive: true });
    const jumpMate = (dir) => {
      const hr = h.getBoundingClientRect();
      const cands = [...h.querySelectorAll('.c.stk-cand')];
      if (!cands.length) return;
      let pick = null;
      if (dir < 0) {
        for (let k = cands.length - 1; k >= 0; k--) { if (cands[k].getBoundingClientRect().right < hr.left + 16) { pick = cands[k]; break; } }
      } else {
        for (let k = 0; k < cands.length; k++) { if (cands[k].getBoundingClientRect().left > hr.right - 16) { pick = cands[k]; break; } }
      }
      if (pick) pick.scrollIntoView({ behavior: animOn ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
      else h.scrollBy({ left: dir * Math.max(120, h.clientWidth * 0.55), behavior: animOn ? 'smooth' : 'auto' });
    };
    if (indL) indL.addEventListener('click', () => jumpMate(-1));
    if (indR) indR.addEventListener('click', () => jumpMate(1));
    const onWheel = (e) => {
      const maxScroll = h.scrollWidth - h.clientWidth;
      if (maxScroll <= 2) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      h.scrollLeft += d;
    };
    h.addEventListener('wheel', onWheel, { passive: false });
    t.addEventListener('wheel', onWheel, { passive: false });
    let drag = null;
    const applyClientX = (clientX, grabOff) => {
      const { maxScroll, maxThumb } = metrics();
      if (maxScroll <= 2 || maxThumb <= 0) return;
      const tr = t.getBoundingClientRect();
      const x = Math.max(0, Math.min(maxThumb, clientX - (tr.left + t.clientLeft) - grabOff));
      h.scrollLeft = (x / maxThumb) * maxScroll;
      u();
    };
    t.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const { maxScroll, thumbW } = metrics();
      if (maxScroll <= 2) return;
      e.preventDefault(); e.stopPropagation();
      const ir = i.getBoundingClientRect();
      const onThumb = e.clientX >= ir.left - 6 && e.clientX <= ir.right + 6;
      const grabOff = onThumb ? (e.clientX - ir.left) : (thumbW / 2);
      drag = { pid: e.pointerId, grabOff };
      t.classList.add('drag');
      try { t.setPointerCapture(e.pointerId); } catch {}
      if (!onThumb) applyClientX(e.clientX, grabOff);
    });
    t.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      e.preventDefault();
      applyClientX(e.clientX, drag.grabOff);
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      drag = null; t.classList.remove('drag');
      try { if (t.hasPointerCapture(e.pointerId)) t.releasePointerCapture(e.pointerId); } catch {}
    };
    t.addEventListener('pointerup', endDrag);
    t.addEventListener('pointercancel', endDrag);
    t.addEventListener('keydown', (e) => {
      const maxScroll = h.scrollWidth - h.clientWidth;
      if (maxScroll <= 2) return;
      const step = Math.max(80, h.clientWidth * 0.35);
      if (e.key === 'ArrowRight') { e.preventDefault(); h.scrollLeft += step; }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); h.scrollLeft -= step; }
      else if (e.key === 'Home') { e.preventDefault(); h.scrollLeft = 0; }
      else if (e.key === 'End') { e.preventDefault(); h.scrollLeft = maxScroll; }
    });
  }
  if (typeof ResizeObserver === 'function') {
    if (!hsRO) hsRO = new ResizeObserver(() => { const hh = $('.hand'), tt = $('.hs'); if (hh && tt && tt._syncHS) tt._syncHS(); });
    if (hsROEl !== h) { hsRO.disconnect(); hsRO.observe(h); hsROEl = h; }
  }
  t._syncHS = u;
  u();
  requestAnimationFrame(u);
}

// ===== Elliptical Table & Rotating Turn Ring Layout =====
export function layoutTable(tableBgSrc) {
  const t = $('#tbl'); if (!t) { tblM = null; return null; }
  const fi = $('.tbg .felt-img');
  if (fi && fi.dataset.id && tableBgSrc) {
    const u = tableBgSrc(fi.dataset.id, innerHeight > innerWidth);
    if (fi.getAttribute('src') !== u) fi.setAttribute('src', u);
  }
  const n = +t.dataset.n, W = t.clientWidth, H = t.clientHeight;
  if (!W || !H) { tblM = null; return null; }
  const cs = getComputedStyle(t), mx = parseFloat(cs.getPropertyValue('--mx')) || 44, my = parseFloat(cs.getPropertyValue('--my')) || 52;
  const a = Math.max(60, W / 2 - mx), b = Math.max(40, H / 2 - my), cum = ellTable(a, b);
  const ss = Math.max(0.5, Math.min(1, cum[cum.length - 1] / n / 108));
  t.style.setProperty('--ss', ss.toFixed(3));
  const land = matchMedia('(orientation:landscape) and (max-height:520px)').matches;
  const av = land ? Math.min(36, Math.max(28, H * 0.15)) : 48;
  const ext = Math.max(av * 0.61 + (land ? 11 : 27), av * 0.61 + 12) * ss;
  const half = b - ext - 4;
  const cw = Math.max(20, Math.min(land ? 31 : 46, (2 * half - (land ? 12 : 17)) / 1.92));
  const rs = Math.max(82, Math.min(land ? 112 : 208, Math.min(2 * half + (land ? 8 : 24), cw * (land ? 3.45 : 4.2))));
  t.style.setProperty('--cw', cw.toFixed(1) + 'px');
  t.style.setProperty('--ch', (cw * 1.5).toFixed(1) + 'px');
  t.style.setProperty('--rs', rs.toFixed(0) + 'px');
  const fl = t.querySelector('.trk .flow');
  if (fl) { fl.setAttribute('rx', a / W * 100); fl.setAttribute('ry', b / H * 100); }
  const seats = [...t.querySelectorAll('.sx')].map((el) => ({ el, r: +el.dataset.r, uid: el.dataset.u, sav: el.querySelector('.sav') }));
  tblM = { t, n, W, H, a, b, cum, ss, seats };
  if (typeof ResizeObserver === 'function') {
    if (!tblRO) tblRO = new ResizeObserver(() => {
      cancelAnimationFrame(tblRaf);
      tblRaf = requestAnimationFrame(() => {
        const x = $('#tbl');
        if (x && (!tblM || tblM.t !== x || tblM.W !== x.clientWidth || tblM.H !== x.clientHeight)) {
          layoutTable(tableBgSrc);
          if (!ringSpinning) setSeatsRot(ringRot, tableBgSrc);
        }
      });
    });
    if (tblROEl !== t) { tblRO.disconnect(); tblRO.observe(t); tblROEl = t; }
  }
  return tblM;
}

export function setSeatsRot(rot, tableBgSrc) {
  const m = tblM && tblM.t.isConnected ? tblM : layoutTable(tableBgSrc);
  if (!m) return;
  const { n, W, H, a, b, cum, ss, seats } = m, sc = ss.toFixed(3);
  for (const s of seats) {
    const [x, y] = ellPt(s.r / n + rot / 360, a, b, cum);
    s.el.style.transform = `translate3d(${(W / 2 + x).toFixed(2)}px,${(H / 2 + y).toFixed(2)}px,0) translate(-50%,-50%) scale(${sc})`;
  }
}

export function placeSeats(rot, tableBgSrc) {
  layoutTable(tableBgSrc);
  setSeatsRot(rot, tableBgSrc);
}

export function ringTargetOf(S, pid, followOn) {
  if (!S || S.status !== 'playing' || !followOn) return 0;
  const n = S.players.length, mi = S.players.findIndex((p) => p.id === pid);
  return ((S.turn - mi + n) % n) * 360 / n;
}

function pulseCenterRing(deg, dur) {
  const rb = $('#tbl .ringb'); if (!rb || !rb.animate) return;
  rb.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${deg}deg)` }], { duration: dur, easing: 'cubic-bezier(.42,0,.2,1)' });
  rb.animate([{ scale: '1' }, { scale: '1.09', offset: 0.45 }, { scale: '1' }], { duration: dur, easing: 'ease-in-out' });
}

export function seatDestRect(i, S, pid, followOn) {
  const m = tblM && tblM.t.isConnected ? tblM : null, w = cwv() * 0.55;
  if (m) {
    const s = m.seats.find((x) => +x.el.dataset.p === i);
    if (s) {
      const tr = m.t.getBoundingClientRect();
      const [x, y] = ellPt(s.r / m.n + ringTargetOf(S, pid, followOn) / 360, m.a, m.b, m.cum);
      return { left: tr.left + m.W / 2 + x - w / 2, top: tr.top + m.H / 2 + y - w * 0.75, width: w, height: w * 1.5 };
    }
  }
  const f = rect(`.sx[data-p="${i}"] .sav`);
  return f ? { left: f.left + f.width / 2 - w / 2, top: f.top, width: w, height: w * 1.5 } : null;
}

export function animRing(ta, { S, pid, followOn, GFX, tableBgSrc }) {
  const tgt = ringTargetOf(S, pid, followOn), fullSpin = !!(ta && ta.mode === 'spin') || (!ta && ringSpinning);
  cancelAnimationFrame(ringRaf);
  if (!followOn || !GFX.anim) {
    ringSpinning = false; ringRot = tgt; setSeatsRot(ringRot, tableBgSrc);
    if (ta && GFX.anim && GFX.act) pulseCenterRing(fullSpin ? 360 : 180, fullSpin ? 520 : 380);
    return;
  }
  let d = ((tgt - ringRot) % 360 + 360) % 360;
  if (fullSpin) {
    if (S && S.dir === -1) d -= 360;
    if (Math.abs(d) < 180) d += (S && S.dir === -1 ? -360 : 360);
  } else {
    if (d > 359.5 || d < 0.5) { ringSpinning = false; ringRot = tgt; setSeatsRot(ringRot, tableBgSrc); return; }
    if (S && S.dir === -1) d -= 360;
  }
  ringSpinning = fullSpin;
  const m = tblM && tblM.t.isConnected ? tblM : layoutTable(tableBgSrc);
  const fromSav = m && ta && ta.fromId && ta.fromId !== ta.toId ? (m.seats.find((s) => s.uid === ta.fromId) || {}).sav : null;
  const toSav = m && ta && ta.toId && ta.fromId !== ta.toId ? (m.seats.find((s) => s.uid === ta.toId) || {}).sav : null;
  const from = ringRot, to = ringRot + d, dur = Math.min(620, Math.round(320 + Math.abs(d) * 0.85));
  if (ta || fullSpin) pulseCenterRing(fullSpin ? 360 : 180, dur);
  if (fromSav) { fromSav.style.transition = 'none'; fromSav.style.transform = 'scale(1.22)'; }
  if (toSav) { toSav.style.transition = 'none'; toSav.style.transform = 'scale(1)'; }
  let t0 = null;
  const step = (t) => {
    if (t0 === null) t0 = t;
    const k = Math.min(1, Math.max(0, (t - t0) / dur));
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    ringRot = from + (to - from) * e;
    setSeatsRot(ringRot, tableBgSrc);
    if (fromSav) fromSav.style.transform = `scale(${(1.22 - 0.22 * e).toFixed(3)})`;
    if (toSav) toSav.style.transform = `scale(${(1 + 0.22 * e).toFixed(3)})`;
    if (k < 1) ringRaf = requestAnimationFrame(step);
    else {
      ringSpinning = false;
      ringRot = ((to % 360) + 360) % 360;
      setSeatsRot(ringRot, tableBgSrc);
      if (fromSav) { fromSav.style.transform = ''; fromSav.style.transition = ''; }
      if (toSav) { toSav.style.transform = ''; toSav.style.transition = ''; }
    }
  };
  ringRaf = requestAnimationFrame(step);
}

// ===== UNO Mode & House Rules Pickers =====
export function openUnoModePicker({ forLobby = false, savedPw = '', savedOpener = null, forSolo = false, S, isSolo, getGameMeta, IG, ic, esc, onPickMode }) {
  const d = $('#dlg'); if (!d || d.firstChild) return;
  const soloPick = forSolo || (forLobby && isSolo);
  const cur = forLobby ? (S.mode || 'classic') : null;
  const tooManyForEx = forLobby && !soloPick && S.players.length > 4;
  const opener = savedOpener || document.activeElement;
  const close = () => { document.removeEventListener('keydown', kd); d.innerHTML = ''; if (opener && opener.isConnected && opener.focus) opener.focus(); };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  const tag = (m) => cur === m ? '<span class="mact">Aktif</span>' : '';
  const pwField = (forLobby || soloPick) ? '' : `<div class="pwbox"><label class="mut" for="rpw">${ic('lock-outline')} Password room <small>(opsional)</small></label><div class="pwrow"><input id="rpw" type="password" maxlength="20" placeholder="Kosongkan jika tanpa password" autocomplete="new-password" value="${esc(savedPw)}"><button type="button" class="ib pwvis" id="rpwv" aria-label="Tampilkan password" title="Tampilkan password">${ic('eye')}</button></div><small class="mut">Pemain yang masuk lewat link undangan langsung masuk tanpa password.</small></div>`;
  const gmMeta = getGameMeta('uno');
  d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="mdt"><div class="dbox mpick">
    <div class="dic" aria-hidden="true">${ic(soloPick && !forLobby ? 'robot-happy' : 'cards-playing')}</div>
    <h3 id="mdt">${forLobby ? 'Ganti Mode &amp; Aturan' : (soloPick ? gmMeta.pickerTitleSolo : gmMeta.pickerTitleMulti)}</h3>
    <p>${forLobby ? 'Pilih mode permainan, lalu tentukan peraturannya untuk room ini.' : (soloPick ? 'Pilih mode permainan untuk melawan Bot AI (bisa tambah bot hingga batas maksimal mode).' : 'Pilih jenis permainan Card+, lalu pilih peraturan room Multiplayer barumu.')}</p>
    ${pwField}
    <div class="mopts">
      <button type="button" class="mopt cl ${cur === 'classic' ? 'cur' : ''}" id="mcl" ${cur === 'classic' ? 'aria-current="true"' : ''}><span class="mic" aria-hidden="true">${ic('cards')}</span><span><b>Card+ Klasik</b><small>Aturan klasik 108 kartu · maks. 10 pemain (9 bot): +2, +4, Skip, Reverse, Wild.</small></span>${tag('classic')}</button>
      <button type="button" class="mopt ex ${cur === 'express' ? 'cur' : ''}" id="mex" ${tooManyForEx ? 'disabled' : ''} ${cur === 'express' ? 'aria-current="true"' : ''}><span class="mic" aria-hidden="true">${ic('flash')}</span><span><b>Card+ Express</b><small>${tooManyForEx ? 'Maksimal 4 pemain (saat ini ' + S.players.length + ' pemain).' : 'Cepat! 56 kartu, maks. 4 pemain (3 bot), 5 kartu awal, +1, Wild +2 &amp; target 250 poin.'}</small></span>${tag('express')}</button>
      <button type="button" class="mopt fl ${cur === 'flip' ? 'cur' : ''}" id="mfl" ${cur === 'flip' ? 'aria-current="true"' : ''}><span class="mic" aria-hidden="true">${ic('sync')}</span><span><b>Card+ Flip!</b><small>112 kartu 2 sisi Light &amp; Dark · maks. 10 pemain (9 bot), Flip, +1/+5 &amp; Skip Semua.</small></span>${tag('flip')}</button>
      <button type="button" class="mopt nm ${cur === 'mercy' ? 'cur' : ''}" id="mnm" ${cur === 'mercy' ? 'aria-current="true"' : ''}><span class="mic" aria-hidden="true">${ic('fire')}</span><span><b>Card+ No Mercy</b><small>168 kartu brutal · maks. 10 pemain (9 bot)! Tumpuk +, Swap 7, Pass 0, Roulette &amp; 25+ gugur.</small></span>${tag('mercy')}</button>
      <button type="button" class="mopt aw ${cur === 'allwild' ? 'cur' : ''}" id="maw" ${cur === 'allwild' ? 'aria-current="true"' : ''}><span class="mic" aria-hidden="true"><img src="${IG}/color_indicators/wild_wheel_light.svg" alt="" width="28" height="28" style="width:28px;height:28px;display:block"></span><span><b>Card+ All Wild</b><small>112 kartu Wild bebas warna · maks. 10 pemain (9 bot): Skip Two, Targeted +2, Forced Swap.</small></span>${tag('allwild')}</button>
    </div>
    <div class="drow"><button type="button" id="mno">Batal</button></div>
  </div></div>`;
  const rpw = d.querySelector('#rpw'), rpwv = d.querySelector('#rpwv');
  if (rpw && rpwv) {
    rpwv.onclick = () => {
      const show = rpw.type === 'password';
      rpw.type = show ? 'text' : 'password';
      rpwv.innerHTML = ic(show ? 'eye-off' : 'eye');
      rpwv.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
    };
  }
  const choose = (m) => {
    const pw = rpw ? rpw.value.trim().slice(0, 20) : '';
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    onPickMode(m, { forLobby, forSolo: soloPick, pw, opener });
  };
  d.querySelector('#mno').onclick = close;
  d.querySelector('#mcl').onclick = () => choose('classic');
  d.querySelector('#mex').onclick = () => choose('express');
  d.querySelector('#mfl').onclick = () => choose('flip');
  d.querySelector('#mnm').onclick = () => choose('mercy');
  d.querySelector('#maw').onclick = () => choose('allwild');
  d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  document.addEventListener('keydown', kd);
  d.querySelector('#mcl').focus();
}

export function openUnoRulesPicker({ mode = 'classic', forLobby = false, forSolo = false, pw = '', opener = null, fromBadge = false, S, modeName, ic, esc, onBack, onChoose }) {
  const d = $('#dlg'); if (!d || d.firstChild) return;
  const curMode = forLobby ? (S.mode || 'classic') : null;
  const curRules = forLobby ? (S.rules === 'house' && curMode !== 'allwild' ? 'house' : 'standard') : null;
  const noHouse = mode === 'allwild';
  const modeCls = mode === 'express' ? 'ex' : mode === 'flip' ? 'fl' : mode === 'mercy' ? 'nm' : mode === 'allwild' ? 'aw' : '';
  const modeIc = mode === 'express' ? 'flash' : mode === 'flip' ? 'sync' : mode === 'mercy' ? 'fire' : mode === 'allwild' ? 'cards-playing' : 'cards';
  const backOpener = opener || document.activeElement;
  const close = () => { document.removeEventListener('keydown', kd); d.innerHTML = ''; if (backOpener && backOpener.isConnected && backOpener.focus) backOpener.focus(); };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  const tag = (r) => (forLobby && curMode === mode && curRules === r) ? '<span class="mact">Aktif</span>' : '';
  d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="rdt"><div class="dbox mpick rpick">
    <div class="dic" aria-hidden="true">${ic('layers-triple')}</div>
    <h3 id="rdt">Pilih Peraturan Permainan</h3>
    <div class="rctx"><span class="mbadge ${modeCls}">${ic(modeIc)} ${esc(modeName(mode))}</span></div>
    <p>Tentukan gaya bermain yang dipakai untuk mode ini.</p>
    <div class="ropts">
      <button type="button" class="ropt std ${forLobby && curMode === mode && curRules === 'standard' ? 'cur' : ''}" id="rstd" ${forLobby && curMode === mode && curRules === 'standard' ? 'aria-current="true"' : ''}>
        <span class="ric" aria-hidden="true">${ic('cards-outline')}</span>
        <span class="rbody">
          <span class="rhead"><b>Aturan Biasa</b>${tag('standard')}</span>
          <small>Mainkan 1 kartu per giliran sesuai aturan standar ${esc(modeName(mode))}.</small>
        </span>
      </button>
      <button type="button" class="ropt hr ${forLobby && curMode === mode && curRules === 'house' ? 'cur' : ''}" id="rhouse" ${noHouse ? 'disabled' : ''} ${forLobby && curMode === mode && curRules === 'house' ? 'aria-current="true"' : ''}>
        <span class="ric" aria-hidden="true">${ic('layers-triple')}</span>
        <span class="rbody">
          <span class="rhead"><b>House Rules</b>${tag('house')}</span>
          ${noHouse
            ? '<small>Tidak tersedia untuk Card+ All Wild karena seluruh kartu di mode ini adalah kartu Wild.</small>'
            : `<small>Keluarkan beberapa kartu sekaligus dalam 1 giliran jika angka atau aksinya sama, meski beda warna.</small>
              <ul class="rlist">
                <li>Berlaku untuk kartu angka dan kartu aksi berwarna (kecuali kartu hitam atau Wild).</li>
                <li>Efek kartu aksi ditumpuk sesuai jumlah kartu (mis. 2x +2 menjadi +4, 2x Skip melewati 2 pemain).</li>
                <li>Kartu paling bawah harus cocok dengan kartu di meja; warna kartu paling atas menentukan warna berikutnya.</li>
              </ul>`}
        </span>
      </button>
    </div>
    <div class="drow">${fromBadge ? '' : `<button type="button" id="rback">${ic('arrow-left')} Kembali</button>`}<button type="button" id="rno">Batal</button></div>
  </div></div>`;
  const chooseRules = (rules) => {
    const safeRules = noHouse ? 'standard' : rules;
    close();
    onChoose({ mode, safeRules, curMode, curRules });
  };
  const backBtn = d.querySelector('#rback');
  if (backBtn) backBtn.onclick = () => { document.removeEventListener('keydown', kd); d.innerHTML = ''; onBack(forLobby, pw, backOpener, forSolo); };
  d.querySelector('#rno').onclick = close;
  d.querySelector('#rstd').onclick = () => chooseRules('standard');
  d.querySelector('#rhouse').onclick = () => chooseRules('house');
  d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  document.addEventListener('keydown', kd);
  d.querySelector('#rstd').focus();
}

// ===== UNO Lobby Renderer =====
export function renderUnoLobby({ el, S, room, pid, bar, guest, maxP, modeName, isExpress, isFlip, isMercy, isAllWild, isHouseRules, spMod, speakers, vPeers, avatar, colOf, ic, esc }) {
  ringSeen = false;
  const host = S.host === pid;
  const solo = !!S.solo;
  const express = isExpress(S), flip = isFlip(S), mercy = isMercy(S), allwild = isAllWild(S), hrOn = isHouseRules(S);
  const waitAnim = '<div class="waitcards" aria-hidden="true"><span>C</span><span>+</span><span>7</span></div>';
  const modeLabel = modeName(S.mode);
  const modeCls = express ? 'ex' : flip ? 'fl' : mercy ? 'nm' : allwild ? 'aw' : '';
  const modeIcon = express ? 'flash' : flip ? 'sync' : mercy ? 'fire' : allwild ? 'cards-playing' : 'cards';
  const ruleLabel = hrOn ? 'House Rules' : 'Biasa';
  const ruleBadge = host && !allwild
    ? `<button type="button" class="mbadge mbtn ${hrOn ? 'hr' : 'std'}" onclick="A.pickRules()" title="Ubah peraturan permainan" aria-label="Aturan: ${ruleLabel}. Ketuk untuk mengganti peraturan">${ic(hrOn ? 'layers-triple' : 'cards-outline')} Aturan: ${ruleLabel} ${ic('pencil-outline')}</button>`
    : `<span class="mbadge ${hrOn ? 'hr' : 'std'}">${ic(hrOn ? 'layers-triple' : 'cards-outline')} Aturan: ${ruleLabel}</span>`;
  if (solo) {
    const botCnt = S.players.filter((p) => p.bot).length, maxBots = maxP - 1, canAddBot = S.players.length < maxP, canRemBot = botCnt > 1;
    const curDiff = S.diff || 'normal';
    const diffMap = (spMod && spMod.BOT_DIFFS) || { easy: { n: 'Santai', d: '' }, normal: { n: 'Normal', d: '' }, smart: { n: 'Pintar', d: '' } };
    const diffOrd = (spMod && spMod.BOT_DIFF_ORDER) || ['easy', 'normal', 'smart'];
    el.innerHTML = `${bar}<div class="lgrid"><div class="card codec solo-card">
      <div class="mut" style="font-size:13px">Lobi Singleplayer · Lawan Bot AI</div>
      <div class="solo-cnt"><b>${S.players.length}<span>/${maxP}</span></b><small>${botCnt} Bot aktif · maks. ${maxBots} bot</small></div>
      <div class="badges"><span class="mbadge ${modeCls}">${ic(modeIcon)} Mode: ${modeLabel}</span>${ruleBadge}</div>
      <div class="solo-diff">
        <div class="mut" style="font-size:12px;margin-bottom:4px">Tingkat kesulitan Bot</div>
        <div class="swseg3" role="group" aria-label="Tingkat kesulitan Bot">${diffOrd.map((k) => `<button type="button" class="gbtn ${curDiff === k ? 'sel' : ''}" aria-pressed="${curDiff === k}" onclick="A.setSoloDiff('${k}')">${diffMap[k].n}</button>`).join('')}</div>
        <div class="mut" style="font-size:11.5px;margin-top:4px">${esc((diffMap[curDiff] && diffMap[curDiff].d) || '')}</div>
      </div>
      <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
        <button type="button" class="p" onclick="A.addBot()" ${canAddBot ? '' : 'disabled'}>${ic('robot-happy-outline')} Tambah bot</button>
        <button type="button" class="g" onclick="A.fillBots()" ${canAddBot ? '' : 'disabled'}>${ic('account-multiple-plus')} Isi penuh (${maxP})</button>
        <button type="button" onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>
      </div>
    </div>
    <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${p.bot ? 'bot-pcd' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.18).toFixed(2)}s">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${p.bot ? `<span class="bot-tag">BOT</span><button type="button" class="ib bot-rm" onclick="A.removeBot('${p.id}')" aria-label="Hapus ${esc(p.name)}" title="Hapus ${esc(p.name)}" ${canRemBot ? '' : 'disabled'}>${ic('close')}</button>` : ic('crown')}</div>`).join('')}</div>
    <button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)">${ic('play')} Mulai ${modeLabel}</button>
    <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan</button></div></div>`;
    return;
  }
  el.innerHTML = `${bar}<div class="lgrid"><div class="card codec"><div class="mut" style="font-size:13px">Kode room</div><div class="code">${room}</div>
  <div class="badges"><span class="mbadge ${modeCls}">${ic(modeIcon)} Mode: ${modeLabel}</span>${ruleBadge}${S.locked ? `<span class="mbadge lk">${ic('lock')} Terkunci</span>` : ''}</div>
  <div class="mut" style="font-size:13px;margin-top:6px">Bagikan link atau kode ke temanmu · ${S.players.length}/${maxP} pemain</div>
  ${S.locked ? `<div class="mut" style="font-size:12px;margin-top:3px">${ic('shield-key-outline')} Masuk lewat link undangan tidak perlu password</div>` : ''}
  <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap"><button class="p" onclick="A.copyLink(this)">${ic('link-variant')} Salin link</button><button class="g" onclick="A.shareLink(this)">${ic('share-variant')} Bagikan</button><button onclick="A.copy(this)">${ic('content-copy')} Salin kode</button>${!guest && S.players.length < maxP ? `<button onclick="A.inviteModal()">${ic('account-plus')} Undang teman</button>` : ''}${host ? `<button onclick="A.roomPassModal()">${ic(S.locked ? 'lock-reset' : 'lock-plus-outline')} ${S.locked ? 'Password' : 'Pasang password'}</button><button onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>` : ''}</div></div>
  <div class="lside"><div class="plg">${S.players.map((p, idx) => `<div class="pcd ${speakers.has(p.id) ? 'spk' : ''}" data-u="${p.id}" style="--pd:${(idx * 0.28).toFixed(2)}s;cursor:pointer" onclick="A.viewProf('${p.id}')" title="Lihat profil ${esc(p.name)}">${avatar({ id: p.id, name: p.name, color: colOf(p) }, 38)}<span class="pnm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</span>${p.id === S.host ? ic('crown') : ''}${vPeers.has(p.id) ? ic('microphone') : ''}</div>`).join('')}</div>
  ${host ? `${S.players.length < 2 ? `<div class="waitbox">${waitAnim}</div>` : ''}<button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${S.players.length < 2 ? 'disabled' : ''}>${S.players.length < 2 ? 'Tunggu minimal 2 pemain' : ic('play') + ' Mulai ' + modeLabel}</button>` : `<div class="waitbox">${waitAnim}<p class="mut" style="margin:0;text-align:center">Menunggu host memulai…</p></div>`}
  <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan</button></div></div>`;
}

// ===== UNO Tabletop Renderer (In-Place Diffing) =====
export function renderUnoGame(ctx) {
  const {
    el, S, room, pid, barInner, descMode, selCards, setSelCards, pick, swapPick, finHold,
    turnAnim, clearTurnAnim, swapHoldRing, GFX, followOn,
    isExpress, isFlip, isMercy, isAllWild, isHouseRules, isAlive, ok, canStackOn,
    face, isStackableFace, cardValOf, valLabel, stackedEffectSummary, lab, nm, card, backCard,
    tableBgHTML, tableBgSrc, orbitSvgSrc, computeMatchBadges,
    AW_ORD, COL, LCOLS, DCOLS, EMOTES, IG, CA,
    avatar, avatarIdOf, resAttr, colOf, speakers, vPeers, rankBadge, ic, esc,
    bindScrollFades, updateTurnTimerUI, syncChatCdUI
  } = ctx;

  const express = isExpress(S), flip = isFlip(S), mercy = isMercy(S), allwild = isAllWild(S), hrOn = isHouseRules(S), scored = express || flip, sd = S.side || 'L';
  const solo = !!S.solo;
  const meI = S.players.findIndex((p) => p.id === pid), me = S.players[meI], cur = S.players[S.turn], play = S.status === 'playing', mine = play && cur.id === pid && !S.needCol && !S.roul, n = me.hand.length, np = S.players.length;
  const stk = S.stk || 0, ext = S.extra || 0;
  let curSel = selCards;
  if (!mine || !hrOn || curSel.some((idx) => !Number.isInteger(idx) || idx < 0 || idx >= n)) { curSel = []; setSelCards(curSel); }
  if (curSel.length && !ok(S, me.hand[curSel[0]], me.hand)) { curSel = []; setSelCards(curSel); }
  const selActive = mine && hrOn && curSel.length > 0;
  const canBase = (i) => mine && ok(S, me.hand[i], me.hand);
  const can = (i) => selActive ? (curSel.includes(i) || canStackOn(S, me.hand[curSel[0]], me.hand[i])) : canBase(i);
  const any = me.hand.some((_, i) => canBase(i)), canDraw = mine && !S.drew;
  const stkSum = selActive ? stackedEffectSummary(S, curSel, me.hand) : null;
  const selBaseLabel = selActive ? valLabel(face(me.hand[curSel[0]], sd)) : '';
  const msg = !play ? '' : S.roul ? (S.roul.to === pid ? 'Pilih satu warna Roulette!' : esc(S.roul.toName) + ' memilih warna Roulette') : S.needCol ? (cur.id === pid ? 'Pilih warna pembuka!' : esc(cur.name) + ' memilih warna') : selActive ? (curSel.length === 1 ? `1 kartu (${esc(selBaseLabel)}) dipilih. Ketuk kartu ${esc(selBaseLabel)} lain untuk menumpuk, atau tekan Keluarkan.` : `${curSel.length}x ${esc(selBaseLabel)} siap ditumpuk! ${stkSum.eff ? stkSum.eff : (stkSum.nextCol ? 'Warna berikut: ' + stkSum.nextCol : '')}`) : mine ? (stk > 0 ? (any ? `Tumpuk kartu +${S.stkMin} atau lebih, atau ambil +${stk}!` : `Ambil +${stk} kartu dari tumpukan`) : S.drew ? (any ? 'Mainkan kartu yang cocok, atau tekan Lewati' : 'Tidak ada kartu cocok, tekan Lewati untuk mengakhiri giliran') : ext > 0 ? `Giliranmu! Masih ada ${ext + 1} giliran berturut-turut · mainkan kartu atau ambil 1` : any ? (hrOn ? 'Giliranmu! Mainkan 1 kartu, atau tumpuk kartu angka/aksi yang sama' : 'Giliranmu! Mainkan kartu atau ketuk tumpukan untuk ambil 1') : 'Tidak ada kartu cocok, ketuk tumpukan untuk ambil 1 kartu') : 'Giliran ' + esc(cur.name) + (ext > 0 ? ` (+${ext} giliran ekstra)` : '');
  const dm = descMode;
  const msgShort = !play ? '' : S.roul ? (S.roul.to === pid ? 'Pilih warna Roulette' : esc(S.roul.toName) + ' · Roulette') : S.needCol ? (cur.id === pid ? 'Pilih warna' : esc(cur.name) + ' pilih warna') : selActive ? (curSel.length === 1 ? `1 kartu (${esc(selBaseLabel)}) · tumpuk / keluarkan` : `${curSel.length}x ${esc(selBaseLabel)}${stkSum.nextCol ? ' · ' + stkSum.nextCol : ''}`) : mine ? (stk > 0 ? (any ? `Tumpuk +${S.stkMin}+ / ambil +${stk}` : `Ambil +${stk}`) : S.drew ? (any ? 'Mainkan / Lewati' : 'Tekan Lewati') : ext > 0 ? `Giliranmu (+${ext} ekstra)` : any ? 'Giliranmu' : 'Ambil 1 kartu') : esc(cur.name) + (ext > 0 ? ` (+${ext})` : '');
  const bubHtml = dm === 'off' ? '' : `<div class="bub ${dm === 'short' ? 'short' : ''}">${play ? '<div id="twarn" class="twarn-bar" hidden></div>' : ''}${(dm === 'short' ? msgShort : msg) ? `<b>${dm === 'short' ? msgShort : msg}</b>` : ''}${dm === 'normal' ? `<small>${esc(S.log)}</small>` : ''}${play ? '<div class="tbar" aria-hidden="true"><i id="tbarf"></i></div>' : ''}</div>`;
  const hasMeHead = !!(bubHtml || play || (mine && S.drew));
  const stkBarHtml = selActive ? `<div class="stkbar" role="region" aria-label="Tumpukan kartu House Rules">
    <div class="stkinfo">
      <div class="stkchips">${curSel.map((idx, pos) => { const f = face(me.hand[idx], sd), col = f[0], isBot = pos === 0 && curSel.length > 1, isTop = pos === curSel.length - 1 && curSel.length > 1; return `<span class="stkchip ${col}"><span class="stkn">${pos + 1}</span><span>${esc(COL[col] || '')} ${esc(lab(f))}</span>${isBot ? '<em>Bawah</em>' : isTop ? '<em>Atas</em>' : ''}</span>`; }).join('<span class="stksep" aria-hidden="true">&#8250;</span>')}</div>
      <div class="stkmeta">${stkSum.eff ? `<span>${esc(stkSum.eff)}</span>` : ''}${stkSum.nextCol ? `<span class="stknxt">Warna berikut: <b class="stkc ${face(me.hand[curSel[curSel.length - 1]], sd)[0]}">${esc(stkSum.nextCol)}</b></span>` : ''}</div>
    </div>
    <div class="stkacts"><button type="button" class="stk-cancel" onclick="A.clearStack()">Batal</button><button type="button" class="p stk-go" onclick="A.playStack()">${ic('layers-triple')} Keluarkan ${curSel.length}</button></div>
  </div>` : '';
  const mg = 8;
  const order = me.hand.map((c, i) => [c, i, face(c, sd)]).sort((a, b) => allwild ? ((AW_ORD[a[2]] ?? 99) - (AW_ORD[b[2]] ?? 99)) : (a[2] < b[2] ? -1 : 1));
  const svCntMap = Object.create(null);
  if (mine && hrOn) { for (const [, , fc] of order) { if (isStackableFace(fc)) { const v = cardValOf(fc); svCntMap[v] = (svCntMap[v] || 0) + 1; } } }
  const tgt = ringTargetOf(S, pid, followOn);
  let needAnim = false;
  if (!ringSeen) { ringRot = tgt; ringSeen = true; } else needAnim = true;
  const seat = (i) => {
    const p = S.players[i], r = followOn ? (meI - i + np) % np : (i - meI + np) % np, c = p.hand.length, isTurn = play && i === S.turn;
    const badge = p.w ? `<span class="cnt">${ic('eye')}</span>` : p.elim ? `<span class="cnt out">${ic('skull')}</span>` : play && !c ? `<span class="cnt rk">${ic('medal')}${p.rank}</span>` : `<span class="cnt ${mercy && c >= 20 ? 'warn' : ''}">${c}</span>`;
    const danger = mercy && !p.w && !p.elim && c >= 20 && GFX.act ? `<img class="mdng" src="${IG}/table_zones/mercy_danger_badge.svg" alt="" draggable="false">` : '';
    const ptr = isTurn && GFX.act ? `<img class="tptr" src="${IG}/table_zones/turn_pointer_arrow.svg" alt="" draggable="false">` : '';
    const seatCd = isTurn ? '<span class="tcd" id="tseat" aria-hidden="true"></span>' : '';
    const aid = avatarIdOf(p);
    const avR = aid ? resAttr(`${CA}/avatars/${aid}.svg`, 'av') : null;
    const avBody = avR ? `<img class="sav-av" src="${avR.src}"${avR.rk ? ` data-rk="${avR.rk}"` : ''} alt="" draggable="false">` : esc((p.name || '?')[0].toUpperCase());
    return `<div class="sx ${isTurn ? 't' : ''} ${play && !c && !p.w && !p.elim ? 'done' : ''} ${p.elim ? 'elim' : ''} ${speakers.has(p.id) ? 'spk' : ''} ${p.id === pid ? 'self' : ''}" data-p="${i}" data-r="${r}" data-u="${p.id}"><div class="sav" style="--c:${colOf(p)}">${ptr}${avBody}${badge}${danger}${seatCd}${c === 1 && !p.elim ? '<em class="uno">1!</em>' : ''}${vPeers.has(p.id) ? `<span class="vi">${ic('microphone')}</span>` : ''}</div><div class="nm">${esc(p.name)}${p.id === pid ? ' (kamu)' : ''}</div></div>`;
  };
  const dl = S.discard.length, stack = S.discard.slice(-4).map((c, j, arr) => {
    const ai = dl - arr.length + j, tp = j === arr.length - 1, x = tp ? 0 : (ai * 31) % 13 - 6, y = tp ? 0 : (ai * 17) % 11 - 5, rz = tp ? (ai * 7) % 9 - 4 : (ai * 53) % 17 - 8, tl = tp ? esc(nm(face(c, sd), S.color === 'W' ? '' : S.color)) : '';
    return card(c, tp ? (S.color === 'W' ? '' : S.color) : '', '', `style="--x:${x}px;--y:${y}px;--r:${rz}deg"${tp ? ` title="${tl}" data-rest="translate3d(${x}px,${y}px,0) rotateZ(${rz}deg) rotateX(14deg)"` : ''}`, sd, S.mode);
  }).join('');
  const slotDraw = GFX.act ? `<img class="slotbg" src="${IG}/table_zones/slot_draw_pile.svg" alt="" draggable="false">` : '';
  const slotDisc = GFX.act ? `<img class="slotbg" src="${IG}/table_zones/slot_discard_pile.svg" alt="" draggable="false">` : '';
  const tblCls = `${flip ? 'flip' : ''} ${flip && sd === 'D' ? 'dark' : ''} ${express ? 'express' : ''} ${mercy ? 'mercy' : ''} ${allwild ? 'allwild' : ''}`;
  const emoUi = play && GFX.act ? `<button type="button" class="emobtn" onclick="A.toggleEmotes()" aria-label="Reaksi cepat" title="Reaksi cepat"><img src="${IG}/emotes/emote_laugh.svg" alt="" draggable="false"></button><div id="emopop" class="emopop" hidden role="group" aria-label="Pilih reaksi">${EMOTES.map(([id, l]) => `<button type="button" onclick="A.emote('${id}')" aria-label="Kirim reaksi ${l}" title="${l}"><img src="${IG}/emotes/emote_${id}.svg" alt="" draggable="false"></button>`).join('')}</div>` : '';
  const hsl = ($('.hand') || {}).scrollLeft || 0;
  const pickCols = sd === 'D' ? DCOLS : LCOLS;
  const isRoulPick = play && S.roul && S.roul.to === pid;
  const showColPick = (pick !== null) || (play && S.needCol && cur.id === pid) || isRoulPick;
  const finBan = !me.w ? (me.rank === 1 ? `<img class="finban" src="${IG}/hud_overlays/banner_victory.svg" alt="Menang!" draggable="false">` : me.elim ? `<img class="finban" src="${IG}/hud_overlays/banner_mercy_out.svg" alt="Mercy Out!" draggable="false">` : `<img class="finban" src="${IG}/hud_overlays/banner_defeat.svg" alt="Coba Lagi!" draggable="false">`) : '';
  const colWheel = isRoulPick ? `<img class="mwic spin" src="${IG}/color_indicators/color_roulette_wheel.svg" alt="" draggable="false">` : `<img class="mwic" src="${IG}/color_indicators/wild_wheel_${sd === 'D' ? 'dark' : 'light'}.svg" alt="" draggable="false">`;
  const swapIco = `<img class="mwic" src="${IG}/arrows/arrow_swap_hands.svg" alt="" draggable="false">`;
  const swapTargets = swapPick !== null ? S.players.filter((q) => isAlive(q) && q.id !== pid) : [];
  const swapMeta = swapPick ? (swapPick.type === 'WG' ? { t: 'Wild Targeted Draw Two (+2)', d: 'Pilih pemain untuk mengambil 2 kartu (giliran mereka tidak dilewati):' } : swapPick.type === 'WX' ? { t: 'Wild Forced Swap · Tukar Kartu', d: 'Pilih pemain untuk menukar seluruh kartu tanganmu:' } : { t: 'Angka 7 · Tukar Kartu', d: 'Pilih pemain untuk menukar seluruh isi tanganmu:' }) : null;
  const goal = express ? 250 : 500;
  const roundChamp = scored && S.status === 'finished' && S.scores && Object.values(S.scores).some((v) => v >= goal);
  const finInfo = S.status === 'finished' ? computeMatchBadges(S, pid) : null;
  const finBadgeIc = { crown: 'crown', flame: 'fire', bolt: 'flash', shield: 'shield-check', layers: 'layers-triple', moon: 'moon-waning-crescent', star: 'star' };
  const finBadgesHtml = finInfo && finInfo.badges.length ? `<div class="fbadges">${finInfo.badges.map((b) => `<span class="fbadge ${b.tone}">${ic(finBadgeIc[b.icon] || 'star')} ${esc(b.label)}</span>`).join('')}</div>${finInfo.highlight ? `<p class="fhi">${esc(finInfo.highlight)}</p>` : ''}` : '';
  const specText = me.w ? 'Kamu menonton permainan ini.<br>Kamu ikut main saat host menekan Main lagi.' : me.elim ? 'Kamu tereliminasi karena memegang 25+ kartu (Aturan Mercy)!' : `Kamu selesai di peringkat #${me.rank}.<br>Kamu menonton sampai permainan berakhir.`;
  const drawHtml = `${slotDraw}${backCard(S, `big ${canDraw ? 'dr' : ''} ${canDraw && !any ? 'go' : ''}`, `id="dp" ${canDraw ? `onclick="A.draw()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();A.draw()}" role="button" tabindex="0" aria-label="Ambil kartu"` : ''}`, true)}<small>${S.draw.length}${canDraw ? (stk > 0 ? ` · ambil +${stk}` : ' · ambil') : ''}</small>`;
  const discHtml = `${slotDisc}${stack}`;
  const seatsHtml = S.players.map((_, i) => seat(i)).join('');
  const meCls = `me ${mine ? 't' : ''} ${selActive ? 'stacking' : ''} desc-${dm}${hasMeHead ? '' : ' no-head'}`;
  const meHtml = `<div class="mehead">${bubHtml}${play ? `<div id="ttimer" class="ttimer" aria-live="polite" title="Sisa waktu giliran">${ic('timer-outline')}<span></span></div>` : ''}${mine && S.drew ? `<button class="p" data-sfx="none" onclick="A.pass()">${ic('skip-next')} Lewati</button>` : ''}</div>${stkBarHtml}${play && !n ? `<div class="spec">${specText}</div>` : ''}<div class="handw"><div class="hand">${order.map(([c, i, fc], k) => { const lbl = esc(nm(fc)), sv = mine && hrOn && isStackableFace(fc) ? cardValOf(fc) : '', svCnt = sv ? (svCntMap[sv] || 0) : 0, hasCmb = !selActive && canBase(i) && svCnt >= 2, selPos = selActive ? curSel.indexOf(i) : -1, isSel = selPos >= 0, isCand = !isSel && selActive && can(i), cCls = !mine ? '' : isSel ? 'on sel' : isCand ? 'on stk-cand' : can(i) ? (hasCmb ? 'on has-cmb' : 'on') : 'off', badgeHtml = isSel ? `<span class="sord ${selPos === curSel.length - 1 && curSel.length > 1 ? 'top' : ''}" aria-hidden="true">${selPos + 1}</span>` : hasCmb ? `<span class="scmb" aria-hidden="true">×${svCnt}</span>` : '', svAttr = sv && svCnt >= 2 ? ` data-sv="${esc(sv)}"` : '', ariaLbl = isSel ? `Batalkan ${lbl} (urutan ${selPos + 1}${selPos === 0 && curSel.length > 1 ? ', bawah' : selPos === curSel.length - 1 && curSel.length > 1 ? ', atas' : ''})` : (selActive ? `Tumpuk ${lbl} di atas` : hasCmb ? `Mainkan ${lbl} (bisa tumpuk ${svCnt} kartu)` : `Mainkan ${lbl}`); return card(c, '', cCls, `data-i="${i}"${svAttr} title="${lbl}" ${k ? `style="margin-left:${mg}px"` : ''}${can(i) ? ` role="button" tabindex="0" aria-label="${ariaLbl}"${hrOn ? ` aria-pressed="${isSel}"` : ''} onclick="A.tap(${i},event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();A.tap(${i},event)}"` : ''}`, sd, S.mode, badgeHtml); }).join('')}</div><button type="button" class="hand-ind left" hidden aria-label="Geser kiri ke kartu pasangan"></button><button type="button" class="hand-ind right" hidden aria-label="Geser kanan ke kartu pasangan"></button></div><div class="hs" role="scrollbar" aria-label="Geser kartu tangan" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><i></i></div>`;
  const ovHtml = `${showColPick ? `<div class="ov" role="dialog" aria-modal="true"><div>${colWheel}<div class="ov-tcd" data-tcd></div><b>${isRoulPick ? 'Wild Color Roulette · Pilih warna' : S.needCol ? 'Pilih warna pembuka' : 'Pilih warna'}${flip ? ` (${sd === 'D' ? 'Dark Side' : 'Light Side'})` : ''}</b>${isRoulPick ? '<p class="mut" style="font-size:13px;margin:6px 0 0">Kamu akan terus mengambil kartu sampai mendapat warna pilihanmu (kartu Wild tidak dihitung).</p>' : ''}<div class="cp">${pickCols.map((c) => `<button data-c="${c}" style="background:var(--${c})" onclick="A.col('${c}')">${COL[c]}</button>`).join('')}</div>${S.needCol || isRoulPick ? '' : '<p><button onclick="A.cancel()">Batal</button></p>'}</div></div>` : ''}${swapPick !== null ? `<div class="ov" role="dialog" aria-modal="true"><div>${swapIco}<div class="ov-tcd" data-tcd></div><b>${swapMeta.t}</b><p class="mut" style="font-size:13px;margin:6px 0 0">${swapMeta.d}</p><div class="tlist">${swapTargets.map((q) => `<button class="tbtn" onclick="A.swapWith('${q.id}')"><span>${avatar({ id: q.id, name: q.name, color: colOf(q) }, 30)}<b>${esc(q.name)}</b></span><small class="mut">${q.hand.length} kartu</small></button>`).join('')}</div><p><button onclick="A.cancel()">Batal</button></p></div></div>` : ''}${S.status === 'finished' ? `<div class="ov" id="finov"${finHold ? ' style="display:none"' : ''}><div>${finBan}<h2 style="margin:0 0 6px">${me.w ? 'Permainan selesai' : scored ? (me.rank === 1 ? (roundChamp ? (express ? 'Juara Card+ Express!' : 'Juara Card+ Flip!') : 'Menang Ronde ' + S.round + '!') : 'Ronde ' + S.round + ' selesai') : me.rank === 1 ? 'Kamu juara 1!' : me.elim ? 'Kamu tereliminasi!' : me.l ? 'Kamu kalah' : 'Kamu peringkat #' + me.rank}</h2><p class="mut" style="margin:0 0 8px">${esc(S.log || '')}</p>${finBadgesHtml}<ol class="rk">${S.players.filter((x) => !x.w && x.rank).sort((x, y) => x.rank - y.rank).map((x) => `<li>${rankBadge(x.rank)}<span>${esc(x.name)}${x.id === pid ? ' (kamu)' : ''}</span>${scored ? `<em class="mut">${(S.scores && S.scores[x.id]) || 0}/${goal}</em>` : x.elim ? '<em class="mut">eliminasi</em>' : (x.l ? '<em class="mut">kalah</em>' : '')}</li>`).join('')}</ol><div class="fin-acts">${S.host === pid ? `<div class="row" style="justify-content:center;flex-wrap:wrap">${scored && !roundChamp ? `<button class="p" data-sfx="none" onclick="A.nextRound(this)">${ic('play')} Ronde berikutnya</button>` : ''}<button class="${scored && !roundChamp ? '' : 'p'}" onclick="A.again()">${scored && !roundChamp ? (solo ? 'Atur bot' : 'Ke lobi') : 'Main lagi'}</button><button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button><button onclick="A.leave()">${solo ? 'Keluar' : 'Tutup room'}</button></div>` : `<p class="mut" style="font-size:13px;margin:0 0 8px">Menunggu host melanjutkan…</p><div class="row" style="justify-content:center;flex-wrap:wrap"><button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button><button onclick="A.leave()">Keluar</button></div>`}</div></div></div>` : ''}`;

  let gmEl = el.querySelector('.gm');
  if (!gmEl || !$('#gseats') || !$('#gme')) {
    gameDomCache = {};
    el.innerHTML = `<div class="gm"><div class="tbg" id="gtbg" aria-hidden="true"></div><div class="bar" id="gbar"></div><div class="tbl" id="tbl"><div class="felt"></div><div id="gtrk" class="glayer"></div><div class="piles"><div class="ringw" id="gring"></div><div class="pile" id="gdpw"></div><div id="disc" class="d3"></div></div><div id="gseats" class="glayer"></div><div id="gemo" class="glayer"></div></div><div class="me" id="gme"></div></div><div id="gmov"></div>`;
    gmEl = el.querySelector('.gm');
  }
  const gc = gameDomCache;
  const gtbg = $('#gtbg'), gbar = $('#gbar'), tblEl = $('#tbl'), gtrk = $('#gtrk'), gring = $('#gring'), gdpw = $('#gdpw'), discEl = $('#disc'), gseats = $('#gseats'), gemo = $('#gemo'), gme = $('#gme'), gmov = $('#gmov');
  const tbgKey = `${S.mode}|${sd}|${GFX.q}`;
  gtbg.className = 'tbg ' + tblCls;
  if (gc.tbgKey !== tbgKey) { gtbg.innerHTML = tableBgHTML(S.mode, sd); gc.tbgKey = tbgKey; }
  if (gc.barInner !== barInner) { gbar.innerHTML = barInner; gc.barInner = barInner; }
  tblEl.className = 'tbl ' + tblCls;
  const nChanged = tblEl.dataset.n !== String(np);
  if (nChanged) tblEl.dataset.n = String(np);
  const dirCss = S.dir === 1 ? 'normal' : 'reverse';
  const trkKey = GFX.act ? '1' : '0';
  if (gc.trkKey !== trkKey) {
    gtrk.innerHTML = GFX.act ? `<svg class="trk" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse class="flow" cx="50" cy="50" rx="${RX}" ry="${RY}" style="animation-direction:${dirCss}"/></svg>` : '';
    gc.trkKey = trkKey;
  } else if (GFX.act) {
    const fl = gtrk.querySelector('.flow');
    if (fl && fl.style.animationDirection !== dirCss) fl.style.animationDirection = dirCss;
  }
  const ringKey = GFX.act ? orbitSvgSrc(S) : '';
  gring.hidden = !GFX.act;
  if (gc.ringKey !== ringKey) {
    gring.innerHTML = ringKey ? `<div class="ringb"><img class="ring" src="${ringKey}" alt="" draggable="false" style="animation-direction:${dirCss};animation-delay:-${((Date.now() / 1000) % 11).toFixed(2)}s"></div>` : '';
    gc.ringKey = ringKey;
  } else if (ringKey) {
    const ri = gring.querySelector('.ring');
    if (ri && ri.style.animationDirection !== dirCss) ri.style.animationDirection = dirCss;
  }
  if (gc.drawHtml !== drawHtml) { gdpw.innerHTML = drawHtml; gc.drawHtml = drawHtml; }
  if (gc.discHtml !== discHtml) { discEl.innerHTML = discHtml; gc.discHtml = discHtml; }
  const seatsChanged = gc.seatsHtml !== seatsHtml;
  if (seatsChanged) { gseats.innerHTML = seatsHtml; gc.seatsHtml = seatsHtml; }
  const emoKey = play && GFX.act ? '1' : '0';
  if (gc.emoKey !== emoKey) { gemo.innerHTML = emoUi; gc.emoKey = emoKey; }
  if (gc.meCls !== meCls) { gme.className = meCls; gc.meCls = meCls; }
  const meChanged = gc.meHtml !== meHtml;
  if (meChanged) { gme.innerHTML = meHtml; gc.meHtml = meHtml; }
  const ovChanged = gc.ovHtml !== ovHtml;
  if (ovChanged) { gmov.innerHTML = ovHtml; gc.ovHtml = ovHtml; }

  if (seatsChanged || nChanged || !tblM || tblM.t !== tblEl) {
    cancelAnimationFrame(ringRaf);
    placeSeats(ringRot, tableBgSrc);
  }
  if (meChanged) { const h2 = $('.hand'); if (h2) { h2.scrollLeft = hsl; bindHS(GFX.anim); } bindScrollFades(gme); }
  if (ovChanged) bindScrollFades(gmov);
  const ta = turnAnim; clearTurnAnim();
  if (needAnim && (ta || seatsChanged || nChanged) && !swapHoldRing) animRing(ta, { S, pid, followOn, GFX, tableBgSrc });
  if (play) { updateTurnTimerUI(true); syncChatCdUI(); }
}
