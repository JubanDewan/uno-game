// Card+ Online — Lazy Settings, Module Inspector, Game Catalog, In-Game Menu & Domino Throw Preview
import { GAMES, GAME_ORDER, MODULE_CATALOG, MODULE_GROUPS, isModuleLoaded, getModuleProgress } from '../games/registry.js?v=102';

const $ = (s) => document.querySelector(s);

let activeDomPrevClean = null;

export function clearDomThrowPreview() {
  if (activeDomPrevClean) {
    try { activeDomPrevClean(); } catch {}
    activeDomPrevClean = null;
  }
}

export function syncGfxUi({ GFX, GFX_TIERS }) {
  document.querySelectorAll('.gbtn[data-gq]').forEach((b) => {
    const on = b.dataset.gq === GFX.q;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const d = $('#gfxd');
  if (d && GFX_TIERS[GFX.q]) d.textContent = GFX_TIERS[GFX.q].d;
  document.querySelectorAll('.gtog[data-gt]').forEach((b) => {
    const on = !!GFX[b.dataset.gt];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    const em = b.querySelector('em');
    if (em) em.textContent = on ? 'Nyala' : 'Mati';
  });
}

export function syncSwapUi({ SWAP_CFG, SWAP_STYLES, PASS_STYLES, SWAP_SPEEDS }) {
  const card = $('#swap-card');
  if (card) card.classList.toggle('off', !SWAP_CFG.on);
  document.querySelectorAll('[data-sws]').forEach((b) => {
    const on = b.dataset.sws === SWAP_CFG.swapStyle;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !SWAP_CFG.on;
  });
  document.querySelectorAll('[data-swp]').forEach((b) => {
    const on = b.dataset.swp === SWAP_CFG.passStyle;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !SWAP_CFG.on;
  });
  document.querySelectorAll('[data-swv]').forEach((b) => {
    const on = b.dataset.swv === SWAP_CFG.speed;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !SWAP_CFG.on;
  });
  document.querySelectorAll('[data-swt]').forEach((b) => {
    const k = b.dataset.swt, on = !!SWAP_CFG[k];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    if (k !== 'on') b.disabled = !SWAP_CFG.on;
    const em = b.querySelector('em');
    if (em) em.textContent = on ? 'Nyala' : 'Mati';
  });
  document.querySelectorAll('.sw-tbtn').forEach((b) => { b.disabled = !SWAP_CFG.on; });
  const d1 = $('#sw-sd'); if (d1 && SWAP_STYLES[SWAP_CFG.swapStyle]) d1.textContent = SWAP_STYLES[SWAP_CFG.swapStyle].d;
  const d2 = $('#sw-pd'); if (d2 && PASS_STYLES[SWAP_CFG.passStyle]) d2.textContent = PASS_STYLES[SWAP_CFG.passStyle].d;
  const d3 = $('#sw-spd'); if (d3 && SWAP_SPEEDS[SWAP_CFG.speed]) d3.textContent = SWAP_SPEEDS[SWAP_CFG.speed].d;
}

export function syncDomThrowUi({ DOM_THROW_CFG, DOM_THROW_STYLES }) {
  const card = $('#dom-throw-card');
  if (card) card.classList.toggle('off', !DOM_THROW_CFG.on);
  document.querySelectorAll('[data-dts]').forEach((b) => {
    const on = b.dataset.dts === DOM_THROW_CFG.style;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !DOM_THROW_CFG.on;
  });
  document.querySelectorAll('[data-dtt]').forEach((b) => {
    const k = b.dataset.dtt, on = !!DOM_THROW_CFG[k];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    if (k !== 'on') b.disabled = !DOM_THROW_CFG.on;
    const em = b.querySelector('em');
    if (em) em.textContent = on ? 'Nyala' : 'Mati';
  });
  document.querySelectorAll('.dom-tbtn').forEach((b) => { b.disabled = !DOM_THROW_CFG.on; });
  const dd = $('#dt-desc');
  if (dd && DOM_THROW_STYLES[DOM_THROW_CFG.style]) dd.textContent = DOM_THROW_STYLES[DOM_THROW_CFG.style].d;
}

export function renderModuleChipsHtml(esc) {
  const { done, total } = getModuleProgress();
  const groupsHtml = MODULE_GROUPS.map((grp) => {
    const items = MODULE_CATALOG.filter((m) => m.group === grp.id);
    return `<div class="mod-grp"><div class="mod-gh">${esc(grp.label)}</div><div class="mod-grid">${items.map((m) => {
      const on = isModuleLoaded(m.id);
      return `<span class="mod-chip ${on ? 'loaded' : ''}" data-mod="${m.id}" title="${esc(m.file)}"><i></i>${esc(m.label)}</span>`;
    }).join('')}</div></div>`;
  }).join('');
  return `<details class="mod-box" id="modBox">
    <summary class="mod-sum"><span>Rincian Modul Lazy (<b id="modCnt">${done}/${total}</b> aktif)</span><small>Ketuk untuk lihat</small></summary>
    <div class="mod-body" id="modGrid">${groupsHtml}</div>
  </details>`;
}

export function openSettings(ctx) {
  const {
    THEMES, THEME, GFX, GFX_TIERS, LOAD_MODES, LOAD_MODE_ORDER, loadMode, loadModeStatusText,
    INTRO_META, introStyle, follow, DESC_MODES, DESC_ORDER, descMode,
    SWAP_CFG, SWAP_STYLES, SWAP_STYLE_ORDER, PASS_STYLES, PASS_STYLE_ORDER, SWAP_SPEEDS, SWAP_SPEED_ORDER,
    DOM_THROW_CFG, DOM_THROW_STYLES, DOM_THROW_ORDER,
    mute, SM, BGM, BGM_TRACKS, bgmPref, osOn, APP_VER, st, ic, esc, panel
  } = ctx;

  const td = (GFX_TIERS[GFX.q] || GFX_TIERS.high).d;
  const swDis = SWAP_CFG.on ? '' : 'disabled';
  const dtDis = DOM_THROW_CFG.on ? '' : 'disabled';
  const thVal = st.get('cardplus_domino_theme');
  const domTh = ['gaple_indonesia', 'classic_ivory_color', 'royal_dark_neon', 'warm_wood_luxury'].includes(thVal) ? thVal : 'gaple_indonesia';
  const domSvg = (k) => `card_plus_domino_assets/tiles/${domTh}/svg/domino_${k}.svg`;
  const curIntro = INTRO_META[introStyle] || INTRO_META.fan;

  panel('Pengaturan', `<label class="mut">Tema latar belakang</label><div class="ths">${THEMES.map((t) => `<button type="button" class="th ${t.d ? 'd' : ''} ${t.id === THEME ? 'sel' : ''}" data-th="${t.s}" data-id="${t.id}" aria-pressed="${t.id === THEME}" onclick="A.theme('${t.id}')">${t.n}</button>`).join('')}</div>
  <label class="mut">Kualitas grafik &amp; resolusi aset</label>
  <div class="gseg" role="group" aria-label="Preset kualitas grafik">${[['superlow', 'Super Low'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High']].map(([k, l]) => `<button type="button" class="gbtn ${GFX.q === k ? 'sel' : ''}" data-gq="${k}" aria-pressed="${GFX.q === k}" onclick="A.gfx('${k}')">${l}</button>`).join('')}</div>
  <p id="gfxd" class="mut" style="font-size:12px;margin:4px 0 8px">${td}</p>
  <label class="mut">Animasi &amp; elemen visual (hemat performa)</label>
  <div class="gtogs">${[['amb', 'Latar animasi &amp; kartu terbang'], ['anim', 'Animasi transisi &amp; kartu'], ['act', 'Efek komik, panah &amp; emote'], ['shad', 'Bayangan, blur &amp; kilau UI'], ['av', 'Avatar karakter bergambar']].map(([k, l]) => `<button type="button" class="gtog ${GFX[k] ? 'on' : ''}" data-gt="${k}" aria-pressed="${!!GFX[k]}" onclick="A.gfxTog('${k}')"><span>${l}</span><em>${GFX[k] ? 'Nyala' : 'Mati'}</em></button>`).join('')}</div>
  <label class="mut">Mode pemuatan modul game</label>
  <div class="swseg2" role="group" aria-label="Mode pemuatan modul game">${LOAD_MODE_ORDER.map((k) => `<button type="button" class="gbtn lbtn ${loadMode === k ? 'sel' : ''}" data-lm="${k}" aria-pressed="${loadMode === k}" onclick="A.loadMode('${k}')">${LOAD_MODES[k].n}</button>`).join('')}</div>
  <p id="loadd" class="mut" style="font-size:12px;margin:4px 0 2px">${LOAD_MODES[loadMode].d}</p>
  <p id="loadst" class="mut" style="font-size:11.5px;margin:0 0 6px;font-weight:700">${loadModeStatusText()}</p>
  ${renderModuleChipsHtml(esc)}
  <label class="mut">Animasi pembuka saat aplikasi dibuka</label>
  <button type="button" class="intro-open-btn" id="introOpenBtn" onclick="A.openIntroPicker()">
    <span class="intro-ob-ic" aria-hidden="true">${ic('movie-open-star-outline')}</span>
    <span class="intro-ob-txt"><b id="introCurNm">${esc(curIntro.n)}</b><small id="introCurDs">${esc(curIntro.s)}</small></span>
    <span class="intro-ob-act">Pilih ${ic('chevron-right')}</span>
  </button>
  <label class="mut">Tampilan meja saat bermain</label><button onclick="A.follow()">${ic('rotate-right')} ${follow() ? 'Ikuti pemain (meja berputar)' : 'Tetap (meja diam)'}</button>
  <label class="mut">Deskripsi di bawah layar saat bermain</label>
  <div class="dseg" role="group" aria-label="Tampilan deskripsi bawah layar">${DESC_ORDER.map((k) => `<button type="button" class="gbtn dbtn ${descMode === k ? 'sel' : ''}" data-dm="${k}" aria-pressed="${descMode === k}" onclick="A.descMode('${k}')">${DESC_MODES[k].n}</button>`).join('')}</div>
  <p id="descd" class="mut" style="font-size:12px;margin:4px 0 8px">${DESC_MODES[descMode].d}</p>
  <section id="swap-card" class="swap-card ${SWAP_CFG.on ? '' : 'off'}">
    <div class="swap-card-head"><b>${ic('swap-horizontal-bold')} Animasi Tukar &amp; Oper Kartu</b><button type="button" class="gtog sw-master ${SWAP_CFG.on ? 'on' : ''}" data-swt="on" aria-pressed="${!!SWAP_CFG.on}" onclick="A.swapTog('on')"><em>${SWAP_CFG.on ? 'Nyala' : 'Mati'}</em></button></div>
    <div class="sw-prev" id="sw-prev" aria-label="Pratinjau animasi tukar kartu">
      <div class="sw-pring" aria-hidden="true">${ic('sync')}</div>
      <div class="sw-pseat sp-b" data-sp="p0" style="--sc:#2f6fdb"><span>Kamu</span><i class="sw-pcnt">2</i></div>
      <div class="sw-pseat sp-l" data-sp="p1" style="--sc:#e5383b"><span>Dina</span><i class="sw-pcnt">5</i></div>
      <div class="sw-pseat sp-t" data-sp="p2" style="--sc:#27a05b"><span>Budi</span><i class="sw-pcnt">11</i></div>
      <div class="sw-pseat sp-r" data-sp="p3" style="--sc:#f5b700"><span>Sari</span><i class="sw-pcnt">6</i></div>
      <div class="sw-phand" aria-hidden="true"><span class="c sw-mc r">7</span><span class="c sw-mc b">5</span><span class="c sw-mc g">0</span><span class="c sw-mc y">9</span></div>
    </div>
    <div class="sw-test-row">
      <button type="button" class="p sw-tbtn" ${swDis} onclick="A.swapTest('swap')">${ic('swap-horizontal')} Uji Tukar 1-vs-1</button>
      <button type="button" class="g sw-tbtn" ${swDis} onclick="A.swapTest('pass')">${ic('orbit-variant')} Uji Oper Semua</button>
    </div>
    <label class="mut">Gaya Tukar 1-vs-1 (Swap Hands · Kartu 7 / Forced Swap)</label>
    <div class="swseg3" role="group" aria-label="Gaya animasi tukar 1 lawan 1">${SWAP_STYLE_ORDER.map((k) => `<button type="button" class="gbtn ${SWAP_CFG.swapStyle === k ? 'sel' : ''}" data-sws="${k}" aria-pressed="${SWAP_CFG.swapStyle === k}" ${swDis} onclick="A.swapSet('swapStyle','${k}')">${SWAP_STYLES[k].n}</button>`).join('')}</div>
    <p id="sw-sd" class="mut sw-desc">${SWAP_STYLES[SWAP_CFG.swapStyle].d}</p>
    <label class="mut">Gaya Oper Semua Keliling Meja (Pass All · Kartu 0)</label>
    <div class="swseg2" role="group" aria-label="Gaya animasi oper semua tangan">${PASS_STYLE_ORDER.map((k) => `<button type="button" class="gbtn ${SWAP_CFG.passStyle === k ? 'sel' : ''}" data-swp="${k}" aria-pressed="${SWAP_CFG.passStyle === k}" ${swDis} onclick="A.swapSet('passStyle','${k}')">${PASS_STYLES[k].n}</button>`).join('')}</div>
    <p id="sw-pd" class="mut sw-desc">${PASS_STYLES[SWAP_CFG.passStyle].d}</p>
    <label class="mut">Kecepatan animasi (4 fase: Gather · Flight · Impact · Reveal)</label>
    <div class="swseg3" role="group" aria-label="Kecepatan animasi tukar kartu">${SWAP_SPEED_ORDER.map((k) => `<button type="button" class="gbtn ${SWAP_CFG.speed === k ? 'sel' : ''}" data-swv="${k}" aria-pressed="${SWAP_CFG.speed === k}" ${swDis} onclick="A.swapSet('speed','${k}')">${SWAP_SPEEDS[k].n}</button>`).join('')}</div>
    <p id="sw-spd" class="mut sw-desc">${SWAP_SPEEDS[SWAP_CFG.speed].d}</p>
    <div class="gtogs" style="margin-top:8px">${[['badge', 'Badge jumlah kartu (×N) saat terbang'], ['sfx', 'Efek suara 4 fase (zip, whoosh, pop, flick)'], ['reveal', 'Animasi balik &amp; kipas kartu baru'], ['lock', 'Kunci input tangan saat bertukar (~1d)']].map(([k, l]) => `<button type="button" class="gtog ${SWAP_CFG[k] ? 'on' : ''}" data-swt="${k}" aria-pressed="${!!SWAP_CFG[k]}" ${swDis} onclick="A.swapTog('${k}')"><span>${l}</span><em>${SWAP_CFG[k] ? 'Nyala' : 'Mati'}</em></button>`).join('')}</div>
  </section>
  <section id="dom-throw-card" class="swap-card ${DOM_THROW_CFG.on ? '' : 'off'}">
    <div class="swap-card-head"><b>${ic('cards-variant')} Animasi Lempar Batu Domino</b><button type="button" class="gtog sw-master ${DOM_THROW_CFG.on ? 'on' : ''}" data-dtt="on" aria-pressed="${!!DOM_THROW_CFG.on}" onclick="A.domThrowTog('on')"><em>${DOM_THROW_CFG.on ? 'Nyala' : 'Mati'}</em></button></div>
    <div class="dom-tprev" id="dom-throw-prev" aria-label="Pratinjau animasi lempar batu domino">
      <div class="dom-pchain">
        <div class="dom-ptile balak"><img src="${domSvg('2_2')}" alt="" draggable="false"></div>
        <div class="dom-ptile"><img src="${domSvg('2_6')}" alt="" style="transform:rotate(270deg)" draggable="false"></div>
        <div class="dom-ptile slot landed" id="domPrevSlot"><img src="${domSvg('6_6')}" alt="" draggable="false"></div>
      </div>
      <div class="dom-phand-src" id="domPrevSrc" aria-hidden="true"><img src="${domSvg('6_6')}" alt="" draggable="false"></div>
    </div>
    <div class="sw-test-row" style="grid-template-columns:1fr">
      <button type="button" class="p dom-tbtn" ${dtDis} onclick="A.domThrowTest()">${ic('play-circle-outline')} Uji Lempar Batu</button>
    </div>
    <label class="mut">Gaya Lempar Batu ke Meja</label>
    <div class="dom-seg4" role="group" aria-label="Gaya animasi lempar batu domino">${DOM_THROW_ORDER.map((k) => `<button type="button" class="gbtn ${DOM_THROW_CFG.style === k ? 'sel' : ''}" data-dts="${k}" aria-pressed="${DOM_THROW_CFG.style === k}" ${dtDis} onclick="A.domThrowStyle('${k}')">${DOM_THROW_STYLES[k].n}</button>`).join('')}</div>
    <p id="dt-desc" class="mut sw-desc">${DOM_THROW_STYLES[DOM_THROW_CFG.style].d}</p>
    <div class="gtogs" style="margin-top:8px">
      <button type="button" class="gtog ${DOM_THROW_CFG.autoFinisher ? 'on' : ''}" data-dtt="autoFinisher" aria-pressed="${!!DOM_THROW_CFG.autoFinisher}" ${dtDis} onclick="A.domThrowTog('autoFinisher')"><span>Auto Pamungkas untuk balak besar (4|4–6|6), langkah kunci &amp; batu terakhir</span><em>${DOM_THROW_CFG.autoFinisher ? 'Nyala' : 'Mati'}</em></button>
    </div>
  </section>
  <label class="mut">Efek suara (SFX)</label><button id="sb" onclick="A.snd2()">${ic(mute ? 'volume-off' : 'volume-high')} ${mute ? 'Efek suara: mati' : 'Efek suara: menyala'}</button>
  <label class="mut" for="svol">Volume efek suara (<span id="svolv">${Math.round(SM.masterVolume * 100)}%</span>)</label><input id="svol" type="range" min="0" max="100" step="5" value="${Math.round(SM.masterVolume * 100)}" oninput="A.vol(this.value)" onchange="sfx('click')" ${mute ? 'disabled' : ''}>
  <label class="mut">Musik latar (BGM)</label><button id="bgmb" onclick="A.bgmMute()">${ic(BGM.muted ? 'volume-off' : 'volume-high')} ${BGM.muted ? 'Musik latar: mati' : 'Musik latar: menyala'}</button>
  <label class="mut" for="bgmvol">Volume musik latar (<span id="bgmvolv">${Math.round(BGM.volume * 100)}%</span>)</label><input id="bgmvol" type="range" min="0" max="100" step="5" value="${Math.round(BGM.volume * 100)}" oninput="A.bgmVol(this.value)" ${BGM.muted ? 'disabled' : ''}>
  <label class="mut" for="bgmsel">Pilihan lagu latar</label><select id="bgmsel" onchange="A.bgmTrack(this.value)">${BGM_TRACKS.map(([id, n]) => `<option value="${id}" ${bgmPref === id ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <div class="gtogs" style="margin-top:8px"><button type="button" id="bgmmuf" class="gtog ${BGM.muffleEnabled ? 'on' : ''}" aria-pressed="${!!BGM.muffleEnabled}" onclick="A.bgmMuffle()"><span>Redam lembut musik saat buka panel (Low-Pass)</span><em>${BGM.muffleEnabled ? 'Nyala' : 'Mati'}</em></button></div>
  <label class="mut">Notifikasi sistem</label><button onclick="A.notif()">${osOn() ? 'Aktif' : 'Mati'}</button>
  <p class="mut" style="font-size:12px">Notifikasi sistem muncul saat aplikasi terbuka di latar belakang. Notifikasi di dalam aplikasi selalu aktif.</p>
  <section class="about-card">
    <div class="about-head">
      <img src="card_plus_swjs_icons/icons/icon-96x96.png" alt="Card+" width="48" height="48" draggable="false">
      <div><b>Tentang Card+ Online</b><small class="mut">Versi v${APP_VER} · Multiplayer Web &amp; PWA</small></div>
    </div>
    <p class="mut" style="margin:8px 0 0;font-size:13px">Card+ Online adalah platform game kartu multiplayer realtime dengan Card+ UNO (5 mode), Domino Gaple, dan Kartu Poker (Capsa Banting &amp; Cangkulan), dilengkapi voice chat, singleplayer Bot AI, 20 tema, serta pengaturan grafis 4 tingkat.</p>
  </section>
  <div class="exit-app-sec">
    <button type="button" class="r exit-app-btn" id="exitAppBtn" onclick="A.exitApp()">${ic('power')} Keluar Aplikasi</button>
    <p class="mut" style="font-size:11.5px;margin:6px 0 0;text-align:center">Menutup aplikasi tanpa mengeluarkan (logout) akunmu.</p>
  </div>`);
}

export function runDomThrowPreview(ctx, styleOverride = null) {
  clearDomThrowPreview();
  const box = $('#dom-throw-prev');
  if (!box) return;
  const { DOM_THROW_CFG, DOM_THROW_STYLES, st, toast } = ctx;
  if (!styleOverride && !DOM_THROW_CFG.on) {
    toast('Aktifkan animasi lempar batu dulu untuk melihat pratinjau');
    return;
  }
  const style = styleOverride && DOM_THROW_STYLES[styleOverride] ? styleOverride : DOM_THROW_CFG.style;
  const srcEl = box.querySelector('#domPrevSrc');
  const slotEl = box.querySelector('#domPrevSlot');
  if (!srcEl || !slotEl) return;
  const br = box.getBoundingClientRect(), sr = srcEl.getBoundingClientRect(), dr = slotEl.getBoundingClientRect();
  if (!dr.width || !dr.height) return;
  const thVal = st.get('cardplus_domino_theme');
  const tileTh = ['gaple_indonesia', 'classic_ivory_color', 'royal_dark_neon', 'warm_wood_luxury'].includes(thVal) ? thVal : 'gaple_indonesia';
  const svgUrl = `card_plus_domino_assets/tiles/${tileTh}/svg/domino_6_6.svg`;
  const w = dr.width || 24, h = dr.height || 46;
  const endCx = dr.left - br.left + dr.width / 2, endCy = dr.top - br.top + dr.height / 2;
  const startCx = sr.left - br.left + sr.width / 2, startCy = sr.top - br.top + sr.height / 2;
  const dx = startCx - endCx, dy = startCy - endCy, dist = Math.hypot(dx, dy) || 1;
  slotEl.classList.remove('landed');
  box.classList.remove('dom-shake');

  const timers = [], nodes = [];
  let cleaned = false;
  const trackNode = (n) => { nodes.push(n); box.appendChild(n); return n; };
  const cleanup = (land = false) => {
    if (cleaned) return;
    cleaned = true;
    timers.forEach((t) => clearTimeout(t));
    nodes.forEach((n) => { if (n && n.isConnected) n.remove(); });
    if (box.isConnected) box.classList.remove('dom-shake');
    if (land && slotEl.isConnected) slotEl.classList.add('landed');
    if (activeDomPrevClean === cancelFn) activeDomPrevClean = null;
  };
  const cancelFn = () => cleanup(true);
  activeDomPrevClean = cancelFn;

  const fly = trackNode(document.createElement('div'));
  fly.className = 'dom-throw-fly in-prev';
  fly.style.left = `${(endCx - w / 2).toFixed(1)}px`;
  fly.style.top = `${(endCy - h / 2).toFixed(1)}px`;
  fly.style.width = `${w.toFixed(1)}px`;
  fly.style.height = `${h.toFixed(1)}px`;
  fly.innerHTML = `<img src="${svgUrl}" alt="" draggable="false">`;

  const shakeBox = () => {
    if (!box.isConnected || cleaned) return;
    box.classList.remove('dom-shake');
    void box.offsetWidth;
    box.classList.add('dom-shake');
    timers.push(setTimeout(() => { if (box.isConnected) box.classList.remove('dom-shake'); }, 220));
  };
  const spawnRipple = () => {
    if (cleaned) return;
    const rp = trackNode(document.createElement('div'));
    rp.className = 'dom-ripple in-prev';
    rp.style.left = `${(endCx - 18).toFixed(1)}px`;
    rp.style.top = `${(endCy - 18).toFixed(1)}px`;
    rp.animate([{ transform: 'scale(.55)', opacity: .92 }, { transform: 'scale(2.45)', opacity: 0 }], { duration: 360, easing: 'cubic-bezier(0.16,1,0.3,1)', fill: 'forwards' }).onfinish = () => rp.remove();
  };
  const spawnSpeedLines = () => {
    if (cleaned) return;
    const ang = Math.atan2(endCy - startCy, endCx - startCx) * 180 / Math.PI;
    const len = Math.max(32, Math.min(92, dist * .68));
    const nx = -(endCy - startCy) / dist, ny = (endCx - startCx) / dist;
    [-9, 0, 9].forEach((off, i) => {
      const ln = trackNode(document.createElement('div'));
      ln.className = 'dom-speed-line in-prev';
      ln.style.left = `${(startCx + nx * off).toFixed(1)}px`;
      ln.style.top = `${(startCy + ny * off).toFixed(1)}px`;
      ln.style.width = `${len.toFixed(1)}px`;
      ln.animate([
        { transform: `rotate(${ang.toFixed(1)}deg) scaleX(.15)`, opacity: 0 },
        { transform: `rotate(${ang.toFixed(1)}deg) translate3d(${(dist * .24).toFixed(1)}px,0,0) scaleX(1)`, opacity: .94, offset: .42 },
        { transform: `rotate(${ang.toFixed(1)}deg) translate3d(${(dist * .62).toFixed(1)}px,0,0) scaleX(.22)`, opacity: 0 }
      ], { duration: 200, delay: i * 22, easing: 'ease-out', fill: 'forwards' }).onfinish = () => ln.remove();
    });
  };
  const spawnFinisherFx = () => {
    if (cleaned) return;
    shakeBox();
    spawnRipple();
    const fl = trackNode(document.createElement('div'));
    fl.className = 'dom-flash in-prev';
    fl.style.left = `${(endCx - 34).toFixed(1)}px`;
    fl.style.top = `${(endCy - 34).toFixed(1)}px`;
    fl.animate([
      { transform: 'scale(.35)', opacity: 1 },
      { transform: 'scale(1.45)', opacity: .84, offset: .38 },
      { transform: 'scale(2.05)', opacity: 0 }
    ], { duration: 340, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' }).onfinish = () => fl.remove();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + (k % 2 ? .16 : -.12), rad = 24 + (k % 3) * 12;
      const sp = trackNode(document.createElement('div'));
      sp.className = 'dom-spark-p in-prev';
      sp.style.left = `${(endCx - 3).toFixed(1)}px`;
      sp.style.top = `${(endCy - 3).toFixed(1)}px`;
      if (k % 3 === 0) sp.style.background = '#ffffff';
      sp.animate([
        { transform: 'translate3d(0,0,0) scale(1.1)', opacity: 1 },
        { transform: `translate3d(${(Math.cos(a) * rad).toFixed(1)}px,${(Math.sin(a) * rad).toFixed(1)}px,0) scale(.2)`, opacity: 0 }
      ], { duration: 320 + (k % 3) * 40, easing: 'cubic-bezier(0.16,1,0.3,1)', fill: 'forwards' }).onfinish = () => sp.remove();
    }
  };

  let anim;
  if (style === 'slam') {
    const lx = dx * .32, ly = dy * .32 - 26;
    anim = fly.animate([
      { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(.94) rotate(-10deg)`, filter: 'drop-shadow(0 5px 6px rgba(0,0,0,.4))', opacity: .92 },
      { transform: `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0) scale(1.46) rotate(4deg)`, filter: 'drop-shadow(0 20px 14px rgba(0,0,0,.46))', opacity: 1, offset: .56 },
      { transform: 'translate3d(0,0,0) scale(.95) rotate(0deg)', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.42))', opacity: 1, offset: .88 },
      { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.42))', opacity: 1 }
    ], { duration: 340, easing: 'cubic-bezier(0.32,0.04,0.24,1)', fill: 'forwards' });
    timers.push(setTimeout(() => { shakeBox(); spawnRipple(); }, 280));
  } else if (style === 'arc') {
    const nx = -dy / dist, ny = dx / dist, bend = Math.min(72, Math.max(40, dist * .48));
    const cx = dx / 2 + nx * bend, cy = dy / 2 + ny * bend - 16, frames = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, u = 1 - t, x = u * u * dx + 2 * u * t * cx, y = u * u * dy + 2 * u * t * cy;
      const sc = 1 + Math.sin(t * Math.PI) * .24, rot = -360 * (1 - t);
      frames.push({
        transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
        filter: `drop-shadow(0 ${(4 + Math.sin(t * Math.PI) * 11).toFixed(1)}px ${(5 + Math.sin(t * Math.PI) * 8).toFixed(1)}px rgba(0,0,0,.42))`,
        opacity: i === 0 ? .92 : 1
      });
    }
    anim = fly.animate(frames, { duration: 430, easing: 'cubic-bezier(0.22,0.85,0.34,1)', fill: 'forwards' });
  } else if (style === 'finisher') {
    anim = fly.animate([
      { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(.96) rotate(-6deg)`, filter: 'drop-shadow(0 0 0 rgba(255,212,71,0))', opacity: .96 },
      { transform: `translate3d(${(dx * 1.04).toFixed(1)}px,${(dy * 1.04 - 5).toFixed(1)}px,0) scale(1.22) rotate(-10deg)`, filter: 'drop-shadow(0 0 13px rgba(255,212,71,.98)) drop-shadow(0 0 22px rgba(255,140,0,.8))', opacity: 1, offset: .28 },
      { transform: `translate3d(${(dx * .34).toFixed(1)}px,${(dy * .34 - 4).toFixed(1)}px,0) scale(1.18) rotate(3deg)`, filter: 'drop-shadow(0 0 15px rgba(255,232,128,.96))', opacity: 1, offset: .68 },
      { transform: 'translate3d(0,0,0) scale(.94) rotate(0deg)', filter: 'drop-shadow(0 0 10px rgba(255,212,71,.75))', opacity: 1, offset: .88 },
      { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.42))', opacity: 1 }
    ], { duration: 420, easing: 'cubic-bezier(0.22,0.9,0.3,1)', fill: 'forwards' });
    timers.push(setTimeout(spawnSpeedLines, 105));
    timers.push(setTimeout(spawnFinisherFx, 345));
  } else {
    anim = fly.animate([
      { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(.94) rotate(-6deg)`, filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.38))', opacity: .92 },
      { transform: `translate3d(${(dx * .22).toFixed(1)}px,${(dy * .22 - 3).toFixed(1)}px,0) scale(1.06) rotate(-1deg)`, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.4))', opacity: 1, offset: .62 },
      { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.42))', opacity: 1 }
    ], { duration: 245, easing: 'cubic-bezier(0.16,1,0.3,1)', fill: 'forwards' });
  }
  const onDone = () => {
    if (fly.isConnected) fly.remove();
    if (!cleaned && slotEl.isConnected) slotEl.classList.add('landed');
    timers.push(setTimeout(() => { if (activeDomPrevClean === cancelFn) cleanup(true); }, 420));
  };
  anim.onfinish = onDone;
  anim.oncancel = onDone;
}

export function openGameCatalog({ activeGame, setGame, ic, esc, bindScrollFades }) {
  const d = $('#dlg');
  if (!d || d.firstChild) return;
  const opener = document.activeElement;
  const close = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    if (opener && opener.isConnected && opener.focus) opener.focus();
  };
  const kd = (e) => { if (e.key === 'Escape') close(); };
  const cards = GAME_ORDER.map((id) => {
    const g = GAMES[id], cur = activeGame === id;
    return `<button type="button" class="gcat-card ${cur ? 'cur' : ''}" data-gid="${id}">
      <span class="game-cur-th ${g.accent}"><img src="${g.thumb}" alt="" draggable="false"></span>
      <span class="gcat-card-body">
        <span class="gcat-head"><b>${esc(g.name)}</b>${cur ? '<span class="mact">Aktif</span>' : ''}</span>
        <p>${esc(g.desc)}</p>
        <span class="gcat-tags">${g.highlights.map((h) => `<span class="gcat-tag">${esc(h)}</span>`).join('')}</span>
      </span>
    </button>`;
  }).join('');
  d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="gcatT"><div class="dbox gcat">
    <div class="dic" aria-hidden="true">${ic('gamepad-variant-outline')}</div>
    <h3 id="gcatT">Katalog Permainan Card+</h3>
    <p>Pilih permainan kartu yang ingin kamu mainkan. Modul game dimuat ringan sesuai pilihanmu.</p>
    <div class="gcat-list">${cards}</div>
    <div class="drow"><button type="button" id="gcatNo">Tutup</button></div>
  </div></div>`;
  d.querySelectorAll('[data-gid]').forEach((b) => { b.onclick = () => { close(); setGame(b.dataset.gid); }; });
  d.querySelector('#gcatNo').onclick = close;
  d.querySelector('.dov').onclick = (e) => { if (e.target.classList.contains('dov')) close(); };
  document.addEventListener('keydown', kd);
  bindScrollFades(d);
  const f = d.querySelector(`[data-gid="${activeGame}"]`) || d.querySelector('#gcatNo');
  if (f) f.focus();
}

export function openGameMenu(ctx) {
  const {
    room, S, pid, domMod, pokerMod, DOM_THROW_CFG, DESC_MODES, DESC_ORDER, descMode,
    isDomino, isPoker, isCangkulan, isHouseRules, isExpress, isFlip, isMercy, isAllWild,
    modeName, st, ic, esc, panel
  } = ctx;
  if (!room || !S || S.status === 'lobby') return;
  const solo = !!S.solo, host = S.host === pid, dom = isDomino(S), pk = isPoker(S);
  const leaveLabel = solo ? 'Keluar Singleplayer' : (host ? 'Tutup room' : 'Keluar dari room');
  const leaveIc = solo ? 'logout' : (host ? 'close-circle' : 'logout');
  let metaHtml = '', guideSub = '', extraHtml = '';
  if (dom) {
    const dr = (domMod && domMod.engine.normalizeDomRules(S.domRules)) || { opening: 'winner', balakBonus: true };
    const mName = modeName(S.mode, 'domino');
    const mCls = S.mode === 'team2v2' ? 'dom2v2' : S.mode === 'quick' ? 'domq' : 'dom';
    const mIc = S.mode === 'team2v2' ? 'account-group' : S.mode === 'quick' ? 'flash' : 'cards-variant';
    metaHtml = `<span class="mbadge ${mCls}">${ic(mIc)} ${esc(mName)}</span>${dr.balakBonus ? `<span class="mbadge hr">${ic('star-four-points')} Balak ×2</span>` : ''}`;
    guideSub = `Aturan Domino Gaple, balak 6|6, buntu &amp; skor ${esc(mName)}`;
    extraHtml = domMod ? domMod.ui.renderDominoMenuExtras(st, DOM_THROW_CFG) : '';
  } else if (pk) {
    const mName = modeName(S.mode, 'poker');
    if (isCangkulan(S)) {
      const cfg = (pokerMod && pokerMod.shared.normalizeCangkulanConfig(S.config || S.cangkulanConfig, S.players ? S.players.length : 4)) || { initialHandSize: 5, emptyStockRule: 'TAKE_TABLE_CARDS', endMode: 'FIRST_OUT' };
      const emptyTag = cfg.emptyStockRule === 'PASS' ? 'Stok Habis: Pass' : cfg.emptyStockRule === 'DISCARD_ANY_NO_WIN' ? 'Stok Habis: Buang Bebas' : 'Stok Habis: Ambil Meja';
      metaHtml = `<span class="mbadge ck">${ic('cards-playing-spade-multiple')} ${esc(mName)}</span><span class="mbadge std">${ic('cards-outline')} ${cfg.initialHandSize} Kartu</span><span class="mbadge hr">${ic('alert-circle-outline')} ${emptyTag}</span>`;
      guideSub = `Aturan Cangkulan 2–6 pemain, ikut simbol, cangkul stok &amp; tanpa truf`;
    } else {
      const pr = (pokerMod && pokerMod.shared.normalizePokerRules(S.pokerRules)) || { dir: 1, dealMode: 'std13', peekReserve: true, showHint: false };
      const dealBadge = pr.dealMode === 'deal17' && S.players && S.players.length === 3 ? `<span class="mbadge hr">${ic('cards-outline')} 17 Kartu (3P)</span>` : '';
      metaHtml = `<span class="mbadge pk">${ic('cards-spade')} ${esc(mName)}</span>${dealBadge}<span class="mbadge std">${ic(pr.dir === -1 ? 'rotate-left' : 'rotate-right')} ${pr.dir === -1 ? 'Berlawanan' : 'Searah'}</span>`;
      guideSub = `Aturan 2–4 pemain, 13/17 kartu, intip sisa, hierarki 3♦–2♠ &amp; penalti`;
    }
    extraHtml = pokerMod ? pokerMod.shared.renderPokerMenuExtras(st) : '';
  } else {
    const mName = modeName(S.mode), hrOn = isHouseRules(S);
    const express = isExpress(S), flip = isFlip(S), mercy = isMercy(S), allwild = isAllWild(S);
    const mCls = express ? 'ex' : flip ? 'fl' : mercy ? 'nm' : allwild ? 'aw' : '';
    const mIc = express ? 'flash' : flip ? 'sync' : mercy ? 'fire' : allwild ? 'cards-playing' : 'cards';
    metaHtml = `<span class="mbadge ${mCls}">${ic(mIc)} ${esc(mName)}</span><span class="mbadge ${hrOn ? 'hr' : 'std'}">${ic(hrOn ? 'layers-triple' : 'cards-outline')} ${hrOn ? 'House Rules' : 'Biasa'}</span>`;
    guideSub = `Aturan &amp; fungsi kartu ${esc(mName)}${hrOn ? ' + House Rules' : ''}`;
  }
  panel('Menu Permainan', `<div class="gm-menu">
    <div class="gm-meta">${metaHtml}</div>
    <button type="button" class="gm-item" onclick="A.guide(null,true)">
      <span class="gm-iic gd">${ic('book-open-variant')}</span>
      <span class="gm-itxt"><b>Panduan Bermain</b><small>${guideSub}</small></span>
      <span class="gm-ichev" aria-hidden="true">${ic('chevron-right')}</span>
    </button>
    ${extraHtml}
    <section class="gm-card">
      <div class="gm-ch">
        <span class="gm-iic ds">${ic('card-text-outline')}</span>
        <span class="gm-itxt"><b>Deskripsi Bawah Layar</b><small>Atur tampilan info giliran saat bermain</small></span>
      </div>
      <div class="dseg" role="group" aria-label="Tampilan deskripsi bawah layar">${DESC_ORDER.map((k) => `<button type="button" class="gbtn dbtn ${descMode === k ? 'sel' : ''}" data-dm="${k}" aria-pressed="${descMode === k}" onclick="A.descMode('${k}')">${DESC_MODES[k].n}</button>`).join('')}</div>
      <p id="descd" class="mut gm-descd">${DESC_MODES[descMode].d}</p>
    </section>
    <div class="gm-sep" aria-hidden="true"></div>
    <button type="button" class="r gm-leave" onclick="A.gameLeave()">${ic(leaveIc)} ${leaveLabel}</button>
  </div>`);
}
