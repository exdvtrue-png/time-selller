/* TIMESELLER UI: шапка, подвал, карточки, тосты, панель «Твики». */
(function () {
  'use strict';

  var C = window.TS_CONFIG;
  var TS = window.TS;
  var esc = TS.esc;
  var ui = (TS.ui = {});

  var ICON = {
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.4"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.7 8.7 0 0 0-7.5 13.1L3.3 20.8l4.6-1.2A8.7 8.7 0 1 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9 8.3c.2-.4.5-.4.8-.4h.4c.2 0 .4.1.5.4l.6 1.5c.1.2 0 .5-.1.6l-.5.6c.6 1.1 1.5 2 2.6 2.6l.6-.5c.2-.2.4-.2.6-.1l1.5.6c.3.1.4.3.4.5v.4c0 .3 0 .6-.4.8-.5.3-1.3.5-2.2.2a8 8 0 0 1-4.9-4.9c-.3-.9-.1-1.7.1-2.3Z" fill="currentColor"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke="currentColor" stroke-width="1.4"/><circle cx="16" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4L19 7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    palette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.4-1.9-.5-1.2.3-2.4 1.6-2.4h1.6a3.9 3.9 0 0 0 3.9-3.9C20.5 7.6 16.7 3.5 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="11" r="1.1" fill="currentColor"/><circle cx="11" cy="7.6" r="1.1" fill="currentColor"/><circle cx="15.2" cy="8.4" r="1.1" fill="currentColor"/></svg>',
    try: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9.5 7.6 10.3 3h3.4l.8 4.6M9.5 16.4l.8 4.6h3.4l.8-4.6M12 10v2.2l1.4.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  ui.icon = function (n) { return ICON[n] || ''; };

  /* ───────── Изображения ───────── */

  ui.imgFail = function (el) {
    el.onerror = null;
    if (el.dataset.fallback) el.src = el.dataset.fallback;
    el.classList.add('is-art');
  };

  ui.img = function (p, opts) {
    opts = opts || {};
    var alt = esc(p.brand + ' ' + p.model + (p.ref ? ', ' + p.ref : ''));
    var art = TS.art.uri(p);
    var src = opts.src || p.images[0];
    var lazy = opts.eager ? '' : ' loading="lazy" decoding="async"';
    if (!src) return '<img class="is-art" src="' + art + '" alt="' + alt + '"' + lazy + '>';
    return '<img src="' + esc(src) + '" data-fallback="' + art + '" onerror="TS.ui.imgFail(this)" alt="' + alt + '"' + lazy + '>';
  };

  /* ───────── Бейджи, цены ───────── */

  ui.badge = function (p) {
    return p.status === 'on_order'
      ? '<span class="badge badge--wait">Под заказ</span>'
      : '<span class="badge badge--ok">В наличии</span>';
  };

  ui.where = function (p) {
    if (p.status === 'on_order') return 'Привезём под заказ';
    if (!p.locations.length) return 'Точку уточнит менеджер';
    return p.locations.map(function (id) { var l = TS.locationById(id); return l ? l.name : id; }).join(' · ');
  };

  ui.price = function (p, cls, noOff) {
    return '<div class="price ' + (cls || '') + '">' +
      '<span class="price__now num">' + TS.money(p.price) + '</span>' +
      (p.oldPrice ? '<span class="price__old num">' + TS.money(p.oldPrice) + '</span>' +
        (noOff ? '' : '<span class="price__off num">−' + p.discount + '%</span>') : '') +
      '</div>';
  };

  ui.stickers = function (p) {
    var s = '';
    if (p.discount) s += '<span class="sticker num" aria-label="Скидка ' + p.discount + '%">−' + p.discount + '%</span>';
    if (p.featured && p.status === 'in_stock') s += '<span class="sticker sticker--hit">Хит</span>';
    return s ? '<span class="stickers">' + s + '</span>' : '';
  };

  /* ───────── Карточка товара ───────── */

  /* Кнопка-иконка: подпись остаётся для скринридеров. */
  ui.addLabel = function (inCart) {
    return inCart
      ? ICON.check + '<span class="visually-hidden">В подборке — открыть подборку</span>'
      : ICON.bag + '<span class="visually-hidden">Добавить в подборку</span>';
  };

  /** Нижняя строка карточки — сразу действие: «Примерить в ГУМе» / «Примерить · ГУМ, Парк» / «Узнать срок».
      Открывает WhatsApp с моделью и салоном. */
  ui.tryOn = function (p, pointId) {
    var l = TS.order.tryOnPoint(p, pointId);
    var onOrder = p.status === 'on_order';
    var long = onOrder ? 'Узнать срок поставки' : 'Записаться на примерку';
    var short = onOrder ? 'Срок поставки' : 'На примерку';
    var short1 = function (id) { return id === 'gum' ? 'ГУМ' : 'Парк'; };
    var sub = onOrder ? '' : l ? short1(l.id) : p.locations.map(short1).join(' · ');
    return '<a class="card__try" href="' + TS.links.wa(TS.order.tryOnMessage(p, pointId)) + '" target="_blank" rel="noopener"' +
      ' aria-label="' + esc(long + (sub ? ' (' + sub + ')' : '') + ': ' + p.brand + ' ' + p.model + ' — откроется WhatsApp') + '">' +
      ui.icon(onOrder ? 'wa' : 'pin') +
      '<span class="card__try-label"><span class="card__try-long">' + esc(long) + '</span><span class="card__try-short">' + esc(short) + '</span></span>' +
      (sub ? '<span class="card__try-sub">' + esc(sub) + '</span>' : '') +
      ui.icon('arrow') + '</a>';
  };

  ui.card = function (p, opts) {
    opts = opts || {};
    var inCart = TS.cart.has(p.id);
    var href = TS.links.product(p.id);
    var meta = [p.ref, p.diameter ? TS.mm(p.diameter) : ''].filter(Boolean).join(' · ');
    var vt = opts.vt ? ' style="view-transition-name:c-' + String(p.id).replace(/[^a-zA-Z0-9_-]/g, '-') + '"' : '';
    return '<article class="card" data-id="' + esc(p.id) + '"' + vt + '>' +
      '<a class="card__media" href="' + href + '" tabindex="-1" aria-hidden="true">' + ui.img(p) +
        // В каталоге наличие — норма; бейджем помечаем только исключение «Под заказ».
        (p.status === 'on_order' ? ui.badge(p) : '') + '</a>' +
      '<div class="card__body">' +
        '<p class="card__brand eyebrow">' + esc(p.brand) + '</p>' +
        '<h3 class="card__title"><a href="' + href + '">' + esc(p.model) + '</a></h3>' +
        '<p class="card__meta num">' + esc(meta) + '</p>' +
        '<div class="card__foot">' + ui.price(p) +
          '<button type="button" class="card__add' + (inCart ? ' is-in' : '') + '" data-add="' + esc(p.id) + '"' + (inCart ? ' aria-label="В подборке — открыть подборку"' : '') + '>' + ui.addLabel(inCart) + '</button>' +
        '</div>' +
        ui.tryOn(p, opts.point) +
      '</div>' +
    '</article>';
  };

  ui.skeletons = function (n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<div class="card card--skeleton" aria-hidden="true"><div class="card__media"></div><div class="card__body"><span></span><span></span><span></span></div></div>';
    return s;
  };

  /* ───────── Тосты ───────── */

  var toastWrap;
  ui.toast = function (msg, opts) {
    opts = opts || {};
    if (!toastWrap) {
      toastWrap = document.createElement('div');
      toastWrap.className = 'toasts';
      toastWrap.setAttribute('role', 'status');
      toastWrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastWrap);
    }
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span class="toast__msg">' + esc(msg) + '</span>' +
      (opts.action ? '<a class="toast__action" href="' + esc(opts.action.href || '#') + '"' + (opts.action.blank ? ' target="_blank" rel="noopener"' : '') + '>' + esc(opts.action.label) + '</a>' : '');
    if (opts.action && opts.action.onClick) {
      t.querySelector('.toast__action').addEventListener('click', function (e) {
        if (!opts.action.href) e.preventDefault();
        opts.action.onClick(e);
      });
    }
    toastWrap.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-on'); });
    setTimeout(function () {
      t.classList.remove('is-on');
      setTimeout(function () { t.remove(); }, 300);
    }, opts.timeout || 4200);
  };

  /** Копирует текст и открывает Директ магазина (в рамках того же клика — без блокировки всплывающих окон). */
  ui.sendInstagram = function (text) {
    var res = TS.copyText(text);
    var msg = 'Текст скопирован — вставьте в Директ @' + C.INSTAGRAM.username;
    if (res === true) {
      ui.toast(msg, { timeout: 6000 });
      window.open(TS.links.igDirect(), '_blank', 'noopener');
      return;
    }
    res.then(function (ok) {
      ui.toast(ok ? msg : 'Не удалось скопировать автоматически — откройте Директ и опишите запрос', {
        timeout: 8000, action: { label: 'Открыть Директ', href: TS.links.igDirect(), blank: true }
      });
    });
  };

  /* ───────── Шапка и подвал ───────── */

  function navLinks(page) {
    var items = [
      ['catalog', 'catalog.html', 'Каталог'],
      ['men', 'catalog.html?scn=men', 'Мужские'],
      ['women', 'catalog.html?scn=women', 'Женские'],
      ['brands', 'index.html#brands', 'Бренды'],
      ['stores', 'index.html#stores', 'Салоны']
    ];
    var scn = TS.param('scn');
    return items.map(function (i) {
      var active = (page === 'catalog' && ((i[0] === 'catalog' && !scn) || i[0] === scn));
      return '<a href="' + i[1] + '"' + (active ? ' aria-current="page"' : '') + '>' + i[2] + '</a>';
    }).join('');
  }

  ui.renderHeader = function () {
    var el = document.getElementById('site-header');
    if (!el) return;
    var page = document.body.getAttribute('data-page');
    var waHi = TS.links.wa('Здравствуйте! Пишу с сайта ' + C.BRAND.name + '.');
    el.innerHTML =
      '<div class="topbar"><div class="container topbar__in">' +
        '<span>' + esc(C.BRAND.positioning) + ' · ' + C.LOCATIONS.map(function (l) { return esc(l.short); }).join(' · ') + '</span>' +
        '<span class="topbar__links"><a href="' + waHi + '" target="_blank" rel="noopener">WhatsApp <span class="num">' + esc(C.WHATSAPP.display) + '</span></a>' +
        '<a href="' + esc(TS.links.igProfile()) + '" target="_blank" rel="noopener">@' + esc(C.INSTAGRAM.username) + '</a></span>' +
      '</div></div>' +
      '<div class="container header__in">' +
        '<button class="icon-btn header__burger" type="button" aria-label="Меню" aria-expanded="false" data-menu-open>' + ICON.menu + '</button>' +
        '<a class="logo" href="index.html" aria-label="' + esc(C.BRAND.name) + ' — на главную">' +
          '<span class="logo__word">' + esc(C.BRAND.name) + '</span>' +
          '<span class="logo__sub">' + esc(C.BRAND.tagline) + '</span></a>' +
        '<nav class="nav" aria-label="Основная навигация">' + navLinks(page) + '</nav>' +
        '<a class="header__cart" href="cart.html"' + (page === 'cart' ? ' aria-current="page"' : '') + ' aria-label="Подборка">' + ICON.bag +
          '<span class="header__cart-label">Подборка</span><span class="header__count num" data-cart-count>0</span></a>' +
      '</div>' +
      '<div class="drawer drawer--menu" data-menu hidden>' +
        '<div class="drawer__scrim" data-menu-close></div>' +
        '<div class="drawer__panel" role="dialog" aria-modal="true" aria-label="Меню">' +
          '<div class="drawer__head"><span class="logo__word">' + esc(C.BRAND.name) + '</span>' +
          '<button class="icon-btn" type="button" aria-label="Закрыть" data-menu-close>' + ICON.close + '</button></div>' +
          '<nav class="drawer__nav">' + navLinks(page) + '<a href="cart.html">Подборка</a></nav>' +
          '<div class="drawer__foot">' +
            C.LOCATIONS.map(function (l) { return '<p>' + ICON.pin + esc(l.address) + '</p>'; }).join('') +
            '<a class="btn btn--wa btn--m btn--block" href="' + waHi + '" target="_blank" rel="noopener">' + ICON.wa + 'Написать в WhatsApp</a>' +
          '</div>' +
        '</div>' +
      '</div>';

    var menu = el.querySelector('[data-menu]');
    var opener = el.querySelector('[data-menu-open]');
    function setMenu(open) {
      menu.hidden = !open;
      opener.setAttribute('aria-expanded', String(open));
      document.documentElement.classList.toggle('no-scroll', open);
      if (open) menu.querySelector('.drawer__panel button').focus();
    }
    opener.addEventListener('click', function () { setMenu(true); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('[data-menu-close]') || e.target.closest('.drawer__nav a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
    ui.updateCartCount();
  };

  ui.renderFooter = function () {
    var el = document.getElementById('site-footer');
    if (!el) return;
    var year = new Date().getFullYear();
    el.innerHTML =
      '<div class="container footer__grid">' +
        '<div class="footer__brand">' +
          '<a class="logo logo--footer" href="index.html"><span class="logo__word">' + esc(C.BRAND.name) + '</span><span class="logo__sub">' + esc(C.BRAND.tagline) + '</span></a>' +
          '<p>' + esc(C.BRAND.description) + '. ' + esc(C.BRAND.positioning) + '.</p>' +
        '</div>' +
        '<div><h4 class="eyebrow">Салоны</h4>' +
          C.LOCATIONS.map(function (l) {
            return '<p><a href="' + esc(l.mapUrl) + '" target="_blank" rel="noopener">' + esc(l.address) + '</a>' + (l.hours ? '<br><span class="muted">' + esc(l.hours) + '</span>' : '') + '</p>';
          }).join('') +
        '</div>' +
        '<div><h4 class="eyebrow">Каталог</h4>' +
          '<p><a href="catalog.html">Все часы</a></p>' +
          TS.scenarios.map(function (s) { return '<p><a href="catalog.html?scn=' + s.id + '">' + esc(s.title) + '</a></p>'; }).join('') +
        '</div>' +
        '<div><h4 class="eyebrow">Связь</h4>' +
          '<p><a href="' + TS.links.wa() + '" target="_blank" rel="noopener">WhatsApp <span class="num">' + esc(C.WHATSAPP.display) + '</span></a></p>' +
          '<p><a href="' + esc(TS.links.igProfile()) + '" target="_blank" rel="noopener">Instagram @' + esc(C.INSTAGRAM.username) + '</a></p>' +
        '</div>' +
      '</div>' +
      '<div class="container footer__bottom"><span class="num">© ' + year + ' ' + esc(C.BRAND.name) + '</span><span>Цены указаны в сомах. Наличие обновляется ежедневно — уточняйте при брони.</span></div>';
  };

  ui.updateCartCount = function () {
    var n = TS.cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      if (el.dataset.ready && n > (Number(el.textContent) || 0)) {
        el.classList.remove('is-bump');
        void el.offsetWidth;
        el.classList.add('is-bump');
      }
      el.dataset.ready = '1';
      el.textContent = n;
      el.classList.toggle('is-empty', n === 0);
    });
  };

  function syncAddButtons() {
    document.querySelectorAll('[data-add]').forEach(function (b) {
      var inCart = TS.cart.has(b.getAttribute('data-add'));
      if (b.classList.contains('card__add')) {
        b.classList.toggle('is-in', inCart);
        if (inCart) b.setAttribute('aria-label', 'В подборке — открыть подборку'); else b.removeAttribute('aria-label');
        b.innerHTML = ui.addLabel(inCart);
      }
    });
  }

  /* Делегированный обработчик «В подборку» на карточках */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.card__add[data-add]');
    if (!b) return;
    e.preventDefault();
    var id = b.getAttribute('data-add');
    if (TS.cart.has(id)) {
      location.href = 'cart.html';
      return;
    }
    TS.cart.add(id, 1);
    var p = TS.state && TS.data.byId(TS.state.products, id);
    ui.toast((p ? p.brand + ' ' + p.model : 'Модель') + ' — в подборке', { action: { label: 'Открыть', href: 'cart.html' } });
  });

  document.addEventListener('ts:cart', function () {
    ui.updateCartCount();
    syncAddButtons();
  });

  /* ───────── Панель «Твики» ───────── */

  var ACCENTS = [
    ['#8A6A35', 'Латунь'], ['#2B2A27', 'Графит'], ['#2F5A48', 'Изумруд'], ['#2E3B5C', 'Индиго'], ['#7A2E2A', 'Бордо']
  ];
  var BGS = [['ivory', 'Слоновая кость'], ['stone', 'Камень'], ['white', 'Белый'], ['graphite', 'Графит']];
  var FONTS = ['Prata', 'Cormorant Garamond', 'Playfair Display', 'Forum'];
  var FONT_URL = {
    'Cormorant Garamond': 'Cormorant+Garamond:wght@500;600',
    'Playfair Display': 'Playfair+Display:wght@400;500',
    'Forum': 'Forum'
  };
  var RATIOS = [['4/5', '4:5'], ['1/1', '1:1'], ['3/4', '3:4']];
  var MOODS = [['calm', 'Бутик'], ['playful', 'Живой'], ['bold', 'Смелый']];
  var BTNS = [['lift', 'Подъём'], ['shine', 'Блик'], ['spring', 'Пружина'], ['none', 'Без']];

  function saveTweaks(t) {
    window.TS_TWEAKS = t;
    TS.storage.set('localStorage', 'ts_tweaks_v1', t);
  }
  function applyTweaks(t) {
    var r = document.documentElement;
    r.style.setProperty('--accent', t.accent);
    r.style.setProperty('--radius', t.radius + 'px');
    r.setAttribute('data-cols', t.cols);
    r.style.setProperty('--ratio', t.ratio);
    r.style.setProperty('--font-display', "'" + t.font + "', 'Times New Roman', serif");
    r.setAttribute('data-bg', t.bg);
    r.setAttribute('data-mood', t.mood);
    r.setAttribute('data-btn', t.btn);
    if (FONT_URL[t.font] && !document.querySelector('link[data-font="' + t.font + '"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.setAttribute('data-font', t.font);
      l.href = 'https://fonts.googleapis.com/css2?family=' + FONT_URL[t.font] + '&display=swap';
      document.head.appendChild(l);
    }
  }

  /** «Твики» — инструмент дизайнера, не покупателя. На живом сайте выключены (SHOW_TWEAKS: false);
      открыть их можно ссылкой с ?tweaks=1 (запоминается до закрытия вкладки), выключить — ?tweaks=0. */
  function tweaksEnabled() {
    var p = TS.param('tweaks');
    if (p === '1') TS.storage.set('sessionStorage', 'ts_tweaks_on', true);
    if (p === '0') TS.storage.set('sessionStorage', 'ts_tweaks_on', false);
    return !!C.SHOW_TWEAKS || TS.storage.get('sessionStorage', 'ts_tweaks_on', false) === true;
  }

  ui.renderTweaks = function () {
    if (!tweaksEnabled()) return;
    var t = Object.assign({}, window.TS_TWEAKS_DEFAULT, window.TS_TWEAKS || {});
    var open = TS.storage.get('sessionStorage', 'ts_tweaks_open', false);
    var root = document.createElement('div');
    root.className = 'tweaks' + (open ? ' is-open' : '');
    root.innerHTML =
      '<button type="button" class="tweaks__toggle" aria-expanded="' + open + '" aria-controls="tweaks-panel" aria-label="Настройки оформления (для дизайнера)">' + ICON.palette + '<span>Твики</span></button>' +
      '<section class="tweaks__panel" id="tweaks-panel" aria-label="Настройки оформления">' +
        '<header class="tweaks__head"><strong>Твики</strong><button type="button" class="icon-btn" data-tw-close aria-label="Свернуть">' + ICON.close + '</button></header>' +
        '<div class="tweaks__body">' +
          '<fieldset><legend>Настроение</legend><div class="tw-seg">' +
            MOODS.map(function (m) { return '<button type="button" data-tw="mood" data-val="' + m[0] + '">' + m[1] + '</button>'; }).join('') +
          '</div></fieldset>' +
          '<fieldset><legend>Анимация кнопок</legend><div class="tw-seg">' +
            BTNS.map(function (b) { return '<button type="button" data-tw="btn" data-val="' + b[0] + '">' + b[1] + '</button>'; }).join('') +
          '</div>' +
          '<div class="tw-preview"><span class="btn btn--primary btn--s" tabindex="0">' + ICON.bag + 'В подборку</span>' +
          '<span class="btn btn--outline btn--s" tabindex="0">Подробнее</span></div></fieldset>' +
          '<fieldset><legend>Акцент</legend><div class="tw-swatches">' +
            ACCENTS.map(function (a) {
              return '<button type="button" class="tw-swatch" data-tw="accent" data-val="' + a[0] + '" style="--sw:' + a[0] + '" title="' + a[1] + '" aria-label="' + a[1] + '"></button>';
            }).join('') + '</div></fieldset>' +
          '<fieldset><legend>Фон</legend><div class="tw-seg">' +
            BGS.map(function (b) { return '<button type="button" data-tw="bg" data-val="' + b[0] + '">' + b[1] + '</button>'; }).join('') +
          '</div></fieldset>' +
          '<fieldset><legend>Шрифт заголовков</legend><select data-tw-select="font">' +
            FONTS.map(function (f) { return '<option value="' + f + '">' + f + '</option>'; }).join('') +
          '</select></fieldset>' +
          '<fieldset><legend>Скругления <output class="num" data-tw-out="radius"></output></legend>' +
            '<input type="range" min="0" max="16" step="1" data-tw-range="radius"></fieldset>' +
          '<fieldset><legend>Колонок (десктоп)</legend><div class="tw-seg">' +
            [2, 3, 4].map(function (n) { return '<button type="button" class="num" data-tw="cols" data-val="' + n + '">' + n + '</button>'; }).join('') +
          '</div></fieldset>' +
          '<fieldset><legend>Пропорции фото</legend><div class="tw-seg">' +
            RATIOS.map(function (r) { return '<button type="button" class="num" data-tw="ratio" data-val="' + r[0] + '">' + r[1] + '</button>'; }).join('') +
          '</div></fieldset>' +
          '<div class="tweaks__source" data-tw-source></div>' +
          '<div class="tweaks__actions"><button type="button" class="btn btn--outline btn--s" data-tw-reset>Сбросить</button>' +
          '<button type="button" class="btn btn--ghost btn--s" data-tw-refresh>Обновить данные</button></div>' +
        '</div>' +
      '</section>';
    document.body.appendChild(root);

    function sync() {
      root.querySelectorAll('[data-tw]').forEach(function (b) {
        var key = b.getAttribute('data-tw');
        b.setAttribute('aria-pressed', String(String(t[key]) === b.getAttribute('data-val')));
      });
      root.querySelector('[data-tw-select="font"]').value = t.font;
      root.querySelector('[data-tw-range="radius"]').value = t.radius;
      root.querySelector('[data-tw-out="radius"]').textContent = t.radius + ' px';
    }
    function set(key, val) {
      t[key] = val;
      applyTweaks(t);
      saveTweaks(t);
      sync();
    }
    function setOpen(v) {
      open = v;
      root.classList.toggle('is-open', v);
      root.querySelector('.tweaks__toggle').setAttribute('aria-expanded', String(v));
      TS.storage.set('sessionStorage', 'ts_tweaks_open', v);
    }

    root.addEventListener('click', function (e) {
      if (e.target.closest('.tweaks__toggle')) return setOpen(!open);
      if (e.target.closest('[data-tw-close]')) return setOpen(false);
      var b = e.target.closest('[data-tw]');
      if (b) {
        var key = b.getAttribute('data-tw'), val = b.getAttribute('data-val');
        set(key, key === 'cols' ? Number(val) : val);
        return;
      }
      if (e.target.closest('[data-tw-reset]')) {
        t = Object.assign({}, window.TS_TWEAKS_DEFAULT);
        applyTweaks(t); saveTweaks(t); sync();
        ui.toast('Оформление сброшено');
        return;
      }
      if (e.target.closest('[data-tw-refresh]')) {
        TS.data.refresh().then(function () { location.reload(); });
      }
    });
    root.querySelector('[data-tw-select="font"]').addEventListener('change', function (e) { set('font', e.target.value); });
    root.querySelector('[data-tw-range="radius"]').addEventListener('input', function (e) { set('radius', Number(e.target.value)); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) setOpen(false); });
    sync();

    TS.data.load().then(function (d) {
      var label = { sheet: 'Google Таблица', cache: 'Google Таблица (кеш)', stale: 'Последняя сохранённая версия таблицы', fallback: 'Резервная база в коде' }[d.source];
      root.querySelector('[data-tw-source]').innerHTML =
        '<span class="eyebrow">Данные</span><span>' + esc(label) + ' · <span class="num">' + d.products.length + '</span> в выдаче' +
        (d.hidden ? ', <span class="num">' + d.hidden + '</span> скрыто' : '') + '</span>' +
        (d.error ? '<small>' + esc(d.error) + '</small>' : '');
    });
  };

  /* ───────── Инициализация общих частей ───────── */

  ui.boot = function () {
    ui.renderHeader();
    ui.renderFooter();
    ui.renderTweaks();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui.boot);
  else ui.boot();
})();
