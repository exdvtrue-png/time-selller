/* Карточка модели */
(function () {
  'use strict';
  var TS = window.TS, C = window.TS_CONFIG, ui = TS.ui, esc = TS.esc;
  var $ = function (s) { return document.querySelector(s); };

  document.querySelectorAll('[data-icon]').forEach(function (el) { el.outerHTML = ui.icon(el.getAttribute('data-icon')); });

  var backQs = TS.storage.get('sessionStorage', 'ts_catalog_qs', '');
  var backHref = 'catalog.html' + (backQs ? '?' + backQs : '');
  $('[data-back]').href = backHref;

  var id = TS.param('id') || '';
  var qty = 1;

  function unavailable(wasKnown) {
    document.title = 'Модель недоступна — ' + C.BRAND.name;
    $('[data-pdp]').innerHTML =
      '<div class="unavailable">' +
        '<p class="eyebrow">' + (wasKnown ? 'Нет в наличии' : 'Не найдено') + '</p>' +
        '<h1>Модель недоступна</h1>' +
        '<p class="lead">' + (wasKnown
          ? 'Эта модель закончилась. Напишите нам — подскажем похожую или узнаем о новой поставке.'
          : 'Возможно, ссылка устарела. Загляните в каталог — там только актуальное наличие.') + '</p>' +
        '<div class="hero__cta"><a class="btn btn--primary" href="' + backHref + '">В каталог</a>' +
        '<a class="btn btn--wa" href="' + TS.links.wa('Здравствуйте! Интересует модель: ' + id) + '" target="_blank" rel="noopener">' + ui.icon('wa') + 'Спросить в WhatsApp</a></div>' +
      '</div>';
  }

  function specRows(p) {
    var rows = [
      ['Бренд', esc(p.brand)],
      ['Модель', esc(p.model)],
      ['Референс', p.ref ? '<span class="num">' + esc(p.ref) + '</span>' : '—'],
      ['Механизм', esc(TS.dict.movement[p.movement])],
      ['Диаметр корпуса', '<span class="num">' + TS.mm(p.diameter) + '</span>'],
      ['Водозащита', p.waterResistance ? '<span class="num">' + esc(p.waterResistance) + '</span>' : '—'],
      ['Стекло', esc(p.glass || '—')],
      ['Ремешок / браслет', esc(p.strap || '—')],
      ['Категория', esc(TS.dict.category[p.category])],
      ['Для кого', esc(TS.dict.gender[p.gender])]
    ];
    if (p.description) rows.push(['Описание', esc(p.description)]);
    return rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('');
  }

  function whereChips(p) {
    if (p.status === 'on_order') return '<span class="chip">Под заказ · срок уточнит менеджер</span>';
    if (!p.locations.length) return '<span class="chip">Точку уточнит менеджер</span>';
    return p.locations.map(function (lid) {
      var l = TS.locationById(lid);
      return '<span class="chip">' + ui.icon('pin') + esc(l ? l.short : lid) + '</span>';
    }).join('');
  }

  function buyButtons(p) {
    var inCart = TS.cart.has(p.id);
    return inCart
      ? '<a class="btn btn--primary" href="cart.html">' + ui.icon('check') + 'В подборке — оформить</a>'
      : '<button type="button" class="btn btn--primary" data-buy>' + ui.icon('bag') + 'Добавить в подборку</button>';
  }

  function render(p, d) {
    document.title = p.brand + ' ' + p.model + (p.ref ? ' ' + p.ref : '') + ' — ' + C.BRAND.name + ', Бишкек';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = p.brand + ' ' + p.model + ' — ' + TS.money(p.price) + '. ' + TS.availabilityText(p) + '. Только оригинал.';

    $('[data-crumbs]').insertAdjacentHTML('beforeend',
      '<span aria-hidden="true">/</span><a href="catalog.html?brand=' + encodeURIComponent(p.brandSlug) + '">' + esc(p.brand) + '</a>' +
      '<span aria-hidden="true">/</span><span>' + esc(p.model) + '</span>');

    var imgs = p.images.length ? p.images : [null];
    var thumbs = imgs.length > 1 ? '<div class="pdp__thumbs">' + imgs.map(function (src, i) {
      return '<button type="button" class="pdp__thumb" data-thumb="' + i + '" aria-pressed="' + (i === 0) + '" aria-label="Фото ' + (i + 1) + '">' + ui.img(p, { src: src }) + '</button>';
    }).join('') + '</div>' : '';

    $('[data-pdp]').innerHTML =
      '<div class="pdp">' +
        '<div class="pdp__gallery"><div class="pdp__main" data-main>' + ui.img(p, { eager: true, src: imgs[0] }) + '</div>' + thumbs + '</div>' +
        '<div class="pdp__info">' +
          '<div class="pdp__title">' +
            '<a class="eyebrow" href="catalog.html?brand=' + encodeURIComponent(p.brandSlug) + '">' + esc(p.brand) + '</a>' +
            '<h1>' + esc(p.model) + '</h1>' +
            (p.ref ? '<p class="pdp__ref num">Референс ' + esc(p.ref) + '</p>' : '') +
          '</div>' +
          '<div class="pdp__status">' + ui.badge(p) + '<div class="pdp__where">' + whereChips(p) + '</div></div>' +
          '<div class="pdp__buy">' +
            ui.price(p, 'price--lg') +
            (p.oldPrice ? '<p class="pdp__note num">Экономия ' + TS.money(p.oldPrice - p.price) + '</p>' : '') +
            '<div class="pdp__buy-row">' +
              '<div class="stepper" role="group" aria-label="Количество">' +
                '<button type="button" data-q="-1" aria-label="Меньше">−</button><output class="num" data-qty>1</output><button type="button" data-q="1" aria-label="Больше">+</button>' +
              '</div>' +
              '<span data-buy-slot style="display:contents">' + buyButtons(p) + '</span>' +
            '</div>' +
            '<div class="pdp__quick">' +
              '<p class="eyebrow">Быстрая бронь примерки</p>' +
              '<div class="pdp__quick-btns">' +
                '<a class="btn btn--wa btn--m" href="' + TS.links.wa(TS.order.quickMessage(p)) + '" target="_blank" rel="noopener">' + ui.icon('wa') + 'WhatsApp</a>' +
                '<button type="button" class="btn btn--ig btn--m" data-ig-quick>' + ui.icon('ig') + 'Instagram</button>' +
              '</div>' +
              '<p class="pdp__note">' + (p.status === 'on_order'
                ? 'Модель под заказ: менеджер подтвердит срок и стоимость поставки.'
                : 'Отложим часы в выбранном салоне. Подгонку браслета обсудите с менеджером при брони.') + '</p>' +
            '</div>' +
          '</div>' +
          '<div><h2 class="h3" style="margin-bottom:var(--s-4)">Характеристики</h2><table class="specs"><tbody>' + specRows(p) + '</tbody></table></div>' +
        '</div>' +
      '</div>';

    // Галерея
    $('[data-pdp]').addEventListener('click', function (e) {
      var th = e.target.closest('[data-thumb]');
      if (th) {
        var i = +th.getAttribute('data-thumb');
        $('[data-main]').innerHTML = ui.img(p, { eager: true, src: imgs[i] });
        document.querySelectorAll('[data-thumb]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === th)); });
        return;
      }
      var q = e.target.closest('[data-q]');
      if (q) {
        qty = Math.max(1, Math.min(C.MAX_QTY, qty + +q.getAttribute('data-q')));
        $('[data-qty]').textContent = qty;
        syncStepper();
        return;
      }
      if (e.target.closest('[data-buy]')) {
        TS.cart.add(p.id, qty);
        ui.toast(p.brand + ' ' + p.model + ' — в подборке', { action: { label: 'Открыть', href: 'cart.html' } });
        return;
      }
      if (e.target.closest('[data-ig-quick]')) {
        igSend(TS.order.quickMessage(p));
      }
    });
    function syncStepper() {
      document.querySelector('[data-q="-1"]').disabled = qty <= 1;
      document.querySelector('[data-q="1"]').disabled = qty >= C.MAX_QTY;
    }
    syncStepper();
    document.addEventListener('ts:cart', function () { $('[data-buy-slot]').innerHTML = buyButtons(p); });

    // Похожие
    var related = d.products.filter(function (x) { return x.id !== p.id && (x.category === p.category || x.brandSlug === p.brandSlug); })
      .sort(function (a, b) { return (b.category === p.category) - (a.category === p.category) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price); })
      .slice(0, 4);
    if (related.length) {
      $('[data-related]').innerHTML = related.map(ui.card).join('');
      $('[data-related-link]').href = 'catalog.html?cat=' + p.category;
      $('[data-related-wrap]').hidden = false;
    }
  }

  var igSend = ui.sendInstagram;

  TS.data.load().then(function (d) {
    var p = TS.data.byId(d.products, id);
    if (!p) return unavailable(!!TS.data.byId(d.all, id));
    render(p, d);
  });
})();
