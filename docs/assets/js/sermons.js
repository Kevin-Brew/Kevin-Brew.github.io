// "Find a sermon". The page arrives with its newest sermons already listed.
// The short list loads when someone filters, and the full text only when someone searches.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var list = $('list'), rows = $('rows'), q = $('q'), years = $('years');
  var chips = [].slice.call(document.querySelectorAll('.chip'));
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var season = '', shown = 12, index = null, texts = null, getting = {}, failed = false, timer;
  // Names of Bible books and the short forms used in the sermons
  var BOOKS = [['genesis', 'gen'], ['exodus', 'exod', 'ex'], ['leviticus', 'lev'], ['numbers', 'num'], ['deuteronomy', 'deut'], ['joshua', 'josh'], ['judges'], ['ruth'], ['samuel', 'sam'], ['kings', 'kgs'], ['chronicles', 'chron'], ['nehemiah', 'neh'], ['job'], ['psalms', 'psalm', 'ps'], ['proverbs', 'prov'], ['ecclesiastes', 'eccles'], ['isaiah', 'isa', 'is'], ['jeremiah', 'jer'], ['lamentations', 'lam'], ['ezekiel', 'ezek'], ['daniel', 'dan'], ['hosea', 'hos'], ['joel'], ['amos'], ['jonah'], ['micah', 'mic'], ['habakkuk', 'hab'], ['zechariah', 'zech'], ['malachi', 'mal'], ['matthew', 'matt', 'mt'], ['mark', 'mk'], ['luke', 'lk'], ['john', 'jn'], ['acts'], ['romans', 'rom'], ['corinthians', 'cor'], ['galatians', 'gal'], ['ephesians', 'eph'], ['philippians', 'phil'], ['colossians', 'col'], ['thessalonians', 'thess'], ['timothy', 'tim'], ['titus'], ['hebrews', 'heb'], ['james', 'jas'], ['peter', 'pet'], ['revelation', 'rev']];

  function plain(s) {
    return s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function get(name) {
    if (!getting[name]) {
      getting[name] = fetch(list.dataset[name]).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
      getting[name].catch(function () { delete getting[name]; });
    }
    return getting[name];
  }
  // "Luke 10", "1 Cor 13:4" and so on become a pattern that also finds the short and long forms
  function passage(text) {
    var m = text.match(/^([123]\s*)?([a-z]+)\.?\s*(\d+)(?:\s*[:.v]\s*(\d+))?(?:\s*-\s*\d+)?$/);
    var book = m && BOOKS.filter(function (b) { return b.indexOf(m[2]) >= 0; })[0];
    if (!book) return null;
    return new RegExp((m[1] ? '\\b' + m[1].trim() + '\\s*' : '\\b') + '(?:' + book.join('|') + ')\\.?\\s*(?:chapter\\s*)?' + m[3] +
      (m[4] ? '\\s*(?:[:.v]|verses?)\\s*' + m[4] + '(?!\\d)' : '(?!\\d)'));
  }
  // 3: in the title or summary. 2: the whole phrase is in the sermon. 1: every word is in the sermon.
  function rank(i, text, words, ref) {
    var r = index[i], head = r.head || (r.head = plain(r[1] + ' ' + r[3] + ' ' + nice(r[0]) + ' ' + r[2] + ' ' + r[4].replace(/_/g, ' ')));
    var body = texts && (texts.plain[i] || (texts.plain[i] = plain(texts[i])));
    if (ref) return ref.test(head) ? 3 : body && ref.test(body) ? 2 : 0;
    var starts = function (where) { return words.every(function (w) { return w.test(where); }); };
    if (starts(head)) return 3;
    if (!body) return 0;
    if (words.length > 1 && body.indexOf(text) >= 0) return 2;
    return starts(head + ' ' + body) ? (words.length > 1 ? 1 : 2) : 0;
  }
  function nice(d) { d = d.split('-'); return +d[2] + ' ' + MONTHS[d[1] - 1] + ' ' + d[0]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function row(r) {
    var li = el('li'), a = el('a', 'row'), img = el('img', r[7] ? 'own' : ''), t = el('span', 'rt'), d = el('span', 'rd');
    a.href = r[5]; img.src = r[6]; img.alt = ''; img.width = img.height = 104; img.loading = 'lazy';
    t.appendChild(el('span', 'g', r[1])); t.appendChild(el('span', '', r[3]));
    d.appendChild(el('b', '', nice(r[0]))); d.appendChild(el('span', '', r[2]));
    a.appendChild(img); a.appendChild(t); a.appendChild(d); li.appendChild(a);
    return li;
  }
  function draw() {
    var text = plain(q.value).trim().replace(/\s+/g, ' '), ref = passage(text), span = years.value && years.value.split('-');
    var words = text.split(' ').filter(Boolean).map(function (w) {
      return new RegExp('(?:^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    });
    var hits = [];
    index.forEach(function (r, i) {
      var y = +r[0].slice(0, 4);
      if (season && r[4].split(' ').indexOf(season) < 0) return;
      if (span && (y < +span[0] || y > +span[1])) return;
      var k = text ? rank(i, text, words, ref) : 1;
      if (k) hits.push([k, i]);
    });
    hits.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    rows.textContent = '';
    hits.slice(0, shown).forEach(function (h) { rows.appendChild(row(index[h[1]])); });
    var searching = text && !texts && !failed;
    $('count').textContent = (hits.length === 1 ? '1 sermon' : hits.length + ' sermons') +
      (searching ? ' so far, still searching the full text' : text && failed ? ' by title and summary. The full text did not load.' : text ? '' : ', newest first');
    $('none').hidden = hits.length > 0 || searching;
    $('more').hidden = hits.length <= shown;
    $('pager').hidden = true;
  }
  function update() {
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.season === season)); });
    var p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (years.value) p.set('years', years.value);
    if (season) p.set('season', season);
    history.replaceState(null, '', location.pathname + (String(p) ? '?' + p : ''));
    get('index').then(function (data) {
      index = data;
      draw();
      if (q.value.trim() && !texts) {
        get('text').then(function (t) { texts = t; texts.plain = []; failed = false; }, function () { failed = true; }).then(draw);
      }
    }).catch(function () { $('count').textContent = 'The list did not load. Please try again.'; });
  }
  function change() { shown = 12; update(); }

  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(change, 200); });
  $('find').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); change(); q.blur(); });
  years.addEventListener('change', change);
  chips.forEach(function (c) { c.addEventListener('click', function () { season = c.dataset.season; change(); }); });
  $('more').addEventListener('click', function () {
    var first = shown;
    shown += 20;
    get('index').then(function (data) {
      index = data;
      draw();
      var next = rows.children[first];
      if (next) next.firstChild.focus({ preventScroll: true });
    });
  });

  var start = new URLSearchParams(location.search);
  q.value = start.get('q') || q.value;
  if (start.get('years')) years.value = start.get('years');
  season = start.get('season') || '';
  if (!chips.some(function (c) { return c.dataset.season === season; })) season = '';
  if (q.value || years.value || season) update();
  else if (list.dataset.page === '1') { $('more').hidden = false; $('pager').hidden = true; }
})();
