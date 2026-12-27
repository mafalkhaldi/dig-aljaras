// Checks the list rules one by one, then plays 300 random matches to prove no team ever gets stuck.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { GAME_FILE } from './content.mjs';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
}
const browser = await playwright.chromium.launch();
const page = await (await browser.newContext({ offline: true })).newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.clock.install();
await page.goto(pathToFileURL(GAME_FILE).href);
let failed = 0;
const check = (name, ok) => {
  if (!ok) failed++;
  console.log((ok ? 'OK    ' : 'FAIL  ') + name);
};
const run = (fn, arg) => page.evaluate(fn, arg);
const type = async text => {
  await page.locator('#answer').fill(text);
  await page.locator('#answer').press('Enter');
};
const L = () => run(() => ({ ...g.list, score: g.score, used: g.used, cur: g.cur, turnNow: g.turn }));
const newList = async title => {
  await run(title => {
    chosen = { 7: 1, 9: 1, 14: 1, 16: 1, 22: 1, 8: 1 };
    start();
    const k = g.deck.findIndex(d => listsOf(categories[d.j])[d.id].title === title);
    if (k < 0) throw new Error('no list ' + title);
    openQ(k);
  }, title);
};

const AREA = 'أكبر ١٠ دول بالعالم مساحة';
await newList(AREA);
check('all 47 packs are on the home screen', await run(() => {
  g = null; chosen = {}; setup();
  return document.querySelectorAll('.card .pair button').length === 47 && categories.every(c => !hasList(c) || listsOf(c).length >= 6);
}));
await newList(AREA);
await type('الولايات المتحدة الأمريكية');
let s = await L();
check('another name for the answer is accepted, +20', s.who[1] === 0 && s.score[0] === 20 && s.turn === 1);
await type('روسيا الاتحادية');
await type('كازخستان');
await type('استراليه');
s = await L();
check('spelling differences are accepted', s.who[0] === 1 && s.who[9] === 0 && s.who[6] === 1);
await type('روسيا');
s = await L();
check('an open answer does not cost the turn', s.turn === 0 && s.note.includes('مفتوح من قبل') && s.streak === 0);
await type('مصر');
s = await L();
check('a wrong answer waits for the referee', s.turn === 0 && s.typed === 'مصر' && s.streak === 0);
await page.locator('.answers div').nth(2).click();
check('tapping a covered answer does nothing', (await L()).who[2] === null);
const before = (await L()).score.join();
await page.locator('.wrong').click();
s = await L();
check('a miss passes the turn, no points lost', s.turn === 1 && s.streak === 1 && s.score.join() === before);
await page.getByRole('button', { name: 'تراجع' }).click();
s = await L();
check('undo takes back only the last move', s.turn === 0 && s.streak === 0 && s.who[0] === 1);

await page.getByRole('button', { name: 'باس' }).click();
s = await L();
check('pass gives the turn without a miss', s.turn === 1 && s.streak === 0 && s.used[0].pass === 1);
await page.locator('.wrong').click();
check('pass works once per team', await page.getByRole('button', { name: 'باس' }).isDisabled());
await page.getByRole('button', { name: 'جوابين' }).click();
await type('الصين');
s = await L();
check('two answers: the turn stays after the first', s.turn === 0 && s.tries === 1);
await page.locator('.wrong').click();
s = await L();
check('two answers: one right means no miss', s.turn === 1 && s.streak === 0);
await page.getByRole('button', { name: 'تلميح' }).click();
s = await L();
check('hint shows the start of a covered answer', s.hints.length === 1 && (await page.locator('.answers').textContent()).includes('…'));
await page.locator('.wrong').click();
await page.locator('.wrong').click();
s = await L();
check('two misses in a row end the list', !!s.over && !(await page.locator('.answers').textContent()).includes('؟'));
check('answers left at the end give no points', s.who.filter(x => x === null).length === 5);
await page.locator('section .go').click();
s = await L();
check('the other team picks next', s.turnNow === 1 && s.cur === null);
await page.getByRole('button', { name: 'تراجع' }).click();
check('undo from the board returns to the list', !!(await L()).over);

await newList(AREA);
await page.locator('#answer').fill('الهن');
await page.clock.runFor(31000);
s = await L();
check('when time ends: aids lock, typing is kept, referee can still accept', s.late && (await page.getByRole('button', { name: 'تلميح' }).isDisabled()) && (await page.locator('#answer').inputValue()) === 'الهن');
await type('الهند');
s = await L();
check('new turn after time ended starts fresh', s.who[4] === 0 && !s.late && s.turn === 1);
await page.getByRole('button', { name: 'شاشة الحكم' }).click();
check('referee screen warns before showing answers', !(await page.locator('#modal').textContent()).includes('روسيا'));
await page.getByRole('button', { name: 'اعرض الأجوبة' }).click();
await page.locator('#modal').getByRole('button', { name: 'روسيا' }).click();
s = await L();
check('referee can open an answer by hand', s.who[0] === 1 && !(await run(() => modal.open)));
await run(() => { settings.misses = 4; });
for (let i = 0; i < 3; i++) await page.locator('.wrong').click();
check('setting: 4 misses instead of 2', !(await L()).over);
await page.locator('.wrong').click();
check('setting: list ends at the 4th miss', !!(await L()).over);
await run(() => { settings.misses = 2; });

// Wrong answers must never open anything: try every known answer on every other list.
const wrong = await run(() => {
  const all = categories.flatMap(c => listsOf(c));
  const extra = 'النيجر مالي تشاد أنغولا إيران العراق سوريا لبنان فلسطين البحرين النرويج الدنمارك فنلندا النمسا سويسرا اليونان أيرلندا بلغاريا المجر سلوفاكيا سلوفينيا كرواتيا صربيا أوكرانيا بيلاروسيا جورجيا أرمينيا أذربيجان تركمانستان أوزبكستان أفغانستان نيبال سريلانكا ماليزيا فيتنام الفلبين كمبوديا لاوس منغوليا غانا السنغال الكاميرون كينيا تنزانيا أوغندا زامبيا زيمبابوي موزمبيق كوبا بنما كوستاريكا هندوراس نيوزيلندا الكونغو جاوة سيلان تسمانيا أيسلندا نابولي فالنسيا أياكس بنفيكا آرسنال الجاثية الروم الأنبياء المؤمنون الفرقان النمل العنكبوت الحشر الصف الجمعة الملك القلم الحاقة المعارج نوح الجن القيامة الإنسان المرسلات الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة'.split(' ');
  const pool = [...new Set([...all.flatMap(l => l.answers.map(a => a.text)), ...extra])];
  return all.flatMap(l => pool.flatMap(p => {
    const i = findAnswer(l.answers, p, allAnswers);
    return i >= 0 && !answerKeys(l.answers[i]).includes(answerKey(p)) ? [l.title + ': ' + p + ' -> ' + l.answers[i].text] : [];
  }));
});
wrong.forEach(x => console.log('      ' + x));
check('no wrong answer is accepted by the spelling rule', !wrong.length);

let sim = 'ok';
for (let part = 0; part < 10 && sim.startsWith('ok'); part++) sim = await run(() => {
  for (const id in IMAGES) IMAGES[id] = ''; // rules only, no pictures
  const listable = categories.flatMap((c, j) => (hasList(c) ? [j] : []));
  let turns = 0;
  for (let m = 0; m < 30; m++) {
    chosen = {};
    for (const j of shuffle(categories.keys()).slice(0, 6)) chosen[j] = 0;
    for (const j of shuffle(listable).slice(0, m % 7)) if (j in chosen || Object.keys(chosen).length < 6 || delete chosen[Object.keys(chosen).find(x => !chosen[x])]) chosen[j] = 1;
    start();
    if (g.deck.length !== 36) return 'deck has ' + g.deck.length;
    while (g.round < 36) {
      const slots = [...document.querySelectorAll('.board button:enabled')];
      if (!slots.length) return 'team stuck in match ' + m + ' round ' + g.round;
      slots[Math.floor(Math.random() * slots.length)].click();
      if (cur().L) {
        while (!g.list.over) {
          turns++;
          const r = Math.random();
          if (r < 0.15) Object.keys(LIST_AIDS).forEach(a => Math.random() < 0.4 && useAid(a));
          else if (r < 0.6) openAnswer(Math.floor(Math.random() * 10));
          else miss();
        }
        closeList();
      } else { reveal(); settle(Math.random() < 0.5 ? total() : 0); }
      historyStack = historyStack.slice(-3);
    }
    const sum = g.deck.reduce((n, d) => n + d.earned, 0);
    if (sum !== g.score[0] + g.score[1]) return 'points do not add up';
    for (const j in chosen) if (+chosen[j]) { const t = g.deck.filter(d => d.j == j).map(d => d.t); if (t.filter(x => x === 0).length !== 3) return 'uneven picks'; }
  }
  return 'ok';
});
check('300 random matches finish with equal picks and correct points: ' + sim, sim.startsWith('ok'));
check('no script errors ' + errors.join('; '), !errors.length);
await browser.close();
process.exitCode = failed ? 1 : 0;
