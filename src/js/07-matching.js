// Decides if a typed answer matches one of the answers on a list.
// Shared with tools/check.mjs, so keep this file free of page code.

const FILLER = 'سوره سورت دوله منتخب جزيره نادي مدينه جمهوريه لاعب لغه كوكب مدرب عنصر حرب معركه غزوه شعار علم شركه خليفه ملك شيخ رييس نبي سيدنا مطار ملعب مجمع منطقه'.split(' ');

function answerKey(text) {
  const words = text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .split(/[^a-z0-9\u0621-\u064A]+/)
    .filter(Boolean)
    .map(w => (w.startsWith('ال') && w.length > 3 ? w.slice(2) : w));
  while (words.length > 1 && FILLER.includes(words[0])) words.shift();
  return words.join('');
}

const answerKeys = answer => [answer.text, ...(answer.aliases || [])].map(answerKey);

// True when the two texts differ by one letter: changed, missing, added, or swapped with its neighbour.
function oneLetterOff(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

// Index of the matching answer, or -1. A one-letter mistake passes only in longer words, with the right first letter,
// and only if what was typed is not a real answer somewhere else (so "تشيلي" never opens "تشيلسي").
function findAnswer(answers, typed, otherAnswers = new Set()) {
  const key = answerKey(typed);
  if (!key) return -1;
  const exact = answers.findIndex(x => answerKeys(x).includes(key));
  if (exact >= 0 || key.length < 5 || /\d/.test(key) || otherAnswers.has(key)) return exact;
  const close = answers.flatMap((x, i) => (answerKeys(x).some(k => k.length >= 5 && k[0] === key[0] && oneLetterOff(k, key)) ? [i] : []));
  return close.length === 1 ? close[0] : -1;
}
