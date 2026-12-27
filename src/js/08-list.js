// The list round: one shared board of ten answers.
// The team that picked the list answers first, then the teams alternate until it ends.

const LIST_AIDS = { hint: 2, pass: 1, two: 1 }; // uses per team in a match
const LIST_AID_LABELS = { hint: 'تلميح', pass: 'باس', two: 'جوابين' };
const pointsOf = i => 10 * (i + 1);

// All lists of a category in one shape: { title, open: more right answers exist, answers: [{ text, aliases, image }], lineup }
function listsOf(category) {
  if (!category.listFromLineups) return category.lists || [];
  return CONTENT.lineups.map(l => ({
    title: l.title,
    lineup: l.id,
    answers: l.lines.flat().slice(1).reverse().map(text => ({ text, aliases: l.aliases[text] }))
  }));
}

// Real names that are never a spelling mistake for another answer: every answer in the game, plus these.
const OTHER_NAMES =
  'النيجر مالي تشاد أنغولا إيران العراق سوريا لبنان فلسطين البحرين النرويج الدنمارك فنلندا النمسا سويسرا اليونان أيرلندا بلغاريا المجر سلوفاكيا سلوفينيا كرواتيا صربيا أوكرانيا بيلاروسيا جورجيا أرمينيا أذربيجان تركمانستان أوزبكستان أفغانستان نيبال سريلانكا ماليزيا فيتنام الفلبين كمبوديا لاوس منغوليا غانا السنغال الكاميرون كينيا تنزانيا أوغندا زامبيا زيمبابوي موزمبيق كوبا بنما كوستاريكا هندوراس نيوزيلندا الكونغو جاوة سيلان تسمانيا أيسلندا نابولي فالنسيا أياكس بنفيكا آرسنال الجاثية الروم الأنبياء المؤمنون الفرقان النمل العنكبوت الحشر الصف الجمعة الملك القلم الحاقة المعارج نوح الجن القيامة الإنسان المرسلات الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة';
const allAnswers = new Set([
  ...categories.flatMap(listsOf).flatMap(l => l.answers.flatMap(answerKeys)),
  ...OTHER_NAMES.split(' ').map(answerKey)
]);

const curList = () => listsOf(categories[cur().j])[cur().id];

// g.list: { turn, streak: misses in a row, who: team that opened each answer, hints, tries, hit, over, note, typed, late }
function openList(d) {
  d.t = g.turn;
  g.list = { streak: 0, who: Array(10).fill(null), hints: [], over: '' };
  startTurn(g.turn);
}

function startTurn(t) {
  Object.assign(g.list, { turn: t, tries: 1, hit: false, two: false, late: false, typed: '' });
  g.until = turnEnd();
  listScreen();
}

const boardFull = () => g.list.who.every(t => t !== null);
const say = text => (g.list.note = text);

function guess() {
  const l = g.list;
  if (l.over) return;
  const typed = $('#answer').value.trim();
  if (!typed) return;
  const { answers } = curList();
  const i = findAnswer(answers, typed, allAnswers);
  if (i >= 0 && l.who[i] === null) return openAnswer(i);
  l.typed = typed;
  say(
    i >= 0
      ? '«' + answers[i].text + '» مفتوح من قبل، جاوبوا غيره.'
      : '«' + typed + '» مو باللستة. ' +
          (curList().open ? 'إذا جوابهم صح بس مو من العشرة، خلهم يجاوبون غيره. إذا غلط اضغط «غلط».' : 'إذا هذا جوابهم اضغط «غلط».')
  );
  listScreen();
}

function openAnswer(i) {
  const l = g.list;
  if (l.over || l.who[i] !== null) return;
  modal.close();
  remember();
  l.who[i] = l.turn;
  l.hit = true;
  l.typed = '';
  g.score[l.turn] += pointsOf(i);
  cur().won[l.turn] += pointsOf(i);
  say('✓ ' + curList().answers[i].text + ' · ' + names[l.turn] + ' +' + pointsOf(i));
  useTry();
}

function miss() {
  if (g.list.over) return;
  remember();
  g.list.typed = '';
  say('✗ غلط على ' + names[g.list.turn]);
  useTry();
}

function useTry() {
  const l = g.list;
  l.tries--;
  if (boardFull()) return endList('انفتحت كل الأجوبة!');
  if (l.tries) return listScreen();
  l.streak = l.hit ? 0 : l.streak + 1;
  if (l.streak >= settings.misses) return endList(arabic(l.streak) + ' أغلاط ورا بعض، خلصت اللستة.');
  startTurn(1 - l.turn);
}

const aidLeft = (aid, t) => LIST_AIDS[aid] - (g.used[t][aid] || 0);
const nextHint = () => g.list.who.findIndex((t, i) => t === null && !g.list.hints.includes(i));

function listAidLocked(aid) {
  const l = g.list;
  const turnStarted = l.two && (l.hit || l.tries < 2);
  return l.late || !aidLeft(aid, l.turn) || (aid === 'hint' ? nextHint() < 0 : aid === 'two' ? l.two : turnStarted);
}

function useAid(aid) {
  const l = g.list;
  if (l.over || listAidLocked(aid)) return;
  l.typed = $('#answer').value;
  remember();
  g.used[l.turn][aid] = (g.used[l.turn][aid] || 0) + 1;
  if (aid === 'pass') {
    say('باس من ' + names[l.turn] + '، بدون ما ينحسب غلط.');
    return startTurn(1 - l.turn);
  }
  if (aid === 'two') {
    l.two = true;
    l.tries = 2;
    say(names[l.turn] + ': جوابين بهالدور.');
  }
  if (aid === 'hint') {
    const i = nextHint();
    l.hints.push(i);
    say('تلميح: جواب +' + pointsOf(i) + ' يبدأ بـ «' + hintOf(curList().answers[i].text) + '»');
  }
  listScreen();
}

// First letter of an answer, or three letters when it starts with "ال".
const hintOf = text => text.slice(0, text.startsWith('ال') ? 3 : 1);

function stopList() {
  remember();
  endList('الحكم أنهى اللستة.');
}

function endList(reason) {
  g.list.over = reason;
  listScreen();
}

function closeList() {
  const d = cur();
  if (!g.list.over || d.earned !== null) return;
  remember();
  d.earned = d.won[0] + d.won[1];
  g.list = null;
  nextSlot();
}

function refereeScreen() {
  pop(
    'شاشة الحكم',
    '<p>الأجوبة بتطلع على الشاشة. تأكد إن الفريقين ما يشوفونها.</p>' + button('اعرض الأجوبة', 'refereeAnswers()', 'primary'),
    'رجوع'
  );
}

function refereeAnswers() {
  const rows = curList().answers.map((x, i) =>
    g.list.who[i] === null ? button(x.text + ' +' + pointsOf(i), 'openAnswer(' + i + ')', 'sm') : ''
  );
  pop('شاشة الحكم', '<p>اضغط الجواب اللي قاله ' + team(g.list.turn) + '.</p>' + box(rows.join(''), 'flex tools'), 'رجوع');
}

function answerRow({ text, image }, i) {
  const l = g.list;
  const t = l.who[i];
  const covered = l.hints.includes(i) ? hintOf(text) + '…' : '؟ ؟ ؟';
  const state = t !== null ? (t ? 'b' : 'a') : l.over ? 'missed' : 'covered';
  return (
    '<div class="' + state + '"><i>' + arabic(i + 1) + '</i>' + (image ? img(image, image.startsWith('flags/') ? 'flag' : '') : '') + '<span>' + (t !== null || l.over ? esc(text) : covered) +
    '</span><b>' + pointsOf(i) + '</b></div>'
  );
}

function listScreen() {
  const d = cur();
  const l = g.list;
  const list = curList();
  const wasTyping = document.activeElement?.id === 'answer';
  const sameScreen = !!$('#list');

  let html =
    box(
      '<span>' + categories[d.j].name + '</span>' +
        (l.over ? '' : '<b class="turn ' + (l.turn ? 'b' : 'a') + '">دور ' + team(l.turn) + (l.tries > 1 ? ' · جوابين' : '') + '</b>') +
        '<span class="clock" id="clock">✓</span>',
      'between'
    ) + '<h2>' + list.title + '</h2>' + (list.open ? '<small class="muted">عشرة من الأجوبة المشهورة، مو كلها</small>' : '');
  if (list.lineup)
    html += pitch(
      list.lineup,
      p => (p === 0 ? null : l.who[10 - p] !== null || !!l.over),
      p => arabic(11 - p)
    );
  html += box(list.answers.map(answerRow).join(''), 'answers');
  html += '<p class="message" role="status">' + esc(l.over || l.note || team(l.turn) + ' اختاروا اللستة، ولهم أول جواب.') + '</p>';

  if (l.over) {
    html +=
      box([0, 1].map(t => box(team(t) + '<b>+' + d.won[t] + '</b>', 'score ' + (t ? 'b' : 'a'))).join('')) +
      box(button('كمّل ←', 'closeList()', 'go') + button('↶ تراجع', 'undo()', 'sm'), 'flex');
  } else {
    html +=
      '<form class="flex" onsubmit="guess();return false">' +
      '<input id="answer" autocomplete="off" autocorrect="off" enterkeyhint="done" placeholder="جواب ' + team(l.turn) + '..." value="' +
      esc(l.typed) + '"><button class="go">تحقّق</button></form>' +
      box(
        button('✗ غلط', 'miss()', 'wrong') +
          Object.keys(LIST_AIDS)
            .map(aid =>
              button(LIST_AID_LABELS[aid] + ' (' + arabic(aidLeft(aid, l.turn)) + ')', "useAid('" + aid + "')", 'sm aid', listAidLocked(aid))
            )
            .join(''),
        'flex tools'
      ) +
      box(
        button('↶ تراجع', 'undo()', 'sm') + button('شاشة الحكم', 'refereeScreen()', 'sm') + button('أنهِ اللستة', 'stopList()', 'sm'),
        'flex tools'
      );
  }

  paint(score(l.turn) + '<section id="list">' + html + '</section>', sameScreen);
  if (l.over) return;
  if (wasTyping) $('#answer').focus({ preventScroll: true });
  listTick();
  interval = setInterval(listTick, 250);
}

function listTick() {
  if (clockText()) return;
  clearInterval(interval);
  if (g.list.late) return;
  g.list.late = true;
  document.querySelectorAll('.aid').forEach(x => (x.disabled = true));
  ring();
  save();
}
