// Home screen: team names and choosing six categories.
const BELL_SVG =
  '<svg viewBox="0 0 200 125" fill="#ffcf41" stroke="#170b37" stroke-width="5"><path stroke="#ff97b6" stroke-linecap="round" stroke-width="8" d="M24 62L8 56M43 33L29 16M159 35L176 15M175 61L193 53"/><rect x="93" y="20" width="14" height="30"/><rect x="78" y="12" width="44" height="16" rx="8"/><path d="M30 95Q36 39 100 38Q164 39 170 95Z"/><path d="M50 76Q59 56 86 53" fill="none" stroke="#fff4ac" stroke-width="9" stroke-linecap="round"/><rect x="22" y="88" width="156" height="16" rx="8" fill="#ff982b"/><rect x="14" y="101" width="172" height="19" rx="9" fill="#ac88ff"/></svg>';

function setup() {
  paint(
    '<div class="hero">' + BELL_SVG +
      '<small class="yellow">' + arabic(categories.length) + ' فئة  ⁕  ' +
      arabic(categories.length + categories.filter(hasList).length) + ' باك</small><h1>اختاروا <span class="yellow">٦ فئات</span> للتحدّي</h1>' +
      '<p>٣٦ دور بين فريقين. اختاروا أسئلة أو لستة لكل فئة.</p></div>' +
      box(
        names
          .map(
            (name, t) =>
              '<label class="' + (t ? 'b' : 'a') + '">الفريق ' + (t ? 'الثاني' : 'الأول') +
              '<input maxlength="16" value="' + esc(name) + '" oninput="names[' + t + ']=this.value;save()"></label>'
          )
          .join(''),
        'pair teams'
      ) +
      '<div class="filters flex"><input type="search" placeholder="ابحث عن فئة..." oninput="cards()" id="search">' +
      ['الكل', ...MODES, 'اختياراتي'].map((x, j) => button(x, 'filter=' + j + ';cards()')).join('') +
      '</div><div class="grid" id="cards"></div>' +
      '<div class="bar"><div class="between wrap" id="foot"></div></div>'
  );
  cards();
}

// Same letters written differently (ة/ه, أ/آ/ا) and "ال" make no difference in search.
const searchText = s =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .split(/\s+/)
    .map(word => word.replace(/^ال/, ''))
    .join(' ')
    .trim();

function cards() {
  const term = searchText($('#search').value.trim());
  document.querySelectorAll('.filters button').forEach((x, j) => x.classList.toggle('active', j === filter));
  $('#cards').innerHTML =
    categories.map((c, j) => card(c, j, term)).join('') || '<p>ما في فئات بهالاختيار.</p>';
  const n = count();
  $('#foot').innerHTML =
    '<b>' + n + ' / 6 فئات</b><span class="dots">' + '●'.repeat(n) + '○'.repeat(CATEGORIES_PER_MATCH - n) + '</span>' +
    button('مسح', 'chosen={};cards()', 'sm', !n) +
    button('ابدأ المباراة ←', 'start()', 'go', n !== CATEGORIES_PER_MATCH);
  save();
}

function card(c, j, term) {
  const picked = j in chosen;
  if (!searchText(c.name).includes(term) || (filter === 2 && !hasList(c)) || (filter === 3 && !picked)) return '';
  const packs = MODES.map((label, mode) => {
    const hidden = (mode && !hasList(c)) || (filter === 1 && mode) || (filter === 2 && !mode);
    return hidden ? '' : button(label, 'pick(' + j + ',' + mode + ')', chosen[j] === mode ? 'active' : '');
  });
  return (
    '<article class="card ' + (picked ? 'chosen' : '') + '"><div class="cover">' +
    (c.cover ? img(c.cover) : c.icon) + '<h3>' + c.name + '</h3>' + button('ⓘ', 'info(' + j + ')', 'info') +
    (picked ? '<span class="tick">✓</span>' : '') + '</div>' + box(packs.join('')) + '</article>'
  );
}

function info(j) {
  const c = categories[j];
  pop(c.name, '<p>' + c.description + '</p><b>' + (hasList(c) ? 'أسئلة • لستة' : 'أسئلة فقط') + '</b>');
}

function pick(j, mode) {
  if (chosen[j] === mode) delete chosen[j];
  else if (count() === CATEGORIES_PER_MATCH && !(j in chosen))
    return pop('اخترت ٦ فئات', '<p>اضغط على الباك المختار لإلغاء اختياره، وبعدين اختار البديل.</p>');
  else chosen[j] = mode;
  cards();
}
