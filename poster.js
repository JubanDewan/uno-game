// Card+ Online: Canvas 2D 9:16 Poster & Profile Card Renderer (lazy-loaded, theme-adaptive)

const INK = '#161c30';
const FONT = '"Fredoka",system-ui,-apple-system,sans-serif';
const MODE_LABEL = {
  classic: 'Card+ Klasik',
  express: 'Card+ Express',
  flip: 'Card+ Flip!',
  flip_dark: 'Card+ Flip! Dark',
  mercy: 'Card+ No Mercy',
  allwild: 'Card+ All Wild',
  gaple: 'Domino Gaple',
  team2v2: 'Domino 2v2',
  quick: 'Domino Cepat',
  capsa: 'Capsa Banting',
  cangkulan: 'Cangkulan'
};
const BP = {
  gold:['#ffd447','#261800'], emerald:['#22c58b','#052b1c'], flame:['#d9480f','#ffffff'],
  violet:['#7c3aed','#ffffff'], crimson:['#dc2626','#ffffff'], sky:['#38bdf8','#072438'],
  pink:['#db2777','#ffffff'], teal:['#14b8a6','#042622']
};
const MO = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fnt = (c, s, w = 700) => { c.font = `${w} ${s}px ${FONT}`; };
const dateId = () => { const d = new Date(); return `${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`; };

function hexRgb(h) {
  const s = String(h || '').replace('#', '');
  const n = s.length === 3 ? s.split('').map(x => x + x).join('') : s.padEnd(6, '0').slice(0, 6);
  const v = parseInt(n, 16) || 0;
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mixHex(a, b, t) {
  const [r1, g1, b1] = hexRgb(a), [r2, g2, b2] = hexRgb(b);
  const ch = (u, v) => Math.round(u + (v - u) * t).toString(16).padStart(2, '0');
  return `#${ch(r1, r2)}${ch(g1, g2)}${ch(b1, b2)}`;
}
function rgba(h, a) {
  const [r, g, b] = hexRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}
function lum(h) {
  const [r, g, b] = hexRgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function buildPalette(theme) {
  const th = theme || {};
  const dark = !!th.dark;
  const fc = th.fc || (dark ? '#141B29' : '#F6F2EA');
  const ac = Array.isArray(th.accents) && th.accents.length >= 3
    ? th.accents
    : (dark ? ['#3b82f6', '#f5b700', '#6366f1'] : ['#ff6b6b', '#ffd166', '#5e9eff']);
  const accent = ac[1] || '#ffd447';
  const accentFg = lum(accent) > 0.62 ? '#1e1600' : '#ffffff';
  const pillBg = dark ? mixHex(fc, '#090d18', 0.42) : mixHex(ac[2] || '#2560cc', '#182038', 0.48);
  return {
    dark,
    fc,
    ac,
    bgUrl: th.bgUrl || '',
    g0: dark ? mixHex(fc, ac[0], 0.16) : mixHex(fc, '#ffffff', 0.25),
    g1: fc,
    g2: dark ? mixHex(fc, '#070a14', 0.58) : mixHex(fc, ac[2], 0.22),
    ray: dark ? rgba(ac[1], 0.12) : rgba('#ffffff', 0.32),
    cardBg: dark ? mixHex(fc, '#161b2e', 0.68) : 'rgba(255,255,255,.96)',
    rowBg: dark ? mixHex(fc, '#242c47', 0.62) : mixHex(fc, '#ffffff', 0.68),
    meBg: dark ? mixHex(ac[1], '#241c3e', 0.72) : mixHex(ac[1], '#fff9e6', 0.68),
    ink: dark ? '#f8fafc' : '#182038',
    mut: dark ? '#cbd5e1' : '#4b556b',
    stroke: dark ? '#0b0e1a' : '#232a4a',
    accent,
    accentFg,
    pillBg,
    ctaBg: dark ? mixHex(fc, '#0b0f1d', 0.46) : mixHex(ac[0], '#182038', 0.62),
    frameStroke: dark ? 'rgba(255,255,255,.22)' : 'rgba(24,32,56,.18)',
    footBg: dark ? 'rgba(11,14,26,.62)' : 'rgba(255,255,255,.82)',
    footFg: dark ? '#f8fafc' : '#182038',
    footMut: dark ? 'rgba(248,250,252,.78)' : '#4b556b'
  };
}

export function computeProfileBadges(me) {
  if (!me) return [];
  const g = me.games || 0, w = me.wins || 0, p = me.points || 0, wr = g ? Math.round(w * 100 / g) : 0, lv = Math.floor(p / 100) + 1, out = [];
  if (lv >= 12) out.push({ label: 'Legenda Card+', tone: 'gold', icon: 'crown' });
  else if (lv >= 8) out.push({ label: 'Master Kartu', tone: 'violet', icon: 'crown' });
  else if (lv >= 5) out.push({ label: 'Jagoan Meja', tone: 'sky', icon: 'star' });
  if (g >= 5 && wr >= 60) out.push({ label: `Win Rate ${wr}%`, tone: 'emerald', icon: 'flame' });
  else if (w >= 10) out.push({ label: `${w}x Juara`, tone: 'flame', icon: 'crown' });
  if (g >= 25) out.push({ label: 'Veteran Mabar', tone: 'teal', icon: 'shield' });
  return (out.length ? out : [{ label: 'Pemain Card+ Online', tone: 'gold', icon: 'star' }]).slice(0, 3);
}

const loadImg = url => (!url || typeof Image === 'undefined') ? Promise.resolve(null) : new Promise(res => {
  let ok = 0; const done = v => { if (!ok) { ok = 1; clearTimeout(t); res(v); } };
  const t = setTimeout(() => done(null), 2600), im = new Image();
  im.crossOrigin = 'anonymous'; im.onload = () => done(im); im.onerror = () => done(null); im.src = url;
});

function rr(c, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + k, y); c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k); c.closePath();
}
function box(c, x, y, w, h, r, fill, st = INK, sw = 6, sy = 10) {
  if (sy > 0) { rr(c, x, y + sy, w, h, r); c.fillStyle = st; c.fill(); }
  rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill();
  if (sw > 0) { c.lineWidth = sw; c.strokeStyle = st; c.stroke(); }
}
function circ(c, x, y, r, fill, st, sw) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (st && sw) { c.lineWidth = sw; c.strokeStyle = st; c.stroke(); }
}
function txt(c, s, x, y, sz, col, al = 'center', w = 700, maxW = 0, minSz = 16) {
  let px = sz, out = String(s || '');
  fnt(c, px, w);
  if (maxW > 0) {
    while (px > minSz && c.measureText(out).width > maxW) fnt(c, px -= 2, w);
    while (out.length > 1 && c.measureText(out).width > maxW) out = out.slice(0, -2) + '…';
  }
  c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(out, x, y);
}
function drawIcon(c, ic, cx, cy, sz, col) {
  const r = sz * .5; c.save(); c.translate(cx, cy);
  c.fillStyle = c.strokeStyle = col; c.lineWidth = Math.max(2, sz * .14); c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  if (ic === 'crown') {
    c.moveTo(-r*.9, r*.65); c.lineTo(-r*.95, -r*.45); c.lineTo(-r*.35, r*.08); c.lineTo(0, -r*.72);
    c.lineTo(r*.35, r*.08); c.lineTo(r*.95, -r*.45); c.lineTo(r*.9, r*.65); c.closePath(); c.fill();
  } else if (ic === 'flame') {
    c.moveTo(0, -r*.95); c.bezierCurveTo(r*.85, -r*.2, r*.9, r*.85, 0, r*.92);
    c.bezierCurveTo(-r*.9, r*.85, -r*.85, -r*.15, -r*.25, -r*.55); c.bezierCurveTo(-r*.2, -r*.2, 0, -r*.35, 0, -r*.95); c.fill();
  } else if (ic === 'bolt') {
    c.moveTo(r*.15, -r*.95); c.lineTo(-r*.7, r*.1); c.lineTo(-r*.05, r*.1); c.lineTo(-r*.2, r*.95);
    c.lineTo(r*.7, -r*.1); c.lineTo(r*.05, -r*.1); c.closePath(); c.fill();
  } else if (ic === 'shield') {
    c.moveTo(0, -r*.92); c.lineTo(r*.82, -r*.52); c.lineTo(r*.72, r*.2);
    c.quadraticCurveTo(0, r*.95, 0, r*.95); c.quadraticCurveTo(0, r*.95, -r*.72, r*.2); c.lineTo(-r*.82, -r*.52); c.closePath(); c.fill();
  } else if (ic === 'layers') {
    const d = oy => { c.beginPath(); c.moveTo(0, oy - r*.4); c.lineTo(r*.86, oy); c.lineTo(0, oy + r*.4); c.lineTo(-r*.86, oy); c.closePath(); };
    d(-r*.35); c.fill(); d(r*.12); c.stroke(); d(r*.52); c.stroke();
  } else if (ic === 'moon') {
    c.arc(0, 0, r*.82, .35, Math.PI * 1.65); c.quadraticCurveTo(-r*.1, 0, r*.77, r*.28); c.closePath(); c.fill();
  } else {
    for (let i = 0; i < 10; i++) { const a = -Math.PI/2 + i*Math.PI/5, k = i%2 ? r*.42 : r*.92; i ? c.lineTo(Math.cos(a)*k, Math.sin(a)*k) : c.moveTo(Math.cos(a)*k, Math.sin(a)*k); }
    c.closePath(); c.fill();
  }
  c.restore();
}

function drawCover(c, im, W, H) {
  const ir = im.naturalWidth / (im.naturalHeight || 1), cr = W / H;
  let dw = W, dh = H, dx = 0, dy = 0;
  if (ir > cr) { dw = H * ir; dx = (W - dw) / 2; }
  else { dh = W / ir; dy = (H - dh) / 2; }
  c.drawImage(im, dx, dy, dw, dh);
}

function backdrop(c, W, H, p, bgImg) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.g0); g.addColorStop(.55, p.g1); g.addColorStop(1, p.g2);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (bgImg) {
    c.save();
    drawCover(c, bgImg, W, H);
    const v = c.createLinearGradient(0, 0, 0, H);
    if (p.dark) {
      v.addColorStop(0, 'rgba(8,10,20,.26)'); v.addColorStop(.5, 'rgba(8,10,20,.14)'); v.addColorStop(1, 'rgba(8,10,20,.42)');
    } else {
      v.addColorStop(0, 'rgba(255,255,255,.16)'); v.addColorStop(.5, 'rgba(255,255,255,.04)'); v.addColorStop(1, 'rgba(24,32,56,.10)');
    }
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    c.restore();
  }
  c.save(); c.translate(W / 2, H * .30); c.fillStyle = p.ray;
  for (let i = 0, mr = Math.hypot(W, H); i < 16; i++) {
    const a = i * Math.PI / 8; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, mr, a, a + .15); c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = p.dark ? 'rgba(255,255,255,.045)' : 'rgba(24,32,56,.035)';
  for (let y = 44; y < H; y += 64) for (let x = 44; x < W; x += 64) {
    c.beginPath(); c.arc(x + ((y / 64) & 1) * 32, y, 3, 0, Math.PI * 2); c.fill();
  }
  rr(c, 28, 28, W - 56, H - 56, 44); c.lineWidth = 4; c.strokeStyle = p.frameStroke; c.stroke();
}

function brandBar(c, W, y, label, tag, p) {
  let lx = 64; fnt(c, 54); c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
  for (const [ch, col] of [['C','#ff6b6b'],['a','#ffd447'],['r','#34d399'],['d','#60a5fa']]) {
    c.lineWidth = 9; c.strokeStyle = p.stroke; c.strokeText(ch, lx, y); c.fillStyle = col; c.fillText(ch, lx, y); lx += c.measureText(ch).width + 1;
  }
  box(c, lx + 6, y - 24, 44, 44, 14, '#ffd447', p.stroke, 5, 0);
  txt(c, '+', lx + 28, y - 1, 38, p.stroke);
  fnt(c, 24); const pt = tag ? `${label} · ${tag}` : label, pw = Math.min(W - lx - 140, c.measureText(pt).width + 46), px = W - 64 - pw;
  box(c, px, y - 26, pw, 52, 26, p.pillBg, p.stroke, 4, 5);
  txt(c, pt, px + pw / 2, y + 1, 24, '#ffffff', 'center', 700, pw - 34, 17);
}

function avatarCircle(c, cx, cy, r, col, name, im, crown, st = INK) {
  circ(c, cx, cy + Math.max(4, Math.round(r * .08)), r + 3, st);
  circ(c, cx, cy, r, col || '#2f6fdb');
  c.save(); c.beginPath(); c.arc(cx, cy, r - 2.5, 0, Math.PI * 2); c.clip();
  if (im) c.drawImage(im, cx - r, cy - r, r * 2, r * 2);
  else txt(c, ((name || '?')[0] || '?').toUpperCase(), cx, cy + 2, Math.round(r * .95), '#ffffff');
  c.restore();
  circ(c, cx, cy, r + 1.5, 0, st, r >= 50 ? 6.5 : 3.5);
  if (crown) {
    const cr = Math.round(r * .34);
    circ(c, cx, cy - r - 4, cr, '#ffd447', st, 4.5);
    drawIcon(c, 'crown', cx, cy - r - 3, Math.round(cr * 1.05), '#261800');
  }
}

function badgePills(c, list, cx, y0, maxW, compact = false, st = INK) {
  if (!list || !list.length) return y0;
  const fsz = compact ? 22 : 25, ph = compact ? 46 : 54, gapY = compact ? 58 : 68;
  fnt(c, fsz);
  const items = list.map(b => ({ ...b, p: BP[b.tone] || BP.gold, w: Math.min(maxW, Math.ceil(c.measureText(b.label).width + (compact ? 70 : 82))) }));
  const rows = []; let row = [], rw = 0;
  for (const it of items) {
    const nw = row.length ? rw + 12 + it.w : it.w;
    if (row.length && nw > maxW) { rows.push([row, rw]); row = [it]; rw = it.w; } else { row.push(it); rw = nw; }
  }
  if (row.length) rows.push([row, rw]);
  let y = y0;
  for (const [its, w] of rows) {
    let x = cx - w / 2;
    for (const it of its) {
      box(c, x, y, it.w, ph, ph / 2, it.p[0], st, 3.5, 4);
      drawIcon(c, it.icon, x + (compact ? 24 : 28), y + ph / 2, compact ? 20 : 24, it.p[1]);
      txt(c, it.label, x + (compact ? 42 : 48), y + ph / 2 + 1, fsz, it.p[1], 'left', 700, it.w - (compact ? 54 : 64), 16);
      x += it.w + 12;
    }
    y += gapY;
  }
  return y;
}

async function prepCanvas() {
  const W = 1080, H = 1920, sc = 900 / 1080;
  const canvas = document.createElement('canvas');
  canvas.width = 900; canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (ctx.scale) ctx.scale(sc, sc);
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 350))]);
  }
  return { canvas, ctx, W, H };
}

function footer(c, W, H, p) {
  const fw = W - 128, fh = 50, fx = 64, fy = H - 86;
  rr(c, fx, fy, fw, fh, 25); c.fillStyle = p.footBg; c.fill();
  c.lineWidth = 2.5; c.strokeStyle = p.frameStroke; c.stroke();
  ['#e5383b','#ffd447','#27a05b','#2f6fdb'].forEach((k, i) => circ(c, fx + 28 + i * 20, fy + fh / 2, 6, k));
  txt(c, 'Card+ Online', W / 2, fy + fh / 2 + 1, 22, p.footFg, 'center', 700);
  txt(c, dateId(), fx + fw - 24, fy + fh / 2 + 1, 20, p.footMut, 'right', 600);
}

export async function renderVictoryPoster({
  state, viewerId = '', modeLabel = '', info = null, theme = null,
  avatarUrlOf = () => '', cardUrlOf = () => '', colOf = () => '#2f6fdb'
}) {
  const { canvas, ctx, W, H } = await prepCanvas();
  const p = buildPalette(theme);
  const m = (state && state.mode) || 'classic';
  const mName = modeLabel || MODE_LABEL[m === 'flip' && (state.side || 'L') === 'D' ? 'flip_dark' : m] || MODE_LABEL.classic;

  // Include ALL players from the match in one frame (ranked first, then any active/remaining players)
  const allP = Array.isArray(state && state.players) ? state.players : [];
  const baseRanked = (info && Array.isArray(info.ranked) && info.ranked.length)
    ? [...info.ranked]
    : allP.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  const seenIds = new Set(baseRanked.map(q => q.id));
  const extras = allP.filter(q => !seenIds.has(q.id));
  const rows = [...baseRanked, ...extras];
  const nRows = rows.length;
  const winner = (info && info.winner) || rows[0] || { id: '', name: 'Juara', rank: 1 };
  const badges = (info && info.badges) || [{ label: 'Juara #1', tone: 'gold', icon: 'crown' }];
  const stats = (info && info.stats) || [];
  const finCard = (info && info.finCard) || (state && state.discard && state.discard[state.discard.length - 1]) || '';
  const isDom = !!(state && state.game === 'domino');
  const isPoker = !!(state && state.game === 'poker');
  const scored = isDom ? (m === 'gaple' || m === 'team2v2') : isPoker ? false : (m === 'express' || m === 'flip');
  const goal = isDom ? 100 : (m === 'express' ? 250 : 500);
  const champ = isDom ? !!(state && state.matchOver) : (scored && state && state.scores && Object.values(state.scores).some(v => v >= goal));

  const [bgImg, cImg, ...avImgs] = await Promise.all([
    loadImg(p.bgUrl),
    loadImg(finCard ? cardUrlOf(finCard, (state && state.side) || 'L', m) : ''),
    loadImg(avatarUrlOf(winner)),
    ...rows.map(pl => loadImg(avatarUrlOf(pl)))
  ]);
  const winAv = avImgs[0];
  const rowAvs = avImgs.slice(1);

  backdrop(ctx, W, H, p, bgImg);
  brandBar(ctx, W, 108, mName, (scored || isPoker) ? `Ronde ${(state && state.round) || 1}` : `${nRows || 1} Pemain`, p);

  // Adaptive vertical budget so ALL players (2..10+) fit cleanly inside 1920px height
  const dense = nRows >= 8, mid = nRows >= 6 && nRows < 8;
  const px = 60, cw = W - 120;
  const hy = dense ? 176 : mid ? 186 : 204;
  const hh = dense ? 578 : mid ? 658 : 736;
  box(ctx, px, hy, cw, hh, 40, p.cardBg, p.stroke, 6, 12);

  const kick = (info && info.viewerWon)
    ? (champ ? 'JUARA TURNAMEN!' : (scored || isPoker) ? `MENANG RONDE ${(state && state.round) || 1}!` : 'JUARA 1 PERTANDINGAN!')
    : (champ ? 'JUARA TURNAMEN' : (scored || isPoker) ? `HASIL RONDE ${(state && state.round) || 1}` : 'PEMENANG PERTANDINGAN');
  box(ctx, W / 2 - 235, hy - 26, 470, 52, 26, p.accent, p.stroke, 5, 5);
  txt(ctx, kick, W / 2, hy + 1, 25, p.accentFg);

  const ar = dense ? 74 : mid ? 88 : 102;
  const ay = hy + (dense ? 132 : mid ? 156 : 182);
  const ax = cImg ? W / 2 - (dense ? 50 : 58) : W / 2;
  if (cImg) {
    const w = dense ? 104 : mid ? 120 : 134, h = Math.round(w * 1.5);
    ctx.save(); ctx.translate(W / 2 + (dense ? 96 : 114), ay + 6); ctx.rotate(.18);
    rr(ctx, -w/2 + 5, -h/2 + 8, w, h, 14); ctx.fillStyle = 'rgba(22,28,48,.34)'; ctx.fill();
    rr(ctx, -w/2, -h/2, w, h, 14); ctx.save(); ctx.clip(); ctx.drawImage(cImg, -w/2, -h/2, w, h); ctx.restore();
    rr(ctx, -w/2, -h/2, w, h, 14); ctx.lineWidth = 4; ctx.strokeStyle = p.stroke; ctx.stroke(); ctx.restore();
  }
  avatarCircle(ctx, ax, ay, ar, colOf(winner), winner.name, winAv, 1, p.stroke);

  const ny = ay + ar + (dense ? 46 : mid ? 54 : 62);
  const sy = ny + (dense ? 44 : mid ? 50 : 56);
  txt(ctx, winner.name || 'Juara', W / 2, ny, dense ? 56 : mid ? 64 : 70, p.ink, 'center', 700, cw - 90, 32);
  const sub = scored
    ? `Total ${(state && state.scores && state.scores[winner.id]) || 0}/${goal} poin${state && state.roundPts ? ` (+${state.roundPts} ronde ini)` : ''}`
    : ((info && info.highlight) || `Menang di ${mName}`);
  txt(ctx, sub, W / 2, sy, dense ? 24 : 28, p.mut, 'center', 600, cw - 100, 17);

  const afterB = badgePills(ctx, badges, W / 2, sy + (dense ? 30 : 42), cw - 80, dense, p.stroke);
  if (stats.length) {
    const sh = dense ? 84 : mid ? 94 : 102;
    const sty = Math.min(hy + hh - sh - 22, Math.max(afterB + 8, hy + hh - sh - 26));
    const bw = (cw - 64 - 16 * (stats.length - 1)) / stats.length;
    stats.forEach((st, i) => {
      const bx = px + 32 + i * (bw + 16);
      box(ctx, bx, sty, bw, sh, 20, p.rowBg, p.stroke, 3, 4);
      txt(ctx, st.value, bx + bw / 2, sty + sh * .40, dense ? 30 : 35, p.ink);
      txt(ctx, st.label, bx + bw / 2, sty + sh * .74, dense ? 18 : 20, p.mut, 'center', 600);
    });
  }

  // Klasemen Akhir — dynamically sized so EVERY player fits in 1 frame (never truncated!)
  const podY = hy + hh + (dense ? 26 : 36);
  const footTop = H - 104;
  const maxPodH = footTop - podY;
  const pt = dense ? 64 : 72, pb = 24;
  const useTwoCol = nRows > 10;
  const rowsCount = useTwoCol ? Math.ceil(nRows / 2) : nRows;
  const rg = nRows >= 9 ? 10 : nRows >= 7 ? 12 : 16;
  const idealRh = nRows <= 4 ? 106 : nRows <= 6 ? 94 : nRows <= 8 ? 84 : 78;
  const availForRows = Math.max(120, maxPodH - pt - pb - Math.max(0, rowsCount - 1) * rg);
  const rh = Math.max(54, Math.min(idealRh, Math.floor(availForRows / Math.max(1, rowsCount))));
  const contentH = pt + rowsCount * rh + Math.max(0, rowsCount - 1) * rg + pb;
  const podH = Math.min(maxPodH, contentH);

  box(ctx, px, podY, cw, podH, 36, p.cardBg, p.stroke, 6, 10);
  txt(ctx, 'KLASEMEN AKHIR', px + 34, podY + 34, 22, p.mut, 'left');
  txt(ctx, `${nRows} Pemain`, W - px - 34, podY + 34, 22, p.mut, 'right');

  const rkC = { 1:['#ffd447','#261800'], 2:['#cfd8e3','#161c30'], 3:['#e89d60','#261800'] };
  const colW = useTwoCol ? (cw - 68) / 2 : (cw - 56);
  rows.forEach((pl, i) => {
    const colIdx = useTwoCol ? (i % 2) : 0;
    const rowIdx = useTwoCol ? Math.floor(i / 2) : i;
    const rx = px + 28 + colIdx * (colW + 12);
    const ry = podY + pt + rowIdx * (rh + rg);
    const my = ry + rh / 2;
    const isMe = viewerId && pl.id === viewerId;
    box(ctx, rx, ry, colW, rh, Math.min(22, rh * .32), isMe ? p.meBg : p.rowBg, isMe ? p.stroke : p.frameStroke, isMe ? 3.5 : 2, 0);

    const badgeR = Math.min(24, Math.max(17, Math.floor(rh * .29)));
    const rc = pl.rank ? (rkC[pl.rank] || [p.cardBg, p.ink]) : [p.cardBg, p.mut];
    circ(ctx, rx + 14 + badgeR, my, badgeR, rc[0], p.stroke, 3);
    txt(ctx, pl.rank ? `#${pl.rank}` : '•', rx + 14 + badgeR, my + 1, Math.min(22, Math.max(15, Math.floor(badgeR * .95))), rc[1]);

    const avR = Math.min(24, Math.max(16, Math.floor(rh * .31)));
    const avX = rx + 26 + badgeR * 2 + avR;
    avatarCircle(ctx, avX, my, avR, colOf(pl), pl.name, rowAvs[i], 0, p.stroke);

    const rs = pl.w
      ? 'Penonton'
      : isPoker
        ? (pl.rank === 1
          ? `Juara (+${(state && state.roundPts) || 0} pt)`
          : `${(pl.hand && pl.hand.length) || 0} kartu (-${(state && state.penalties && state.penalties[pl.id] && state.penalties[pl.id].pts) || 0} pt)`)
      : scored
        ? `${(state && state.scores && state.scores[pl.id]) || 0}/${goal} poin`
        : pl.rank === 1 ? 'Juara' : pl.elim ? 'Eliminasi' : pl.l ? 'Kalah' : pl.rank ? `#${pl.rank}` : 'Selesai';
    const rsSz = Math.min(22, Math.max(16, Math.floor(rh * .26)));
    fnt(ctx, rsSz); const rw = ctx.measureText(rs).width;
    const rsCol = pl.rank === 1 ? (p.dark ? '#ffd447' : '#9c6800') : pl.elim ? '#dc2626' : p.mut;
    txt(ctx, rs, rx + colW - 22, my + 1, rsSz, rsCol, 'right');

    const nameX = avX + avR + 14;
    const nameMaxW = Math.max(110, (rx + colW - 34 - rw) - nameX);
    const nmSz = Math.min(29, Math.max(19, Math.floor(rh * .34)));
    txt(ctx, `${pl.name || 'Pemain'}${isMe ? ' (Kamu)' : ''}`, nameX, my + 1, nmSz, p.ink, 'left', 700, nameMaxW, 15);
  });

  // Optional closing motivation banner when vertical space remains (2..6 players)
  const ctaY = podY + podH + 26, ctaH = Math.min(118, footTop - ctaY - 8);
  if (ctaH >= 84) {
    box(ctx, px, ctaY, cw, ctaH, 28, p.ctaBg, p.stroke, 5, 7);
    txt(ctx, 'Berani adu kartu di ronde berikutnya?', W / 2, ctaY + ctaH * .38, 27, '#ffd447');
    txt(ctx, `${mName} · Card+ Online`, W / 2, ctaY + ctaH * .70, 22, 'rgba(255,255,255,.9)', 'center', 600);
  }

  footer(ctx, W, H, p);
  return { canvas, info };
}

export async function renderProfilePoster({
  profile, avatarUrl = '', theme = null,
  titleOfLv = lv => lv >= 12 ? 'Legenda' : lv >= 8 ? 'Master' : lv >= 5 ? 'Jagoan' : lv >= 3 ? 'Pemain' : 'Pemula'
}) {
  const { canvas, ctx, W, H } = await prepCanvas();
  const p = buildPalette(theme);
  const g = profile.games || 0, w = profile.wins || 0, pts = profile.points || 0;
  const wr = g ? Math.round(w * 100 / g) : 0, lv = Math.floor(pts / 100) + 1, xp = pts % 100, ttl = titleOfLv(lv);
  const badges = computeProfileBadges(profile);
  const [bgImg, avImg] = await Promise.all([loadImg(p.bgUrl), loadImg(avatarUrl)]);

  backdrop(ctx, W, H, p, bgImg);
  brandBar(ctx, W, 114, 'Kartu Profil', `Level ${lv}`, p);
  const px = 64, cw = W - 128, hy = 224, hh = 1520;
  box(ctx, px, hy, cw, hh, 44, p.cardBg, p.stroke, 6, 14);
  box(ctx, W / 2 - 180, hy - 26, 360, 54, 27, p.accent, p.stroke, 5, 5);
  txt(ctx, `LV ${lv} · ${ttl.toUpperCase()}`, W / 2, hy + 2, 26, p.accentFg);

  const ar = 128, ay = hy + 235, ny = ay + ar + 74;
  avatarCircle(ctx, W / 2, ay, ar, profile.color || '#2f6fdb', profile.name, avImg, lv >= 8, p.stroke);
  txt(ctx, profile.name || 'Pemain', W / 2, ny, 76, p.ink, 'center', 700, cw - 100, 36);
  txt(ctx, profile.username ? `${profile.username} · ${ttl}` : `Pemain Card+ · ${ttl}`, W / 2, ny + 58, 30, p.mut, 'center', 600);

  const bw = cw - 140, bx = W / 2 - bw / 2, by = ny + 110;
  box(ctx, bx, by, bw, 26, 13, p.rowBg, p.stroke, 3.5, 0);
  if (xp > 0) { rr(ctx, bx + 3, by + 3, Math.max(24, (bw - 6) * xp / 100), 20, 10); ctx.fillStyle = '#22c58b'; ctx.fill(); }
  txt(ctx, `${xp}/100 XP menuju Lv ${lv + 1}`, W / 2, by + 54, 22, p.mut, 'center', 600);

  const afterB = badgePills(ctx, badges, W / 2, by + 104, cw - 90, false, p.stroke);
  const gy = Math.max(afterB + 44, hy + 840), cellW = (cw - 110) / 2, cellH = 180;
  [['Total Main', `${g}`, p.ac[0] || '#2f6fdb'], ['Kemenangan', `${w}`, '#22c58b'], ['Rasio Menang', `${wr}%`, p.ac[1] || '#d9480f'], ['Total Poin', `${pts}`, p.ac[2] || '#7c3aed']].forEach(([l, v, ac], i) => {
    const cx = px + 44 + (i % 2) * (cellW + 22), cy = gy + Math.floor(i / 2) * (cellH + 22);
    box(ctx, cx, cy, cellW, cellH, 28, p.rowBg, p.stroke, 4, 6);
    rr(ctx, cx + cellW / 2 - 36, cy + 18, 72, 10, 5); ctx.fillStyle = ac; ctx.fill();
    txt(ctx, v, cx + cellW / 2, cy + cellH * .5, 58, p.ink);
    txt(ctx, l, cx + cellW / 2, cy + cellH * .8, 25, p.mut, 'center', 600);
  });

  const bio = (profile.bio || '').trim();
  if (bio) {
    const bioY = gy + cellH * 2 + 22 + 56;
    if (bioY < hy + hh - 36) txt(ctx, `"${bio}"`, W / 2, bioY, 27, p.mut, 'center', 600, cw - 110, 18);
  }
  footer(ctx, W, H, p);
  return { canvas, badges };
}

export const canvasToBlob = cv => new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('Gagal membuat PNG')), 'image/png'));
export function downloadPosterBlob(blob, filename = 'cardplus-poster.png') {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
export async function sharePosterBlob(blob, { filename = 'cardplus-poster.png', title = 'Card+ Online', text = '' } = {}) {
  const f = typeof File !== 'undefined' ? new File([blob], filename, { type: 'image/png' }) : null;
  if (f && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare({ files: [f] }))) {
    try { await navigator.share({ files: [f], title, text }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'aborted'; }
  }
  downloadPosterBlob(blob, filename);
  return 'downloaded';
}
export async function copyPosterBlob(blob) {
  if (typeof navigator === 'undefined' || !navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return true; } catch { return false; }
}
