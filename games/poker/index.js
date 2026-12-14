// Card+ Poker — Lazy-Loaded Game Module Entry
import * as engine from './engine.js?v=98';
import * as bot from './bot.js?v=98';
import * as ui from './ui.js?v=98';
import * as guide from './guide.js?v=98';

export { engine, bot, ui, guide };

export default {
  id: 'poker',
  name: 'Kartu Poker',
  engine,
  bot,
  ui,
  guide
};
