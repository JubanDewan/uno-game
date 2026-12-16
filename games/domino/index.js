// Card+ Domino Gaple — Fine-Grained Lazy Game Module Entry
// Sub-modules (engine, ui, fx, bot, guide) load independently on-demand!
import * as engine from './engine.js?v=102';
import * as ui from './ui.js?v=102';

let fxMod = null, fxP = null;
let botMod = null, botP = null;
let guideMod = null, guideP = null;
let notify = () => {};

export function setDominoLoadListener(fn) {
  if (typeof fn === 'function') notify = fn;
}

const dominoModule = {
  id: 'domino',
  name: 'Domino Gaple',
  engine,
  ui,
  get fx() { return fxMod; },
  get bot() { return botMod; },
  get guide() { return guideMod; },
  loadFx(ver = '102') {
    if (fxMod) return Promise.resolve(fxMod);
    return fxP || (fxP = import(`./fx.js?v=${ver}`).then((m) => { fxMod = m; notify('domino_fx'); return m; }).catch((e) => { fxP = null; throw e; }));
  },
  loadBot(ver = '102') {
    if (botMod) return Promise.resolve(botMod);
    return botP || (botP = import(`./bot.js?v=${ver}`).then((m) => { botMod = m; notify('domino_bot'); return m; }).catch((e) => { botP = null; throw e; }));
  },
  loadGuide(ver = '102') {
    if (guideMod) return Promise.resolve(guideMod);
    return guideP || (guideP = import(`./guide.js?v=${ver}`).then((m) => { guideMod = m; notify('domino_guide'); return m; }).catch((e) => { guideP = null; throw e; }));
  }
};

export default dominoModule;
