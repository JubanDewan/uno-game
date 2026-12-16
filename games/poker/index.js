// Card+ Poker — Fine-Grained Lazy Game Module Entry (Capsa Banting + Cangkulan)
// Only shared.js loads upfront when entering Poker. Engines, tabletop UIs, 3D FX/SFX, Bot AI & Guide all load independently on-demand!
import * as shared from './shared.js?v=102';
import { ensureGameCss } from '../registry.js?v=102';

let capsaEngine = null, capsaEngineP = null;
let capsaUi = null, capsaUiP = null;
let cangkulanMod = null, cangkulanP = null;
let cangkulanUi = null, cangkulanUiP = null;
let fxMod = null, fxP = null;
let botMod = null, botP = null;
let guideMod = null, guideP = null;
let notify = () => {};

export function setPokerLoadListener(fn) {
  if (typeof fn === 'function') notify = fn;
}

const pokerModule = {
  id: 'poker',
  name: 'Kartu Poker',
  shared,
  get engine() { return capsaEngine; },
  get capsaUi() { return capsaUi; },
  get cangkulan() { return cangkulanMod; },
  get cangkulanUi() { return cangkulanUi; },
  get fx() { return fxMod; },
  get sfx() { return fxMod ? { capsaAudio: fxMod.capsaAudio } : null; },
  get bot() { return botMod; },
  get guide() { return guideMod; },

  loadCapsaEngine(ver = '102') {
    if (capsaEngine) return Promise.resolve(capsaEngine);
    return capsaEngineP || (capsaEngineP = import(`./engine.js?v=${ver}`).then((m) => { capsaEngine = m; notify('poker_capsa_engine'); return m; }).catch((e) => { capsaEngineP = null; throw e; }));
  },
  loadCapsaUi(ver = '102') {
    if (capsaUi) return Promise.resolve(capsaUi);
    return capsaUiP || (capsaUiP = this.loadCapsaEngine(ver).then(() => import(`./capsa-ui.js?v=${ver}`)).then((m) => { capsaUi = m; notify('poker_capsa_ui'); return m; }).catch((e) => { capsaUiP = null; throw e; }));
  },
  loadCangkulanEngine(ver = '102') {
    if (cangkulanMod) return Promise.resolve(cangkulanMod);
    return cangkulanP || (cangkulanP = import(`./cangkulan.js?v=${ver}`).then((m) => { cangkulanMod = m; notify('poker_cangkulan_engine'); return m; }).catch((e) => { cangkulanP = null; throw e; }));
  },
  loadCangkulanUi(ver = '102') {
    if (cangkulanUi) return Promise.resolve(cangkulanUi);
    return cangkulanUiP || (cangkulanUiP = this.loadCangkulanEngine(ver).then(() => import(`./cangkulan-ui.js?v=${ver}`)).then((m) => { cangkulanUi = m; notify('poker_cangkulan_ui'); return m; }).catch((e) => { cangkulanUiP = null; throw e; }));
  },
  loadFx(ver = '102') {
    if (fxMod) return Promise.resolve(fxMod);
    return fxP || (fxP = Promise.all([
      ensureGameCss(`games/poker/capsa-fx.css?v=${ver}`),
      import(`./capsa-fx.js?v=${ver}`)
    ]).then(([, m]) => { fxMod = m; notify('poker_fx'); return m; }).catch((e) => { fxP = null; throw e; }));
  },
  loadBot(ver = '102') {
    if (botMod) return Promise.resolve(botMod);
    return botP || (botP = import(`./bot.js?v=${ver}`).then((m) => { botMod = m; notify('poker_bot'); return m; }).catch((e) => { botP = null; throw e; }));
  },
  loadGuide(ver = '102') {
    if (guideMod) return Promise.resolve(guideMod);
    return guideP || (guideP = import(`./guide.js?v=${ver}`).then((m) => { guideMod = m; notify('poker_guide'); return m; }).catch((e) => { guideP = null; throw e; }));
  },
  // Convenience wrapper: load exactly what a Poker mode needs!
  async ensureMode(mode = 'capsa', { solo = false, play = false, ver = '102' } = {}) {
    const tasks = [];
    if (mode === 'cangkulan') {
      tasks.push(this.loadCangkulanEngine(ver));
      if (play) tasks.push(this.loadCangkulanUi(ver), this.loadFx(ver));
    } else {
      tasks.push(this.loadCapsaEngine(ver));
      if (play) tasks.push(this.loadCapsaUi(ver), this.loadFx(ver));
    }
    if (solo) tasks.push(this.loadBot(ver));
    await Promise.all(tasks);
    return this;
  }
};

export default pokerModule;
