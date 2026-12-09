// Card+ Online: Victory Poster & Player Profile Card Generator (Canvas 2D)
// Renders crisp 1080x1350 (4:5 WhatsApp/Feed) and 1080x1920 (9:16 IG Story) PNG posters.

const MODE_THEMES = {
  classic: {
    name: 'Card+ Klasik',
    bgTop: '#11694c',
    bgMid: '#0b4533',
    bgBot: '#06241b',
    accent: '#ffd447',
    accent2: '#34d399',
    accentInk: '#241700',
    pillBg: '#0b3a2b',
    cardBg: '#fffaf0',
    cardSub: '#f3ead8',
    cardInk: '#161c30',
    cardMut: '#4c566c',
    ray: 'rgba(255, 212, 71, 0.11)',
    darkCard: false
  },
  express: {
    name: 'Card+ Express',
    bgTop: '#1a56b8',
    bgMid: '#103476',
    bgBot: '#091a3f',
    accent: '#ffd447',
    accent2: '#38bdf8',
    accentInk: '#241700',
    pillBg: '#0d2b63',
    cardBg: '#f7fbff',
    cardSub: '#e6f0fb',
    cardInk: '#131d36',
    cardMut: '#4a5a78',
    ray: 'rgba(56, 189, 248, 0.13)',
    darkCard: false
  },
  flip: {
    name: 'Card+ Flip!',
    bgTop: '#0e6678',
    bgMid: '#0d3f54',
    bgBot: '#081f2e',
    accent: '#ffd447',
    accent2: '#2dd4bf',
    accentInk: '#241700',
    pillBg: '#0a3345',
    cardBg: '#fffbf2',
    cardSub: '#efe8d8',
    cardInk: '#152036',
    cardMut: '#4a576e',
    ray: 'rgba(45, 212, 191, 0.13)',
    darkCard: false
  },
  flip_dark: {
    name: 'Card+ Flip! Dark',
    bgTop: '#3e1463',
    bgMid: '#210b3a',
    bgBot: '#0f051d',
    accent: '#ff52b8',
    accent2: '#22d3ee',
    accentInk: '#ffffff',
    pillBg: '#2e0d4d',
    cardBg: '#1c1130',
    cardSub: '#291a45',
    cardInk: '#f8fafc',
    cardMut: '#b7b2d1',
    ray: 'rgba(255, 82, 184, 0.14)',
    darkCard: true
  },
  mercy: {
    name: 'Card+ No Mercy',
    bgTop: '#8f1d24',
    bgMid: '#4c0d16',
    bgBot: '#1f0509',
    accent: '#ff9e00',
    accent2: '#ff4d4f',
    accentInk: '#260b00',
    pillBg: '#3d0a12',
    cardBg: '#fff8f2',
    cardSub: '#f7e6da',
    cardInk: '#1e1318',
    cardMut: '#654a52',
    ray: 'rgba(255, 158, 0, 0.13)',
    darkCard: false
  },
  allwild: {
    name: 'Card+ All Wild',
    bgTop: '#342278',
    bgMid: '#1e134b',
    bgBot: '#0e0826',
    accent: '#ffd447',
    accent2: '#a855f7',
    accentInk: '#241700',
    pillBg: '#241759',
    cardBg: '#fcfaff',
    cardSub: '#efeafc',
    cardInk: '#1a1536',
    cardMut: '#564f78',
    ray: 'rgba(255, 212, 71, 0.12)',
    darkCard: false
  }
};

const BADGE_PALETTE = {
  gold:    { bg: '#ffd447', fg: '#261800', bd: '#161c30' },
  emerald: { bg: '#22c58b', fg: '#052b1c', bd: '#161c30' },
  flame:   { bg: '#d9480f', fg: '#ffffff', bd: '#161c30' },
  violet:  { bg: '#7c3aed', fg: '#ffffff', bd: '#161c30' },
  crimson: { bg: '#dc2626', fg: '#ffffff', bd: '#161c30' },
  sky:     { bg: '#38bdf8', fg: '#072438', bd: '#161c30' },
  pink:    { bg: '#db2777', fg: '#ffffff', bd: '#161c30' },
  teal:    { bg: '#14b8a6', fg: '#042622', bd: '#161c30' }
};

function fmtDur(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m > 0 ? `${m}m ${s}d` : `${s} dtk`;
}

function fmtDateId(ts = Date.now()) {
  const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const d = new Date(ts);
  return `${d.getDate()} ${mo[d.getMonth()]} ${d.getFullYear()}`;
}

function themeForState(s) {
  const m = (s && s.mode) || 'classic';
  if (m === 'flip' && (s.side || 'L') === 'D') return MODE_THEMES.flip_dark;
  return MODE_THEMES[m] || MODE_THEMES.classic;
}

function finCardLabel(fc) {
  if (!fc) return '';
  if (fc[0] === 'W') {
    return {
      WW: 'Wild', WF: 'Wild +4', WT: 'Wild +2', WC: 'Wild +Color',
      WR: 'Wild Balik +4', W6: 'Wild +6', W0: 'Wild +10', WQ: 'Roulette',
      WS: 'Wild Skip', W2: 'Skip Two', WV: 'Wild Reverse', WG: 'Target +2', WX: 'Swap'
    }[fc] || 'Wild';
  }
  const v = fc.slice(1);
  return { D: '+2', A: '+1', E: '+5', F: '+4', S: 'Skip', K: 'Skip Semua', R: 'Reverse', X: 'Flip', M: 'Discard All' }[v] || '';
}

export function computeMatchBadges(s, viewerId = '') {
  if (!s || !Array.isArray(s.players)) return { badges: [], highlight: '', stats: [] };
  const ranked = s.players.filter(q => !q.w && q.rank).sort((a, b) => a.rank - b.rank);
  const winner = ranked[0] || s.players[0];
  const ms = (s.ms && typeof s.ms === 'object') ? s.ms : null;
  const wStat = (ms && ms.p && winner && ms.p[winner.id]) || null;
  const mode = s.mode || 'classic';
  const isMercy = mode === 'mercy';
  const isFlip = mode === 'flip';
  const isExpress = mode === 'express';
  const isAllWild = mode === 'allwild';
  const isHR = s.rules === 'house' && !isAllWild;
  const initCards = isExpress ? 5 : 7;
  const activeCount = s.players.filter(q => !q.w).length || s.players.length;
  const badges = [];
  let highlight = '';

  if (wStat) {
    // 1. Comeback! (peaked high then still took #1)
    const comebackThresh = isMercy ? 14 : 10;
    if ((wStat.mx || 0) >= comebackThresh) {
      const brutal = isMercy && wStat.mx >= 20;
      badges.push({
        id: 'comeback',
        label: brutal ? 'Comeback Brutal!' : 'Comeback!',
        tone: 'flame',
        icon: 'flame'
      });
      highlight = `Sempat pegang ${wStat.mx} kartu, tetap menang #1!`;
    }

    // 2. Menang Tanpa Ambil Kartu (0 voluntary draws and 0 penalty cards)
    if ((wStat.dr || 0) === 0 && (wStat.pen || 0) === 0 && (wStat.pl || 0) >= 3) {
      badges.push({
        id: 'nodraw',
        label: 'Menang Tanpa Ambil Kartu',
        tone: 'emerald',
        icon: 'shield'
      });
      if (!highlight) highlight = 'Sapu bersih tanpa pernah mengambil 1 kartu pun!';
    } else if ((wStat.dr || 0) === 0 && (wStat.pl || 0) >= 3) {
      badges.push({
        id: 'nodeck',
        label: 'Anti Tarik Dek',
        tone: 'teal',
        icon: 'shield'
      });
      if (!highlight) highlight = 'Tidak pernah menarik kartu dari dek sekali pun.';
    }

    // 3. Raja Tumpuk (House Rules multi-card stack)
    if (isHR && ((wStat.stk || 0) >= 3 || (wStat.ms || 0) >= 2)) {
      badges.push({
        id: 'stack',
        label: wStat.stk >= 3 ? `Raja Tumpuk ${wStat.stk}x` : 'Raja Tumpuk',
        tone: 'violet',
        icon: 'layers'
      });
      if (!highlight) highlight = `Menumpuk hingga ${wStat.stk} kartu sekaligus di House Rules!`;
    }

    // 4. Survivor No Mercy (opponents eliminated)
    if (isMercy && s.players.some(q => q.elim)) {
      const elimCount = s.players.filter(q => q.elim).length;
      badges.push({
        id: 'mercy',
        label: 'Survivor No Mercy',
        tone: 'crimson',
        icon: 'bolt'
      });
      if (!highlight) highlight = `Bertahan saat ${elimCount} lawan tereliminasi 25+ kartu.`;
    }

    // 5. Juara Kilat
    if ((ms.turns || 0) > 0 && (ms.turns || 0) <= Math.max(8, activeCount * 4) && (wStat.pl || 0) <= initCards + 1) {
      badges.push({
        id: 'blitz',
        label: 'Juara Kilat',
        tone: 'sky',
        icon: 'bolt'
      });
      if (!highlight) highlight = `Menang cepat hanya dalam ${ms.turns} giliran!`;
    }

    // 6. Penutup Aksi / Wild
    const finAct = finCardLabel(wStat.fin || '');
    if (finAct && badges.length < 3) {
      badges.push({
        id: 'finisher',
        label: `Tutup ${finAct}`,
        tone: 'gold',
        icon: 'star'
      });
      if (!highlight) highlight = `Mengunci kemenangan dengan kartu ${finAct}.`;
    }

    // 7. Penguasa Dark Side (Flip!)
    if (isFlip && ((s.side || 'L') === 'D' || (ms.flips || 0) >= 2) && badges.length < 3) {
      badges.push({
        id: 'darkside',
        label: 'Penguasa Dark Side',
        tone: 'pink',
        icon: 'moon'
      });
    }

    // 8. Murni Tanpa Wild
    if (!isAllWild && (wStat.wld || 0) === 0 && (wStat.pl || 0) >= 4 && badges.length < 3) {
      badges.push({
        id: 'nowild',
        label: 'Murni Tanpa Wild',
        tone: 'teal',
        icon: 'star'
      });
    }
  }

  // Fallback prestigious badge so poster always shines
  if (!badges.length) {
    const scored = isExpress || isFlip;
    const goal = isExpress ? 250 : 500;
    const champ = scored && s.scores && Object.values(s.scores).some(v => v >= goal);
    badges.push({
      id: 'champ',
      label: champ ? (isExpress ? 'Juara Express!' : 'Juara Flip!') : isHR ? 'Juara House Rules' : 'Juara #1',
      tone: 'gold',
      icon: 'crown'
    });
  }

  // Build 3 compact match summary stats
  const stats = [];
  const durStr = ms && ms.at ? fmtDur((ms.end || Date.now()) - ms.at) : '';
  if (durStr) stats.push({ label: 'Durasi', value: durStr });
  if (ms && ms.turns > 0) stats.push({ label: 'Giliran', value: `${ms.turns}` });
  if (wStat && wStat.stk >= 2) stats.push({ label: 'Tumpuk Maks', value: `${wStat.stk}x` });
  else if (wStat && wStat.mx > 0) stats.push({ label: 'Puncak Kartu', value: `${wStat.mx}` });
  else stats.push({ label: 'Pemain', value: `${activeCount}` });
  while (stats.length < 3) {
    if (!stats.some(x => x.label === 'Pemain')) stats.push({ label: 'Pemain', value: `${activeCount}` });
    else if (!stats.some(x => x.label === 'Ronde')) stats.push({ label: 'Ronde', value: `#${s.round || 1}` });
    else break;
  }

  return {
    badges: badges.slice(0, 3),
    highlight,
    stats: stats.slice(0, 3),
    winner,
    ranked,
    viewerWon: !!(winner && viewerId && winner.id === viewerId),
    finCard: (wStat && wStat.finRaw) || (s.discard && s.discard[s.discard.length - 1]) || ''
  };
}

export function computeProfileBadges(me) {
  if (!me) return [];
  const g = me.games || 0, w = me.wins || 0, pts = me.points || 0;
  const wr = g ? Math.round(w * 100 / g) : 0;
  const lv = Math.floor(pts / 100) + 1;
  const out = [];
  if (lv >= 12) out.push({ label: 'Legenda Card+', tone: 'gold', icon: 'crown' });
  else if (lv >= 8) out.push({ label: 'Master Kartu', tone: 'violet', icon: 'crown' });
  else if (lv >= 5) out.push({ label: 'Jagoan Meja', tone: 'sky', icon: 'star' });
  if (g >= 5 && wr >= 60) out.push({ label: `Win Rate ${wr}%`, tone: 'emerald', icon: 'flame' });
  else if (w >= 10) out.push({ label: `${w}x Juara`, tone: 'flame', icon: 'crown' });
  if (g >= 25) out.push({ label: 'Veteran Mabar', tone: 'teal', icon: 'shield' });
  if (!out.length) out.push({ label: 'Pemain Card+ Online', tone: 'gold', icon: 'star' });
  return out.slice(0, 3);
}

// ===== Canvas 2D Drawing Primitives =====

function loadImg(url, timeoutMs = 2600) {
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (!done) { done = true; clearTimeout(t); resolve(v); } };
    const t = setTimeout(() => finish(null), timeoutMs);
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => finish(im);
    im.onerror = () => finish(null);
    im.src = url;
  });
}

function rrect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawOutlinedCard(ctx, x, y, w, h, r, fill, stroke = '#161c30', strokeW = 6, shadowY = 12) {
  ctx.save();
  if (shadowY > 0) {
    rrect(ctx, x, y + shadowY, w, h, r);
    ctx.fillStyle = stroke;
    ctx.fill();
  }
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeW > 0) {
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBadgeIcon(ctx, icon, cx, cy, sz, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, sz * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = sz * 0.5;
  if (icon === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.65);
    ctx.lineTo(-r * 0.95, -r * 0.45);
    ctx.lineTo(-r * 0.35, r * 0.08);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.35, r * 0.08);
    ctx.lineTo(r * 0.95, -r * 0.45);
    ctx.lineTo(r * 0.9, r * 0.65);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.bezierCurveTo(r * 0.85, -r * 0.2, r * 0.9, r * 0.85, 0, r * 0.92);
    ctx.bezierCurveTo(-r * 0.9, r * 0.85, -r * 0.85, -r * 0.15, -r * 0.25, -r * 0.55);
    ctx.bezierCurveTo(-r * 0.2, -r * 0.2, 0, -r * 0.35, 0, -r * 0.95);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(r * 0.15, -r * 0.95);
    ctx.lineTo(-r * 0.7, r * 0.1);
    ctx.lineTo(-r * 0.05, r * 0.1);
    ctx.lineTo(-r * 0.2, r * 0.95);
    ctx.lineTo(r * 0.7, -r * 0.1);
    ctx.lineTo(r * 0.05, -r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.82, -r * 0.52);
    ctx.lineTo(r * 0.72, r * 0.2);
    ctx.quadraticCurveTo(0, r * 0.95, 0, r * 0.95);
    ctx.quadraticCurveTo(0, r * 0.95, -r * 0.72, r * 0.2);
    ctx.lineTo(-r * 0.82, -r * 0.52);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'layers') {
    const drawDia = oy => {
      ctx.beginPath();
      ctx.moveTo(0, oy - r * 0.42);
      ctx.lineTo(r * 0.88, oy);
      ctx.lineTo(0, oy + r * 0.42);
      ctx.lineTo(-r * 0.88, oy);
      ctx.closePath();
    };
    drawDia(-r * 0.36); ctx.fill();
    drawDia(r * 0.12); ctx.stroke();
    drawDia(r * 0.52); ctx.stroke();
  } else if (icon === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0.35, Math.PI * 1.65);
    ctx.quadraticCurveTo(-r * 0.1, 0, r * 0.77, r * 0.28);
    ctx.closePath();
    ctx.fill();
  } else {
    // 5-point star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 === 0 ? r * 0.92 : r * 0.42;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function fitText(ctx, text, maxW, startPx, weight = 700, minPx = 22) {
  let px = startPx;
  while (px > minPx) {
    ctx.font = `${weight} ${px}px "Fredoka", system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(text).width <= maxW) break;
    px -= 2;
  }
  let out = String(text || '');
  while (out.length > 1 && ctx.measureText(out).width > maxW) {
    out = out.slice(0, -2) + '…';
  }
  return { px, text: out };
}

function drawBackdrop(ctx, W, H, th) {
  // Base vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.bgTop);
  grad.addColorStop(0.55, th.bgMid);
  grad.addColorStop(1, th.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric sunburst rays centered behind hero
  const rcx = W / 2, rcy = H * 0.31, maxR = Math.hypot(W, H);
  ctx.save();
  ctx.translate(rcx, rcy);
  ctx.fillStyle = th.ray;
  const rays = 16;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = a0 + (Math.PI / rays) * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle tactile dot pattern
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 36; y < H; y += 56) {
    for (let x = 36; x < W; x += 56) {
      ctx.beginPath();
      ctx.arc(x + ((y / 56) % 2) * 28, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Outer vignette border frame
  ctx.save();
  rrect(ctx, 28, 28, W - 56, H - 56, 44);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();

  // 4 signature UNO color dots in top corners
  const unoCols = ['#e5383b', '#ffd447', '#27a05b', '#2f6fdb'];
  unoCols.forEach((c, idx) => {
    ctx.beginPath();
    ctx.arc(70 + idx * 24, H - 56, 7, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  ctx.restore();
}

function drawBrandBar(ctx, W, y, modeLabel, rightTag, th) {
  ctx.save();
  // Card+ logo wordmark on left
  const letters = [['C', '#ff6b6b'], ['a', '#ffd447'], ['r', '#34d399'], ['d', '#60a5fa']];
  let lx = 64;
  ctx.font = '700 54px "Fredoka", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const [ch, col] of letters) {
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#161c30';
    ctx.strokeText(ch, lx, y);
    ctx.fillStyle = col;
    ctx.fillText(ch, lx, y);
    lx += ctx.measureText(ch).width + 1;
  }
  // Golden + pill
  rrect(ctx, lx + 6, y - 24, 44, 44, 14);
  ctx.fillStyle = '#ffd447';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#161c30';
  ctx.stroke();
  ctx.font = '700 38px "Fredoka", system-ui, sans-serif';
  ctx.fillStyle = '#161c30';
  ctx.textAlign = 'center';
  ctx.fillText('+', lx + 28, y - 1);

  // Mode pill on right
  ctx.textAlign = 'left';
  ctx.font = '700 24px "Fredoka", system-ui, sans-serif';
  const pillText = rightTag ? `${modeLabel} · ${rightTag}` : modeLabel;
  const tw = ctx.measureText(pillText).width;
  const pw = Math.min(W - lx - 140, tw + 46);
  const px = W - 64 - pw;
  drawOutlinedCard(ctx, px, y - 26, pw, 52, 26, th.pillBg, '#161c30', 4, 5);
  const fitted = fitText(ctx, pillText, pw - 34, 24, 700, 17);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(fitted.text, px + pw / 2, y + 1);
  ctx.restore();
}

function drawAvatarCircle(ctx, cx, cy, r, color, name, img, showCrown = false) {
  ctx.save();
  // Hard dark shadow circle
  ctx.beginPath();
  ctx.arc(cx, cy + 8, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#161c30';
  ctx.fill();

  // Avatar background circle
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color || '#2f6fdb';
  ctx.fill();

  // Clipped avatar image or bold initial
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(r * 0.95)}px "Fredoka", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(((name || '?')[0] || '?').toUpperCase(), cx, cy + 4);
  }
  ctx.restore();

  // Crisp ink ring + golden halo
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#161c30';
  ctx.stroke();

  if (showCrown) {
    // Floating crown badge above avatar
    const cr = 34;
    ctx.beginPath();
    ctx.arc(cx, cy - r - 6, cr, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd447';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#161c30';
    ctx.stroke();
    drawBadgeIcon(ctx, 'crown', cx, cy - r - 5, 36, '#261800');
  }
  ctx.restore();
}

function drawBadgePills(ctx, badges, centerX, startY, maxW) {
  if (!badges.length) return startY;
  ctx.save();
  const h = 54, gap = 14, padX = 24, iconW = 28;
  ctx.font = '700 25px "Fredoka", system-ui, sans-serif';
  const items = badges.map(b => {
    const pal = BADGE_PALETTE[b.tone] || BADGE_PALETTE.gold;
    const tw = ctx.measureText(b.label).width;
    return { ...b, pal, w: Math.min(maxW, Math.ceil(tw + padX * 2 + iconW + 8)) };
  });

  // Wrap into centered rows if needed
  const rows = [];
  let row = [], rowW = 0;
  for (const it of items) {
    const nextW = row.length ? rowW + gap + it.w : it.w;
    if (row.length && nextW > maxW) {
      rows.push({ items: row, w: rowW });
      row = [it];
      rowW = it.w;
    } else {
      row.push(it);
      rowW = nextW;
    }
  }
  if (row.length) rows.push({ items: row, w: rowW });

  let y = startY;
  for (const r of rows) {
    let x = centerX - r.w / 2;
    for (const it of r.items) {
      drawOutlinedCard(ctx, x, y, it.w, h, 27, it.pal.bg, it.pal.bd, 4, 5);
      drawBadgeIcon(ctx, it.icon, x + 28, y + h / 2, 24, it.pal.fg);
      const fit = fitText(ctx, it.label, it.w - 64, 25, 700, 17);
      ctx.fillStyle = it.pal.fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(fit.text, x + 48, y + h / 2 + 1);
      x += it.w + gap;
    }
    y += h + 16;
  }
  ctx.restore();
  return y;
}

function drawFooter(ctx, W, H, hostText) {
  ctx.save();
  const y = H - 56;
  ctx.font = '600 24px "Fredoka", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hostText || 'Main bareng di Card+ Online', W / 2, y);

  ctx.font = '600 22px "Fredoka", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.textAlign = 'right';
  ctx.fillText(fmtDateId(), W - 64, y);
  ctx.restore();
}

export async function renderVictoryPoster({
  state,
  viewerId = '',
  modeLabel = '',
  format = 'feed',
  avatarUrlOf = () => '',
  cardUrlOf = () => '',
  colOf = () => '#2f6fdb',
  hostLabel = 'Main bareng di Card+ Online'
}) {
  const story = format === 'story';
  const W = 1080, H = story ? 1920 : 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Wait briefly for Fredoka font so typography is crisp
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]);
  }

  const th = themeForState(state);
  const info = computeMatchBadges(state, viewerId);
  const winner = info.winner || { id: '', name: 'Juara', rank: 1 };
  const isScored = state.mode === 'express' || state.mode === 'flip';
  const goal = state.mode === 'express' ? 250 : 500;
  const champ = isScored && state.scores && Object.values(state.scores).some(v => v >= goal);

  // Load champion avatar and winning card SVG in parallel
  const [avImg, cardImg] = await Promise.all([
    loadImg(avatarUrlOf(winner)),
    loadImg(info.finCard ? cardUrlOf(info.finCard, state.side || 'L', state.mode) : '')
  ]);

  drawBackdrop(ctx, W, H, th);
  const topY = story ? 120 : 88;
  const rightTag = isScored ? `Ronde ${state.round || 1}` : `${info.ranked.length || state.players.length} Pemain`;
  drawBrandBar(ctx, W, topY, modeLabel || th.name, rightTag, th);

  // ===== HERO CHAMPION CARD =====
  const padX = 64;
  const cardW = W - padX * 2;
  const heroY = story ? 210 : 156;
  const heroH = story ? 760 : 566;
  drawOutlinedCard(ctx, padX, heroY, cardW, heroH, 40, th.cardBg, '#161c30', 6, 12);

  // Top kicker ribbon
  const kickerText = info.viewerWon
    ? (champ ? 'JUARA TURNAMEN!' : isScored ? `MENANG RONDE ${state.round || 1}!` : 'JUARA 1 PERTANDINGAN!')
    : (champ ? 'JUARA TURNAMEN' : isScored ? `HASIL RONDE ${state.round || 1}` : 'PEMENANG PERTANDINGAN');
  const kW = 470, kH = 54, kX = W / 2 - kW / 2, kY = heroY - 26;
  drawOutlinedCard(ctx, kX, kY, kW, kH, 27, th.accent, '#161c30', 5, 5);
  ctx.fillStyle = th.accentInk;
  ctx.font = '700 26px "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(kickerText, W / 2, kY + kH / 2 + 1);

  // Champion avatar (+ tilted winning card beside it!)
  const avR = story ? 104 : 84;
  const avY = heroY + (story ? 190 : 152);
  const avX = cardImg ? W / 2 - 58 : W / 2;
  if (cardImg) {
    ctx.save();
    const cw = story ? 136 : 114, ch = Math.round(cw * 1.5);
    ctx.translate(W / 2 + (story ? 116 : 98), avY + 6);
    ctx.rotate(0.18);
    // Card dark outline shadow
    rrect(ctx, -cw / 2 + 5, -ch / 2 + 8, cw, ch, 16);
    ctx.fillStyle = 'rgba(22,28,48,0.34)';
    ctx.fill();
    rrect(ctx, -cw / 2, -ch / 2, cw, ch, 16);
    ctx.save();
    ctx.clip();
    ctx.drawImage(cardImg, -cw / 2, -ch / 2, cw, ch);
    ctx.restore();
    rrect(ctx, -cw / 2, -ch / 2, cw, ch, 16);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#161c30';
    ctx.stroke();
    ctx.restore();
  }
  drawAvatarCircle(ctx, avX, avY, avR, colOf(winner), winner.name, avImg, true);

  // Champion Name
  const nameY = avY + avR + (story ? 64 : 50);
  const nameFit = fitText(ctx, winner.name || 'Juara', cardW - 90, story ? 72 : 62, 700, 34);
  ctx.fillStyle = th.cardInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameFit.text, W / 2, nameY);

  // Subtitle line
  const subText = isScored
    ? `Total ${(state.scores && state.scores[winner.id]) || 0}/${goal} poin${state.roundPts ? ` (+${state.roundPts} ronde ini)` : ''}`
    : (info.highlight || `Menang di ${modeLabel || th.name}`);
  const subY = nameY + (story ? 58 : 48);
  const subFit = fitText(ctx, subText, cardW - 100, story ? 29 : 25, 600, 18);
  ctx.fillStyle = th.cardMut;
  ctx.fillText(subFit.text, W / 2, subY);

  // Earned Special Badges
  const badgesY = subY + (story ? 48 : 34);
  const afterBadgesY = drawBadgePills(ctx, info.badges, W / 2, badgesY, cardW - 84);

  // Compact 3-stat strip inside hero bottom
  if (info.stats.length) {
    const stripH = story ? 104 : 88;
    const stripY = Math.min(heroY + heroH - stripH - 26, Math.max(afterBadgesY + 12, heroY + heroH - stripH - 30));
    const colGap = 18;
    const boxW = (cardW - 64 - colGap * (info.stats.length - 1)) / info.stats.length;
    info.stats.forEach((st, idx) => {
      const bx = padX + 32 + idx * (boxW + colGap);
      drawOutlinedCard(ctx, bx, stripY, boxW, stripH, 22, th.cardSub, '#161c30', 3, 4);
      ctx.fillStyle = th.cardInk;
      ctx.font = `700 ${story ? 36 : 32}px "Fredoka", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.value, bx + boxW / 2, stripY + stripH * 0.4);
      ctx.fillStyle = th.cardMut;
      ctx.font = `600 ${story ? 21 : 19}px "Fredoka", system-ui, sans-serif`;
      ctx.fillText(st.label, bx + boxW / 2, stripY + stripH * 0.74);
    });
  }

  // ===== PODIUM / KLASEMEN CARD =====
  const podY = heroY + heroH + (story ? 44 : 30);
  const maxRows = story ? 6 : 4;
  const rows = info.ranked.slice(0, maxRows);
  const rowH = story ? 94 : 82;
  const rowGap = story ? 16 : 12;
  const podPadTop = story ? 74 : 62;
  const podH = Math.min(H - podY - 108, podPadTop + rows.length * rowH + Math.max(0, rows.length - 1) * rowGap + 28);
  drawOutlinedCard(ctx, padX, podY, cardW, podH, 36, th.cardBg, '#161c30', 6, 10);

  // Section header
  ctx.fillStyle = th.cardMut;
  ctx.font = '700 23px "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KLASEMEN AKHIR', padX + 34, podY + 34);
  if (info.ranked.length > maxRows) {
    ctx.textAlign = 'right';
    ctx.fillText(`+${info.ranked.length - maxRows} lainnya`, W - padX - 34, podY + 34);
  }

  const rankColors = {
    1: { bg: '#ffd447', fg: '#261800' },
    2: { bg: '#cfd8e3', fg: '#161c30' },
    3: { bg: '#e89d60', fg: '#261800' }
  };

  rows.forEach((p, idx) => {
    const ry = podY + podPadTop + idx * (rowH + rowGap);
    const isMe = viewerId && p.id === viewerId;
    const rowFill = isMe ? (th.darkCard ? '#352259' : '#fff2cc') : th.cardSub;
    drawOutlinedCard(ctx, padX + 28, ry, cardW - 56, rowH, 22, rowFill, isMe ? '#161c30' : 'rgba(22,28,48,0.22)', isMe ? 4 : 2.5, 0);

    // Rank medal circle
    const rc = rankColors[p.rank] || { bg: th.cardBg, fg: th.cardInk };
    const mx = padX + 70, my = ry + rowH / 2;
    ctx.beginPath();
    ctx.arc(mx, my, 25, 0, Math.PI * 2);
    ctx.fillStyle = rc.bg;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#161c30';
    ctx.stroke();
    ctx.fillStyle = rc.fg;
    ctx.font = '700 24px "Fredoka", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${p.rank}`, mx, my + 1);

    // Color dot
    ctx.beginPath();
    ctx.arc(mx + 46, my, 10, 0, Math.PI * 2);
    ctx.fillStyle = colOf(p);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#161c30';
    ctx.stroke();

    // Right status text
    const rightStr = isScored
      ? `${(state.scores && state.scores[p.id]) || 0}/${goal} poin`
      : p.rank === 1 ? 'Juara'
        : p.elim ? 'Eliminasi'
          : p.l ? 'Kalah'
            : `Peringkat #${p.rank}`;
    ctx.font = '700 23px "Fredoka", system-ui, sans-serif';
    const rw = ctx.measureText(rightStr).width;
    ctx.fillStyle = p.rank === 1 ? (th.darkCard ? '#ffd447' : '#9c6800') : p.elim ? '#e5383b' : th.cardMut;
    ctx.textAlign = 'right';
    ctx.fillText(rightStr, W - padX - 52, my + 1);

    // Player name
    const nmText = `${p.name || 'Pemain'}${isMe ? ' (Kamu)' : ''}`;
    const maxNmW = cardW - 250 - rw;
    const nmFit = fitText(ctx, nmText, Math.max(180, maxNmW), story ? 30 : 28, 700, 19);
    ctx.fillStyle = th.cardInk;
    ctx.textAlign = 'left';
    ctx.fillText(nmFit.text, mx + 70, my + 1);
  });

  // Extra story footer banner on 9:16 so vertical space feels purposeful
  if (story) {
    const ctaY = podY + podH + 34;
    const ctaH = Math.min(130, H - ctaY - 104);
    if (ctaH >= 88) {
      drawOutlinedCard(ctx, padX, ctaY, cardW, ctaH, 30, th.pillBg, '#161c30', 5, 8);
      ctx.fillStyle = th.accent;
      ctx.font = '700 28px "Fredoka", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Berani adu kartu di ronde berikutnya?', W / 2, ctaY + ctaH * 0.37);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 23px "Fredoka", system-ui, sans-serif';
      ctx.fillText(`${modeLabel || th.name} · Card+ Online`, W / 2, ctaY + ctaH * 0.69);
    }
  }

  drawFooter(ctx, W, H, hostLabel);
  return { canvas, info };
}

export async function renderProfilePoster({
  profile,
  format = 'feed',
  avatarUrl = '',
  titleOfLv = lv => (lv >= 12 ? 'Legenda' : lv >= 8 ? 'Master' : lv >= 5 ? 'Jagoan' : lv >= 3 ? 'Pemain' : 'Pemula'),
  hostLabel = 'Main bareng di Card+ Online'
}) {
  const story = format === 'story';
  const W = 1080, H = story ? 1920 : 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]);
  }

  const th = MODE_THEMES.allwild;
  const g = profile.games || 0, w = profile.wins || 0, pts = profile.points || 0;
  const wr = g ? Math.round(w * 100 / g) : 0;
  const lv = Math.floor(pts / 100) + 1;
  const xp = pts % 100;
  const ttl = titleOfLv(lv);
  const badges = computeProfileBadges(profile);
  const avImg = await loadImg(avatarUrl);

  drawBackdrop(ctx, W, H, th);
  const topY = story ? 120 : 88;
  drawBrandBar(ctx, W, topY, 'Kartu Profil', `Level ${lv}`, th);

  const padX = 64, cardW = W - padX * 2;
  const heroY = story ? 230 : 170;
  const heroH = story ? 1480 : 1040;
  drawOutlinedCard(ctx, padX, heroY, cardW, heroH, 44, th.cardBg, '#161c30', 6, 14);

  // Level ribbon
  const kW = 360, kH = 54, kX = W / 2 - kW / 2, kY = heroY - 26;
  drawOutlinedCard(ctx, kX, kY, kW, kH, 27, '#ffd447', '#161c30', 5, 5);
  ctx.fillStyle = '#261800';
  ctx.font = '700 26px "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LV ${lv} · ${ttl.toUpperCase()}`, W / 2, kY + kH / 2 + 1);

  // Avatar
  const avR = story ? 128 : 104;
  const avY = heroY + (story ? 235 : 184);
  drawAvatarCircle(ctx, W / 2, avY, avR, profile.color || '#2f6fdb', profile.name, avImg, lv >= 8);

  // Name & username
  const nameY = avY + avR + (story ? 74 : 58);
  const nameFit = fitText(ctx, profile.name || 'Pemain', cardW - 100, story ? 76 : 66, 700, 36);
  ctx.fillStyle = th.cardInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameFit.text, W / 2, nameY);

  const unText = profile.username ? `${profile.username} · ${ttl}` : `Pemain Card+ · ${ttl}`;
  ctx.fillStyle = th.cardMut;
  ctx.font = `600 ${story ? 30 : 26}px "Fredoka", system-ui, sans-serif`;
  ctx.fillText(unText, W / 2, nameY + (story ? 58 : 48));

  // XP progress bar
  const barW = cardW - 140, barH = 26, barX = W / 2 - barW / 2, barY = nameY + (story ? 110 : 92);
  drawOutlinedCard(ctx, barX, barY, barW, barH, 13, th.cardSub, '#161c30', 3.5, 0);
  if (xp > 0) {
    rrect(ctx, barX + 3, barY + 3, Math.max(24, (barW - 6) * (xp / 100)), barH - 6, 10);
    ctx.fillStyle = '#22c58b';
    ctx.fill();
  }
  ctx.fillStyle = th.cardMut;
  ctx.font = '600 22px "Fredoka", system-ui, sans-serif';
  ctx.fillText(`${xp}/100 XP menuju Lv ${lv + 1}`, W / 2, barY + barH + 28);

  // Profile badges
  const afterBadgesY = drawBadgePills(ctx, badges, W / 2, barY + barH + (story ? 78 : 62), cardW - 90);

  // 2x2 Stats Grid
  const statItems = [
    { label: 'Total Main', value: `${g}`, accent: '#2f6fdb' },
    { label: 'Kemenangan', value: `${w}`, accent: '#22c58b' },
    { label: 'Rasio Menang', value: `${wr}%`, accent: '#ff7a29' },
    { label: 'Total Poin', value: `${pts}`, accent: '#a855f7' }
  ];
  const gridY = Math.max(afterBadgesY + (story ? 44 : 20), heroY + (story ? 840 : 620));
  const gap = 22;
  const cellW = (cardW - 88 - gap) / 2;
  const cellH = story ? 180 : 142;
  statItems.forEach((it, idx) => {
    const col = idx % 2, row = Math.floor(idx / 2);
    const cx = padX + 44 + col * (cellW + gap);
    const cy = gridY + row * (cellH + gap);
    drawOutlinedCard(ctx, cx, cy, cellW, cellH, 28, th.cardSub, '#161c30', 4, 6);
    // Small colored accent pill bar at top
    rrect(ctx, cx + cellW / 2 - 36, cy + 18, 72, 10, 5);
    ctx.fillStyle = it.accent;
    ctx.fill();
    ctx.fillStyle = th.cardInk;
    ctx.font = `700 ${story ? 58 : 48}px "Fredoka", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.value, cx + cellW / 2, cy + cellH * 0.5);
    ctx.fillStyle = th.cardMut;
    ctx.font = `600 ${story ? 25 : 22}px "Fredoka", system-ui, sans-serif`;
    ctx.fillText(it.label, cx + cellW / 2, cy + cellH * 0.8);
  });

  // Bio snippet (if present)
  const bio = (profile.bio || '').trim();
  if (bio) {
    const bioY = gridY + cellH * 2 + gap + (story ? 56 : 36);
    if (bioY < heroY + heroH - 36) {
      const bf = fitText(ctx, `"${bio}"`, cardW - 110, story ? 27 : 23, 600, 18);
      ctx.fillStyle = th.cardMut;
      ctx.textAlign = 'center';
      ctx.fillText(bf.text, W / 2, bioY);
    }
  }

  drawFooter(ctx, W, H, hostLabel);
  return { canvas, badges };
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Gagal membuat gambar PNG'))), 'image/png');
  });
}

export async function sharePosterBlob(blob, { filename = 'cardplus-poster.png', title = 'Card+ Online', text = '' } = {}) {
  const file = typeof File !== 'undefined' ? new File([blob], filename, { type: 'image/png' }) : null;
  if (file && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const payload = { files: [file], title, text };
    if (!navigator.canShare || navigator.canShare({ files: [file] })) {
      try {
        await navigator.share(payload);
        return 'shared';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'aborted';
      }
    }
  }
  downloadPosterBlob(blob, filename);
  return 'downloaded';
}

export function downloadPosterBlob(blob, filename = 'cardplus-poster.png') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyPosterBlob(blob) {
  if (typeof navigator === 'undefined' || !navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}
