// The direct question screen: picture or clue, aids, timer, and the referee.

const getQuestion = d => categories[d.j].questions[d.id];

function pitch(lineupId, isOpen, coveredText) {
  let position = 0;
  const player = name => {
    const p = position++;
    const open = isOpen(p);
    return '<b class="' + (open === null ? '' : 'hidden') + '">' + (open === false ? coveredText(p) : esc(name)) + '</b>';
  };
  const lines = lineups[lineupId].lines.map(line => box(line.map(player).join(''), 'line'));
  return '<div class="pitch">' + lines.join('') + '</div>';
}

function picture(q, reveal) {
  if (q.lineup) return pitch(q.lineup, p => (p === q.hiddenPlayer ? reveal : null), () => '؟');
  if (q.image)
    return box(
      img(q.image, 'photo ' + (q.image.startsWith('logos/') ? 'logo' : '')),
      'media ' + (q.hidePart && !reveal ? 'mask' : '')
    );
  return box('<strong style="font-size:48px">' + q.clue.symbol + '</strong><br>' + q.clue.text, 'clue');
}

const QUESTION_AIDS = [['double', 'مضاعفة ×٢'], ['block', 'حجب ×٢ الخصم']];

function aidLocked(aid, t) {
  const other = 1 - t;
  if (g.used[t][aid]) return true;
  if (aid === 'double') return g.blocked[t];
  return g.used[other].double || g.blocked[other] || !g.deck.some(x => !x.L && x.t !== t && x.earned === null);
}

function question() {
  const d = cur();
  const { j, t, value } = d;
  const q = getQuestion(d);
  const P = g.power;

  let html =
    box('<span>' + categories[j].name + ' · ' + team(t) + '</span><span class="clock" id="clock"></span>', 'between') +
    '<b class="muted">' + (P.double ? 2 : 1) * value + ' نقطة</b><h2>' + q.question + '</h2>' + picture(q, g.reveal);

  if (!g.reveal) {
    const aids = QUESTION_AIDS.map(([aid, label]) =>
      button((P[aid] ? '✓ ' : '') + label, "power('" + aid + "')", 'sm ' + (P[aid] ? 'active' : ''), aidLocked(aid, t))
    );
    html += box(aids.join(''), 'flex tools');
    if (g.blocked[t]) html += '<p>الخصم حجب مضاعفتكم لهالسؤال</p>';
    if (P.block) html += '<p>انحجبت مضاعفة الخصم بسؤاله المباشر الجاي</p>';
    html += box(button('اكشف الجواب', 'reveal()', 'go') + button('VAR · الحكم', 'review()', 'sm'), 'flex');
  } else {
    html +=
      box(esc(q.answer), 'solution') +
      box(button('صح +' + total(), 'settle(total())', 'go') + button('غلط · صفر', 'settle(0)')) +
      button('VAR · تعديل الحكم', 'review()', 'sm');
  }

  paint(score() + '<section>' + html + '</section>');
  tick();
  if (!g.reveal) interval = setInterval(tick, 250);
}

function clockText() {
  const left = Math.max(0, Math.ceil((g.until - Date.now()) / 1000));
  $('#clock').textContent = left ? '00:' + String(left).padStart(2, '0') : 'انتهى الوقت';
  return left;
}

function tick() {
  if (g.reveal) $('#clock').textContent = '✓';
  else if (!clockText()) clearInterval(interval);
}

function power(aid) {
  if (g.reveal || g.used[g.turn][aid]) return;
  g.used[g.turn][aid] = g.power[aid] = true;
  if (aid === 'block') g.blocked[1 - g.turn] = true;
  question();
}

const total = () => cur().value * (g.power.double ? 2 : 1);

function reveal() {
  g.reveal = true;
  question();
}

function review() {
  reveal();
  const max = total();
  pop(
    'VAR · قرار الحكم',
    '<p>' + team(g.turn) + ' · ' + esc(getQuestion(cur()).answer) +
      '</p><p>للاعتراض أو قبول جواب مكافئ، اختار النقاط المستحقة.</p><select id="varPoints"><option>0</option><option>' +
      max + '</option></select> ' +
      button('اعتماد', "settle(Number(document.getElementById('varPoints').value))", 'primary'),
    'رجوع للكشف'
  );
}
