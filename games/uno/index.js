// Card+ UNO — Lazy-Loaded Game Module Entry
import * as engine from './engine.js?v=90';

let botP = null, guideP = null;

export default {
  id: 'uno',
  name: 'Card+ UNO',
  engine,
  loadBot(ver = '90') {
    return botP || (botP = import(`../../singleplayer.js?v=${ver}`).catch((e) => { botP = null; throw e; }));
  },
  loadGuide(ver = '90') {
    return guideP || (guideP = import(`../../guide.js?v=${ver}`).catch((e) => { guideP = null; throw e; }));
  }
};
