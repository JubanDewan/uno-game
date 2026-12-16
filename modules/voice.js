// Card+ Online — Lazy Voice Chat Controller (LiveKit WebRTC)
export const VOICE_API = 'https://uno-game-voice.jubandewan.workers.dev';

export function createVoiceController(ctx) {
  let vLK = null, vRoom = null, vOn = false, vMuted = false, vBusy = false, vSess = 0;
  let speakers = new Set(), vPeers = new Set();

  async function loadLK() {
    if (vLK) return vLK;
    const bad = [];
    for (const u of ['https://cdn.jsdelivr.net/npm/livekit-client@2/dist/livekit-client.esm.mjs', 'https://esm.sh/livekit-client@2']) {
      try {
        vLK = await import(u);
        return vLK;
      } catch {
        bad.push(new URL(u).host);
      }
    }
    throw new Error('Library voice gagal dimuat (' + bad.join(', ') + ')');
  }

  const voiceBtns = () => vBusy
    ? `<button class="ib" disabled aria-label="Menghubungkan voice">${ctx.ic('loading mdi-spin')}</button>`
    : !vOn
      ? `<button class="ib" onclick="A.voice()" aria-label="Gabung voice" title="Gabung voice">${ctx.ic('microphone')}</button>`
      : `<button class="ib ${vMuted ? 'vm' : 'von'}" onclick="A.voice()" aria-label="${vMuted ? 'Aktifkan mikrofon' : 'Matikan mikrofon'}" title="${vMuted ? 'Aktifkan mikrofon' : 'Matikan mikrofon'}">${ctx.ic(vMuted ? 'microphone-off' : 'microphone')}</button><button class="ib" onclick="A.vleave()" aria-label="Keluar voice" title="Keluar voice">${ctx.ic('phone-hangup')}</button>`;

  const updVoice = () => {
    const g = document.querySelector('#vgrp');
    if (g) g.innerHTML = voiceBtns();
  };

  const updSpeak = () => {
    document.querySelectorAll('[data-u]').forEach((e) => e.classList.toggle('spk', speakers.has(e.dataset.u)));
  };

  function updPeers() {
    vPeers = new Set(vRoom ? [...vRoom.remoteParticipants.values()].map((p) => p.identity) : []);
    if (vOn) vPeers.add(ctx.getPid());
    if (ctx.getRoom() && ctx.getState()) ctx.render();
  }

  function voiceCleanup() {
    vRoom = null;
    vOn = false;
    vMuted = false;
    vBusy = false;
    speakers = new Set();
    vPeers = new Set();
    ctx.BGM.setVoiceDuck(false);
    const c = document.querySelector('#vc');
    if (c) c.innerHTML = '';
    updVoice();
    updSpeak();
  }

  function voiceLeave() {
    vSess++;
    const r = vRoom;
    vRoom = null;
    if (r) {
      try { r.disconnect(); } catch {}
    }
    voiceCleanup();
  }

  async function voiceJoin() {
    const room = ctx.getRoom(), S = ctx.getState();
    if (vBusy || vOn || !room || !S) return;
    if (!VOICE_API) {
      ctx.toast('Voice belum disiapkan: isi VOICE_API di modules/voice.js (lihat voice-worker.js)');
      return;
    }
    const my = ++vSess;
    const code = room;
    vBusy = true;
    updVoice();
    try {
      const auth = ctx.getAuth();
      const [lk, idt] = await Promise.all([loadLK(), auth.currentUser.getIdToken()]);
      const r = await fetch(VOICE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idt },
        body: JSON.stringify({ room: code })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Token ditolak (' + r.status + ')');
      const rm = new lk.Room({ audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const E = lk.RoomEvent;
      rm.on(E.TrackSubscribed, (t) => {
        if (t.kind === 'audio') {
          const vc = document.querySelector('#vc');
          if (vc) vc.appendChild(t.attach());
        }
      });
      rm.on(E.TrackUnsubscribed, (t) => t.detach().forEach((e) => e.remove()));
      rm.on(E.ActiveSpeakersChanged, (sp) => {
        speakers = new Set(sp.map((x) => x.identity));
        updSpeak();
      });
      rm.on(E.ParticipantConnected, updPeers);
      rm.on(E.ParticipantDisconnected, updPeers);
      rm.on(E.Disconnected, () => {
        if (vRoom === rm) {
          voiceCleanup();
          if (ctx.getRoom() && ctx.getState()) ctx.render();
        }
      });
      await rm.connect(j.url, j.token);
      if (my !== vSess || ctx.getRoom() !== code) {
        rm.disconnect();
        return;
      }
      vRoom = rm;
      vOn = true;
      vMuted = false;
      ctx.BGM.setVoiceDuck(true);
      await rm.startAudio().catch(() => {});
      try {
        await rm.localParticipant.setMicrophoneEnabled(true);
      } catch {
        vMuted = true;
        ctx.toast('Mikrofon tidak bisa dipakai — kamu hanya mendengarkan');
      }
      updPeers();
    } catch (e) {
      ctx.toast('Voice gagal: ' + (e.message || e));
    } finally {
      if (my === vSess) {
        vBusy = false;
        updVoice();
      }
    }
  }

  async function voiceMute() {
    if (!vRoom) return;
    try {
      await vRoom.localParticipant.setMicrophoneEnabled(vMuted);
      vMuted = !vMuted;
    } catch {
      ctx.toast('Mikrofon tidak bisa dipakai');
    }
    updVoice();
  }

  return {
    voiceBtns,
    updVoice,
    updSpeak,
    updPeers,
    voiceCleanup,
    voiceLeave,
    voiceJoin,
    voiceMute,
    toggle: () => (vOn ? voiceMute() : voiceJoin()),
    getSpeakers: () => speakers,
    getVPeers: () => vPeers,
    isVoiceOn: () => vOn,
    isVoiceBusy: () => vBusy
  };
}
