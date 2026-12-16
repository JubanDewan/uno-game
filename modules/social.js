// Card+ Online — Lazy Social, Friends, Statuses, DM Chat, Room Chat & Invite Module
import { gameOfState } from '../games/registry.js?v=102';

export const STATUS_TTL = 24 * 60 * 60 * 1000;
const $ = (s) => document.querySelector(s);

const relTime = (ts) => {
  const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (m < 1) return 'Baru saja';
  if (m < 60) return m + ' mnt lalu';
  return Math.floor(m / 60) + ' jam lalu';
};

const remTime = (exp) => {
  const ms = Math.max(0, exp - Date.now()), m = Math.ceil(ms / 60000);
  return m < 60 ? 'sisa ' + m + ' mnt' : 'sisa ' + Math.ceil(m / 60) + ' jam';
};

export async function listFriends(ctx) {
  const el = $('#fl');
  if (!el) return;
  try {
    const f = await ctx.getFriends();
    const ids = new Set(f.rows.map((r) => r.uid));
    const inbox = ctx.getInbox();
    const reqs = Object.values(inbox).filter((x) => x.type === 'friend');
    const invs = Object.values(inbox).filter((x) => x.type === 'invite');
    let h = '';
    if (invs.length) {
      h += `<h4>Undangan bermain</h4><ul class="lbl">${invs.map((x) => `<li><button type="button" class="urow-btn" onclick="A.viewProf('${x.from}')"><span><b>${ctx.esc(x.name)}</b><small class="mut">Mengundangmu bermain ${ctx.esc(x.modeLabel || ctx.modeName(x.mode))} (${ctx.esc(x.room || '')})</small></span></button><button class="g" onclick="A.acceptInvite('${x.key}')">Terima</button><button onclick="A.declineInvite('${x.key}')">Tolak</button></li>`).join('')}</ul>`;
    }
    if (reqs.length) {
      h += `<h4>Permintaan teman</h4><ul class="lbl">${reqs.map((x) => `<li><button type="button" class="urow-btn" onclick="A.viewProf('${x.from}')"><span><b>${ctx.esc(x.name)}</b><small class="mut">${ctx.esc(x.username)} ${ctx.esc(x.text)}</small></span></button>${ids.has(x.from) ? '' : `<button class="p" onclick="A.befriend('${x.from}')">Tambahkan balik</button>`}<button onclick="A.dismiss('${x.key}')">${ids.has(x.from) ? 'OK' : 'Abaikan'}</button></li>`).join('')}</ul>`;
    }
    h += '<h4>Daftar teman</h4>' + (f.rows.length
      ? `<ul class="lbl">${f.rows.map((x) => ctx.urow(x, `<button onclick="A.chat('${x.uid}')">${ctx.ic('chat-outline')} Chat${inbox['c_' + x.uid] ? '<span class="dot">●</span>' : ''}</button><button onclick="A.unfriend('${x.uid}')" aria-label="Hapus ${ctx.esc(x.name)}">${ctx.ic('account-remove-outline')}</button>`)).join('')}</ul><p class="mut" style="font-size:12px">Ketuk nama/avatar untuk melihat profil. Data dari ${f.src}. Chat &amp; undangan aktif setelah saling menambahkan.</p>`
      : ctx.emptyBox('account-group-outline', 'Belum ada teman. Cari username @temanmu di atas untuk mulai bermain bareng!'));
    el.className = '';
    el.innerHTML = h;
  } catch (e) {
    el.textContent = ctx.errMsg(e);
  }
}

export function renderStatuses(ctx, docs) {
  const el = $('#stlist');
  if (!el) return;
  const pid = ctx.getPid(), { db, doc, deleteDoc } = ctx.fb();
  const now = Date.now(), active = [];
  docs.forEach((d) => {
    const s = { id: d.id, ...d.data() };
    const exp = s.exp || ((s.ts || 0) + STATUS_TTL);
    if (exp > now) active.push({ ...s, exp });
    else if (s.uid === pid) deleteDoc(doc(db, 'statuses', d.id)).catch(() => {});
  });
  el.innerHTML = active.length
    ? active.map((s) => `<article class="stcard"><div class="sthead"><button type="button" class="urow-btn" onclick="A.viewProf('${s.uid}')">${ctx.avatar({ uid: s.uid, name: s.name, color: s.color }, 36)}<span><b>${ctx.esc(s.name)}${s.uid === pid ? ' (kamu)' : ''}</b><small class="mut">${s.username ? `${ctx.caIc('stats_badges/badge_verified_at', 'vbadge')}${ctx.esc(s.username)} · ` : ''}${relTime(s.ts)} · ${remTime(s.exp)}</small></span></button>${s.uid === pid ? `<button type="button" class="stdel" onclick="A.delStatus('${s.id}')" aria-label="Hapus status" title="Hapus status">${ctx.ic('trash-can-outline')}</button>` : ''}</div><p class="sttxt">${ctx.esc(s.text)}</p></article>`).join('')
    : ctx.emptyBox('post-outline', 'Belum ada status aktif dalam 24 jam terakhir. Jadilah yang pertama menulis status!');
}

export function listenStatuses(ctx) {
  ctx.stopSubPnl();
  const { db, collection, query, orderBy, limit, onSnapshot } = ctx.fb();
  const unsub = onSnapshot(query(collection(db, 'statuses'), orderBy('exp', 'desc'), limit(40)), (sn) => {
    renderStatuses(ctx, sn.docs);
  }, (e) => {
    const el = $('#stlist');
    if (el) el.innerHTML = `<div class="mut" style="color:var(--R)">${ctx.esc(ctx.errMsg(e))}</div>`;
  });
  ctx.setStUn(unsub);
}

export function openSocial(ctx, sub = ctx.getSocialTab() || 'fr') {
  const nextSub = sub === 'st' ? 'st' : 'fr';
  ctx.setSocialTab(nextSub);
  const guest = ctx.isGuest(), NB = ctx.getNB(), ME = ctx.getME();
  const tabs = `<div class="tabs"><button type="button" class="${nextSub === 'fr' ? 'p' : ''}" onclick="A.social('fr')">${ctx.ic('account-group')} Teman${NB ? `<span class="dot">${NB}</span>` : ''}</button><button type="button" class="${nextSub === 'st' ? 'p' : ''}" onclick="A.social('st')">${ctx.ic('post-outline')} Sosial</button></div>`;
  if (nextSub === 'fr') {
    ctx.panel('Sosial', `${tabs}${guest ? `<div class="card" style="margin:0 0 8px"><b>Mode Guest</b><p class="mut" style="margin:4px 0 10px;font-size:14px">Akun Guest tidak bisa membuat username <code>@</code> untuk dicari pemain lain. Hubungkan Google untuk memakai fitur teman penuh.</p><button class="g" onclick="A.linkGoogle()">${ctx.ic('google')} Hubungkan Google</button></div>` : ME.username ? `<div class="row"><input id="fq" placeholder="Cari username, mis. @budi" autocapitalize="none" autocomplete="off" onkeydown="if(event.key==='Enter')A.find()"><button class="p" onclick="A.find()">${ctx.ic('magnify')} Cari</button></div>` : `<div class="card" style="margin:0 0 8px"><b>Atur username dulu</b><p class="mut" style="margin:4px 0 10px;font-size:14px">Username (berawalan @) dibutuhkan untuk mencari dan menambah teman.</p><button class="p" onclick="A.panel('pf')">${ctx.ic('account-edit')} Atur username</button></div>`}<div id="fres" style="margin-top:8px"></div><div id="fl" style="margin-top:8px">${ctx.loadBox('Memuat daftar teman…')}</div>`);
    listFriends(ctx);
  } else {
    const composer = guest
      ? `<div class="card" style="margin:0 0 10px"><b>Login untuk membuat status</b><p class="mut" style="margin:4px 0 10px;font-size:13px">Akun Guest hanya dapat melihat status pemain lain. Hubungkan Google untuk menulis status 24 jam.</p><button class="g" onclick="A.linkGoogle()">${ctx.ic('google')} Hubungkan Google</button></div>`
      : `<div class="stbox"><textarea id="stinp" maxlength="200" rows="2" placeholder="Tulis status atau ajakan main… (hilang otomatis dalam 24 jam)" oninput="A.stCnt()"></textarea><div class="stfoot"><small id="stcnt" class="mut">0/200 · hilang 24 jam</small><button type="button" class="p" onclick="A.postStatus()">${ctx.ic('send')} Bagikan</button></div></div>`;
    ctx.panel('Sosial', `${tabs}${composer}<div id="stlist" style="margin-top:10px">${ctx.loadBox('Memuat status terbaru…')}</div>`);
    listenStatuses(ctx);
  }
}

export async function openChat(ctx, uid) {
  const { db, doc, getDoc, collection, query, orderBy, limit, onSnapshot } = ctx.fb();
  const inbox = ctx.getInbox(), pid = ctx.getPid();
  let f = (ctx.C.get('fr') || { rows: [] }).rows.find((r) => r.uid === uid) || (inbox['c_' + uid] && { name: inbox['c_' + uid].name });
  if (!f) {
    try {
      const d = await getDoc(doc(db, 'players', uid));
      f = d.exists() ? d.data() : { name: 'Teman' };
    } catch {
      f = { name: 'Teman' };
    }
  }
  ctx.setChatWith(uid);
  ctx.delInbox('c_' + uid);
  ctx.stopChatUn();
  ctx.panel('Chat · ' + ctx.esc(f.name), `<div id="cm" class="cm mut">Memuat…</div><div class="row" style="margin-top:8px"><input id="ci" maxlength="300" placeholder="Tulis pesan…" autocomplete="off" onkeydown="if(event.key==='Enter')A.send('${uid}')"><button id="csend" class="p" data-sfx="none" onclick="A.send('${uid}')">Kirim</button></div><div id="ch" class="mut" style="font-size:12px;margin-top:6px"></div>`);
  ctx.syncChatCdUI();
  try {
    const g = await getDoc(doc(db, 'players', uid, 'friends', pid));
    if (!g.exists() && $('#ch')) $('#ch').textContent = 'Chat aktif setelah ' + f.name + ' menambahkanmu kembali.';
  } catch {}
  let cf = true;
  const unsub = onSnapshot(query(collection(db, 'chats', [pid, uid].sort().join('_'), 'msgs'), orderBy('ts', 'desc'), limit(50)), (sn) => {
    const el = $('#cm');
    if (!el || ctx.getChatWith() !== uid) return;
    const ms = sn.docs.map((d) => d.data()).reverse();
    if (!cf && sn.docChanges().some((c) => c.type === 'added' && c.doc.data().from !== pid)) ctx.sfx('chat');
    cf = false;
    el.className = 'cm';
    el.innerHTML = ms.length
      ? ms.map((m) => `<div class="msg ${m.from === pid ? 'out' : ''}">${ctx.esc(m.text)}</div>`).join('')
      : ctx.emptyBox('chat-outline', 'Belum ada pesan. Kirim sapaan pertamamu!');
    el.scrollTop = el.scrollHeight;
  }, (e) => {
    const el = $('#cm');
    if (el) el.textContent = ctx.errMsg(e);
  });
  ctx.setChatUn(unsub);
}

export function renderRC(ctx) {
  const el = $('#rcm');
  if (!el) return;
  const pid = ctx.getPid(), rcMsgs = ctx.getRcMsgs();
  el.className = 'cm';
  el.innerHTML = rcMsgs.length
    ? rcMsgs.map((m) => {
        const em = m.emote && ctx.EMOTES.some((x) => x[0] === m.emote)
          ? `<img class="emomsg" src="${ctx.IG}/emotes/emote_${m.emote}.svg" alt="${ctx.esc(m.text || m.emote)}">`
          : ctx.esc(m.text);
        return `<div class="msg ${m.from === pid ? 'out' : ''}">${m.from === pid ? '' : `<small class="mut">${ctx.esc(m.name)}</small>`}${em}</div>`;
      }).join('')
    : ctx.emptyBox('chat-processing-outline', 'Belum ada pesan. Sapa pemain lain di room ini!');
  el.scrollTop = el.scrollHeight;
}

export function openRoomChat(ctx) {
  ctx.stopChatUn();
  ctx.setChatWith(null);
  const emoStrip = `<div class="emobar" role="group" aria-label="Reaksi cepat">${ctx.EMOTES.map(([id, l]) => `<button type="button" onclick="A.emote('${id}')" aria-label="Kirim reaksi ${l}" title="${l}"><img src="${ctx.IG}/emotes/emote_${id}.svg" alt="" draggable="false"></button>`).join('')}</div>`;
  ctx.panel('Chat room ' + ctx.esc(ctx.getRoom()), `<div id="rcm" class="cm mut">Memuat…</div>${emoStrip}<div class="row" style="margin-top:4px"><input id="rci" maxlength="200" placeholder="Tulis pesan…" autocomplete="off" onkeydown="if(event.key==='Enter')A.rsend()"><button id="rcsend" class="p" data-sfx="none" onclick="A.rsend()">Kirim</button></div><div class="mut" style="font-size:12px;margin-top:6px">Riwayat chat dihapus saat room ditutup · Cooldown kirim 1 detik.</div>`);
  ctx.setRcOpen(true);
  ctx.resetRcUnread();
  renderRC(ctx);
  ctx.syncChatCdUI();
}

export async function openInviteModal(ctx) {
  const room = ctx.getRoom(), S = ctx.getState();
  if (!room || !S) return;
  if (ctx.isGuest()) {
    ctx.toast('Hubungkan akun Google dulu untuk mengundang teman');
    return;
  }
  ctx.panel('Undang teman ke room ' + ctx.esc(room), `<div class="invbox"><div class="mut" style="font-size:12.5px;margin-bottom:8px"><b>Link undangan instan</b> — teman yang klik link ini langsung bergabung${S.locked ? ' tanpa perlu memasukkan password' : ''}.</div><div class="row"><button type="button" class="p" style="flex:1" onclick="A.copyLink(this)">${ctx.ic('link-variant')} Salin link</button><button type="button" class="g" style="flex:1" onclick="A.shareLink(this)">${ctx.ic('share-variant')} Bagikan</button></div></div>
  <p class="mut" style="margin:12px 0 10px;font-size:13px">Atau kirim undangan ke teman dalam aplikasi (Mode: <b>${ctx.esc(ctx.modeRuleLabel(S.mode, S.rules, gameOfState(S), S.domRules))}</b>):</p><div id="invl">${ctx.loadBox('Memuat daftar teman…')}</div>`);
  try {
    const f = await ctx.getFriends(), el = $('#invl');
    if (!el) return;
    if (!f.rows.length) {
      el.innerHTML = ctx.emptyBox('account-plus-outline', 'Belum ada teman di daftarmu. Tambahkan teman lewat tab <b>Sosial</b> dulu.');
      return;
    }
    el.className = '';
    el.innerHTML = `<ul class="lbl">${f.rows.map((x) => {
      const inRoom = S.pids && S.pids.includes(x.uid);
      return ctx.urow(x, inRoom ? '<span class="mut" style="flex:none">sudah di room</span>' : `<button class="p" id="ib_${x.uid}" onclick="A.sendInvite('${x.uid}')">${ctx.ic('send')} Undang</button>`);
    }).join('')}</ul>`;
  } catch (e) {
    const el = $('#invl');
    if (el) el.textContent = ctx.errMsg(e);
  }
}

export function showNextInvite(ctx) {
  const queue = ctx.getInviteQueue();
  if (ctx.isInviteShowing() || !queue.length) return;
  const x = queue.shift();
  const inbox = ctx.getInbox();
  if (!inbox[x.key]) {
    showNextInvite(ctx);
    return;
  }
  const d = $('#dlg');
  if (d.firstChild) {
    queue.unshift(x);
    return;
  }
  ctx.setInviteShowing(true);
  const sender = ctx.esc(x.name || 'Teman');
  const mLabel = ctx.esc(x.modeLabel || ctx.modeName(x.mode));
  const rCode = x.room || '', rInv = x.inv || '';
  const close = () => {
    document.removeEventListener('keydown', kd);
    d.innerHTML = '';
    ctx.setInviteShowing(false);
    setTimeout(() => showNextInvite(ctx), 200);
  };
  const kd = (e) => {
    if (e.key === 'Escape') {
      declineInvite(ctx, x.key, true);
      close();
    }
  };
  d.innerHTML = `<div class="dov" role="dialog" aria-modal="true" aria-labelledby="ivt"><div class="dbox">
    <div class="dic">${ctx.ic('email-open')}</div>
    <h3 id="ivt">Undangan Bermain</h3>
    <p>Anda diundang oleh <b>${sender}</b> untuk bermain <b>${mLabel}</b></p>
    <div class="drow"><button id="ivno">Tolak</button><button id="ivyes" class="g">Terima</button></div>
  </div></div>`;
  d.querySelector('#ivno').onclick = () => { close(); declineInvite(ctx, x.key); };
  d.querySelector('#ivyes').onclick = () => { close(); acceptInvite(ctx, x.key, rCode, rInv); };
  document.addEventListener('keydown', kd);
  ctx.sfx('turn');
}

export async function postStatus(ctx) {
  if (ctx.isGuest()) { ctx.toast('Hubungkan akun Google dulu untuk menulis status'); return; }
  const inp = $('#stinp');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return ctx.toast('Tulis teks status terlebih dahulu');
  if (text.length > 200) return ctx.toast('Status maksimal 200 karakter');
  const ts = Date.now(), exp = ts + STATUS_TTL;
  inp.value = '';
  const cnt = $('#stcnt');
  if (cnt) cnt.textContent = '0/200 · hilang 24 jam';
  const { db, collection, addDoc } = ctx.fb();
  const pid = ctx.getPid(), ME = ctx.getME();
  try {
    await addDoc(collection(db, 'statuses'), { uid: pid, name: ME.name, username: ME.username || '', color: ME.color || '#2560cc', text, ts, exp });
    ctx.sfx('chat', { pitch: 1.08 });
    ctx.toast('Status dibagikan (aktif 24 jam)');
  } catch (e) {
    inp.value = text;
    if (cnt) cnt.textContent = `${text.length}/200 · hilang 24 jam`;
    ctx.toast(ctx.errMsg(e));
  }
}

export async function delStatus(ctx, id) {
  if (!id) return;
  const { db, doc, deleteDoc } = ctx.fb();
  try {
    await deleteDoc(doc(db, 'statuses', id));
    ctx.toast('Status dihapus');
  } catch (e) {
    ctx.toast(ctx.errMsg(e));
  }
}

export async function findAndShowUser(ctx) {
  if (ctx.isGuest()) { ctx.toast('Hubungkan akun Google dulu'); return; }
  const el = $('#fres');
  el.style.color = '';
  el.textContent = 'Mencari…';
  try {
    const x = await ctx.findUser($('#fq').value);
    const c = ctx.C.get('fr');
    const isF = c && c.rows.some((r) => r.uid === x.uid);
    el.innerHTML = `<ul class="lbl">${ctx.urow(x, isF ? '<span class="mut" style="flex:none">sudah berteman</span>' : `<button class="p" onclick="A.befriend('${x.uid}')">Tambah</button>`)}</ul>`;
    ctx.PN().__f = x;
  } catch (e) {
    el.style.color = 'var(--R)';
    el.textContent = ctx.errMsg(e);
  }
}

export async function sendInvite(ctx, uid) {
  const room = ctx.getRoom(), S = ctx.getState();
  if (!room || !S) return;
  const code = room, btn = $(`#ib_${uid}`);
  if (btn) btn.disabled = true;
  const { db, doc, getDoc, setDoc } = ctx.fb();
  const pid = ctx.getPid(), ME = ctx.getME();
  try {
    if (!(await ctx.waitRoomReady(code))) throw 'Gagal menyiapkan room';
    if (ctx.getRoom() !== code || !ctx.getState()) return;
    const g = await getDoc(doc(db, 'players', uid, 'friends', pid));
    if (!g.exists()) throw 'Temanmu belum menambahkanmu balik sebagai teman';
    const ml = ctx.modeRuleLabel(S.mode, S.rules, gameOfState(S), S.domRules);
    await setDoc(doc(db, 'players', uid, 'inbox', 'i_' + pid), {
      type: 'invite',
      from: pid,
      name: ME.name,
      username: ME.username || '',
      room: code,
      inv: (S && S.inv) || '',
      game: gameOfState(S),
      mode: S.mode || 'classic',
      rules: ctx.isHouseRules(S) ? 'house' : 'standard',
      modeLabel: ml,
      text: `mengundangmu bermain ${ml} (${code})`,
      ts: Date.now()
    });
    ctx.toast('Undangan terkirim!');
    if (btn) btn.innerHTML = ctx.ic('check') + ' Terkirim';
  } catch (e) {
    if (btn) btn.disabled = false;
    ctx.toast(ctx.errMsg(e));
  }
}

export async function acceptInvite(ctx, k, fallbackRoom = '', fallbackInv = '') {
  const inbox = ctx.getInbox();
  const x = inbox[k];
  const code = (x && x.room) || fallbackRoom;
  const inv = (x && x.inv) || fallbackInv || '';
  ctx.delInbox(k);
  delete inbox[k];
  ctx.syncInboxCount();
  if (ctx.PN().innerHTML) ctx.closePanel();
  if (!code) return ctx.toast('Kode room undangan tidak valid');
  await ctx.joinCode(code, { inv, fromLink: !!inv });
}

export function declineInvite(ctx, k, silent = false) {
  const inbox = ctx.getInbox();
  ctx.delInbox(k);
  delete inbox[k];
  ctx.syncInboxCount();
  if (!silent) ctx.toast('Undangan ditolak');
  if ($('#fl')) listFriends(ctx);
}

export async function unfriend(ctx, uid) {
  const { db, doc, deleteDoc } = ctx.fb();
  try {
    await deleteDoc(doc(db, 'players', ctx.getPid(), 'friends', uid));
    const c = ctx.C.get('fr');
    if (c) {
      c.rows = c.rows.filter((r) => r.uid !== uid);
      ctx.C.set('fr', c);
    }
    listFriends(ctx);
  } catch (e) {
    ctx.toast(ctx.errMsg(e));
  }
}

export async function sendDm(ctx, uid) {
  const el = $('#ci'), t = el ? el.value.trim() : '';
  if (!t) return;
  if (!ctx.checkDmCd()) return;
  ctx.startDmCd();
  el.value = '';
  const ts = Date.now();
  ctx.sfx('chat', { pitch: 1.06 });
  const { db, doc, setDoc, collection, addDoc } = ctx.fb();
  const pid = ctx.getPid(), ME = ctx.getME();
  try {
    await addDoc(collection(db, 'chats', [pid, uid].sort().join('_'), 'msgs'), { from: pid, text: t, ts });
    await setDoc(doc(db, 'players', uid, 'inbox', 'c_' + pid), { type: 'chat', from: pid, name: ME.name, username: ME.username || '', text: t.slice(0, 80), ts });
  } catch (e) {
    ctx.toast(ctx.errMsg(e));
  }
}

export function dismissInbox(ctx, k) {
  const inbox = ctx.getInbox();
  ctx.delInbox(k);
  delete inbox[k];
  ctx.syncInboxCount();
  listFriends(ctx);
}

export async function befriend(ctx, uid) {
  if (ctx.isGuest()) { ctx.toast('Hubungkan akun Google dulu untuk menambah teman'); return; }
  const ME = ctx.getME();
  if (!ME.username) { ctx.toast('Atur username dulu untuk menambah teman'); return; }
  const { db, doc, getDoc, setDoc } = ctx.fb();
  const pid = ctx.getPid();
  let x = ctx.PN().__f && ctx.PN().__f.uid === uid ? ctx.PN().__f : null;
  try {
    if (!x) {
      const d = await getDoc(doc(db, 'players', uid));
      if (!d.exists()) throw 'Pengguna tidak ditemukan';
      x = { uid, ...d.data() };
    }
    await setDoc(doc(db, 'players', pid, 'friends', uid), { uid });
    const c = ctx.C.get('fr');
    if (c && !c.rows.some((r) => r.uid === uid)) {
      c.rows.push(x);
      ctx.C.set('fr', c);
    }
    await setDoc(doc(db, 'players', uid, 'inbox', 'f_' + pid), { type: 'friend', from: pid, name: ME.name, username: ME.username || '', text: 'menambahkanmu sebagai teman', ts: Date.now() }).catch(() => {});
    ctx.delInbox('f_' + uid);
    ctx.toast('Berteman dengan ' + x.name + ', notifikasi terkirim');
    ctx.sfx('join');
    const f = $('#fres');
    if (f) f.textContent = '';
    listFriends(ctx);
    if ($('#upb')) ctx.openUserProfile(uid);
  } catch (e) {
    ctx.toast(ctx.errMsg(e));
  }
}
