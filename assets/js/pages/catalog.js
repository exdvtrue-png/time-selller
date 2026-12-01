/* Каталог: подборки, бренды, фасетные фильтры, сортировка, состояние в URL */
(function () {
  'use strict';
  var TS = window.TS, C = window.TS_CONFIG, ui = TS.ui, esc = TS.esc;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  $$('[data-icon]').forEach(function (el) { el.outerHTML = ui.icon(el.getAttribute('data-icon')); });

  var QS_KEY = 'ts_catalog_qs';
  var MULTI = ['brand', 'cat', 'mech', 'size'];
  var products = [], brands = [];

  /* ───────── Состояние ↔ URL ───────── */

  function emptyState() {
    return { scn: '', brand: [], cat: [], mech: [], size: [], point: '', min: null, max: null, sort: 'actual', stock: false };
  }
  function readURL() {
    var q = new URLSearchParams(location.search);
    var s = emptyState();
    s.scn = TS.scenarioById(q.get('scn')) ? q.get('scn') : '';
    MULTI.forEach(function (k) { s[k] = (q.get(k) || '').split(',').filter(Boolean); });
    s.point = /^(gum|park)$/.test(q.get('point') || '') ? q.get('point') : '';
    var mn = parseInt(q.get('min'), 10), mx = parseInt(q.get('max'), 10);
    s.min = isNaN(mn) ? null : mn;
    s.max = isNaN(mx) ? null : mx;
    s.sort = TS.sorters[q.get('sort')] ? q.get('sort') : 'actual';
    s.stock = q.get('stock') === '1';
    return s;
  }
  function writeURL() {
    var q = new URLSearchParams();
    if (state.scn) q.set('scn', state.scn);
    MULTI.forEach(function (k) { if (state[k].length) q.set(k, state[k].join(',')); });
    if (state.point) q.set('point', state.point);
    if (state.min != null) q.set('min', state.min);
    if (state.max != null) q.set('max', state.max);
    if (state.sort !== 'actual') q.set('sort', state.sort);
    if (state.stock) q.set('stock', '1');
    var qs = q.toString().replace(/%2C/g, ',');
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    TS.storage.set('sessionStorage', QS_KEY, qs);
  }

  var state = readURL();

  /* ───────── Фильтрация ───────── */

  var tests = {
    scn: function (p) { var s = TS.scenarioById(state.scn); return !s || s.test(p); },
    brand: function (p) { return !state.brand.length || state.brand.indexOf(p.brandSlug) >= 0; },
    cat: function (p) { return !state.cat.length || state.cat.indexOf(p.category) >= 0; },
    mech: function (p) { return !state.mech.length || state.mech.indexOf(p.movement) >= 0; },
    size: function (p) { return !state.size.length || state.size.indexOf(p.size) >= 0; },
    point: function (p) { return !state.point || (p.status === 'in_stock' && p.locations.indexOf(state.point) >= 0); },
    price: function (p) { return (state.min == null || p.price >= state.min) && (state.max == null || p.price <= state.max); },
    stock: function (p) { return !state.stock || p.status === 'in_stock'; }
  };
  function filtered(except) {
    var ex = [].concat(except || []);
    return products.filter(function (p) {
      for (var k in tests) if (ex.indexOf(k) < 0 && !tests[k](p)) return false;
      return true;
    });
  }
  function countBy(list, key) {
    var c = {};
    list.forEach(function (p) {
      var v = key === 'brand' ? p.brandSlug : key === 'cat' ? p.category : key === 'mech' ? p.movement : p.size;
      c[v] = (c[v] || 0) + 1;
    });
    return c;
  }

  /* ───────── Построение интерфейса (один раз) ───────── */

  var GROUPS = {
    cat: TS.dict.category,
    mech: TS.dict.movementShort,
    size: TS.dict.size
  };

  function buildStatic() {
    // Подборки
    $('[data-scn]').innerHTML = [{ id: '', title: 'Все часы' }].concat(TS.scenarios).map(function (s) {
      return '<button type="button" role="tab" class="scn-tab" data-scn-id="' + s.id + '">' + esc(s.title) + '</button>';
    }).join('');

    // Бренды: панель и сайдбар
    $('[data-brandbar]').innerHTML = '<button type="button" class="chip chip--brand chip--all" data-brand-all>Все бренды</button>' +
      brands.map(function (b) {
        return '<button type="button" class="chip chip--brand" data-brand-chip="' + esc(b.slug) + '">' + esc(b.name) + ' <span class="chip__count num"></span></button>';
      }).join('') +
      '<a class="chip chip--ask" href="#ask">Нет нужного бренда?</a>';
    $('[data-group="brand"]').innerHTML = brands.map(function (b) { return opt('brand', b.slug, b.name); }).join('');

    Object.keys(GROUPS).forEach(function (g) {
      $('[data-group="' + g + '"]').innerHTML = Object.keys(GROUPS[g]).map(function (k) { return opt(g, k, GROUPS[g][k]); }).join('');
    });

    var prices = products.map(function (p) { return p.price; });
    if (prices.length) {
      $('[data-price-hint]').textContent = 'В каталоге: ' + TS.money(Math.min.apply(null, prices)) + ' — ' + TS.money(Math.max.apply(null, prices));
    }
  }
  function opt(group, value, label) {
    return '<label class="fopt"><input type="checkbox" data-f="' + group + '" value="' + esc(value) + '"><span>' + esc(label) + '</span><span class="chip__count num" data-c="' + group + ':' + esc(value) + '"></span></label>';
  }

  /* ───────── Синхронизация интерфейса с состоянием ───────── */

  function render() {
    var list = filtered().sort(TS.sorters[state.sort]);

    // Подборки
    $$('[data-scn-id]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-scn-id') === state.scn)); });
    var scn = TS.scenarioById(state.scn);
    $('[data-title]').textContent = scn ? scn.title + ' часы' : 'Каталог часов';
    if (scn && scn.id === 'sport') $('[data-title]').textContent = 'Спорт и ударопрочность';
    if (scn && scn.id === 'classic') $('[data-title]').textContent = 'Классика и механика';
    $('[data-crumb]').textContent = scn ? scn.title : 'Каталог';
    $('[data-lead]').textContent = scn ? scn.lead + '.' : 'Только оригинал. Наличие в ГУМе и Бишкек Парке обновляется ежедневно.';
    document.title = (scn ? scn.title + ' — ' : 'Каталог часов — ') + C.BRAND.name + ', Бишкек';

    // Фасетные счётчики
    MULTI.forEach(function (g) {
      var counts = countBy(filtered(g), g);
      $$('[data-c^="' + g + ':"]').forEach(function (el) {
        var v = el.getAttribute('data-c').slice(g.length + 1);
        var n = counts[v] || 0;
        el.textContent = n;
        var input = el.parentNode.querySelector('input');
        var checked = state[g].indexOf(v) >= 0;
        input.checked = checked;
        input.disabled = !n && !checked;
        el.parentNode.classList.toggle('is-disabled', input.disabled);
      });
    });
    var bc = countBy(filtered('brand'), 'brand');
    $$('[data-brand-chip]').forEach(function (b) {
      var slug = b.getAttribute('data-brand-chip');
      var on = state.brand.indexOf(slug) >= 0;
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('.chip__count').textContent = bc[slug] || 0;
      b.disabled = !bc[slug] && !on;
    });
    $('[data-brand-all]').setAttribute('aria-pressed', String(!state.brand.length));

    // Наличие и салон: Все · В наличии · ГУМ · Бишкек Парк
    var av = state.point || (state.stock ? 'stock' : 'all');
    var base = filtered(['point', 'stock']);
    var inStock = base.filter(function (p) { return p.status === 'in_stock'; });
    var avN = {
      stock: inStock.length,
      gum: inStock.filter(function (p) { return p.locations.indexOf('gum') >= 0; }).length,
      park: inStock.filter(function (p) { return p.locations.indexOf('park') >= 0; }).length
    };
    $$('[data-avail-v]').forEach(function (b) {
      var v = b.getAttribute('data-avail-v');
      var on = v === av;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $$('[data-avail-n]').forEach(function (el) { el.textContent = avN[el.getAttribute('data-avail-n')]; });

    $('[data-sort]').value = state.sort;
    var mn = $('[data-min]'), mx = $('[data-max]');
    if (document.activeElement !== mn) mn.value = state.min == null ? '' : state.min;
    if (document.activeElement !== mx) mx.value = state.max == null ? '' : state.max;

    // Счётчик
    var n = list.length;
    $('[data-count]').innerHTML = '<span class="toolbar__count-word">Найдено </span><strong class="num">' + n + '</strong> ' + TS.plural(n, 'модель', 'модели', 'моделей');
    $('[data-show]').textContent = 'Показать ' + n;

    // Активные фильтры
    var chips = [];
    function chip(label, key, value) {
      chips.push('<button type="button" class="chip chip--x" data-rm="' + key + '" data-rm-v="' + esc(value || '') + '">' + esc(label) + ui.icon('close') + '</button>');
    }
    state.brand.forEach(function (v) { var b = brands.filter(function (x) { return x.slug === v; })[0]; chip(b ? b.name : v, 'brand', v); });
    state.cat.forEach(function (v) { chip(TS.dict.category[v] || v, 'cat', v); });
    state.mech.forEach(function (v) { chip(TS.dict.movement[v] || v, 'mech', v); });
    state.size.forEach(function (v) { chip(TS.dict.size[v] || v, 'size', v); });
    if (state.min != null || state.max != null) {
      chip((state.min != null ? 'от ' + TS.fmt(state.min) : '') + (state.max != null ? ' до ' + TS.fmt(state.max) : '') + ' сом', 'price');
    }
    // Наличие и салон видны в переключателе над сеткой — отдельные чипы для них не нужны.
    var activeCount = chips.length;
    if (activeCount) chips.push('<button type="button" class="btn btn--ghost" data-reset>Сбросить всё</button>');
    $('[data-active]').innerHTML = chips.join('');
    $('[data-fcount]').textContent = activeCount ? '· ' + activeCount : '';

    // Сетка
    var gridHtml = n ? list.map(function (p) { return ui.card(p, { point: state.point, vt: true }); }).join('') :
      '<div class="empty"><h3>Ничего не нашлось</h3>' +
      '<p>' + esc(emptyReason()) + ' Или напишите нам — привезём нужную модель под заказ.</p>' +
      '<div class="empty__actions"><button type="button" class="btn btn--outline btn--m" data-reset>Сбросить фильтры</button>' +
      '<a class="btn btn--primary btn--m" href="#ask">Спросить о наличии</a></div></div>';
    paintGrid(gridHtml);

    writeURL();
    updateAsk();
  }

  /* «Перекладка витрины»: смена выдачи анимируется через View Transitions (если браузер умеет и
     пользователь не просил меньше движения). Первая отрисовка — без анимации. */
  var painted = false;
  var reduceMotion = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function paintGrid(html) {
    var grid = $('[data-grid]');
    if (grid.innerHTML === html) return;
    if (painted && document.startViewTransition && !reduceMotion.matches && !document.hidden) {
      document.startViewTransition(function () { grid.innerHTML = html; });
    } else {
      grid.innerHTML = html;
    }
    painted = true;
  }

  /** Подсказка для пустой выдачи: называет самое вероятное ограничение. */
  function emptyReason() {
    var prices = products.map(function (p) { return p.price; });
    var lo = Math.min.apply(null, prices), hi = Math.max.apply(null, prices);
    if (state.min != null && state.min > hi) return 'В каталоге нет часов дороже ' + TS.money(hi) + ' — уменьшите «от».';
    if (state.max != null && state.max < lo) return 'Самые доступные часы стоят ' + TS.money(lo) + ' — увеличьте «до».';
    if (state.point) { var l = TS.locationById(state.point); return 'В салоне ' + (l ? l.short : '') + ' таких сейчас нет — посмотрите «Все».'; }
    return 'Попробуйте ослабить фильтры.';
  }

  /* ───────── «Не нашли нужную модель или бренд?» ───────── */

  function askText() {
    var q = $('[data-ask-q]').value.trim();
    var ctx = [];
    state.brand.forEach(function (v) { var b = brands.filter(function (x) { return x.slug === v; })[0]; if (b) ctx.push(b.name); });
    state.cat.forEach(function (v) { ctx.push(TS.dict.category[v]); });
    state.mech.forEach(function (v) { ctx.push(TS.dict.movementShort[v]); });
    state.size.forEach(function (v) { ctx.push(TS.dict.size[v]); });
    if (state.min != null || state.max != null) {
      ctx.push('бюджет ' + (state.min != null ? 'от ' + TS.fmt(state.min) + ' ' : '') + (state.max != null ? 'до ' + TS.fmt(state.max) + ' ' : '') + 'сом');
    }
    var lines = ['Здравствуйте! Ищу часы, которых не нашлось на сайте ' + C.BRAND.name + '.'];
    lines.push(q ? 'Ищу: ' + q : 'Подскажите, что есть в наличии.');
    if (ctx.length) lines.push('Параметры: ' + ctx.join(', ').replace(/ /g, ' '));
    var pl = TS.locationById(state.point);
    lines.push('Удобнее примерить: ' + (pl ? pl.short : 'ГУМ или Бишкек Парк') + '.');
    return lines.join('\n');
  }
  function updateAsk() {
    $('[data-ask-wa]').href = TS.links.wa(askText());
  }
  $('[data-ask-q]').addEventListener('input', updateAsk);
  $('[data-ask-wa]').addEventListener('click', function () { this.href = TS.links.wa(askText()); });
  $('[data-ask-ig]').addEventListener('click', function () { ui.sendInstagram(askText()); });
  updateAsk();

  /* ───────── События ───────── */

  function setAvail(v) {
    state.stock = v === 'stock';
    state.point = v === 'gum' || v === 'park' ? v : '';
    render();
  }
  // Переключатель наличия — radiogroup: стрелки двигают выбор, как у нативных радиокнопок.
  $('[data-avail]').addEventListener('keydown', function (e) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!keys[e.key]) return;
    e.preventDefault();
    var opts = $$('[data-avail-v]');
    var i = opts.indexOf(document.activeElement);
    var next = opts[(i + keys[e.key] + opts.length) % opts.length];
    setAvail(next.getAttribute('data-avail-v'));
    next.focus();
  });

  function toggle(arr, v) {
    var i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1); else arr.push(v);
  }

  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-scn-id]'))) { state.scn = t.getAttribute('data-scn-id'); render(); return; }
    if ((t = e.target.closest('[data-brand-chip]'))) { toggle(state.brand, t.getAttribute('data-brand-chip')); render(); return; }
    if (e.target.closest('[data-brand-all]')) { state.brand = []; render(); return; }
    if ((t = e.target.closest('[data-avail-v]'))) { setAvail(t.getAttribute('data-avail-v')); return; }
    if ((t = e.target.closest('[data-rm]'))) {
      var k = t.getAttribute('data-rm'), v = t.getAttribute('data-rm-v');
      if (MULTI.indexOf(k) >= 0) toggle(state[k], v);
      else if (k === 'price') { state.min = null; state.max = null; }
      else if (k === 'stock') state.stock = false;
      else if (k === 'point') state.point = '';
      render();
      return;
    }
    if (e.target.closest('[data-reset]')) {
      // Сбрасываем фильтры из панели; подборку, сортировку и выбор наличия/салона (он на виду) не трогаем.
      var keep = { scn: state.scn, sort: state.sort, stock: state.stock, point: state.point };
      state = Object.assign(emptyState(), keep);
      render();
      return;
    }
    if (e.target.closest('[data-filters-open]')) { setDrawer(true); return; }
    if (e.target.closest('[data-filters-close]')) { setDrawer(false); }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-f]')) {
      var g = t.getAttribute('data-f');
      toggle(state[g], t.value);
      render();
    } else if (t.matches('[data-point]')) {
      state.point = t.value;
      render();
    } else if (t.matches('[data-stock]')) {
      state.stock = t.checked;
      render();
    } else if (t.matches('[data-sort]')) {
      state.sort = t.value;
      render();
    }
  });

  var priceTimer;
  ['[data-min]', '[data-max]'].forEach(function (sel) {
    $(sel).addEventListener('input', function () {
      clearTimeout(priceTimer);
      priceTimer = setTimeout(applyPrice, 450);
    });
    $(sel).addEventListener('change', applyPrice);
  });
  function applyPrice() {
    clearTimeout(priceTimer);
    var mn = parseInt($('[data-min]').value, 10), mx = parseInt($('[data-max]').value, 10);
    mn = isNaN(mn) || mn <= 0 ? null : mn;
    mx = isNaN(mx) || mx <= 0 ? null : mx;
    if (mn != null && mx != null && mn > mx) { var tmp = mn; mn = mx; mx = tmp; }
    if (mn === state.min && mx === state.max) return;
    state.min = mn; state.max = mx;
    render();
  }

  // Мобильная панель фильтров
  var drawer = $('[data-filters]'), scrim = $('.filters-scrim'), opener = $('[data-filters-open]');
  function setDrawer(open) {
    var mobile = matchMedia('(max-width: 899px)').matches;
    drawer.classList.toggle('is-open', open);
    scrim.hidden = !open;
    opener.setAttribute('aria-expanded', String(open));
    if (open && mobile) { drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); }
    else { drawer.removeAttribute('role'); drawer.removeAttribute('aria-modal'); }
    document.documentElement.classList.toggle('no-scroll', open && mobile);
    if (open) drawer.querySelector('[data-filters-close]').focus();
    else if (mobile && drawer.contains(document.activeElement)) opener.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (!drawer.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setDrawer(false); return; }
    // Фокус не уходит из открытой панели на телефоне
    if (e.key === 'Tab' && drawer.getAttribute('aria-modal') === 'true') {
      var f = Array.prototype.filter.call(drawer.querySelectorAll('button, input, select, a[href]'), function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ───────── Старт ───────── */

  $('[data-grid]').innerHTML = ui.skeletons(6);
  TS.data.load().then(function (d) {
    products = d.products;
    brands = d.brands;
    buildStatic();
    render();
  });
})();
