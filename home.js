/* Главная */
(function () {
  'use strict';
  var TS = window.TS, C = window.TS_CONFIG, ui = TS.ui, esc = TS.esc;
  var $ = function (s) { return document.querySelector(s); };

  document.querySelectorAll('[data-icon]').forEach(function (el) { el.outerHTML = ui.icon(el.getAttribute('data-icon')); });

  var reserve = $('[data-wa-reserve]');
  reserve.href = TS.links.wa('Здравствуйте! Хочу забронировать примерку часов. Подскажите по наличию.');

  $('[data-instock]').innerHTML = ui.skeletons(4);

  $('[data-cta]').innerHTML =
    '<a class="btn btn--wa" href="' + TS.links.wa('Здравствуйте! Ищу модель: ') + '" target="_blank" rel="noopener">' + ui.icon('wa') + 'WhatsApp</a>' +
    '<a class="btn btn--ig" href="' + esc(TS.links.igDirect()) + '" target="_blank" rel="noopener">' + ui.icon('ig') + 'Instagram</a>';

  TS.data.load().then(function (d) {
    var list = d.products;
    var inStock = list.filter(function (p) { return p.status === 'in_stock'; });

    // Строка под заголовком: марки — только из реальных данных
    var names = d.brands.slice(0, 4).map(function (b) { return b.name; });
    if (names.length) {
      $('[data-hero-lead]').textContent = names.join(', ') + (d.brands.length > 4 ? ' и другие марки' : '') +
        ' — ' + inStock.length + ' ' + TS.plural(inStock.length, 'модель', 'модели', 'моделей') + ' в наличии в ГУМе и Бишкек Парке.';
    }

    // Hero: актуальная модель в наличии — с настоящим фото, если оно есть в таблице
    var hero = inStock.filter(function (p) { return p.images.length; })[0] || inStock[0] || list[0];
    if (hero) {
      var stage = $('[data-hero]');
      stage.href = TS.links.product(hero.id);
      stage.setAttribute('aria-label', hero.brand + ' ' + hero.model + ' — открыть модель');
      stage.innerHTML = ui.img(hero, { eager: true });
    }

    // Бегущая строка: бренды из базы + салоны (дублируется для бесшовной прокрутки)
    var items = d.brands.map(function (b) { return '<span class="marquee__item">' + esc(b.name) + '</span>'; })
      .concat(C.LOCATIONS.map(function (l) { return '<span class="marquee__item marquee__item--ui">' + esc(l.address) + '</span>'; }))
      .concat(['<span class="marquee__item marquee__item--ui">' + esc(C.BRAND.positioning) + '</span>']).join('');
    $('[data-marquee]').innerHTML = items + items;

    // Бренды: только те, что реально есть в базе / таблице
    $('[data-brands]').innerHTML = d.brands.map(function (b) {
      var inStockN = inStock.filter(function (p) { return p.brandSlug === b.slug; }).length;
      return '<a class="brand-tile" href="catalog.html?brand=' + encodeURIComponent(b.slug) + '">' +
        '<span class="brand-tile__name' + (b.name.length > 12 ? ' brand-tile__name--long' : '') + '">' + esc(b.name) + '</span>' +
        '<span class="brand-tile__meta"><span class="num">' + b.count + ' ' + TS.plural(b.count, 'модель', 'модели', 'моделей') +
        (inStockN ? ' · ' + inStockN + ' в наличии' : '') + '</span>' + ui.icon('arrow') + '</span></a>';
    }).join('') +
      '<a class="brand-tile brand-tile--ask" href="#" data-ask-brand target="_blank" rel="noopener">' +
        '<span class="brand-tile__name">Нет вашего бренда?</span>' +
        '<span class="brand-tile__meta"><span>Спросите в WhatsApp</span>' + ui.icon('wa') + '</span></a>';
    $('[data-ask-brand]').href = TS.links.wa('Здравствуйте! Ищу часы бренда: ');
    $('[data-brands-more]').remove();

    // В наличии сейчас
    var shown = inStock.slice(0, 8);
    $('[data-instock]').innerHTML = shown.length
      ? shown.map(ui.card).join('')
      : '<div class="empty"><p>Сейчас обновляем витрину. Напишите нам — подскажем по наличию.</p></div>';

    // Подборки
    $('[data-scenarios]').innerHTML = TS.scenarios.map(function (s) {
      var items = list.filter(s.test);
      var pics = items.slice(0, 2);
      return '<a class="scenario" href="catalog.html?scn=' + s.id + '">' +
        '<div class="scenario__media">' + pics.map(function (p) { return ui.img(p); }).join('') + '</div>' +
        '<div class="scenario__body"><h3>' + esc(s.title) + '</h3><p>' + esc(s.lead) + '</p>' +
        '<span class="scenario__count num">' + items.length + ' ' + TS.plural(items.length, 'модель', 'модели', 'моделей') + '</span></div></a>';
    }).join('');

    // Салоны
    $('[data-stores]').innerHTML = C.LOCATIONS.map(function (l, i) {
      var n = inStock.filter(function (p) { return p.locations.indexOf(l.id) >= 0; }).length;
      var msg = 'Здравствуйте! Хочу прийти на примерку в ' + l.short + '. Подскажите по наличию.';
      return '<article class="store">' +
        '<span class="store__n num">0' + (i + 1) + '</span>' +
        '<h3>' + esc(l.name) + '</h3>' +
        '<p class="store__addr">' + ui.icon('pin') + '<span>' + esc(l.address) + (l.hours ? '<br><span class="muted">' + esc(l.hours) + '</span>' : '') + '</span></p>' +
        '<p class="store__count"><span class="num">' + n + '</span> ' + TS.plural(n, 'модель', 'модели', 'моделей') + ' в наличии · <a class="link-arrow" href="catalog.html?point=' + l.id + '">Смотреть</a></p>' +
        '<div class="store__actions">' +
          '<a class="btn btn--wa btn--m" href="' + TS.links.wa(msg) + '" target="_blank" rel="noopener">' + ui.icon('wa') + 'Записаться на примерку</a>' +
          '<a class="btn btn--outline btn--m" href="' + esc(l.mapUrl) + '" target="_blank" rel="noopener">Маршрут в 2ГИС</a>' +
        '</div></article>';
    }).join('');
  });
})();
