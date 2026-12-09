/**
 * Card+ Online — AdaptiveUIManager
 * Sinkronisasi otomatis aset Mode Terang / Mode Gelap + kontrol bawaan untuk:
 * 1. Tombol & Drawer Chat (termasuk lencana pesan belum dibaca)
 * 2. Tombol Keluar Ruangan (Pemain) vs Bubarkan Ruangan (Host) + Dialog Konfirmasi
 */
export class AdaptiveUIManager {
  constructor({ basePath = './card_plus_adaptive_ingame_ui', isHost = false } = {}) {
    this.basePath = basePath.replace(/\/$/, '');
    this.isHost = Boolean(isHost);
    this.mode = this._detectInitialMode();
    this.chatOpen = false;
    this.unreadCount = 0;
  }

  _detectInitialMode() {
    const attr = document.body.dataset.themeMode;
    if (attr === 'light' || attr === 'dark') return attr;
    const saved = localStorage.getItem('cardplus_ui_mode');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  /** Set mode 'light' atau 'dark' -> otomatis perbarui semua CSS var & elemen [data-adaptive-asset] */
  setMode(mode) {
    this.mode = mode === 'light' ? 'light' : 'dark';
    document.body.dataset.themeMode = this.mode;
    localStorage.setItem('cardplus_ui_mode', this.mode);
    this.syncImgAssets();
  }

  toggleMode() {
    this.setMode(this.mode === 'dark' ? 'light' : 'dark');
    return this.mode;
  }

  /** Ambil URL WebP atau SVG aset sesuai mode aktif sekarang */
  getAssetUrl(category, id, ext = 'webp') {
    return `${this.basePath}/${this.mode}/${ext}/${category}/${id}.${ext}`;
  }

  /** Otomatis perbarui semua <img data-adaptive-asset="controls/btn_uno_call"> di halaman */
  syncImgAssets() {
    document.querySelectorAll('img[data-adaptive-asset]').forEach((img) => {
      const [cat, id] = img.dataset.adaptiveAsset.split('/');
      const ext = img.dataset.adaptiveExt || 'webp';
      if (cat && id) img.src = this.getAssetUrl(cat, id, ext);
    });
  }

  /** Ubah role Host/Pemain -> otomatis ganti tombol Keluar Ruangan <-> Bubarkan Ruangan */
  setHost(isHost, exitButtonEl = null) {
    this.isHost = Boolean(isHost);
    if (exitButtonEl) {
      exitButtonEl.dataset.icon = this.isHost ? 'btn_disband_room' : 'btn_leave_room';
      exitButtonEl.title = this.isHost ? 'Bubarkan Ruangan (Host)' : 'Keluar Ruangan';
      exitButtonEl.setAttribute('aria-label', exitButtonEl.title);
    }
  }

  /** Tandai pesan chat masuk (otomatis ubah ikon btn_chat -> btn_chat_unread bila drawer tertutup) */
  notifyChatMessage(chatButtonEl) {
    if (!this.chatOpen) {
      this.unreadCount += 1;
      if (chatButtonEl) chatButtonEl.dataset.icon = 'btn_chat_unread';
    }
  }

  setChatOpen(open, drawerEl, chatButtonEl) {
    this.chatOpen = Boolean(open);
    if (drawerEl) drawerEl.classList.toggle('is-open', this.chatOpen);
    if (this.chatOpen) {
      this.unreadCount = 0;
      if (chatButtonEl) chatButtonEl.dataset.icon = 'btn_chat';
    }
  }

  /** Buka dialog konfirmasi yang menyesuaikan apakah user adalah Host (Bubarkan) atau Pemain (Keluar) */
  openExitConfirmModal({ backdropEl, titleEl, descEl, confirmBtnEl }) {
    if (this.isHost) {
      titleEl.textContent = 'Bubarkan Ruangan?';
      descEl.textContent = 'Sebagai Host, membubarkan ruangan akan mengakhiri permainan dan mengeluarkan semua pemain.';
      confirmBtnEl.textContent = 'BUBARKAN';
    } else {
      titleEl.textContent = 'Keluar dari Ruangan?';
      descEl.textContent = 'Kamu akan meninggalkan meja permainan saat ini dan kembali ke Beranda.';
      confirmBtnEl.textContent = 'KELUAR';
    }
    backdropEl.classList.add('is-open');
  }
}
