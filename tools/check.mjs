// Content checks. Errors stop the build. Warnings are known weak points to fix in later stages.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { ROOT, readContent } from './content.mjs';

// The same matching rules the game uses.
const matching = {};
vm.runInNewContext(
  fs.readFileSync(path.join(ROOT, 'src/js/07-matching.js'), 'utf8') + ';Object.assign(out,{answerKeys,findAnswer})',
  { out: matching }
);

const plain = s => s.replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
const isText = s => typeof s === 'string' && s.trim() !== '';
const repeated = items => [...new Set(items.filter((x, i) => items.indexOf(x) !== i))];

export function checkContent({ categories, lineups, credits, images }) {
  const errors = [];
  const warnings = [];
  const used = new Set();
  const needImage = (id, where) => {
    used.add(id);
    if (!images[id]) errors.push(where + ': picture not found: ' + id);
  };

  let unsourced = 0;
  let unsourcedQuestions = 0;
  const checkList = (list, where) => {
    if (!isText(list.title)) errors.push(where + ': no title');
    if (!isText(list.source)) unsourced++;
    list.answers.forEach(a => a.image && needImage(a.image, where));
    if (list.answers.length !== 10 || !list.answers.every(a => isText(a.text))) errors.push(where + ': needs exactly 10 answers');
    for (const x of repeated(list.answers.flatMap(a => [...new Set(matching.answerKeys(a))])))
      errors.push(where + ': two answers both accept "' + x + '"');
    list.answers.forEach((a, i) => {
      for (const text of [a.text, ...(a.aliases || [])])
        if (matching.findAnswer(list.answers, text) !== i) errors.push(where + ': "' + text + '" does not open ' + a.text);
    });
  };

  for (const id of repeated(categories.map(c => c.id))) errors.push('Category id used twice: ' + id);
  for (const name of repeated(categories.map(c => plain(c.name)))) errors.push('Category name used twice: ' + name);

  for (const l of lineups)
    if (l.lines.flat().length !== 11 || !l.lines.flat().every(isText)) errors.push('Lineup ' + l.id + ' needs 11 players');

  const seen = new Map();
  for (const c of categories) {
    for (const key of ['id', 'name', 'description', 'icon']) if (!isText(c[key])) errors.push(c.id + ': missing ' + key);
    if (c.cover) needImage(c.cover, c.id + ' cover');

    for (const points of [200, 400, 600]) {
      const n = c.questions.filter(q => q.points === points).length;
      if (n < 2) errors.push(c.id + ': needs at least 2 questions of ' + points + ', has ' + n);
    }
    if (c.questions.length === 6) warnings.push('[Stage 4] ' + c.id + ': 6 questions only, so a second match repeats them all');

    c.questions.forEach((q, i) => {
      const where = c.id + ' question ' + (i + 1);
      if (![200, 400, 600].includes(q.points)) errors.push(where + ': points must be 200, 400 or 600');
      if (!isText(q.question)) errors.push(where + ': no question text');
      if (!isText(q.answer)) errors.push(where + ': no answer');
      if (!q.source) unsourcedQuestions++;
      else if (!/^https:\/\/\S+$/.test(q.source)) errors.push(where + ': source must be a full https link');
      if ([q.image, q.lineup, q.clue].filter(Boolean).length !== 1) errors.push(where + ': needs one of image, lineup or clue');
      if (q.image) needImage(q.image, where);
      if (q.lineup && !lineups.some(l => l.id === q.lineup)) errors.push(where + ': lineup not found: ' + q.lineup);
      if (q.clue && !(isText(q.clue.symbol) && isText(q.clue.text))) errors.push(where + ': clue needs symbol and text');
      if (isText(q.question) && isText(q.answer)) {
        const shown = plain(q.question + ' ' + (q.clue ? q.clue.symbol + ' ' + q.clue.text : ''));
        if (shown.includes(plain(q.answer))) warnings.push('[Stage 4] ' + where + ': the answer is visible in the question or clue');
        const key = plain(q.question) + '|' + (q.image || q.lineup || '');
        if (seen.has(key)) errors.push(where + ': same question as ' + seen.get(key));
        seen.set(key, where);
      }
    });

    if (c.lists) {
      if (c.lists.length < 6) errors.push(c.id + ': needs at least 6 lists, has ' + c.lists.length);
      for (const list of c.lists) checkList(list, c.id + ' list "' + list.title + '"');
    }
  }
  for (const l of lineups)
    checkList(
      { title: l.title, source: 'x', answers: l.lines.flat().slice(1).map(text => ({ text, aliases: l.aliases[text] })) },
      'lineup ' + l.id
    );

  for (const id of Object.keys(images)) {
    if (!used.has(id)) warnings.push('Picture never used: ' + id);
    if (id.startsWith('photos/') && !credits.some(x => x.image === id)) errors.push('Photo without credit: ' + id);
  }
  for (const x of credits) {
    if (!images[x.image]) errors.push('Credit for a missing picture: ' + x.image);
    if (!isText(x.license)) errors.push('No license for ' + x.image);
    if (!isText(x.author)) warnings.push('[Stage 6] No author name for ' + x.image);
  }
  if (unsourced) warnings.push('[Stage 4] ' + unsourced + ' lists have no source link yet');
  if (unsourcedQuestions) warnings.push('[Stage 4] ' + unsourcedQuestions + ' questions have no source link yet');
  return { errors, warnings };
}

export function report({ errors, warnings }) {
  const repeats = warnings.filter(w => w.includes('6 questions only'));
  if (repeats.length) console.log('  note: [Stage 4] ' + repeats.length + ' categories have 6 questions only');
  const unused = warnings.filter(w => w.startsWith('Picture never used'));
  if (unused.length) console.log('  note: ' + unused.length + ' pictures are not used now (kept for Stage 4)');
  warnings.filter(w => !repeats.includes(w) && !unused.includes(w)).forEach(w => console.log('  note: ' + w));
  errors.forEach(e => console.error('  ERROR: ' + e));
  console.log(errors.length + ' errors, ' + warnings.length + ' notes');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = checkContent(readContent());
  report(result);
  process.exitCode = result.errors.length ? 1 : 0;
}
