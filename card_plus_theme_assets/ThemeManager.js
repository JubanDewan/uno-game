/**
 * Card+ Online — Zero-Lag ThemeManager
 * Pre-decode 1 spritesheet saat idle -> modal pemilihan tema terbuka instan tanpa lag!
 */
export class ThemeManager {
  constructor(basePath = './card_plus_theme_assets') {
    this.basePath = basePath.replace(/\/$/, '');
    this.themes = [];
    this.themeMap = new Map();
    this.currentId = localStorage.getItem('cardplus_theme') || 'anggur';
    this._decodedBg = new Set();
    this._mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  }

  /** Muat manifest.json & pre-decode 1 gambar spritesheet di background */
  async init() {
    const res = await fetch(`${this.basePath}/manifest.json`);
    const data = await res.json();
    this.themes = data.themes;
    this.themes.forEach((t) => this.themeMap.set(t.id, t));

    // Pre-decode 1 spritesheet + frame aktif agar 0ms jank saat buka tab Setelan!
    this._predecodeImage(`${this.basePath}/${data.spritesheet.clean_webp}`);
    this._predecodeImage(`${this.basePath}/${data.ui_assets.frame_selected_webp}`);

    // Dengarkan perubahan mode gelap sistem jika tema 'otomatis' aktif
    if (this._mql) {
      this._mql.addEventListener?.('change', () => {
        if (this.currentId === 'otomatis') this.apply('otomatis');
      });
    }

    this.apply(this.currentId);
    return this.themes;
  }

  _predecodeImage(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (img.decode) img.decode().catch(() => {});
  }

  /** Terapkan tema ke <body> secara instan tanpa flicker */
  apply(themeId) {
    const t = this.themeMap.get(themeId) || this.themeMap.get('anggur');
    if (!t) return;

    this.currentId = t.id;
    localStorage.setItem('cardplus_theme', t.id);

    // Jika 'otomatis', ikut sistem: dark -> 'malam', light -> 'otomatis'
    let visualTheme = t;
    let resolvedMode = t.mode;
    if (t.id === 'otomatis') {
      const sysDark = this._mql ? this._mql.matches : false;
      resolvedMode = sysDark ? 'dark' : 'light';
      if (sysDark && this.themeMap.has('malam')) {
        visualTheme = this.themeMap.get('malam');
      }
    }

    const isPortrait = window.innerHeight > window.innerWidth;
    const bgRel = isPortrait
      ? visualTheme.background.portrait_webp
      : visualTheme.background.landscape_webp;
    const bgUrl = `${this.basePath}/${bgRel}`;

    // Pre-decode background terlebih dahulu bila belum ada di cache GPU
    if (!this._decodedBg.has(bgUrl)) {
      this._predecodeImage(bgUrl);
      this._decodedBg.add(bgUrl);
    }

    document.body.dataset.theme = visualTheme.id;
    document.body.dataset.themeSelected = t.id;
    document.body.dataset.themeMode = resolvedMode;
    document.body.style.backgroundColor = visualTheme.fallback_color;
    document.body.style.backgroundImage = `url("${bgUrl}")`;
  }

  /** Render grid 4x5 tombol tema yang super ringan (menggunakan 1 spritesheet saja) */
  renderPicker(containerEl, onSelect = null) {
    containerEl.classList.add('cp-theme-grid');
    const frag = document.createDocumentFragment();

    this.themes.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cp-theme-btn' + (t.id === this.currentId ? ' is-active' : '');
      btn.dataset.theme = t.id;
      btn.setAttribute('aria-pressed', String(t.id === this.currentId));
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.apply(t.id);
        containerEl.querySelectorAll('.cp-theme-btn').forEach((el) => {
          const active = el.dataset.theme === t.id;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-pressed', String(active));
        });
        if (typeof onSelect === 'function') onSelect(t);
      });
      frag.appendChild(btn);
    });

    containerEl.innerHTML = '';
    containerEl.appendChild(frag);
  }
}
