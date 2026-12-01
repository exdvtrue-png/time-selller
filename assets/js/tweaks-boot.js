/* Применяет сохранённые «Твики» до отрисовки страницы, чтобы не было мигания. */
(function () {
  var t;
  try { t = JSON.parse(localStorage.getItem('ts_tweaks_v1') || 'null'); } catch (e) { t = null; }
  window.TS_TWEAKS_DEFAULT = {
    accent: '#8A6A35', bg: 'ivory', font: 'Prata', radius: 6, cols: 4, ratio: '4/5',
    mood: 'playful', btn: 'lift'
  };
  t = Object.assign({}, window.TS_TWEAKS_DEFAULT, t || {});
  window.TS_TWEAKS = t;
  var r = document.documentElement;
  r.style.setProperty('--accent', t.accent);
  r.style.setProperty('--radius', t.radius + 'px');
  r.setAttribute('data-cols', t.cols);
  r.style.setProperty('--ratio', t.ratio);
  r.style.setProperty('--font-display', "'" + t.font + "', 'Times New Roman', serif");
  r.setAttribute('data-bg', t.bg);
  r.setAttribute('data-mood', t.mood);
  r.setAttribute('data-btn', t.btn);
  if (t.font !== 'Prata') {
    var map = {
      'Cormorant Garamond': 'Cormorant+Garamond:wght@500;600',
      'Playfair Display': 'Playfair+Display:wght@400;500',
      'Forum': 'Forum'
    };
    if (map[t.font]) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=' + map[t.font] + '&subset=cyrillic&display=swap';
      document.head.appendChild(l);
    }
  }
})();
