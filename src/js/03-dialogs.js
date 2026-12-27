// Pop-up windows: rules, menu, picture sources, new match.
function pop(title, html, closeText = 'تمام') {
  modal.innerHTML = '<h2>' + title + '</h2>' + html + button(closeText, 'modal.close()', 'go');
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}

function rules() {
  pop(
    'شلون نلعب؟',
    `<p>سمّوا الفريقين واختاروا ٦ فئات، باك واحد من كل فئة. المباراة ٣٦ دور بالتناوب. الحكم يمسك الجهاز والجواب شفهي.</p>
      <p><b>الأسئلة</b> · لكل فريق سؤال بـ٢٠٠ و٤٠٠ و٦٠٠ لكل فئة. صح تكسب النقاط، غلط صفر. ضاعف قبل الكشف، أو احجب مضاعفة خصمك في سؤاله المباشر القادم.</p>
      <p><b>اللستة</b> · ٦ لستات بكل فئة مفتوحة للفريقين، وكل فريق يختار ٣ منها. الفريق اللي يختار اللستة له الأولوية ويجاوب أول، وبعده يتناوب الفريقين على نفس اللستة. كل لستة فيها ١٠ أجوبة، من ١٠ نقاط للأسهل إلى ١٠٠ للأصعب.</p>
      <p>الحكم يكتب الجواب اللي ينقال: إذا صح ينفتح وتنحسب نقاطه، وإذا غلط يضغط «غلط» ويروح الدور للفريق الثاني بدون خصم. تخلص اللستة إذا انفتحت كلها أو صار ${arabic(settings.misses)} أغلاط ورا بعض.</p>
      <p><b>مساعدات اللستة</b> لكل فريق بالمباراة: تلميحين يكشفون بداية جواب، وباس واحد يعطي الدور للخصم بدون ما ينحسب غلط، وجوابين بدور واحد مرة وحدة.</p>
      <p>إذا خلص الوقت يرن الجرس وتتسكر المساعدات، والحكم يقرر إذا الجواب كان بوقته.</p>
      <p>زر VAR بالأسئلة يوقف الوقت، ويقدر الحكم يشوف الجواب ويحكم أو يرجع للسؤال. «شاشة الحكم» باللستة تعرض الأجوبة. خلّ الشاشة عند الحكم قبل ما تعرض أي جواب. زر تراجع يرجّع آخر حركة.</p>`
  );
}

function menu() {
  pop(
    'خيارات اللعبة',
    box(button('مصادر الصور', 'sources()') + (g ? button('مباراة جديدة', 'resetGame()') : ''), 'flex') +
      choice('وقت الدور', 'turnSeconds', [15, 20, 30, 45, 60], n => arabic(n) + ' ثانية') +
      choice('تخلص اللستة بعد', 'misses', [2, 4], n => arabic(n) + ' أغلاط ورا بعض') +
      '<p>تنحفظ المباراة على هالمتصفح إذا كان التخزين متاح. واللعبة تتذكر الأسئلة اللي انفتحت، وتبدأ بالأسئلة اليديدة كل مباراة.</p>',
    'رجوع'
  );
}

function choice(label, key, values, text) {
  const options = values.map(
    n => '<option value="' + n + '"' + (settings[key] === n ? ' selected' : '') + '>' + text(n) + '</option>'
  );
  return (
    '<label class="setting">' + label + ' <select onchange="settings.' + key + '=Number(this.value);save()">' +
    options.join('') + '</select></label>'
  );
}

function sources() {
  const link = (url, name) => '<a href="' + url + '" target="_blank">' + name + '</a>';
  pop(
    'مصادر الصور',
    '<p>الصور مصغّرة للعرض، مع اقتصاص أو تغطية مؤقتة في بعض الأسئلة. تفاصيل النسب والترخيص في صفحة كل صورة. تسري رخص المشاركة بالمثل على نسخ الصور المعنية.</p><p>' +
      [
        link('https://flagcdn.com', 'Flagcdn'),
        link('https://simpleicons.org', 'Simple Icons'),
        link('https://www.uefa.com/uefachampionsleague/history/', 'UEFA')
      ].join(' · ') +
      '</p>' +
      CONTENT.credits
        .map(
          c =>
            '<p dir="ltr"><a target="_blank" rel="noopener" href="' + esc(c.url) + '">' + esc(c.title) + '</a> ' +
            esc(c.author) + ' ' + esc(c.license) + '</p>'
        )
        .join('')
  );
}

function resetGame() {
  pop(
    'تبدأ من يديد؟',
    '<p>راح تنتهي المباراة الحالية وتنمسح نتيجتها.</p>' + button('إي، ارجع للاختيار', 'fresh()', 'primary'),
    'نكمل'
  );
}

function fresh() {
  modal.close();
  g = null;
  historyStack = [];
  filter = 0;
  setup();
}
