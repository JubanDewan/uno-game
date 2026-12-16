// Card+ Online — Lazy Theme Engine & 20-Theme Catalog
export const THEMES = [
  { id: 'auto', s: 'otomatis', n: 'Otomatis', fc: '#F6F2EA', a: ['#ff6b6b', '#ffd166', '#5e9eff'] },
  { id: 'sky', s: 'langit', n: 'Langit', fc: '#CFE2FF', a: ['#4f9cf9', '#38bdf8', '#818cf8'] },
  { id: 'mint', s: 'mint', n: 'Mint', fc: '#CCF0DC', a: ['#22c58b', '#2dd4bf', '#facc15'] },
  { id: 'sunset', s: 'senja', n: 'Senja', fc: '#FFDDCA', a: ['#fb7185', '#fb923c', '#facc15'] },
  { id: 'lilac', s: 'lilac', n: 'Lilac', fc: '#E2D0FB', a: ['#a855f7', '#f472b6', '#6366f1'] },
  { id: 'pastel', s: 'pelangi', n: 'Pelangi', fc: '#E3EBA8', a: ['#ff6ea8', '#ffd166', '#45d4a0'] },
  { id: 'candy', s: 'permen', n: 'Permen', fc: '#D4BBFB', a: ['#ff6bb5', '#a78bfa', '#38bdf8'] },
  { id: 'tropic', s: 'tropis', n: 'Tropis', fc: '#F6B89A', a: ['#ff6f61', '#ffb703', '#2ec4b6'] },
  { id: 'berry', s: 'beri', n: 'Beri', fc: '#F7C4C2', a: ['#f43f5e', '#fb923c', '#a855f7'] },
  { id: 'ocean', s: 'laguna', n: 'Laguna', fc: '#9EE4FA', a: ['#14b8a6', '#38bdf8', '#6366f1'] },
  { id: 'citrus', s: 'sitrus', n: 'Sitrus', fc: '#C7EEA0', a: ['#eab308', '#22c58e', '#fb923c'] },
  { id: 'sakura', s: 'sakura', n: 'Sakura', fc: '#F8D2D4', a: ['#ec4899', '#fb923c', '#60a5fa'] },
  { id: 'night', s: 'malam', n: 'Malam', fc: '#141B29', d: 1, a: ['#3b82f6', '#f5b700', '#6366f1'] },
  { id: 'forest', s: 'hutan', n: 'Hutan', fc: '#112B20', d: 1, a: ['#10b981', '#fbbf24', '#14b8a6'] },
  { id: 'plum', s: 'anggur', n: 'Anggur', fc: '#29163E', d: 1, a: ['#a855f7', '#ec4899', '#f5b700'] },
  { id: 'aurora', s: 'aurora', n: 'Aurora', fc: '#154F5E', d: 1, a: ['#2dd4bf', '#34d399', '#a855f7'] },
  { id: 'galaxy', s: 'galaksi', n: 'Galaksi', fc: '#4B2062', d: 1, a: ['#38bdf8', '#e879f9', '#ffd166'] },
  { id: 'twilight', s: 'fajar', n: 'Fajar', fc: '#5F244A', d: 1, a: ['#fb7185', '#f59e0b', '#818cf8'] },
  { id: 'cyber', s: 'neon', n: 'Neon', fc: '#5C1B5F', d: 1, a: ['#f43f97', '#22d3ee', '#a855f7'] },
  { id: 'volcano', s: 'lava', n: 'Lava', fc: '#6E251C', d: 1, a: ['#f43f5e', '#f59e0b', '#fb923c'] }
];

const thDecoded = new Set();

export function predecodeImg(src) {
  if (!src || thDecoded.has(src)) return;
  thDecoded.add(src);
  const im = new Image();
  im.decoding = 'async';
  im.src = src;
  if (im.decode) im.decode().catch(() => {});
}

export function applyTheme(id, { GFX, GFX_TIERS, st } = {}) {
  const t = THEMES.find((x) => x.id === id || x.s === id) || THEMES[0];
  const r = document.documentElement.style;
  const sysDark = t.id === 'auto' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  const vis = sysDark ? (THEMES.find((x) => x.id === 'night') || t) : t;
  const port = innerHeight > innerWidth;
  const thMode = GFX_TIERS && GFX && GFX_TIERS[GFX.q] ? GFX_TIERS[GFX.q].th : 'webp';
  const url = `card_plus_theme_assets/backgrounds/${port ? `portrait/webp/${vis.s}_portrait` : `landscape/webp/${vis.s}`}.webp`;
  if (thMode === 'webp') predecodeImg(url);
  ['--bgi', '--bg', '--fg', '--pn', '--pn2', '--mut', '--ln', '--ol', '--yic', '--ta1', '--ta2', '--ta3', '--tb-orb', '--tb-ray', '--tb-pat', '--tb-card', '--tb-sheen']
    .forEach((k) => r.removeProperty(k));
  r.colorScheme = '';
  r.setProperty('--bgi', thMode === 'flat' ? 'none' : `url("${url}")`);
  if (t.id !== 'auto') {
    r.colorScheme = t.d ? 'dark' : 'light';
    const P = t.d
      ? { '--bg': vis.fc, '--fg': '#f4f6fb', '--pn': '#1e2538', '--pn2': '#26304a', '--mut': '#a9b4ca', '--ln': '#343f5b', '--ol': '#070a12', '--yic': '#ffd447', '--tb-orb': '.32', '--tb-ray': '.15', '--tb-pat': '.065', '--tb-card': '.35', '--tb-sheen': '.09' }
      : { '--bg': vis.fc, '--fg': '#182038', '--pn': '#ffffff', '--pn2': '#fff8ec', '--mut': '#4b556b', '--ln': '#e2dacb', '--ol': '#232a4a', '--yic': '#8a5e00', '--tb-orb': '.38', '--tb-ray': '.18', '--tb-pat': '.055', '--tb-card': '.32', '--tb-sheen': '.18' };
    for (const k in P) r.setProperty(k, P[k]);
    if (t.a) {
      r.setProperty('--ta1', t.a[0]);
      r.setProperty('--ta2', t.a[1]);
      r.setProperty('--ta3', t.a[2]);
    }
  } else {
    r.setProperty('--bg', vis.fc);
  }
  if (document.body) {
    document.body.dataset.theme = vis.s;
    document.body.dataset.themeSelected = t.s;
  }
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = vis.d ? '#131826' : '#faf6ee';
  // Save compact snapshot so subsequent boots paint instantaneously without eagerly importing modules/themes.js
  if (st) {
    try {
      st.set('cardplus_theme_snap', JSON.stringify({
        id: t.id, s: t.s, vs: vis.s, d: t.d ? 1 : 0, vd: vis.d ? 1 : 0, fc: vis.fc, a: t.a || vis.a
      }));
    } catch {}
  }
}

export function warmThemes() {
  predecodeImg('card_plus_theme_assets/spritesheet/theme_swatches_clean.webp');
  predecodeImg('card_plus_theme_assets/ui/webp/theme_frame_selected.webp');
  predecodeImg('card_plus_theme_assets/ui/svg/theme_check_badge.svg');
}

export function activePosterTheme(themeId, { GFX, GFX_TIERS } = {}) {
  const t = THEMES.find((x) => x.id === themeId || x.s === themeId) || THEMES[0];
  const sysDark = t.id === 'auto' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  const vis = sysDark ? (THEMES.find((x) => x.id === 'night') || t) : t;
  const thMode = GFX_TIERS && GFX && GFX_TIERS[GFX.q] ? GFX_TIERS[GFX.q].th : 'webp';
  return {
    id: vis.id,
    slug: vis.s,
    name: vis.n,
    dark: !!vis.d,
    fc: vis.fc,
    accents: vis.a,
    bgUrl: thMode === 'flat' ? '' : `card_plus_theme_assets/backgrounds/portrait/webp/${vis.s}_portrait.webp`
  };
}
