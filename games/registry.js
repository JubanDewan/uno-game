// Card+ Online — Multi-Game Registry, 26-Module Catalog & Fine-Grained Lazy ES Module Loader

export const GAME_ORDER = ['uno', 'domino', 'poker'];

export const GAMES = {
  uno: {
    id: 'uno',
    name: 'Card+ UNO',
    shortName: 'UNO',
    badge: '5 Mode',
    tagline: 'Klasik, Express, Flip!, No Mercy & All Wild · 2–10 pemain',
    desc: 'Permainan kartu warna & angka penuh aksi dengan 5 mode resmi serta dukungan tumpuk kartu House Rules.',
    icon: 'cards-playing',
    thumb: 'uno_classic_assets/svg/red_draw2.svg',
    accent: 'uno',
    minPlayers: 2,
    maxPlayers: 10,
    soloLabel: 'Main UNO · Singleplayer',
    multiLabel: 'Buat Room UNO',
    pickerTitleSolo: 'Mode Singleplayer · Card+ UNO',
    pickerTitleMulti: 'Buat Room Card+ UNO',
    highlights: ['5 Mode Permainan', 'House Rules', '2–10 Pemain'],
    modes: [
      { id: 'classic', name: 'Card+ Klasik', maxP: 10 },
      { id: 'express', name: 'Card+ Express', maxP: 4 },
      { id: 'flip', name: 'Card+ Flip!', maxP: 10 },
      { id: 'mercy', name: 'Card+ No Mercy', maxP: 10 },
      { id: 'allwild', name: 'Card+ All Wild', maxP: 10 }
    ]
  },
  domino: {
    id: 'domino',
    name: 'Domino Gaple',
    shortName: 'Domino',
    badge: '2–4 Pemain',
    tagline: '28 kartu balak 0|0–6|6 · Individu, 2v2, buntu & target 100 poin',
    desc: 'Domino Gaple Indonesia lengkap: 28 batu (7 balak), balak 6|6 pembuka, tumpukan cadangan 2–3 pemain, mode 2v2, adu bulatan buntu, dan bonus tutup balak ×2.',
    icon: 'cards-variant',
    thumb: 'card_plus_domino_assets/tiles/gaple_indonesia/svg/domino_6_6.svg',
    accent: 'domino',
    minPlayers: 2,
    maxPlayers: 4,
    soloLabel: 'Main Domino · Singleplayer',
    multiLabel: 'Buat Room Domino',
    pickerTitleSolo: 'Mode Singleplayer · Domino Gaple',
    pickerTitleMulti: 'Buat Room Domino Gaple',
    highlights: ['28 Kartu Gaple', 'Individu & 2v2', 'Target 100 Poin'],
    modes: [
      { id: 'gaple', name: 'Gaple Individu', maxP: 4 },
      { id: 'team2v2', name: 'Pasangan 2v2', maxP: 4 },
      { id: 'quick', name: '1 Ronde Cepat', maxP: 4 }
    ]
  },
  poker: {
    id: 'poker',
    name: 'Kartu Poker',
    shortName: 'Poker',
    badge: '2 Mode · 2–6P',
    tagline: '52 kartu remi · Capsa Banting (2–4P) & Cangkulan (2–6P)',
    desc: 'Permainan kartu remi 52 kartu tanpa Joker dengan 2 mode seru: Capsa Banting (2–4 pemain, 13/17 kartu, hierarki 3♦–2♠) dan Cangkulan tradisional Indonesia (2–6 pemain, ikut simbol, cangkul stok, tanpa truf).',
    icon: 'cards-spade',
    thumb: 'poker_cards_assets/svg/spades_A.svg',
    accent: 'poker',
    minPlayers: 2,
    maxPlayers: 6,
    soloLabel: 'Main Poker · Singleplayer',
    multiLabel: 'Buat Room Poker',
    pickerTitleSolo: 'Mode Singleplayer · Kartu Poker',
    pickerTitleMulti: 'Buat Room Kartu Poker',
    highlights: ['52 Kartu Remi', 'Capsa & Cangkulan', '2–6 Pemain'],
    modes: [
      { id: 'capsa', name: 'Capsa Banting', maxP: 4 },
      { id: 'cangkulan', name: 'Cangkulan', maxP: 6 }
    ]
  }
};

export const MODULE_GROUPS = [
  { id: 'uno', label: 'Card+ UNO (5)' },
  { id: 'domino', label: 'Domino Gaple (5)' },
  { id: 'poker', label: 'Kartu Poker (8)' },
  { id: 'features', label: 'UI & Fitur Aplikasi (8)' }
];

export const MODULE_CATALOG = [
  { id: 'uno_engine', group: 'uno', label: 'Engine', file: 'games/uno/engine.js' },
  { id: 'uno_ui', group: 'uno', label: 'UI & CSS', file: 'games/uno/ui.js + style.css' },
  { id: 'uno_fx', group: 'uno', label: 'FX & Swap', file: 'games/uno/fx.js' },
  { id: 'uno_bot', group: 'uno', label: 'Bot AI', file: 'singleplayer.js' },
  { id: 'uno_guide', group: 'uno', label: 'Panduan', file: 'guide.js' },

  { id: 'domino_engine', group: 'domino', label: 'Engine', file: 'games/domino/engine.js' },
  { id: 'domino_ui', group: 'domino', label: 'UI & CSS', file: 'games/domino/ui.js + style.css' },
  { id: 'domino_fx', group: 'domino', label: 'FX & SFX', file: 'games/domino/fx.js' },
  { id: 'domino_bot', group: 'domino', label: 'Bot AI', file: 'games/domino/bot.js' },
  { id: 'domino_guide', group: 'domino', label: 'Panduan', file: 'games/domino/guide.js' },

  { id: 'poker_shared', group: 'poker', label: 'Shared & CSS', file: 'games/poker/shared.js + style.css' },
  { id: 'poker_capsa_engine', group: 'poker', label: 'Capsa Engine', file: 'games/poker/engine.js' },
  { id: 'poker_capsa_ui', group: 'poker', label: 'Capsa UI', file: 'games/poker/capsa-ui.js' },
  { id: 'poker_cangkulan_engine', group: 'poker', label: 'Cangkulan Engine', file: 'games/poker/cangkulan.js' },
  { id: 'poker_cangkulan_ui', group: 'poker', label: 'Cangkulan UI', file: 'games/poker/cangkulan-ui.js' },
  { id: 'poker_fx', group: 'poker', label: '3D FX & SFX', file: 'games/poker/capsa-fx.js + css + sfx' },
  { id: 'poker_bot', group: 'poker', label: 'Bot AI', file: 'games/poker/bot.js' },
  { id: 'poker_guide', group: 'poker', label: 'Panduan', file: 'games/poker/guide.js' },

  { id: 'feat_panels_css', group: 'features', label: 'Panel CSS', file: 'styles/panels.css' },
  { id: 'feat_themes', group: 'features', label: '20 Tema', file: 'modules/themes.js' },
  { id: 'feat_splash', group: 'features', label: 'Intro & Exit', file: 'modules/splash.js + splash-picker.css' },
  { id: 'feat_settings', group: 'features', label: 'Pengaturan', file: 'modules/settings.js' },
  { id: 'feat_leaderboard', group: 'features', label: 'Peringkat', file: 'modules/leaderboard.js' },
  { id: 'feat_social', group: 'features', label: 'Sosial & Chat', file: 'modules/social.js' },
  { id: 'feat_voice', group: 'features', label: 'Voice Chat', file: 'modules/voice.js' },
  { id: 'feat_poster', group: 'features', label: 'Poster PNG', file: 'poster.js' }
];

const loadedModIds = new Set();
const modListeners = new Set();

export function markModuleLoaded(id) {
  if (!id || loadedModIds.has(id)) return;
  loadedModIds.add(id);
  modListeners.forEach((fn) => {
    try { fn(id); } catch {}
  });
}

export function isModuleLoaded(id) {
  return loadedModIds.has(id);
}

export function getModuleProgress() {
  return { done: loadedModIds.size, total: MODULE_CATALOG.length };
}

export function onModuleLoad(fn) {
  if (typeof fn !== 'function') return () => {};
  modListeners.add(fn);
  return () => modListeners.delete(fn);
}

export function normalizeGameId(id) {
  return id && GAMES[id] ? id : 'uno';
}

export function getGameMeta(id) {
  return GAMES[normalizeGameId(id)];
}

export function gameOfState(s) {
  return normalizeGameId(s && s.game);
}

export function maxPlayersForGame(gameId, mode) {
  const g = getGameMeta(gameId);
  const m = g.modes.find((x) => x.id === mode);
  return m ? m.maxP : g.maxPlayers;
}

export function gameModeLabel(gameId, mode, rules, domRules) {
  const g = normalizeGameId(gameId);
  if (g === 'domino') {
    const base = mode === 'team2v2' ? 'Domino 2v2' : mode === 'quick' ? 'Domino Cepat' : 'Domino Gaple';
    const extras = [];
    if (domRules && domRules.balakBonus) extras.push('Balak ×2');
    if (domRules && domRules.opening === 'balak6') extras.push('Buka 6|6');
    return extras.length ? `${base} · ${extras.join(' · ')}` : base;
  }
  if (g === 'poker') {
    return mode === 'cangkulan' ? 'Cangkulan' : mode === 'capsa' ? 'Capsa Banting' : 'Kartu Poker';
  }
  const base = mode === 'express' ? 'Card+ Express' : mode === 'flip' ? 'Card+ Flip!' : mode === 'mercy' ? 'Card+ No Mercy' : mode === 'allwild' ? 'Card+ All Wild' : 'Card+ Klasik';
  return base + (rules === 'house' && mode !== 'allwild' ? ' · House Rules' : '');
}

const loadedMods = new Map();
const loadedCss = new Set();
const loadedFeats = new Map();

export function ensureGameCss(href) {
  if (!href || loadedCss.has(href) || typeof document === 'undefined') return Promise.resolve();
  loadedCss.add(href);
  return new Promise((resolve) => {
    const existing = document.querySelector(`link[data-game-css="${href}"]`);
    if (existing) { resolve(); return; }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.gameCss = href;
    link.onload = () => resolve();
    link.onerror = () => { loadedCss.delete(href); resolve(); };
    document.head.appendChild(link);
  });
}

export function loadGameModule(gameId, ver = '102') {
  const id = normalizeGameId(gameId);
  if (loadedMods.has(id)) return loadedMods.get(id);
  const p = (async () => {
    if (id === 'domino') {
      const [, mod] = await Promise.all([
        ensureGameCss(`games/domino/style.css?v=${ver}`),
        import(`./domino/index.js?v=${ver}`)
      ]);
      if (mod.setDominoLoadListener) mod.setDominoLoadListener(markModuleLoaded);
      markModuleLoaded('domino_engine');
      markModuleLoaded('domino_ui');
      return mod.default || mod;
    }
    if (id === 'poker') {
      const [, mod] = await Promise.all([
        ensureGameCss(`games/poker/style.css?v=${ver}`),
        import(`./poker/index.js?v=${ver}`)
      ]);
      if (mod.setPokerLoadListener) mod.setPokerLoadListener(markModuleLoaded);
      markModuleLoaded('poker_shared');
      return mod.default || mod;
    }
    const mod = await import(`./uno/index.js?v=${ver}`);
    if (mod.setUnoLoadListener) mod.setUnoLoadListener(markModuleLoaded);
    markModuleLoaded('uno_engine');
    return mod.default || mod;
  })().catch((e) => {
    loadedMods.delete(id);
    throw e;
  });
  loadedMods.set(id, p);
  return p;
}

export function getLoadedGameModule(gameId) {
  return loadedMods.get(normalizeGameId(gameId)) || null;
}

function loadFeature(key, loader) {
  if (loadedFeats.has(key)) return loadedFeats.get(key);
  const p = Promise.resolve().then(loader).then((mod) => {
    markModuleLoaded(key);
    return mod;
  }).catch((e) => {
    loadedFeats.delete(key);
    throw e;
  });
  loadedFeats.set(key, p);
  return p;
}

export const loadPanelsCss = (ver = '102') =>
  loadFeature('feat_panels_css', () => ensureGameCss(`styles/panels.css?v=${ver}`));

export const loadThemesMod = (ver = '102') =>
  loadFeature('feat_themes', () => import(`../modules/themes.js?v=${ver}`));

export const loadSplashMod = (ver = '102') =>
  loadFeature('feat_splash', async () => {
    const [, mod] = await Promise.all([
      ensureGameCss(`styles/splash-picker.css?v=${ver}`),
      import(`../modules/splash.js?v=${ver}`)
    ]);
    return mod;
  });

export const loadSettingsMod = (ver = '102') =>
  loadFeature('feat_settings', async () => {
    const [, mod] = await Promise.all([
      loadPanelsCss(ver),
      import(`../modules/settings.js?v=${ver}`)
    ]);
    return mod;
  });

export const loadLeaderboardMod = (ver = '102') =>
  loadFeature('feat_leaderboard', async () => {
    const [, mod] = await Promise.all([
      loadPanelsCss(ver),
      import(`../modules/leaderboard.js?v=${ver}`)
    ]);
    return mod;
  });

export const loadSocialMod = (ver = '102') =>
  loadFeature('feat_social', async () => {
    const [, mod] = await Promise.all([
      loadPanelsCss(ver),
      import(`../modules/social.js?v=${ver}`)
    ]);
    return mod;
  });

export const loadVoiceMod = (ver = '102') =>
  loadFeature('feat_voice', () => import(`../modules/voice.js?v=${ver}`));

export const loadPosterMod = (ver = '102') =>
  loadFeature('feat_poster', async () => {
    const [, mod] = await Promise.all([
      loadPanelsCss(ver),
      import(`../poster.js?v=${ver}`)
    ]);
    return mod;
  });
