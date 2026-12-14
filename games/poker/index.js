// Card+ Poker — Lazy-Loaded Game Module Entry
import * as engine from './engine.js?v=96';
import * as bot from './bot.js?v=96';
import * as ui from './ui.js?v=96';
import * as guide from './guide.js?v=96';

export { engine, bot, ui, guide };

export default {
  id: 'poker',
  name: 'Kartu Poker',
  engine,
  bot,
  ui,
  guide
};
