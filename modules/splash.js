// Card+ Online — Lazy Intro Picker, Fullscreen Preview & Graceful Exit Flow
export const INTRO_STYLES = {
  fan: { n: 'Kipas Kartu', s: 'Default · Kipas kartu game terakhir', d: 'Kartu asli game terakhir (UNO, Domino, atau Poker) mekar membentuk kipas bersama logo Card+.' },
  shuffle: { n: 'Kocok Cepat', s: 'Tumpukan kartu saling mengocok', d: 'Tumpukan kartu game terakhir meluncur saling mengocok cepat di tengah layar.' },
  minimal: { n: 'Minimalis', s: 'Tenang dengan ikon mengorbit', d: 'Logo Card+ tampil bersih bersama 3 kartu mini mengorbit halus.' },
  flip3d: { n: 'Balik Kartu 3D', s: 'Putar kartu 3D 180° ke logo', d: 'Kartu besar berputar 3D 180° membuka lambang Card+ di tengah layar.' },
  domino: { n: 'Efek Domino', s: '5 kartu jatuh berantai cepat', d: 'Deretan 5 kartu berdiri jatuh berantai memicu percikan bintang.' },
  plus: { n: 'Portal Plus +', s: 'Ikon + berputar & cincin cahaya', d: 'Simbol + warna-warni berputar cepat dengan cincin cahaya lalu membuka ke Beranda.' },
  slam: { n: 'Lempar ke Meja', s: '4 kartu meluncur dari 4 sudut', d: '4 kartu ikonik dilempar cepat dari 4 sudut ke tengah dengan pantulan empuk.' },
  adaptive: { n: 'Adaptif Game', s: 'Otomatis ikut tema UNO / Domino / Poker', d: 'Warna latar & kartu intro menyesuaikan game terakhir yang aktif (UNO, Domino, atau Poker).' },
  off: { n: 'Mati (Polos)', s: 'Tanpa animasi pembuka (sebelumnya)', d: 'Langsung membuka halaman tanpa layar animasi intro seperti versi sebelumnya.' }
};

export const INTRO_ORDER = ['fan', 'shuffle', 'minimal', 'flip3d', 'domino', 'plus', 'slam', 'adaptive', 'off'];

let splashPrevTimers = [];

export function previewIntroFullscreen(id, { activeGame, introStyle, toast }) {
  const key = INTRO_STYLES[id] ? id : introStyle;
  if (key === 'off') {
    toast('Mode Mati tidak menampilkan animasi pembuka');
    return;
  }
  if (!window.__mountSplash) return;
  splashPrevTimers.forEach((t) => clearTimeout(t));
  splashPrevTimers = [];
  const sp = document.querySelector('#splash');
  if (!sp) return;
  const ctx = window.__getSplashCtx ? window.__getSplashCtx() : { game: activeGame, mode: '', domTheme: '' };
  window.__mountSplash(key, ctx.game, 'Pratinjau: ' + INTRO_STYLES[key].n + '…', ctx.mode, ctx.domTheme);
  const setP = (p, txt) => {
    const f = document.querySelector('#spFill');
    const m = document.querySelector('#spMsg');
    if (f) f.style.transform = `scaleX(${p})`;
    if (m && txt) m.textContent = txt;
  };
  requestAnimationFrame(() => setP(0.28));
  splashPrevTimers.push(setTimeout(() => setP(0.72, 'Memuat modul…'), 360));
  splashPrevTimers.push(setTimeout(() => setP(1, 'Siap dimainkan!'), 880));
  splashPrevTimers.push(setTimeout(() => { sp.classList.add('sp-out'); }, 1280));
  splashPrevTimers.push(setTimeout(() => {
    sp.hidden = true;
    sp.classList.remove('sp-out');
    sp.setAttribute('aria-hidden', 'true');
  }, 1700));
}

export function openIntroPicker({ activeGame, getIntroStyle, setIntro, ic, esc, toast, bindScrollFades }) {
  const d = document.querySelector('#dlg');
  if (!d || d.firstChild) return;
  const opener = document.activeElement;
  const close = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    if (opener && opener.isConnected && opener.focus) opener.focus();
  };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  const buildStage = window.__buildSplashStage || (() => '');
  const ctx = window.__getSplashCtx ? window.__getSplashCtx() : { game: activeGame, mode: '', domTheme: '' };
  const dk = window.__getSplashDeck ? window.__getSplashDeck(ctx.game, ctx.mode, ctx.domTheme) : { label: 'Card+ UNO', themeCls: 'sp-uno-theme' };

  const renderPick = () => {
    const introStyle = getIntroStyle();
    const cards = INTRO_ORDER.map((id) => {
      const m = INTRO_STYLES[id];
      const on = introStyle === id;
      const stageInner = id === 'off'
        ? `<span class="ip-off-ic">${ic('motion-pause-outline')}<span>Tanpa Intro</span></span>`
        : `${buildStage(id, ctx.game, ctx.mode, ctx.domTheme)}<span class="ip-prog-mini" aria-hidden="true"><i></i></span>`;
      const extraCls = id === 'adaptive' ? ' ' + dk.themeCls : '';
      return `<button type="button" class="ip-card ${on ? 'sel' : ''}" data-iid="${id}" aria-pressed="${on}">
        <span class="ip-stage sp-${id} is-${id}${extraCls}" aria-hidden="true">${stageInner}</span>
        <span class="ip-meta"><span class="ip-head"><b>${esc(m.n)}</b>${on ? '<span class="ip-tag">Aktif</span>' : id === 'fan' ? '<span class="ip-tag" style="background:var(--pn);color:var(--mut)">Default</span>' : ''}</span><small>${esc(m.s)}</small></span>
      </button>`;
    }).join('');
    d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="ipt"><div class="dbox ipick">
      <div class="dic" aria-hidden="true">${ic('movie-open-star-outline')}</div>
      <h3 id="ipt">Animasi Pembuka Aplikasi</h3>
      <p>Pilih gaya intro (Opsi A–H atau Mati) · Kartu mengikuti game terakhir: <b>${esc(dk.label)}</b>.</p>
      <div class="ip-grid">${cards}</div>
      <div class="drow">
        <button type="button" class="p" id="ipPrev" ${introStyle === 'off' ? 'disabled' : ''}>${ic('play')} Pratinjau Penuh</button>
        <button type="button" id="ipClose">Tutup</button>
      </div>
    </div></div>`;
    d.querySelectorAll('.ip-card').forEach((b) => {
      b.onclick = () => { setIntro(b.dataset.iid); renderPick(); };
    });
    d.querySelector('#ipPrev').onclick = () => previewIntroFullscreen(getIntroStyle(), { activeGame, introStyle: getIntroStyle(), toast });
    d.querySelector('#ipClose').onclick = close;
    d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
    bindScrollFades(d);
  };
  renderPick();
  document.addEventListener('keydown', kd);
  const f = d.querySelector(`.ip-card[data-iid="${getIntroStyle()}"]`) || d.querySelector('#ipClose');
  if (f) f.focus();
}

export function exitAppFlow({ ic, closePanel, voiceLeave, BGM, getRoom, getState, getPid, detach, bgCloseRoom, bgLeaveRoom, setLeaving }) {
  const d = document.querySelector('#dlg');
  if (!d || d.firstChild) return;
  const opener = document.activeElement;
  const close = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    if (opener && opener.isConnected && opener.focus) opener.focus();
  };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="exTitle"><div class="dbox dg">
    <div class="dic" aria-hidden="true">${ic('power')}</div>
    <h3 id="exTitle">Yakin ingin keluar dari Card+?</h3>
    <p>Aplikasi akan ditutup dengan rapi tanpa mengeluarkan (logout) akunmu. Kamu tetap login saat membuka Card+ kembali.</p>
    <div class="drow">
      <button type="button" id="exitNo">Batal</button>
      <button type="button" class="r" id="exitYes">${ic('power')} Keluar Aplikasi</button>
    </div>
  </div></div>`;
  d.querySelector('#exitNo').onclick = close;
  d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  d.querySelector('#exitYes').onclick = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    closePanel();
    try { voiceLeave(); } catch {}
    try {
      BGM.stop(0.42);
      setTimeout(() => { if (document.querySelector('#exitOv')) BGM.setPaused(true); }, 450);
    } catch {}
    const room = getRoom(), S = getState(), pid = getPid();
    if (room && S) {
      if (S.solo) {
        detach();
      } else {
        setLeaving(true);
        if (S.host === pid) bgCloseRoom(room);
        else bgLeaveRoom(room, pid);
        detach();
      }
    }
    let ex = document.querySelector('#exitOv');
    if (!ex) {
      ex = document.createElement('div');
      ex.id = 'exitOv';
      ex.setAttribute('role', 'dialog');
      ex.setAttribute('aria-modal', 'true');
      ex.setAttribute('aria-labelledby', 'exByeTitle');
      document.body.appendChild(ex);
    }
    ex.classList.remove('out');
    ex.innerHTML = `<div class="exit-card">
      <img class="exit-ico" src="card_plus_swjs_icons/icons/icon-96x96.png" alt="Card+" width="64" height="64" draggable="false">
      <div class="sp-brand" style="font-size:32px" aria-hidden="true"><span>C</span><span>a</span><span>r</span><span>d</span><span class="pl">+</span></div>
      <h2 id="exByeTitle">Sampai jumpa!</h2>
      <p>Kamu bisa menutup tab ini sekarang. Akunmu tetap tersimpan dengan aman.</p>
      <button type="button" class="p big sheen" id="reenterBtn" onclick="A.reenterApp()">${ic('login-variant')} Masuk Lagi</button>
    </div>`;
    const rb = ex.querySelector('#reenterBtn');
    if (rb) rb.focus();
    try { window.close(); } catch {}
  };
  document.addEventListener('keydown', kd);
  const noBtn = d.querySelector('#exitNo');
  if (noBtn) noBtn.focus();
}

export function reenterAppFlow({ BGM, syncBgm, renderNow }) {
  const ex = document.querySelector('#exitOv');
  if (ex) {
    ex.classList.add('out');
    setTimeout(() => { if (ex.isConnected) ex.remove(); }, 320);
  }
  try { BGM.setPaused(false); BGM.unlock(); syncBgm(); } catch {}
  renderNow();
}
