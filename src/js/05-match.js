// The match: dealing slots, the board, scoring, undo, and the result.

// A question slot belongs to one team: { j: category index, L: 0, id: question, t: team, value, earned }
// A list slot is open to both teams:   { j, L: 1, id: list, t: null until a team picks it, won: [points, points], earned }
function start() {
  if (count() !== CATEGORIES_PER_MATCH) return;
  names = names.map((name, t) => name.trim() || DEFAULT_NAMES[t]);
  if (names[0] === names[1]) return pop('غيّر اسم فريق', '<p>حطّوا اسم مختلف لكل فريق.</p>');
  g = { score: [0, 0], used: [{}, {}], blocked: [false, false], turn: 0, round: 0, deck: [], cur: null };
  historyStack = [];
  for (const key in chosen) {
    const j = +key;
    const L = chosen[j];
    if (L) {
      const ids = shuffle(listsOf(categories[j]).keys()).slice(0, SLOTS_PER_CATEGORY);
      ids.forEach(id => g.deck.push({ j, L, id, t: null, won: [0, 0], earned: null }));
      continue;
    }
    dealQuestions(categories[j]).forEach((id, s) => g.deck.push({ j, L, id, t: s % 2, value: 200 * (1 + Math.floor(s / 2)), earned: null }));
  }
  board();
}

// The same text can come with another picture, so both make the key.
const questionKey = q => q.question + '|' + (q.image || q.lineup || '');

// Two random questions from each level: one for each team. Questions not played yet come first.
// When a level has fewer than two left, its played questions become available again.
function dealQuestions(category) {
  return [200, 400, 600].flatMap(points => {
    const ids = [...category.questions.keys()].filter(id => category.questions[id].points === points);
    const played = id => seen.has(questionKey(category.questions[id]));
    const fresh = shuffle(ids.filter(id => !played(id)));
    if (fresh.length >= 2) return fresh.slice(0, 2);
    const old = shuffle(ids.filter(played));
    old.forEach(id => seen.delete(questionKey(category.questions[id])));
    return shuffle([...fresh, ...old].slice(0, 2));
  });
}

const score = (active = g.turn) =>
  box(
    g.score
      .map((points, t) =>
        box(
          team(t) + '<b>' + points + '</b>',
          'score ' + (t ? 'b' : 'a') + (t === active && g.round < TOTAL_TURNS ? ' now' : '')
        )
      )
      .join('')
  );

function board() {
  if (g.round === TOTAL_TURNS) return finish();
  let html =
    score() +
    box(
      '<b>دور ' + team(g.turn) + '</b><span>' + g.round + ' / 36</span>' +
        button('↶ تراجع', 'undo()', 'sm', !historyStack.length),
      'between note'
    ) +
    '<div class="boards">';
  for (let first = 0; first < TOTAL_TURNS; first += SLOTS_PER_CATEGORY) {
    const { j, L } = g.deck[first];
    html += '<div class="board"><h3>' + categories[j].icon + ' ' + categories[j].name + '</h3>';
    html += L ? listSlots(first) : questionSlots(first);
    html += '</div>';
  }
  paint(html + '</div>');
}

function questionSlots(first) {
  let html =
    '<small class="muted">أسئلة · ٢٠٠ / ٤٠٠ / ٦٠٠</small>' +
    box('<small>' + team(0) + '</small><small>' + team(1) + '</small>');
  for (let row = 0; row < SLOTS_PER_CATEGORY; row += 2)
    html += box([0, 1].map(t => questionSlot(first + row + t, t)).join(''));
  return html;
}

function questionSlot(k, t) {
  const d = g.deck[k];
  const done = d.earned !== null;
  return button(
    done ? '✓ ' + d.earned : d.value,
    'openQ(' + k + ')',
    (t ? 'b' : 'a') + (done ? ' done' : ''),
    done || t !== g.turn
  );
}

// Each team picks half of the lists. This also keeps the turns equal until the end of the match.
const picksLeft = (first, t) =>
  SLOTS_PER_CATEGORY / 2 - g.deck.slice(first, first + SLOTS_PER_CATEGORY).filter(d => d.t === t).length;

function listSlots(first) {
  const left = picksLeft(first, g.turn);
  let html = '<small class="muted">لستة · باقي لكم ' + arabic(left) + '</small><div class="lists">';
  for (let k = first; k < first + SLOTS_PER_CATEGORY; k++) {
    const d = g.deck[k];
    const done = d.earned !== null;
    const title = '<span>' + listsOf(categories[d.j])[d.id].title + '</span>';
    const result = done ? '<span class="won"><i class="a">' + d.won[0] + '</i><i class="b">' + d.won[1] + '</i></span>' : '';
    html += button(title + result, 'openQ(' + k + ')', 'list' + (done ? ' done' : ''), done || !left);
  }
  return html + '</div>';
}

function openQ(k) {
  const d = g.deck[k];
  if (d.earned !== null) return;
  if (d.L ? !picksLeft(k - (k % SLOTS_PER_CATEGORY), g.turn) : d.t !== g.turn) return;
  remember();
  g.cur = k;
  if (d.L) return openList(d);
  seen.add(questionKey(getQuestion(d)));
  g.power = {};
  g.reveal = false;
  g.late = false;
  g.paused = null;
  g.until = turnEnd();
  question();
}

function settle(points) {
  modal.close();
  const d = cur();
  if (!d || d.earned !== null) return;
  remember();
  g.paused = null;
  d.earned = points;
  g.score[d.t] += points;
  g.blocked[d.t] = false;
  nextSlot();
}

function nextSlot() {
  g.round++;
  g.turn = 1 - g.turn;
  g.cur = null;
  board();
}

function show() {
  if (g.cur === null) board();
  else if (cur().L) listScreen();
  else question();
}

function undo() {
  if (historyStack.length) {
    g = JSON.parse(historyStack.pop());
    if (g.cur !== null) {
      // Back inside a question or a list: that turn gets its full time and its aids again.
      g.until = turnEnd();
      g.paused = null;
      g.late = false;
      if (g.list) g.list.late = false;
    }
    show();
  }
}

function finish() {
  const [a, b] = g.score;
  const earned = (j, t) =>
    g.deck.filter(d => d.j == j).reduce((n, d) => n + (d.L ? d.won[t] : d.t === t ? d.earned : 0), 0);
  paint(
    '<section><h1>🏆</h1><h2>' + (a === b ? 'تعادل الفريقين' : 'كفو يا ' + team(Number(b > a)) + '!') + '</h2>' +
      score() +
      Object.keys(chosen)
        .map(j =>
          box('<span>' + categories[j].name + '</span>' + [0, 1].map(t => '<b>' + earned(j, t) + '</b>').join(''))
        )
        .join('') +
      box(button('مباراة يديدة', 'fresh()', 'go') + button('تراجع', 'undo()')) +
      '</section>'
  );
}
