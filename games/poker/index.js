// Card+ Poker — Lazy-Loaded Game Module Entry (Capsa Banting + Cangkulan)
import * as engine from './engine.js?v=101';
import * as cangkulan from './cangkulan.js?v=101';
import * as bot from './bot.js?v=101';
import * as ui from './ui.js?v=101';
import * as guide from './guide.js?v=101';
import * as fx from './capsa-fx.js?v=101';
import * as sfx from './capsa-sfx-local.js?v=101';

export { engine, cangkulan, bot, ui, guide, fx, sfx };

export default {
  id: 'poker',
  name: 'Kartu Poker',
  engine,
  cangkulan,
  bot,
  ui,
  guide,
  fx,
  sfx
};
