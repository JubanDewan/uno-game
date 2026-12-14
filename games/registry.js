// Card+ Online — Multi-Game Registry & Lazy ES Module Loader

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
    const base = mode === 'cangkulan' ? 'Cangkulan' : mode === 'capsa' ? 'Capsa Banting' : 'Kartu Poker';
    return base;
  }
  const base = mode === 'express' ? 'Card+ Express' : mode === 'flip' ? 'Card+ Flip!' : mode === 'mercy' ? 'Card+ No Mercy' : mode === 'allwild' ? 'Card+ All Wild' : 'Card+ Klasik';
  return base + (rules === 'house' && mode !== 'allwild' ? ' · House Rules' : '');
}

const loadedMods = new Map();
const loadedCss = new Set();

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

export function loadGameModule(gameId, ver = '101') {
  const id = normalizeGameId(gameId);
  if (loadedMods.has(id)) return loadedMods.get(id);
  const p = (async () => {
    if (id === 'domino') {
      await ensureGameCss(`games/domino/style.css?v=${ver}`);
      const mod = await import(`./domino/index.js?v=${ver}`);
      return mod.default || mod;
    }
    if (id === 'poker') {
      await Promise.all([
        ensureGameCss(`games/poker/style.css?v=${ver}`),
        ensureGameCss(`games/poker/capsa-fx.css?v=${ver}`)
      ]);
      const mod = await import(`./poker/index.js?v=${ver}`);
      return mod.default || mod;
    }
    const mod = await import(`./uno/index.js?v=${ver}`);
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
