// Card+ Online — Lazy Leaderboard, Player Profile & Profile Editor Module
import { GAMES, GAME_ORDER } from '../games/registry.js?v=102';

const $ = (s) => document.querySelector(s);

export function lbStatsOf(x, gf) {
  if (!gf || gf === 'all') return { p: x.points || 0, w: x.wins || 0, g: x.games || 0 };
  const bg = x.byGame && typeof x.byGame === 'object' ? x.byGame : null;
  if (bg && bg[gf]) return { p: bg[gf].p || 0, w: bg[gf].w || 0, g: bg[gf].g || 0 };
  if (gf === 'uno' && !bg) return { p: x.points || 0, w: x.wins || 0, g: x.games || 0 };
  return { p: 0, w: 0, g: 0 };
}

export async function openLB(ctx, tab = 'all', gf = ctx.getLbGameFilter()) {
  const nextGf = GAMES[gf] ? gf : 'all';
  ctx.setLbGameFilter(nextGf);
  if (ctx.isGuest()) {
    ctx.panel('Papan peringkat', `<div class="lockbox">${ctx.ic('lock')}<h3>Anda perlu login untuk masuk leaderboard</h3><p class="mut" style="margin:6px 0 16px">Akun Guest tidak tercatat di papan peringkat global maupun teman. Hubungkan akun Google untuk membuka leaderboard dan menyimpan progresmu.</p><button class="p big" onclick="A.linkGoogle()">${ctx.ic('google')} Hubungkan Google</button></div>`);
    return;
  }
  const gOpts = [['all', 'Semua Game'], ...GAME_ORDER.map((id) => [id, GAMES[id].name])];
  const gfBar = `<div class="lb-gf" role="tablist" aria-label="Filter game peringkat">${gOpts.map(([id, lbl]) => `<button type="button" class="lb-gbtn ${nextGf === id ? 'sel' : ''}" role="tab" aria-selected="${nextGf === id}" onclick="A.lb('${tab}','${id}')">${ctx.esc(lbl)}</button>`).join('')}</div>`;
  ctx.panel('Papan peringkat', `<div class="tabs"><button class="${tab === 'all' ? 'p' : ''}" onclick="A.lb('all','${nextGf}')">Global</button><button class="${tab === 'fr' ? 'p' : ''}" onclick="A.lb('fr','${nextGf}')">Teman</button></div>${gfBar}<div id="pb">${ctx.loadBox('Memuat peringkat…')}</div>`);
  try {
    const r = tab === 'all' ? await ctx.getLB() : await ctx.getFriends();
    const pid = ctx.getPid(), ME = ctx.getME();
    const mapped = [...(tab === 'all' ? r.rows : [...r.rows, ME])]
      .map((x) => (x.uid === pid ? { ...x, ...ME } : x))
      .filter((x, i, a) => a.findIndex((y) => y.uid === x.uid) === i)
      .map((x) => ({ ...x, _st: lbStatsOf(x, nextGf) }));
    const filtered = nextGf === 'all' ? mapped : mapped.filter((x) => x._st.g > 0 || x._st.p > 0 || x.uid === pid);
    const rows = filtered.sort((a, b) => (b._st.p - a._st.p) || (b._st.w - a._st.w)).slice(0, 20);
    const el = $('#pb');
    if (!el) return;
    el.className = '';
    el.innerHTML = rows.length
      ? `<ul class="lbl">${rows.map((x, i) => ctx.urow(x, `<em>${x._st.p}<small class="mut"> poin</small><br><small class="mut">${x._st.w} menang · ${x._st.g} main</small></em>`, ctx.rankBadge(i + 1))).join('')}</ul><p class="mut" style="font-size:12px">Ketuk pemain untuk melihat profilnya. Data dari ${r.src}. Level &amp; XP dihitung dari total semua game.</p>`
      : ctx.emptyBox('trophy-outline', 'Belum ada data peringkat untuk game ini. Mainkan satu pertandingan dulu!');
  } catch (e) {
    const el = $('#pb');
    if (el) el.textContent = ctx.errMsg(e);
  }
}

export async function openUserProfile(ctx, uid) {
  if (!uid || String(uid).startsWith('bot_')) return;
  ctx.panel('Profil pemain', `<div id="upb">${ctx.loadBox('Memuat profil pemain…')}</div>`);
  const pid = ctx.getPid(), ME = ctx.getME(), { db, doc, getDoc } = ctx.fb();
  try {
    let x = null;
    if (uid === pid && ME) x = { uid: pid, ...ME };
    else {
      const d = await getDoc(doc(db, 'players', uid));
      if (!d.exists()) {
        const el = $('#upb');
        if (el) el.innerHTML = ctx.emptyBox('account-alert-outline', 'Profil pemain tidak ditemukan.');
        return;
      }
      x = { uid: d.id, ...d.data() };
    }
    const g = x.games || 0, w = x.wins || 0, pts = x.points || 0;
    const wr = g ? Math.round((w * 100) / g) : 0;
    const lv = Math.floor(pts / 100) + 1;
    const ttl = ctx.titleOfLv(lv);
    const bio = (x.bio || '').trim();
    let isF = false;
    if (uid !== pid && !ctx.isGuest()) {
      const c = ctx.C.get('fr');
      if (c && Array.isArray(c.rows)) isF = c.rows.some((r) => r.uid === uid);
      else {
        try {
          const fd = await getDoc(doc(db, 'players', pid, 'friends', uid));
          isF = fd.exists();
        } catch {}
      }
    }
    const act = uid === pid
      ? `<button type="button" class="p" onclick="A.panel('pf')">${ctx.ic('account-edit')} Edit profil</button><button type="button" class="g" onclick="A.shareProfile()">${ctx.ic('share-variant')} Bagikan Kartu</button>`
      : ctx.isGuest() ? ''
      : isF ? `<button type="button" class="p" onclick="A.chat('${uid}')">${ctx.ic('chat-outline')} Kirim pesan</button>`
      : (ME && ME.username ? `<button type="button" class="g" onclick="A.befriend('${uid}')">${ctx.ic('account-plus')} Tambah teman</button>` : '');
    const el = $('#upb');
    if (!el) return;
    el.innerHTML = `<div class="uprof"><div class="avb">${ctx.avatar(x, 76)}<span class="lv">${ctx.caIc('stats_badges/badge_level_shield', 'lv-ic')}Lv ${lv}</span></div>
      <h3 class="upnm">${ctx.esc(x.name || 'Pemain')}${uid === pid ? ' (kamu)' : ''}</h3>
      <div class="mut" style="font-size:13px">${x.username ? `${ctx.caIc('stats_badges/badge_verified_at', 'vbadge')}${ctx.esc(x.username)}` : 'belum ada username'} · ${ttl}</div>
      <div class="ubio ${bio ? '' : 'empty-bio'}">${bio ? ctx.esc(bio) : 'Belum ada deskripsi profil.'}</div>
      <div class="stats">${[['stat_main', g, 'Main'], ['stat_menang', w, 'Menang'], ['stat_rasio', wr + '%', 'Rasio'], ['stat_poin', pts, 'Poin']].map(([i, v, l]) => `<div class="chip"><img class="stic" src="${ctx.CA}/stats_badges/${i}.svg" alt="" draggable="false"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      ${act ? `<div class="row" style="justify-content:center;margin-top:14px">${act}</div>` : ''}</div>`;
  } catch (e) {
    const el = $('#upb');
    if (el) el.textContent = ctx.errMsg(e);
  }
}

export function openProfile(ctx) {
  const ME = ctx.getME(), AU = ctx.getAU();
  ctx.setPcol(ME.color);
  const pcol = ME.color;
  const guest = ctx.isGuest(), curAv = ctx.avatarIdOf(ME);
  const wr = ME.games ? Math.round((ME.wins * 100) / ME.games) : 0;
  const bio = ME.bio || '';
  ctx.panel('Profil', `<div style="text-align:center"><span id="pav">${ctx.avatar(ME, 64)}</span><div class="mut" style="margin-top:6px;font-size:13px">${guest ? 'Akun Guest (Anonim)' : ctx.esc((AU && AU.email) || '')}</div></div>
  <div class="stats" style="margin-top:10px">${[['stat_main', ME.games, 'Main'], ['stat_menang', ME.wins, 'Menang'], ['stat_rasio', wr + '%', 'Rasio'], ['stat_poin', ME.points, 'Poin']].map(([i, v, l]) => `<div class="chip"><img class="stic" src="${ctx.CA}/stats_badges/${i}.svg" alt="" draggable="false"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
  <button type="button" class="g" style="width:100%;margin-top:8px" onclick="A.shareProfile()">${ctx.ic('card-account-details-outline')} Bagikan Kartu Profil</button>
  <label class="mut">Nickname</label><input id="pn" maxlength="14" value="${ctx.esc(ME.name)}">
  ${guest ? `<div class="card" style="margin:10px 0 6px;padding:12px"><b>Username &amp; Leaderboard terkunci</b><p class="mut" style="margin:4px 0 8px;font-size:13px">Akun Guest tidak dapat menambahkan username <code>@</code> dan tidak masuk ke papan peringkat. Hubungkan akun Google untuk membukanya.</p><button class="g" style="width:100%" onclick="A.linkGoogle()">${ctx.ic('google')} Hubungkan akun Google</button></div>`
    : `<label class="mut">Username (dibutuhkan untuk mencari &amp; menambah teman)</label><input id="pu" maxlength="17" autocapitalize="none" autocomplete="off" placeholder="@username" value="${ctx.esc(ME.username || '')}">`}
  <label class="mut" for="pbio">Deskripsi profil karakter (<span id="biocnt">${bio.length}</span>/160)</label><textarea id="pbio" maxlength="160" rows="3" placeholder="Ceritakan gaya main atau karakter favoritmu…" oninput="const c=document.getElementById('biocnt');if(c)c.textContent=this.value.length">${ctx.esc(bio)}</textarea>
  <label class="mut">Karakter avatar</label><div class="avs"><button type="button" class="avopt ${!curAv ? 'sel' : ''}" onclick="A.pickAv('initial',this)" title="Huruf inisial">${ctx.esc((ME.name || '?')[0].toUpperCase())}</button>${ctx.AVATARS.map(([id, l]) => `<button type="button" class="avopt ${curAv === id ? 'sel' : ''}" onclick="A.pickAv('${id}',this)" aria-label="${l}" title="${l}"><img src="${ctx.CA}/avatars/${id}.svg" alt="" draggable="false"></button>`).join('')}</div>
  <label class="mut">Warna avatar</label><div class="cols">${ctx.COLORS.map((c) => `<button class="sw ${c === pcol ? 'sel' : ''}" style="background:${c}" onclick="A.pick('${c}',this)" aria-label="${c}"></button>`).join('')}</div>
  <p class="mut">${ME.games} main · ${ME.wins} menang · ${wr}% rasio · ${ME.points} poin${guest ? ' (tidak masuk leaderboard)' : ''}</p><button class="p" onclick="A.saveP()">${ctx.ic('content-save')} Simpan</button><div id="perr" style="margin-top:8px;font-size:14px"></div>
  <button style="margin-top:10px;width:100%" onclick="A.logout()">${ctx.ic('logout')} Keluar akun</button>`);
}

export function pickColor(ctx, c, b) {
  ctx.setPcol(c);
  document.querySelectorAll('.sw').forEach((x) => x.classList.toggle('sel', x === b));
  const pv = $('#pav');
  if (pv) pv.innerHTML = ctx.avatar({ ...ctx.getME(), color: c }, 64);
}

export function pickAvatar(ctx, id, b) {
  ctx.st.set('avatar', id);
  document.querySelectorAll('.avopt').forEach((x) => x.classList.toggle('sel', x === b));
  const pv = $('#pav');
  const ME = ctx.getME();
  if (pv) pv.innerHTML = ctx.avatar({ ...ME, color: ctx.getPcol() || ME.color }, 64);
  ctx.render();
}

export async function saveProfile(ctx) {
  const guest = ctx.isGuest();
  const nm = $('#pn').value.trim();
  const puEl = $('#pu');
  const un = !guest && puEl ? puEl.value.trim().toLowerCase().replace(/^(?!@)(?=.)/, '@') : '';
  const bio = ($('#pbio') ? $('#pbio').value : '').trim().slice(0, 160);
  const e = $('#perr');
  const ME = ctx.getME(), old = ME.username || '', pcol = ctx.getPcol(), pid = ctx.getPid();
  const err = (m) => { e.style.color = 'var(--R)'; e.textContent = m; };
  if (!nm || nm.length > 14) return err('Nickname wajib diisi (maks. 14 karakter)');
  if (un && !ctx.UNRE.test(un)) return err('Username diawali @, lalu 3–16 huruf kecil, angka, atau _');
  if (!guest && !un && old) return err('Username tidak bisa dikosongkan, hanya bisa diganti');
  e.style.color = '';
  e.textContent = 'Menyimpan…';
  const { db, doc, setDoc, runTransaction } = ctx.fb();
  try {
    let nextME;
    if (!guest && un && un !== old) {
      await runTransaction(db, async (t) => {
        const nr = doc(db, 'usernames', un);
        const n = await t.get(nr);
        if (n.exists() && n.data().uid !== pid) throw 'Username sudah dimiliki pemain lain';
        if (!n.exists()) t.set(nr, { uid: pid });
        t.set(doc(db, 'players', pid), { name: nm, color: pcol, username: un, bio }, { merge: true });
        if (old) t.delete(doc(db, 'usernames', old));
      });
      nextME = { ...ME, name: nm, color: pcol, username: un, bio };
    } else {
      await setDoc(doc(db, 'players', pid), { name: nm, color: pcol, bio }, { merge: true });
      nextME = { ...ME, name: nm, color: pcol, bio };
    }
    ctx.setME(nextME);
    ctx.C.set('me', nextME);
    ctx.C.set('fr', null);
    ctx.C.set('lb', null);
    ctx.bump();
    e.style.color = 'var(--G)';
    e.textContent = 'Tersimpan';
    if (!ctx.getRoom()) ctx.render();
  } catch (x) {
    err(ctx.errMsg(x));
  }
}
