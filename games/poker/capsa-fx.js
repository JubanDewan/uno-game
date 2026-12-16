// Card+ Poker (Capsa Banting) — 4-Tier 3D Luxury Throw Choreography & Single-Canvas 2D Particle Engine
// Zero external URLs. Pure GPU transforms/opacity + capped DPR Canvas 2D with zero idle CPU/GPU usage.
import { cardRank, cardLabel, cardSvgUrl, getPokerBackUrl, consumeLocalPokerThrowRects } from './shared.js?v=102';
import { capsaAudio } from './capsa-sfx-local.js?v=102';

// ===== 1. Tier Detection (normal | fan | heavy | legendary) =====
export function detectCapsaTier({ cards = [], comboType = '', cat = 0, isWin = false, finishedRank = 0 } = {}) {
  const safeCards = Array.isArray(cards) ? cards : [];
  const type = String(comboType || '').toLowerCase();
  const hasTwo = safeCards.some((c) => cardRank(c) === '2');

  if (isWin || finishedRank > 0 || type === 'royalflush' || type === 'straightflush') {
    let bannerText = finishedRank === 1 ? 'JUARA #1!' : finishedRank > 1 ? `SELESAI #${finishedRank}!` : 'MENANG RONDE!';
    if (type === 'royalflush') bannerText = 'ROYAL FLUSH!';
    else if (type === 'straightflush') bannerText = 'STRAIGHT FLUSH!';
    else if (type === 'fourofakind') bannerText = finishedRank === 1 ? 'FOUR OF A KIND · #1!' : 'FOUR OF A KIND · SELESAI!';
    else if (type === 'fullhouse') bannerText = finishedRank === 1 ? 'FULL HOUSE · #1!' : 'FULL HOUSE · SELESAI!';
    return { tier: 'legendary', bannerText, isSpecialGold: true };
  }

  if (type === 'fourofakind' || cat >= 4 || hasTwo) {
    let bannerText = 'FOUR OF A KIND!';
    if (type !== 'fourofakind' && hasTwo) {
      if (safeCards.length === 1) bannerText = `BANTING ${cardLabel(safeCards[0])}!`;
      else if (safeCards.length === 2) bannerText = 'PAIR 2!';
      else if (safeCards.length === 3) bannerText = 'THREES 2!';
      else bannerText = 'BOM KARTU 2!';
    }
    return { tier: 'heavy', bannerText, isSpecialGold: true };
  }

  if (type === 'threes' || type === 'straight' || type === 'flush' || type === 'fullhouse') {
    const labels = {
      threes: 'THREES',
      straight: 'STRAIGHT',
      flush: 'FLUSH',
      fullhouse: 'FULL HOUSE'
    };
    return { tier: 'fan', bannerText: labels[type] || 'KOMBO!', isSpecialGold: false };
  }

  return { tier: 'normal', bannerText: null, isSpecialGold: false };
}

// ===== 2. Single Fixed Canvas 2D Particle Renderer (Max DPR 2, Zero-Idle Auto-Stop) =====
const GOLD_PALETTE = ['#fff7cc', '#ffe066', '#ffd447', '#ffb703', '#ff9800', '#ffffff'];

class CapsaParticleCanvas {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.rafId = 0;
    this.dpr = 1;
    this.w = 0;
    this.h = 0;
    this._lastTs = 0;
    this._resizeBound = false;
  }

  ensureCanvas() {
    if (typeof document === 'undefined') return null;
    if (!this.canvas || !this.canvas.isConnected) {
      let el = document.getElementById('fx-canvas');
      if (!el) {
        el = document.createElement('canvas');
        el.id = 'fx-canvas';
        el.setAttribute('aria-hidden', 'true');
        document.body.appendChild(el);
      }
      this.canvas = el;
      this.ctx = el.getContext('2d');
      this.resize();
      if (!this._resizeBound && typeof window !== 'undefined') {
        this._resizeBound = true;
        window.addEventListener('resize', () => this.resize(), { passive: true });
      }
    }
    return this.ctx;
  }

  resize() {
    if (!this.canvas || typeof window === 'undefined') return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, window.innerWidth);
    this.h = Math.max(1, window.innerHeight);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  burst(cx, cy, tier) {
    const ctx = this.ensureCanvas();
    if (!ctx) return 0;
    this.resize();

    const spec = tier === 'legendary'
      ? { count: 46, starRatio: 0.42, speedMin: 115, speedMax: 370, sizeMin: 2.6, sizeMax: 7.4, lifeMin: 560, lifeMax: 1020 }
      : tier === 'heavy'
        ? { count: 28, starRatio: 0.34, speedMin: 90, speedMax: 290, sizeMin: 2.2, sizeMax: 6.2, lifeMin: 460, lifeMax: 840 }
        : tier === 'fan'
          ? { count: 14, starRatio: 0.25, speedMin: 68, speedMax: 205, sizeMin: 2.0, sizeMax: 4.8, lifeMin: 380, lifeMax: 660 }
          : null;
    if (!spec) return 0;

    for (let i = 0; i < spec.count; i++) {
      const angle = (i / spec.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
      const spd = spec.speedMin + Math.random() * (spec.speedMax - spec.speedMin);
      const isStar = Math.random() < spec.starRatio;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (tier === 'legendary' ? 52 : 28),
        gravity: isStar ? 185 : 295,
        drag: isStar ? 0.945 : 0.92,
        size: spec.sizeMin + Math.random() * (spec.sizeMax - spec.sizeMin),
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 6.5,
        color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)],
        star: isStar,
        age: 0,
        life: spec.lifeMin + Math.random() * (spec.lifeMax - spec.lifeMin)
      });
    }

    if (!this.rafId) {
      this._lastTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this._tick(ts));
    }
    return spec.count;
  }

  _drawStar4(ctx, r) {
    const inner = r * 0.34;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  _tick(ts) {
    const ctx = this.ctx;
    if (!ctx || !this.canvas || !this.canvas.isConnected) {
      this.stop();
      return;
    }

    const dt = Math.min(0.05, Math.max(0.004, (ts - this._lastTs) / 1000));
    this._lastTs = ts;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt * 1000;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const t = p.age / p.life;
      const alpha = t < 0.14 ? (t / 0.14) : Math.max(0, 1 - Math.pow((t - 0.14) / 0.86, 1.55));
      const twinkle = p.star ? (0.76 + 0.24 * Math.sin(p.age * 0.032)) : 1;

      ctx.save();
      ctx.globalAlpha = alpha * twinkle;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.rotate(p.rot);
        this._drawStar4(ctx, p.size * (1.28 - t * 0.35));
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.8, p.size * (1 - t * 0.42)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.particles.length === 0) {
      ctx.clearRect(0, 0, this.w, this.h);
      this.rafId = 0;
      return;
    }
    this.rafId = requestAnimationFrame((nextTs) => this._tick(nextTs));
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.particles.length = 0;
    if (this.ctx && this.canvas) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.clearRect(0, 0, this.w, this.h);
    }
  }

  isLoopRunning() {
    return this.rafId !== 0;
  }

  getParticleCount() {
    return this.particles.length;
  }
}

export const capsaParticles = new CapsaParticleCanvas();

// ===== 3. Motion & Haptics Helpers =====
const activeTimers = new Set();
function scheduleFx(fn, ms) {
  const tid = setTimeout(() => {
    activeTimers.delete(tid);
    fn();
  }, ms);
  activeTimers.add(tid);
  return tid;
}

function prefersReducedMotion() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('nomotion');
}

function triggerHaptic(tier) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (tier === 'legendary') navigator.vibrate([22, 35, 50]);
    else if (tier === 'heavy') navigator.vibrate(28);
  } catch {}
}

function triggerBoardShake(tier) {
  if (tier !== 'heavy' && tier !== 'legendary') return;
  const cls = tier === 'legendary' ? 'shake-legendary' : 'shake-heavy';
  const dur = tier === 'legendary' ? 320 : 220;
  const targets = [
    document.getElementById('pkBoardShake'),
    document.getElementById('pkBgInner')
  ].filter(Boolean);
  targets.forEach((el) => {
    el.classList.remove('shake-heavy', 'shake-legendary');
    void el.offsetWidth;
    el.classList.add(cls);
  });
  scheduleFx(() => {
    targets.forEach((el) => { if (el.isConnected) el.classList.remove(cls); });
  }, dur);
}

function spawnImpactRipples(cx, cy, tier) {
  if (tier !== 'heavy' && tier !== 'legendary') return;
  const isLeg = tier === 'legendary';
  const count = 2;
  for (let i = 0; i < count; i++) {
    const rp = document.createElement('div');
    rp.className = `cfx-ripple ${isLeg ? 'legendary' : 'gold'}`;
    rp.setAttribute('aria-hidden', 'true');
    rp.style.left = `${cx.toFixed(1)}px`;
    rp.style.top = `${cy.toFixed(1)}px`;
    rp.style.setProperty('--rdur', `${isLeg ? 520 : 440}ms`);
    rp.style.setProperty('--rdel', `${i * 95}ms`);
    document.body.appendChild(rp);
    scheduleFx(() => { if (rp.isConnected) rp.remove(); }, (isLeg ? 560 : 480) + i * 95);
  }
  if (isLeg) {
    const fl = document.createElement('div');
    fl.className = 'cfx-impact-flash';
    fl.setAttribute('aria-hidden', 'true');
    fl.style.left = `${cx.toFixed(1)}px`;
    fl.style.top = `${cy.toFixed(1)}px`;
    document.body.appendChild(fl);
    scheduleFx(() => { if (fl.isConnected) fl.remove(); }, 460);
  }
}

export function showCapsaBanner(text, variant = 'tier-fan', durationMs = 1220) {
  if (!text || typeof document === 'undefined') return null;
  document.querySelectorAll('.cfx-banner').forEach((n) => n.remove());
  const pile = document.getElementById('pkPile') || document.getElementById('pkTable');
  const d = document.createElement('div');
  d.className = `cfx-banner ${variant}`;
  d.setAttribute('aria-hidden', 'true');
  d.style.setProperty('--bdur', `${durationMs}ms`);
  if (pile) {
    const r = pile.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      d.style.left = `${(r.left + r.width / 2).toFixed(1)}px`;
      d.style.top = `${Math.max(76, r.top - 10).toFixed(1)}px`;
    }
  }
  d.textContent = text;
  document.body.appendChild(d);
  scheduleFx(() => { if (d.isConnected) d.remove(); }, durationMs + 40);
  return d;
}

export function showCapsaStatusBanner(fx, fxAct = true) {
  if (!fxAct || !fx || !fx.label) return;
  if (fx.type === 'pass') {
    showCapsaBanner(fx.label, 'status-pass', 920);
  } else if (fx.type === 'clear') {
    showCapsaBanner(fx.label, 'status-clear', 1080);
  } else if (fx.type === 'take') {
    showCapsaBanner(fx.label, 'tier-heavy', 1120);
  } else if (fx.type === 'rank') {
    showCapsaBanner(fx.label, 'tier-legendary', 1320);
  }
}

export function playCangkulanDrawAnim({ byId, pid = '', backUrl = 'poker_cards_assets/svg/back_red.svg', animOn = true } = {}) {
  if (!animOn || prefersReducedMotion() || typeof document === 'undefined') return;
  const stockEl = document.getElementById('ckStockBtn') || document.getElementById('pkTable');
  if (!stockEl) return;
  const sr = stockEl.getBoundingClientRect();
  if (!sr.width) return;

  const isMe = byId === pid;
  const dstEl = isMe
    ? document.getElementById('pkHand')
    : (document.querySelector(`.pk-seat[data-u="${byId}"] .pk-sav`) || document.querySelector(`.pk-seat[data-u="${byId}"]`));
  if (!dstEl) return;
  const dr = dstEl.getBoundingClientRect();
  if (!dr.width) return;

  const w = 48, h = 72;
  const sx = sr.left + sr.width / 2 - w / 2;
  const sy = sr.top + sr.height / 2 - h / 2;
  const ex = dr.left + dr.width / 2 - w / 2;
  const ey = dr.top + dr.height / 2 - h / 2;
  const mx = (sx + ex) / 2;
  const my = Math.min(sy, ey) - 24;

  const fly = document.createElement('div');
  fly.className = 'pk-throw-fly';
  fly.style.left = `${ex.toFixed(1)}px`;
  fly.style.top = `${ey.toFixed(1)}px`;
  fly.style.width = `${w}px`;
  fly.style.height = `${h}px`;
  fly.innerHTML = `<img src="${backUrl}" alt="" draggable="false">`;
  document.body.appendChild(fly);

  const dx = sx - ex, dy = sy - ey;
  const anim = fly.animate([
    { transform: `perspective(950px) translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,30px) rotateX(20deg) scale(0.86)`, opacity: 0.96 },
    { transform: `perspective(950px) translate3d(${(mx - ex).toFixed(1)}px,${(my - ey).toFixed(1)}px,60px) rotateX(10deg) scale(1.06)`, opacity: 1, offset: 0.5 },
    { transform: 'perspective(950px) translate3d(0,0,0) rotateX(0deg) scale(0.84)', opacity: 0.85 }
  ], { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
  anim.finished.then(() => fly.remove()).catch(() => fly.remove());
}

export function playCangkulanPlayAnim({
  byId,
  card,
  pid = '',
  isWin = false,
  finishedRank = 0,
  isHighCard = false,
  animOn = true,
  fxAct = true,
  audioMuted,
  audioVolume,
  localRect = null
} = {}) {
  if (!byId || !card) return;
  capsaAudio.sync(audioMuted, audioVolume);
  const isMe = byId === pid;
  const reduced = !animOn || prefersReducedMotion();
  const seatEl = !isMe ? document.querySelector(`.pk-seat[data-u="${byId}"]`) : null;
  if (seatEl) {
    seatEl.classList.remove('throwing');
    void seatEl.offsetWidth;
    seatEl.classList.add('throwing');
    scheduleFx(() => { if (seatEl.isConnected) seatEl.classList.remove('throwing'); }, 600);
  }

  const tier = (isWin || finishedRank > 0) ? 'legendary' : isHighCard ? 'heavy' : 'normal';
  const impactMs = reduced ? 0 : (tier === 'legendary' ? 280 : tier === 'heavy' ? 235 : 185);
  capsaAudio.playForTier(tier, { withBannerChime: Boolean((isWin || finishedRank > 0) && fxAct), impactDelayMs: impactMs });

  const dstNode = document.querySelector(`#pkPile .ck-tcard[data-tc="${card}"]`) || document.querySelector('#pkPile .pk-tcard:last-child');
  const pileEl = document.getElementById('pkPile') || document.getElementById('pkTable');
  const triggerEndFx = () => {
    const pr = pileEl ? pileEl.getBoundingClientRect() : null;
    const cx = pr && pr.width ? pr.left + pr.width / 2 : window.innerWidth / 2;
    const cy = pr && pr.height ? pr.top + pr.height / 2 : window.innerHeight * 0.42;
    if (finishedRank > 0 && fxAct) {
      showCapsaBanner(finishedRank === 1 ? 'JUARA #1!' : `SELESAI #${finishedRank}!`, 'tier-legendary', 1350);
    }
    if (reduced) return;
    if (dstNode && dstNode.isConnected) {
      dstNode.classList.remove('gloss-run');
      void dstNode.offsetWidth;
      dstNode.classList.add('gloss-run');
    }
    if (tier === 'legendary') {
      triggerBoardShake('legendary');
      if (fxAct) {
        spawnImpactRipples(cx, cy, 'legendary');
        capsaParticles.burst(cx, cy, 'legendary');
      }
      triggerHaptic('legendary');
    } else if (tier === 'heavy' && fxAct) {
      capsaParticles.burst(cx, cy, 'fan');
    }
  };

  if (reduced || !dstNode) {
    scheduleFx(triggerEndFx, impactMs);
    return;
  }

  const dst = dstNode.getBoundingClientRect();
  let src = localRect;
  if (!src || !src.width) {
    if (!isMe && seatEl) {
      const sav = seatEl.querySelector('.pk-sav') || seatEl;
      src = sav.getBoundingClientRect();
    } else {
      const h = document.getElementById('pkHand');
      src = h ? h.getBoundingClientRect() : null;
    }
  }
  if (!dst.width || !src || !src.width) {
    scheduleFx(triggerEndFx, impactMs);
    return;
  }

  scheduleFx(triggerEndFx, impactMs);
  dstNode.style.visibility = 'hidden';
  const fly = document.createElement('div');
  fly.className = `pk-throw-fly${tier === 'legendary' ? ' special-gold' : ''}`;
  fly.style.left = `${dst.left.toFixed(1)}px`;
  fly.style.top = `${dst.top.toFixed(1)}px`;
  fly.style.width = `${dst.width.toFixed(1)}px`;
  fly.style.height = `${dst.height.toFixed(1)}px`;
  fly.innerHTML = `<img src="${cardSvgUrl(card)}" alt="" draggable="false">`;
  document.body.appendChild(fly);

  const dx = (src.left + src.width / 2) - (dst.left + dst.width / 2);
  const dy = (src.top + src.height / 2) - (dst.top + dst.height / 2);
  const dur = tier === 'legendary' ? 330 : tier === 'heavy' ? 270 : 210;
  const anim = fly.animate([
    { transform: `perspective(950px) translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,44px) rotateX(26deg) scale(0.74)`, opacity: 0.9 },
    { transform: `perspective(950px) translate3d(${(dx * 0.25).toFixed(1)}px,${(dy * 0.25 - 16).toFixed(1)}px,${tier === 'legendary' ? 130 : 54}px) rotateX(16deg) scale(${tier === 'legendary' ? 1.24 : 1.08})`, opacity: 1, offset: 0.5 },
    { transform: 'perspective(950px) translate3d(0,0,0) rotateX(0deg) scale(1)', opacity: 1 }
  ], { duration: dur, easing: 'cubic-bezier(0.18, 0.9, 0.26, 1)', fill: 'both' });

  const done = () => {
    if (fly.isConnected) fly.remove();
    if (dstNode.isConnected) dstNode.style.visibility = '';
  };
  anim.finished.then(done).catch(done);
}

// ===== 4. Main 4-Tier 3D Throw Orchestrator =====
export function playCapsaThrowFX({
  byId,
  byName = '',
  cards = [],
  comboType = '',
  cat = 0,
  isWin = false,
  finishedRank = 0,
  pid = '',
  localRects = null,
  localFallback = null,
  animOn = true,
  fxAct = true,
  audioMuted,
  audioVolume
} = {}) {
  if (!byId || !Array.isArray(cards) || !cards.length) return null;

  capsaAudio.sync(audioMuted, audioVolume);
  const { tier, bannerText, isSpecialGold } = detectCapsaTier({ cards, comboType, cat, isWin, finishedRank });
  const isMe = byId === pid;
  const reduced = !animOn || prefersReducedMotion();

  // Opponent seat throw highlight (visual clarity across 2, 3, and 4 players!)
  const seatEl = !isMe ? document.querySelector(`.pk-seat[data-u="${byId}"]`) : null;
  if (seatEl) {
    seatEl.classList.remove('throwing');
    void seatEl.offsetWidth;
    seatEl.classList.add('throwing');
    seatEl.querySelectorAll('.pk-throw-who').forEach((x) => x.remove());
    const tag = document.createElement('span');
    tag.className = 'pk-throw-who';
    tag.textContent = cards.length > 1 ? `Banting ×${cards.length}!` : 'Banting!';
    seatEl.appendChild(tag);
    scheduleFx(() => {
      if (seatEl.isConnected) seatEl.classList.remove('throwing');
      if (tag.isConnected) tag.remove();
    }, 840);
  }

  const topLayer = document.querySelector('#pkTable .pk-trick-layer.top');
  const destNodes = topLayer ? [...topLayer.querySelectorAll('.pk-tcard')] : [];

  // Apply gold aura material on heavy/legendary landed cards & subtle random angle on Single
  destNodes.forEach((node) => {
    if (isSpecialGold) node.classList.add('special-gold');
    if (tier === 'normal' && destNodes.length === 1) {
      const randTilt = ((Math.random() * 8) - 4).toFixed(1);
      node.style.setProperty('--tr', `${randTilt}deg`);
    }
  });

  // Exact impact synchronization delay per tier (audio & impact FX hit ON table contact!)
  const timing = tier === 'legendary'
    ? { dur: 370, stagger: 28, impactMs: 300 }
    : tier === 'heavy'
      ? { dur: 350, stagger: 26, impactMs: 285 }
      : tier === 'fan'
        ? { dur: 255, stagger: 38, impactMs: 220 }
        : { dur: 210, stagger: 20, impactMs: 185 };

  const effectiveImpactMs = reduced ? 0 : timing.impactMs;

  // Schedule offline hybrid SFX synced right at card-to-table contact
  capsaAudio.playForTier(tier, {
    withBannerChime: Boolean(bannerText && fxAct),
    impactDelayMs: effectiveImpactMs
  });

  const fireImpactCenter = () => {
    const pileEl = document.getElementById('pkPile') || document.getElementById('pkTable');
    const pr = pileEl ? pileEl.getBoundingClientRect() : null;
    const cx = pr && pr.width ? pr.left + pr.width / 2 : window.innerWidth / 2;
    const cy = pr && pr.height ? pr.top + pr.height / 2 : window.innerHeight * 0.42;

    if (fxAct && bannerText) {
      showCapsaBanner(bannerText, `tier-${tier}`, tier === 'legendary' ? 1480 : 1220);
    }
    if (reduced) return;

    // Trigger diagonal Foil Gloss Sweep across landed cards
    destNodes.forEach((node, i) => {
      if (!node.isConnected) return;
      node.classList.remove('gloss-run');
      node.style.setProperty('--gloss-delay', `${tier === 'fan' ? i * 48 : i * 24}ms`);
      void node.offsetWidth;
      node.classList.add('gloss-run');
    });

    if (tier === 'fan' || tier === 'heavy' || tier === 'legendary') {
      if (fxAct) capsaParticles.burst(cx, cy, tier);
    }
    if (tier === 'heavy' || tier === 'legendary') {
      triggerBoardShake(tier);
      if (fxAct) spawnImpactRipples(cx, cy, tier);
      triggerHaptic(tier);
    }
  };

  if (reduced || !destNodes.length) {
    fireImpactCenter();
    return { tier, bannerText, isSpecialGold };
  }

  // Dynamic multi-seat origin calculation (2P top, 3P left/right, 4P left/top/right, or local hand)
  let originRect = null;
  if (!isMe && seatEl) {
    const sav = seatEl.querySelector('.pk-sav') || seatEl;
    originRect = sav.getBoundingClientRect();
  } else if (isMe) {
    const h = document.getElementById('pkHand');
    originRect = localFallback || (h && h.getBoundingClientRect());
  }
  if (!originRect || !originRect.width) {
    fireImpactCenter();
    return { tier, bannerText, isSpecialGold };
  }

  const badge = document.querySelector('#pkTable .pk-tbadge');
  const pileRect = (document.getElementById('pkPile') || topLayer).getBoundingClientRect();
  const pileCx = pileRect.left + pileRect.width / 2;
  const pileCy = pileRect.top + pileRect.height / 2;
  const originCx = originRect.left + originRect.width / 2;
  const originCy = originRect.top + originRect.height / 2;

  // Schedule synchronized board impact (shake, ripples, canvas particles, metallic banner, gloss)
  scheduleFx(fireImpactCenter, effectiveImpactMs);

  destNodes.forEach((node, idx) => {
    const cCode = cards[idx] || node.dataset.tc || '';
    const dst = node.getBoundingClientRect();
    if (!dst.width) return;

    const src = (isMe && localRects && localRects.get(cCode)) || originRect;
    // For 'fan' tier: all cards launch tightly clustered from seat/hand center and bloom into a clean fan arc
    const startCx = tier === 'fan' ? originCx : (src.left + src.width / 2);
    const startCy = tier === 'fan' ? originCy : (src.top + src.height / 2);
    const endCx = dst.left + dst.width / 2;
    const endCy = dst.top + dst.height / 2;
    const dx = startCx - endCx;
    const dy = startCy - endCy;
    const startScale = Math.max(0.46, Math.min(1.04, (src.width / dst.width) || 0.68));
    const endRot = node.style.getPropertyValue('--tr') || '0deg';
    const endRotNum = parseFloat(endRot) || 0;
    const sideSkew = (originCx - pileCx) > 30 ? 18 : (originCx - pileCx) < -30 ? -18 : (isMe ? -8 : 10);

    node.style.visibility = 'hidden';

    const fly = document.createElement('div');
    fly.className = `pk-throw-fly${isSpecialGold ? ' special-gold' : ''}`;
    fly.style.left = `${dst.left.toFixed(1)}px`;
    fly.style.top = `${dst.top.toFixed(1)}px`;
    fly.style.width = `${dst.width.toFixed(1)}px`;
    fly.style.height = `${dst.height.toFixed(1)}px`;
    fly.innerHTML = `<img src="${cardSvgUrl(cCode)}" alt="" draggable="false">`;
    document.body.appendChild(fly);

    const delay = idx * timing.stagger;
    let keyframes;
    let easing;

    if (tier === 'heavy' || tier === 'legendary') {
      // Weighty 3D Slam: lift toward camera (translateZ 135-155px, scale 1.25-1.30, rotateX 26-28deg) -> rapid slam -> micro-bounce!
      const zPeak = tier === 'legendary' ? 155 : 135;
      const scPeak = tier === 'legendary' ? 1.30 : 1.25;
      const rxPeak = tier === 'legendary' ? 28 : 26;
      const liftX = dx * 0.28;
      const liftY = dy * 0.28 - (tier === 'legendary' ? 38 : 30);
      keyframes = [
        {
          transform: `perspective(950px) translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,36px) rotateX(22deg) rotateZ(${sideSkew}deg) scale(${startScale.toFixed(2)})`,
          opacity: 0.92
        },
        {
          transform: `perspective(950px) translate3d(${liftX.toFixed(1)}px,${liftY.toFixed(1)}px,${zPeak}px) rotateX(${rxPeak}deg) rotateZ(${(endRotNum * 0.45).toFixed(1)}deg) scale(${scPeak})`,
          opacity: 1,
          offset: 0.48
        },
        {
          transform: `perspective(950px) translate3d(0,0,0) rotateX(0deg) rotateZ(${endRot}) scale(0.97)`,
          opacity: 1,
          offset: 0.84
        },
        {
          transform: `perspective(950px) translate3d(0,0,0) rotateX(0deg) rotateZ(${endRot}) scale(1)`,
          opacity: 1
        }
      ];
      easing = 'cubic-bezier(0.28, 0.08, 0.22, 1)';
    } else if (tier === 'fan') {
      // Blooming Fan: glide clustered from seat then blossom cleanly left-to-right into crisp readable arc
      const clusterX = (pileCx - endCx) * 0.62 + dx * 0.38;
      const clusterY = (pileCy - endCy) * 0.62 + dy * 0.38 - 16;
      keyframes = [
        {
          transform: `perspective(950px) translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,44px) rotateX(26deg) rotateZ(${(sideSkew * 0.6).toFixed(1)}deg) scale(${startScale.toFixed(2)})`,
          opacity: 0.88
        },
        {
          transform: `perspective(950px) translate3d(${clusterX.toFixed(1)}px,${clusterY.toFixed(1)}px,58px) rotateX(18deg) rotateZ(${(endRotNum * 0.3).toFixed(1)}deg) scale(1.06)`,
          opacity: 1,
          offset: 0.46
        },
        {
          transform: `perspective(950px) translate3d(0,0,0) rotateX(0deg) rotateZ(${endRot}) scale(1)`,
          opacity: 1
        }
      ];
      easing = 'cubic-bezier(0.18, 0.9, 0.26, 1)';
    } else {
      // Normal: 3D Fast Slash (190-230ms, rotateX 28deg, translateZ 40px -> flat landing!)
      keyframes = [
        {
          transform: `perspective(950px) translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,40px) rotateX(28deg) rotateZ(${sideSkew}deg) scale(${startScale.toFixed(2)})`,
          opacity: 0.9
        },
        {
          transform: `perspective(950px) translate3d(${(dx * 0.26).toFixed(1)}px,${(dy * 0.26 - 10).toFixed(1)}px,28px) rotateX(14deg) rotateZ(${((sideSkew + endRotNum) * 0.35).toFixed(1)}deg) scale(1.05)`,
          opacity: 1,
          offset: 0.56
        },
        {
          transform: `perspective(950px) translate3d(0,0,0) rotateX(0deg) rotateZ(${endRot}) scale(1)`,
          opacity: 1
        }
      ];
      easing = 'cubic-bezier(0.16, 0.92, 0.28, 1)';
    }

    const anim = fly.animate(keyframes, { duration: timing.dur, delay, easing, fill: 'both' });
    const done = () => {
      if (fly.isConnected) fly.remove();
      if (node.isConnected) node.style.visibility = '';
      if (idx === destNodes.length - 1 && badge && badge.isConnected && badge.animate) {
        badge.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }],
          { duration: 190, easing: 'ease-out' }
        );
      }
    };
    anim.finished.then(done).catch(done);
  });

  return { tier, bannerText, isSpecialGold };
}

export function cleanupCapsaFX() {
  activeTimers.forEach((tid) => clearTimeout(tid));
  activeTimers.clear();
  capsaParticles.stop();
  if (typeof document !== 'undefined') {
    document.querySelectorAll('.pk-throw-fly,.pk-sweep-ghost,.pk-throw-who,.cfx-ripple,.cfx-impact-flash,.cfx-banner').forEach((n) => n.remove());
    const bs = document.getElementById('pkBoardShake');
    if (bs) bs.classList.remove('shake-heavy', 'shake-legendary');
    const bg = document.getElementById('pkBgInner');
    if (bg) bg.classList.remove('shake-heavy', 'shake-legendary');
  }
}

export function playPokerThrowAnim({
  byId,
  byName = '',
  cards = [],
  comboType = '',
  cat = 0,
  isWin = false,
  finishedRank = 0,
  pid = '',
  animOn = true,
  fxAct = true,
  audioMuted,
  audioVolume
} = {}) {
  const { rects, center } = consumeLocalPokerThrowRects();
  return playCapsaThrowFX({
    byId,
    byName,
    cards,
    comboType,
    cat,
    isWin,
    finishedRank,
    pid,
    localRects: byId === pid ? rects : null,
    localFallback: byId === pid ? center : null,
    animOn,
    fxAct,
    audioMuted,
    audioVolume
  });
}

export function playPokerSweepAnim(prevHistory = [], animOn = true) {
  if (!animOn || !Array.isArray(prevHistory) || !prevHistory.length) return;
  const tbl = document.querySelector('#pkTable');
  if (!tbl) return;
  const r = tbl.getBoundingClientRect();
  if (!r.width) return;

  const ghost = document.createElement('div');
  ghost.className = 'pk-sweep-ghost';
  ghost.style.left = `${(r.left + r.width / 2).toFixed(1)}px`;
  ghost.style.top = `${(r.top + r.height * 0.42).toFixed(1)}px`;
  ghost.style.transform = 'translate(-50%,-50%)';
  const topRec = prevHistory[prevHistory.length - 1];
  const cards = (topRec && topRec.cards) || [];
  ghost.innerHTML = `<div style="display:flex;align-items:center;justify-content:center">${cards.map((c, idx) => `<div class="pk-tcard" style="margin-left:${idx ? -20 : 0}px"><img src="${cardSvgUrl(c)}" alt="" draggable="false"></div>`).join('')}</div>`;
  document.body.appendChild(ghost);
  const anim = ghost.animate([
    { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 0.95 },
    { transform: 'translate(-50%,-50%) translate3d(-110px,-68px,0) scale(0.68) rotate(-22deg)', opacity: 0 }
  ], { duration: 340, easing: 'cubic-bezier(0.32, 0, 0.67, 0)', fill: 'forwards' });
  anim.finished.then(() => ghost.remove()).catch(() => ghost.remove());
}

export function showPokerFx(fx, gfxAct = true) {
  if (!gfxAct || !fx || !fx.label) return;
  showCapsaStatusBanner(fx, gfxAct);
}

const CK_HI_RANK = { K: 13, A: 14 };
export function playCangkulanThrow({ byId, card, pid = '', isWin = false, finishedRank = 0, animOn = true, fxAct = true, audioMuted, audioVolume } = {}) {
  const { rects } = consumeLocalPokerThrowRects();
  const localRect = byId === pid && rects ? rects.get(card) : null;
  const isHighCard = Boolean(CK_HI_RANK[cardRank(card)]);
  return playCangkulanPlayAnim({ byId, card, pid, isWin, finishedRank, isHighCard, animOn, fxAct, audioMuted, audioVolume, localRect });
}

export function playCangkulanDraw({ byId, pid = '', st, animOn = true } = {}) {
  return playCangkulanDrawAnim({ byId, pid, backUrl: getPokerBackUrl(st), animOn });
}

export { capsaAudio };
