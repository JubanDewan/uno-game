// Card+ Online: Compact Canvas 2D Poster & Profile Card Renderer (lazy-loaded)

const INK = '#161c30';
const FONT = '"Fredoka",system-ui,-apple-system,sans-serif';
const TH = {
  classic:   ['Card+ Klasik','#11694c','#0b4533','#06241b','#ffd447','#241700','#0b3a2b','#fffaf0','#f3ead8','#161c30','#4c566c','rgba(255,212,71,.11)',0],
  express:   ['Card+ Express','#1a56b8','#103476','#091a3f','#ffd447','#241700','#0d2b63','#f7fbff','#e6f0fb','#131d36','#4a5a78','rgba(56,189,248,.13)',0],
  flip:      ['Card+ Flip!','#0e6678','#0d3f54','#081f2e','#ffd447','#241700','#0a3345','#fffbf2','#efe8d8','#152036','#4a576e','rgba(45,212,191,.13)',0],
  flip_dark: ['Card+ Flip! Dark','#3e1463','#210b3a','#0f051d','#ff52b8','#ffffff','#2e0d4d','#1c1130','#291a45','#f8fafc','#b7b2d1','rgba(255,82,184,.14)',1],
  mercy:     ['Card+ No Mercy','#8f1d24','#4c0d16','#1f0509','#ff9e00','#260b00','#3d0a12','#fff8f2','#f7e6da','#1e1318','#654a52','rgba(255,158,0,.13)',0],
  allwild:   ['Card+ All Wild','#342278','#1e134b','#0e0826','#ffd447','#241700','#241759','#fcfaff','#efeafc','#1a1536','#564f78','rgba(255,212,71,.12)',0]
};
const BP = {
  gold:['#ffd447','#261800'], emerald:['#22c58b','#052b1c'], flame:['#d9480f','#ffffff'],
  violet:['#7c3aed','#ffffff'], crimson:['#dc2626','#ffffff'], sky:['#38bdf8','#072438'],
  pink:['#db2777','#ffffff'], teal:['#14b8a6','#042622']
};
const MO = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fnt = (c, s, w = 700) => { c.font = `${w} ${s}px ${FONT}`; };
const dateId = () => { const d = new Date(); return `${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`; };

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
  const t = setTimeout(() => done(null), 2400), im = new Image();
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
function txt(c, s, x, y, sz, col, al = 'center', w = 700, maxW = 0, minSz = 18) {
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

function backdrop(c, W, H, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, t[1]); g.addColorStop(.55, t[2]); g.addColorStop(1, t[3]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H * .31); c.fillStyle = t[11];
  for (let i = 0, mr = Math.hypot(W, H); i < 16; i++) {
    const a = i * Math.PI / 8; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, mr, a, a + .17); c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.05)';
  for (let y = 40; y < H; y += 64) for (let x = 40; x < W; x += 64) { c.beginPath(); c.arc(x + ((y / 64) & 1) * 32, y, 3, 0, Math.PI * 2); c.fill(); }
  rr(c, 28, 28, W - 56, H - 56, 44); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.18)'; c.stroke();
  ['#e5383b','#ffd447','#27a05b','#2f6fdb'].forEach((k, i) => circ(c, 70 + i * 24, H - 56, 7, k));
}

function brandBar(c, W, y, label, tag, t) {
  let lx = 64; fnt(c, 54); c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
  for (const [ch, col] of [['C','#ff6b6b'],['a','#ffd447'],['r','#34d399'],['d','#60a5fa']]) {
    c.lineWidth = 9; c.strokeStyle = INK; c.strokeText(ch, lx, y); c.fillStyle = col; c.fillText(ch, lx, y); lx += c.measureText(ch).width + 1;
  }
  box(c, lx + 6, y - 24, 44, 44, 14, '#ffd447', INK, 5, 0);
  txt(c, '+', lx + 28, y - 1, 38, INK);
  fnt(c, 24); const pt = tag ? `${label} · ${tag}` : label, pw = Math.min(W - lx - 140, c.measureText(pt).width + 46), px = W - 64 - pw;
  box(c, px, y - 26, pw, 52, 26, t[6], INK, 4, 5);
  txt(c, pt, px + pw / 2, y + 1, 24, '#ffffff', 'center', 700, pw - 34, 17);
}

function avatarCircle(c, cx, cy, r, col, name, im, crown) {
  circ(c, cx, cy + 8, r + 4, INK); circ(c, cx, cy, r, col || '#2f6fdb');
  c.save(); c.beginPath(); c.arc(cx, cy, r - 3, 0, Math.PI * 2); c.clip();
  if (im) c.drawImage(im, cx - r, cy - r, r * 2, r * 2);
  else txt(c, ((name || '?')[0] || '?').toUpperCase(), cx, cy + 4, Math.round(r * .95), '#ffffff');
  c.restore();
  circ(c, cx, cy, r + 2, 0, INK, 7);
  if (crown) { circ(c, cx, cy - r - 6, 34, '#ffd447', INK, 5); drawIcon(c, 'crown', cx, cy - r - 5, 36, '#261800'); }
}

function badgePills(c, list, cx, y0, maxW) {
  if (!list || !list.length) return y0;
  fnt(c, 25);
  const items = list.map(b => ({ ...b, p: BP[b.tone] || BP.gold, w: Math.min(maxW, Math.ceil(c.measureText(b.label).width + 82)) }));
  const rows = []; let row = [], rw = 0;
  for (const it of items) {
    const nw = row.length ? rw + 14 + it.w : it.w;
    if (row.length && nw > maxW) { rows.push([row, rw]); row = [it]; rw = it.w; } else { row.push(it); rw = nw; }
  }
  if (row.length) rows.push([row, rw]);
  let y = y0;
  for (const [its, w] of rows) {
    let x = cx - w / 2;
    for (const it of its) {
      box(c, x, y, it.w, 54, 27, it.p[0], INK, 4, 5);
      drawIcon(c, it.icon, x + 28, y + 27, 24, it.p[1]);
      txt(c, it.label, x + 48, y + 28, 25, it.p[1], 'left', 700, it.w - 64, 17);
      x += it.w + 14;
    }
    y += 70;
  }
  return y;
}

async function prepCanvas(format) {
  const story = format === 'story', W = 1080, H = story ? 1920 : 1350, sc = 900 / 1080;
  const canvas = document.createElement('canvas');
  canvas.width = 900; canvas.height = story ? 1600 : 1125;
  const ctx = canvas.getContext('2d');
  if (ctx.scale) ctx.scale(sc, sc);
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 350))]);
  }
  return { canvas, ctx, W, H, story };
}

function footer(c, W, H, host) {
  txt(c, host || 'Main bareng di Card+ Online', W / 2, H - 56, 24, 'rgba(255,255,255,.88)', 'center', 600);
  txt(c, dateId(), W - 64, H - 56, 22, 'rgba(255,255,255,.68)', 'right', 600);
}

export async function renderVictoryPoster({
  state, viewerId = '', modeLabel = '', format = 'feed', info = null,
  avatarUrlOf = () => '', cardUrlOf = () => '', colOf = () => '#2f6fdb', hostLabel = 'Main bareng di Card+ Online'
}) {
  const { canvas, ctx, W, H, story } = await prepCanvas(format);
  const m = (state && state.mode) || 'classic';
  const t = TH[m === 'flip' && (state.side || 'L') === 'D' ? 'flip_dark' : m] || TH.classic;
  const ranked = (info && info.ranked) || (state.players || []).filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  const winner = (info && info.winner) || ranked[0] || { id: '', name: 'Juara', rank: 1 };
  const badges = (info && info.badges) || [{ label: 'Juara #1', tone: 'gold', icon: 'crown' }];
  const stats = (info && info.stats) || [];
  const finCard = (info && info.finCard) || (state.discard && state.discard[state.discard.length - 1]) || '';
  const scored = m === 'express' || m === 'flip', goal = m === 'express' ? 250 : 500;
  const champ = scored && state.scores && Object.values(state.scores).some(v => v >= goal);
  const [avImg, cImg] = await Promise.all([loadImg(avatarUrlOf(winner)), loadImg(finCard ? cardUrlOf(finCard, state.side || 'L', m) : '')]);

  backdrop(ctx, W, H, t);
  brandBar(ctx, W, story ? 120 : 88, modeLabel || t[0], scored ? `Ronde ${state.round || 1}` : `${ranked.length || state.players.length} Pemain`, t);

  const px = 64, cw = W - 128, hy = story ? 210 : 156, hh = story ? 760 : 566;
  box(ctx, px, hy, cw, hh, 40, t[7], INK, 6, 12);
  const kick = (info && info.viewerWon)
    ? (champ ? 'JUARA TURNAMEN!' : scored ? `MENANG RONDE ${state.round || 1}!` : 'JUARA 1 PERTANDINGAN!')
    : (champ ? 'JUARA TURNAMEN' : scored ? `HASIL RONDE ${state.round || 1}` : 'PEMENANG PERTANDINGAN');
  box(ctx, W / 2 - 235, hy - 26, 470, 54, 27, t[4], INK, 5, 5);
  txt(ctx, kick, W / 2, hy + 2, 26, t[5]);

  const ar = story ? 104 : 84, ay = hy + (story ? 190 : 152), ax = cImg ? W / 2 - 58 : W / 2;
  if (cImg) {
    const w = story ? 136 : 114, h = Math.round(w * 1.5);
    ctx.save(); ctx.translate(W / 2 + (story ? 116 : 98), ay + 6); ctx.rotate(.18);
    rr(ctx, -w/2 + 5, -h/2 + 8, w, h, 16); ctx.fillStyle = 'rgba(22,28,48,.34)'; ctx.fill();
    rr(ctx, -w/2, -h/2, w, h, 16); ctx.save(); ctx.clip(); ctx.drawImage(cImg, -w/2, -h/2, w, h); ctx.restore();
    rr(ctx, -w/2, -h/2, w, h, 16); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  }
  avatarCircle(ctx, ax, ay, ar, colOf(winner), winner.name, avImg, 1);

  const ny = ay + ar + (story ? 64 : 50), sy = ny + (story ? 58 : 48);
  txt(ctx, winner.name || 'Juara', W / 2, ny, story ? 72 : 62, t[9], 'center', 700, cw - 90, 34);
  const sub = scored ? `Total ${(state.scores && state.scores[winner.id]) || 0}/${goal} poin${state.roundPts ? ` (+${state.roundPts} ronde ini)` : ''}`
    : ((info && info.highlight) || `Menang di ${modeLabel || t[0]}`);
  txt(ctx, sub, W / 2, sy, story ? 29 : 25, t[10], 'center', 600, cw - 100, 18);

  const afterB = badgePills(ctx, badges, W / 2, sy + (story ? 48 : 34), cw - 84);
  if (stats.length) {
    const sh = story ? 104 : 88, sty = Math.min(hy + hh - sh - 26, Math.max(afterB + 12, hy + hh - sh - 30));
    const bw = (cw - 64 - 18 * (stats.length - 1)) / stats.length;
    stats.forEach((st, i) => {
      const bx = px + 32 + i * (bw + 18);
      box(ctx, bx, sty, bw, sh, 22, t[8], INK, 3, 4);
      txt(ctx, st.value, bx + bw / 2, sty + sh * .4, story ? 36 : 32, t[9]);
      txt(ctx, st.label, bx + bw / 2, sty + sh * .74, story ? 21 : 19, t[10], 'center', 600);
    });
  }

  const podY = hy + hh + (story ? 44 : 30), maxR = story ? 6 : 4, rows = ranked.slice(0, maxR);
  const rh = story ? 94 : 82, rg = story ? 16 : 12, pt = story ? 74 : 62;
  const podH = Math.min(H - podY - 108, pt + rows.length * rh + Math.max(0, rows.length - 1) * rg + 28);
  box(ctx, px, podY, cw, podH, 36, t[7], INK, 6, 10);
  txt(ctx, 'KLASEMEN AKHIR', px + 34, podY + 34, 23, t[10], 'left');
  if (ranked.length > maxR) txt(ctx, `+${ranked.length - maxR} lainnya`, W - px - 34, podY + 34, 23, t[10], 'right');

  const rkC = { 1:['#ffd447','#261800'], 2:['#cfd8e3',INK], 3:['#e89d60','#261800'] };
  rows.forEach((p, i) => {
    const ry = podY + pt + i * (rh + rg), my = ry + rh / 2, me = viewerId && p.id === viewerId;
    box(ctx, px + 28, ry, cw - 56, rh, 22, me ? (t[12] ? '#352259' : '#fff2cc') : t[8], me ? INK : 'rgba(22,28,48,.22)', me ? 4 : 2.5, 0);
    const rc = rkC[p.rank] || [t[7], t[9]];
    circ(ctx, px + 70, my, 25, rc[0], INK, 3.5); txt(ctx, `#${p.rank}`, px + 70, my + 1, 24, rc[1]);
    circ(ctx, px + 116, my, 10, colOf(p), INK, 2.5);
    const rs = scored ? `${(state.scores && state.scores[p.id]) || 0}/${goal} poin` : p.rank === 1 ? 'Juara' : p.elim ? 'Eliminasi' : p.l ? 'Kalah' : `Peringkat #${p.rank}`;
    fnt(ctx, 23); const rw = ctx.measureText(rs).width;
    txt(ctx, rs, W - px - 52, my + 1, 23, p.rank === 1 ? (t[12] ? '#ffd447' : '#9c6800') : p.elim ? '#dc2626' : t[10], 'right');
    txt(ctx, `${p.name || 'Pemain'}${me ? ' (Kamu)' : ''}`, px + 140, my + 1, story ? 30 : 28, t[9], 'left', 700, Math.max(180, cw - 250 - rw), 19);
  });

  if (story) {
    const cy = podY + podH + 34, ch = Math.min(130, H - cy - 104);
    if (ch >= 88) {
      box(ctx, px, cy, cw, ch, 30, t[6], INK, 5, 8);
      txt(ctx, 'Berani adu kartu di ronde berikutnya?', W / 2, cy + ch * .37, 28, t[4]);
      txt(ctx, `${modeLabel || t[0]} · Card+ Online`, W / 2, cy + ch * .69, 23, 'rgba(255,255,255,.88)', 'center', 600);
    }
  }
  footer(ctx, W, H, hostLabel);
  return { canvas, info };
}

export async function renderProfilePoster({
  profile, format = 'feed', avatarUrl = '',
  titleOfLv = lv => lv >= 12 ? 'Legenda' : lv >= 8 ? 'Master' : lv >= 5 ? 'Jagoan' : lv >= 3 ? 'Pemain' : 'Pemula',
  hostLabel = 'Main bareng di Card+ Online'
}) {
  const { canvas, ctx, W, H, story } = await prepCanvas(format);
  const t = TH.allwild, g = profile.games || 0, w = profile.wins || 0, pts = profile.points || 0;
  const wr = g ? Math.round(w * 100 / g) : 0, lv = Math.floor(pts / 100) + 1, xp = pts % 100, ttl = titleOfLv(lv);
  const badges = computeProfileBadges(profile), avImg = await loadImg(avatarUrl);

  backdrop(ctx, W, H, t);
  brandBar(ctx, W, story ? 120 : 88, 'Kartu Profil', `Level ${lv}`, t);
  const px = 64, cw = W - 128, hy = story ? 230 : 170, hh = story ? 1480 : 1040;
  box(ctx, px, hy, cw, hh, 44, t[7], INK, 6, 14);
  box(ctx, W / 2 - 180, hy - 26, 360, 54, 27, '#ffd447', INK, 5, 5);
  txt(ctx, `LV ${lv} · ${ttl.toUpperCase()}`, W / 2, hy + 2, 26, '#261800');

  const ar = story ? 128 : 104, ay = hy + (story ? 235 : 184), ny = ay + ar + (story ? 74 : 58);
  avatarCircle(ctx, W / 2, ay, ar, profile.color || '#2f6fdb', profile.name, avImg, lv >= 8);
  txt(ctx, profile.name || 'Pemain', W / 2, ny, story ? 76 : 66, t[9], 'center', 700, cw - 100, 36);
  txt(ctx, profile.username ? `${profile.username} · ${ttl}` : `Pemain Card+ · ${ttl}`, W / 2, ny + (story ? 58 : 48), story ? 30 : 26, t[10], 'center', 600);

  const bw = cw - 140, bx = W / 2 - bw / 2, by = ny + (story ? 110 : 92);
  box(ctx, bx, by, bw, 26, 13, t[8], INK, 3.5, 0);
  if (xp > 0) { rr(ctx, bx + 3, by + 3, Math.max(24, (bw - 6) * xp / 100), 20, 10); ctx.fillStyle = '#22c58b'; ctx.fill(); }
  txt(ctx, `${xp}/100 XP menuju Lv ${lv + 1}`, W / 2, by + 54, 22, t[10], 'center', 600);

  const afterB = badgePills(ctx, badges, W / 2, by + (story ? 104 : 88), cw - 90);
  const gy = Math.max(afterB + (story ? 44 : 20), hy + (story ? 840 : 620)), cellW = (cw - 110) / 2, cellH = story ? 180 : 142;
  [['Total Main', `${g}`, '#2f6fdb'], ['Kemenangan', `${w}`, '#22c58b'], ['Rasio Menang', `${wr}%`, '#d9480f'], ['Total Poin', `${pts}`, '#7c3aed']].forEach(([l, v, ac], i) => {
    const cx = px + 44 + (i % 2) * (cellW + 22), cy = gy + Math.floor(i / 2) * (cellH + 22);
    box(ctx, cx, cy, cellW, cellH, 28, t[8], INK, 4, 6);
    rr(ctx, cx + cellW / 2 - 36, cy + 18, 72, 10, 5); ctx.fillStyle = ac; ctx.fill();
    txt(ctx, v, cx + cellW / 2, cy + cellH * .5, story ? 58 : 48, t[9]);
    txt(ctx, l, cx + cellW / 2, cy + cellH * .8, story ? 25 : 22, t[10], 'center', 600);
  });

  const bio = (profile.bio || '').trim();
  if (bio) {
    const bioY = gy + cellH * 2 + 22 + (story ? 56 : 36);
    if (bioY < hy + hh - 36) txt(ctx, `"${bio}"`, W / 2, bioY, story ? 27 : 23, t[10], 'center', 600, cw - 110, 18);
  }
  footer(ctx, W, H, hostLabel);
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
