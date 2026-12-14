// Card+ Poker — Lazy-Loaded Game Module Entry
import * as engine from './engine.js?v=100';
import * as bot from './bot.js?v=100';
import * as ui from './ui.js?v=100';
import * as guide from './guide.js?v=100';
import * as fx from './capsa-fx.js?v=100';
import * as sfx from './capsa-sfx-local.js?v=100';

export { engine, bot, ui, guide, fx, sfx };

export default {
  id: 'poker',
  name: 'Kartu Poker',
  engine,
  bot,
  ui,
  guide,
  fx,
  sfx
};
