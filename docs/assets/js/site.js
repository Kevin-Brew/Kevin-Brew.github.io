// Text size and print buttons on sermon pages, and the "It is ... now" line on the front page.
(function () {
  var text = document.getElementById('sermon-text');
  if (text) {
    var size = parseInt(getComputedStyle(text).fontSize, 10);
    try { size = +localStorage.getItem('text-size') || size; } catch (e) {}
    var show = function () { text.style.fontSize = size + 'px'; };
    show();
    document.querySelectorAll('[data-size]').forEach(function (b) {
      b.addEventListener('click', function () {
        size = Math.max(18, Math.min(34, size + +b.dataset.size));
        show();
        try { localStorage.setItem('text-size', size); } catch (e) {}
      });
    });
    document.querySelector('[data-print]').addEventListener('click', function () { window.print(); });
  }

  // Which season is it? Days are counted in UTC so that clock changes don't matter.
  function seasonOn(now) {
    var y = now.getFullYear(), DAY = 864e5;
    var day = function (m, d) { return Date.UTC(y, m - 1, d); };
    var today = day(now.getMonth() + 1, now.getDate());
    var a = y % 19, b = Math.floor(y / 100), c = y % 100;
    var h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    var easter = day(Math.floor(n / 31), n % 31 + 1);
    var christmas = day(12, 25);
    var advent = christmas - ((new Date(christmas).getUTCDay() || 7) + 21) * DAY;
    if (today >= christmas || today < day(1, 6)) return 'Christmas';
    if (today >= advent) return 'Advent';
    if (today < easter - 46 * DAY) return 'Epiphany';
    if (today < easter - 7 * DAY) return 'Lent';
    if (today < easter) return 'Holy_Week';
    if (today < easter + 50 * DAY) return 'Easter';
    return 'Proper';
  }
  window.seasonOn = seasonOn;
  var tile = document.querySelector('.sea[data-season="' + seasonOn(new Date()) + '"]');
  if (tile) {
    var name = tile.querySelector('.g').textContent, now = document.createElement('b');
    now.textContent = name === 'After Trinity' ? 'We are here now' : 'It is ' + name + ' now';
    tile.appendChild(now);
  }
})();
