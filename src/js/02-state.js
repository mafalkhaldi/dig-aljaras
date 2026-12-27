// Match state, saving, and drawing to the page.
const STORAGE_KEY = 'dig-aljaras-v2'; // Different from the original game, so the two never share a save.
const DEFAULT_NAMES = ['الصقور', 'الذيبان'];
const MODES = ['أسئلة', 'لستة'];
const CATEGORIES_PER_MATCH = 6;
const SLOTS_PER_CATEGORY = 6;
const TOTAL_TURNS = CATEGORIES_PER_MATCH * SLOTS_PER_CATEGORY;
const DEFAULT_SETTINGS = { turnSeconds: 30, misses: 2 }; // misses in a row that end a list
const SAVE_VERSION = 3; // raise it when the shape of a match changes; older matches are then dropped

const categories = CONTENT.categories;
const lineups = Object.fromEntries(CONTENT.lineups.map(x => [x.id, x]));

let g = null; // the running match, or null on the home screen
let chosen = {}; // category index -> 0 (questions) or 1 (list)
let names = [...DEFAULT_NAMES];
let historyStack = []; // JSON snapshots for undo
let settings = { ...DEFAULT_SETTINGS };
let filter = 0;
let interval;

const hasList = category => !!category.lists || !!category.listFromLineups;
const count = () => Object.keys(chosen).length;
const team = t => esc(names[t]);
const cur = () => g.deck[g.cur];
const turnEnd = () => Date.now() + settings.turnSeconds * 1000;

// Before anything the referee may want to take back.
const remember = () => historyStack.push(JSON.stringify(g));

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: SAVE_VERSION, g, historyStack, chosen, names, settings }));
  } catch {}
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!data) return;
    names = data.names;
    settings = { ...DEFAULT_SETTINGS, ...data.settings };
    if (data.version === SAVE_VERSION) ({ g, chosen, historyStack } = data);
  } catch {}
}

function paint(html, keepScroll = false) {
  clearInterval(interval);
  main.innerHTML = html;
  if (!keepScroll) window.scrollTo(0, 0);
  save();
}
