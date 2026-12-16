// Card+ UNO — Fine-Grained Lazy Game Module Entry
// engine.js, ui.js (+ style.css), fx.js, singleplayer.js (bot) & guide.js all load independently on-demand!
import * as engine from './engine.js?v=102';
import { ensureGameCss } from '../registry.js?v=102';

let uiMod = null, uiP = null;
let fxMod = null, fxP = null;
let botMod = null, botP = null;
let guideMod = null, guideP = null;
let notify = () => {};

export function setUnoLoadListener(fn) {
  if (typeof fn === 'function') notify = fn;
}

const unoModule = {
  id: 'uno',
  name: 'Card+ UNO',
  engine,
  get ui() { return uiMod; },
  get fx() { return fxMod; },
  get bot() { return botMod; },
  get guide() { return guideMod; },

  loadUi(ver = '102') {
    if (uiMod) return Promise.resolve(uiMod);
    return uiP || (uiP = Promise.all([
      ensureGameCss(`games/uno/style.css?v=${ver}`),
      import(`./ui.js?v=${ver}`)
    ]).then(([, m]) => { uiMod = m; notify('uno_ui'); return m; }).catch((e) => { uiP = null; throw e; }));
  },
  loadFx(ver = '102') {
    if (fxMod) return Promise.resolve(fxMod);
    return fxP || (fxP = this.loadUi(ver).then(() => import(`./fx.js?v=${ver}`)).then((m) => { fxMod = m; notify('uno_fx'); return m; }).catch((e) => { fxP = null; throw e; }));
  },
  loadBot(ver = '102') {
    if (botMod) return Promise.resolve(botMod);
    return botP || (botP = import(`../../singleplayer.js?v=${ver}`).then((m) => { botMod = m; notify('uno_bot'); return m; }).catch((e) => { botP = null; throw e; }));
  },
  loadGuide(ver = '102') {
    if (guideMod) return Promise.resolve(guideMod);
    return guideP || (guideP = import(`../../guide.js?v=${ver}`).then((m) => { guideMod = m; notify('uno_guide'); return m; }).catch((e) => { guideP = null; throw e; }));
  }
};

export default unoModule;
