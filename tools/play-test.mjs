// Plays one full match with real clicks, offline, on a phone, a tablet and a TV-size screen.
// Needs Playwright: npm i -g playwright. Usage: node tools/play-test.mjs [folder for screenshots]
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
const shots = process.argv[2];
const screens = {
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
  tv: { viewport: { width: 1920, height: 1080 } }
};
const assert = (ok, message) => {
  if (!ok) throw new Error(message);
};

const browser = await playwright.chromium.launch();
let failed = false;
for (const [name, options] of Object.entries(screens)) {
  const context = await browser.newContext({ ...options, offline: true });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', e => problems.push(e.message));
  page.on('request', r => /^https?:/.test(r.url()) && problems.push('asked the internet for ' + r.url()));
  page.setDefaultTimeout(5000);
  const shot = step => shots && page.screenshot({ path: path.join(shots, name + '-' + step + '.png') });
  const noSideScroll = async step =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), step + ' is wider than the screen');
  try {
    await page.goto(pathToFileURL(GAME_FILE).href);
    await shot('1-home');
    await noSideScroll('home');
    // Three question packs and three list packs, including lineups and flags.
    for (const [card, mode] of [[0, 0], [2, 0], [18, 0], [8, 1], [15, 1], [22, 1]])
      await page.locator('.card').nth(card).locator('.pair button').nth(mode).click();
    await page.locator('.bar .go').click();
    await shot('2-board');
    await noSideScroll('board');
    const expected = [0, 0];
    const answer = async text => {
      await page.locator('#answer').fill(text);
      await page.locator('form .go').click();
    };
    const listTurn = () => page.evaluate(() => g.list.turn);
    let lists = 0;
    for (let turn = 0; turn < 36; turn++) {
      const picker = turn % 2;
      const open = page.locator('.board .list:enabled');
      const isList = turn % 4 < 2 ? await open.count() : !(await page.locator('.board .pair button:enabled').count());
      if (isList) {
        await open.first().click();
        lists++;
        assert((await listTurn()) === picker, 'the team that picked the list must answer first');
        const texts = await page.evaluate(() => curList().answers.map(x => x.text));
        // Right, right, wrong, right, wrong, wrong: the list must then end by itself.
        const plan = [0, 3, null, 9, null, null];
        for (const [step, i] of plan.entries()) {
          assert((await listTurn()) === (picker + step) % 2, 'teams must alternate inside a list');
          if (i === null) await page.locator('.wrong').click();
          else {
            await answer(texts[i]);
            expected[(picker + step) % 2] += 10 * (i + 1);
          }
          if (lists === 1 && step === 2) {
            await shot('4-list');
            await page.reload();
            assert(await page.locator('#answer').isVisible(), 'the list was lost after closing and reopening');
          }
        }
        await noSideScroll('list');
        if (lists === 1) await shot('5-list-end');
        if (lists === 7) await shot('6-lineup-or-list');
        await page.locator('section .go').click();
      } else {
        await page.locator('.board .pair button:enabled').first().click();
        const broken = await page.evaluate(() => [...document.images].filter(i => !i.complete || !i.naturalWidth).length);
        assert(!broken, 'broken picture in turn ' + (turn + 1));
        if (turn === 2) await shot('3-question');
        await noSideScroll('question');
        await page.locator('section .go').click();
        const answers = page.locator('section > .pair').last().locator('button');
        const right = turn % 3 !== 0;
        if (right) expected[picker] += Number((await answers.first().textContent()).replace(/\D/g, ''));
        await answers.nth(right ? 0 : 1).click();
      }
      if (turn === 17) await shot('7-board-half');
    }
    assert(lists === 18, 'expected 18 lists, played ' + lists);
    await shot('8-result');
    const shown = (await page.locator('.score b').allTextContents()).map(Number);
    assert(String(shown) === String(expected), 'score is ' + shown + ', should be ' + expected);
    assert(!problems.length, problems.join('; '));
    console.log('OK    ' + name + ': 36 turns, final score ' + shown.join(' - '));
  } catch (e) {
    failed = true;
    console.error('FAIL  ' + name + ': ' + e.message);
  }
  await context.close();
}
await browser.close();
process.exitCode = failed ? 1 : 0;
