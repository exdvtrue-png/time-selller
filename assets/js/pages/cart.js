/* Подборка (корзина) и оформление заявки */
(function () {
  'use strict';
  var TS = window.TS, C = window.TS_CONFIG, ui = TS.ui, esc = TS.esc;
  var root = document.querySelector('[data-cart]');
  var products = [];
  var built = false;

  function q(s) { return root.querySelector(s); }

  function emptyView() {
    built = false;
    root.innerHTML =
      '<div class="empty" style="margin-bottom:var(--section)">' +
        '<h2>Подборка пока пуста</h2>' +
        '<p>Добавляйте модели из каталога — здесь соберётся заявка на примерку с ценами и выбранным салоном.</p>' +
        '<div class="empty__actions"><a class="btn btn--primary" href="catalog.html">Перейти в каталог</a>' +
        '<a class="btn btn--outline" href="catalog.html?stock=1">Что в наличии</a></div>' +
      '</div>';
  }

  function layout() {
    var meta = TS.cart.read();
    var pointOpts = C.LOCATIONS.map(function (l) {
      return { id: l.id, title: l.short, sub: l.address };
    }).concat([{ id: '', title: 'Уточнить', sub: 'Менеджер предложит удобный салон' }]);

    root.innerHTML =
      '<div class="cart">' +
        '<div>' +
          '<div class="cart__list" data-list></div>' +
          '<div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:var(--s-5)">' +
            '<a class="link-arrow" href="catalog.html">Продолжить выбор ' + ui.icon('arrow') + '</a>' +
            '<button type="button" class="btn btn--ghost" data-clear>Очистить подборку</button>' +
          '</div>' +
        '</div>' +
        '<aside class="summary" aria-label="Оформление заявки">' +
          '<h2>Заявка</h2>' +
          '<div class="summary__rows" data-totals></div>' +
          '<fieldset class="points"><legend class="eyebrow">Салон для примерки / получения</legend>' +
            pointOpts.map(function (o) {
              return '<label class="point"><input type="radio" name="point" value="' + o.id + '"' + (meta.point === o.id ? ' checked' : '') + '>' +
                '<span><strong>' + esc(o.title) + '</strong><small>' + esc(o.sub) + '</small></span></label>';
            }).join('') +
          '</fieldset>' +
          '<label class="field"><span class="field__label">Имя <span class="muted">(необязательно)</span></span>' +
            '<input class="input" type="text" autocomplete="given-name" maxlength="60" data-name value="' + esc(meta.name) + '"></label>' +
          '<label class="field"><span class="field__label">Комментарий</span>' +
            '<textarea class="textarea" maxlength="500" data-comment placeholder="Например: подогнать браслет под запястье 17 см, удобно прийти в субботу после 15:00">' + esc(meta.comment) + '</textarea></label>' +
          '<div class="channels">' +
            '<a class="btn btn--wa btn--block" href="#" target="_blank" rel="noopener" data-send-wa>' + ui.icon('wa') + 'Оформить в WhatsApp</a>' +
            '<button type="button" class="btn btn--ig btn--block" data-send-ig>' + ui.icon('ig') + 'Написать в Instagram</button>' +
            '<p class="channels__hint">WhatsApp откроется с готовым сообщением. Для Instagram текст заказа скопируется в буфер — останется вставить его в Директ @' + esc(C.INSTAGRAM.username) + '.</p>' +
          '</div>' +
          '<div data-copied></div>' +
          '<details class="msg-preview"><summary>Текст заявки</summary><pre data-preview></pre></details>' +
        '</aside>' +
      '</div>';
    built = true;
  }

  function currentMeta() {
    var checked = root.querySelector('input[name="point"]:checked');
    return {
      point: checked ? checked.value : '',
      name: q('[data-name]').value,
      comment: q('[data-comment]').value
    };
  }

  function render() {
    var cart = TS.cart.read();
    if (!cart.items.length) return emptyView();
    if (!built) layout();
    var r = TS.order.resolve(products, cart);

    q('[data-list]').innerHTML = r.items.map(function (it) {
      var p = it.p;
      return '<article class="citem" data-id="' + esc(p.id) + '">' +
        '<a class="citem__media" href="' + TS.links.product(p.id) + '">' + ui.img(p) + '</a>' +
        '<div class="citem__info">' +
          '<p class="eyebrow">' + esc(p.brand) + '</p>' +
          '<h3 class="citem__title"><a href="' + TS.links.product(p.id) + '">' + esc(p.model) + '</a></h3>' +
          '<p class="citem__spec num">' + esc(TS.specLine(p)) + '</p>' +
          '<p class="citem__where">' + ui.badge(p) + '<span>' + esc(ui.where(p)) + '</span></p>' +
          '<div class="citem__controls">' +
            '<div class="stepper" role="group" aria-label="Количество">' +
              '<button type="button" data-dec aria-label="Меньше"' + (it.qty <= 1 ? ' disabled' : '') + '>−</button>' +
              '<output class="num">' + it.qty + '</output>' +
              '<button type="button" data-inc aria-label="Больше"' + (it.qty >= C.MAX_QTY ? ' disabled' : '') + '>+</button>' +
            '</div>' +
            '<button type="button" class="citem__remove" data-remove>Удалить</button>' +
          '</div>' +
        '</div>' +
        '<div class="citem__sum">' +
          '<strong class="num">' + TS.money(it.sum) + '</strong>' +
          (it.qty > 1 ? '<small class="num">' + it.qty + ' × ' + TS.money(p.price) + '</small>' : '') +
          (p.oldPrice ? '<small class="num" style="text-decoration:line-through">' + TS.money(p.oldPrice * it.qty) + '</small>' : '') +
        '</div>' +
      '</article>';
    }).join('') + r.unavailable.map(function (it) {
      return '<article class="citem is-gone" data-id="' + esc(it.id) + '">' +
        '<div class="citem__media"></div>' +
        '<div class="citem__info"><p class="eyebrow">Недоступна</p><h3 class="citem__title">Модель больше не в продаже</h3>' +
        '<p class="citem__spec">Не войдёт в заявку. Код: <span class="num">' + esc(it.id) + '</span></p>' +
        '<div class="citem__controls"><button type="button" class="citem__remove" data-remove>Убрать из подборки</button></div></div>' +
        '<div class="citem__sum"></div></article>';
    }).join('');

    var rows = [
      ['Моделей', '<span class="num">' + r.items.length + '</span>'],
      ['Часов', '<span class="num">' + r.count + '</span>'],
      ['Промежуточная сумма', '<span class="num">' + TS.money(r.subtotal) + '</span>']
    ];
    var html = rows.map(function (x) { return '<div class="summary__row"><span>' + x[0] + '</span>' + x[1] + '</div>'; }).join('');
    if (r.discount > 0) html += '<div class="summary__row summary__row--sale"><span>Скидка</span><span class="num">−' + TS.money(r.discount) + '</span></div>';
    html += '<div class="summary__row summary__row--total"><span>Итого</span><strong class="num">' + TS.money(r.total) + '</strong></div>';
    q('[data-totals]').innerHTML = html;

    var disabled = !r.items.length;
    q('[data-send-wa]').setAttribute('aria-disabled', String(disabled));
    q('[data-send-ig]').disabled = disabled;
    updatePreview();
  }

  function message() {
    var r = TS.order.resolve(products, TS.cart.read());
    return r.items.length ? TS.order.buildMessage(r, currentMeta()) : '';
  }
  function updatePreview() {
    if (!built) return;
    var text = message();
    q('[data-preview]').textContent = text;
    q('[data-send-wa]').href = TS.links.wa(text);
  }

  function showCopied(ok, text) {
    var box = q('[data-copied]');
    box.innerHTML = '<div class="copied-note">' +
      '<span>' + (ok
        ? 'Текст заказа скопирован — вставьте в Директ <strong>@' + esc(C.INSTAGRAM.username) + '</strong>.'
        : 'Браузер не дал скопировать автоматически. Откройте «Текст заявки» ниже, выделите и скопируйте вручную.') + '</span>' +
      '<div class="copied-note__row">' +
        '<a class="btn btn--primary btn--s" href="' + esc(TS.links.igDirect()) + '" target="_blank" rel="noopener">Открыть Директ</a>' +
        '<button type="button" class="btn btn--outline btn--s" data-copy-again>Скопировать ещё раз</button>' +
      '</div></div>';
    if (!ok) q('.msg-preview').open = true;
  }

  /* ───────── События ───────── */

  root.addEventListener('click', function (e) {
    var row = e.target.closest('.citem');
    var id = row && row.getAttribute('data-id');
    var cart = TS.cart.read();
    var item = id && cart.items.filter(function (i) { return i.id === id; })[0];

    if (e.target.closest('[data-inc]') && item) return TS.cart.setQty(id, item.qty + 1);
    if (e.target.closest('[data-dec]') && item) return TS.cart.setQty(id, item.qty - 1);
    if (e.target.closest('[data-remove]') && id) {
      TS.cart.remove(id);
      ui.toast('Модель убрана из подборки', {
        action: { label: 'Вернуть', onClick: function () { TS.cart.add(id, item ? item.qty : 1); } }
      });
      return;
    }
    if (e.target.closest('[data-clear]')) {
      var snapshot = cart.items.slice();
      TS.cart.clear();
      ui.toast('Подборка очищена', {
        action: { label: 'Вернуть', onClick: function () { var c = TS.cart.read(); c.items = snapshot; TS.cart.write(c); } }
      });
      return;
    }

    var wa = e.target.closest('[data-send-wa]');
    if (wa) {
      if (wa.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      TS.cart.setMeta(currentMeta());
      wa.href = TS.links.wa(message());
      return; // ссылка откроется штатно (target=_blank)
    }

    if (e.target.closest('[data-send-ig]') || e.target.closest('[data-copy-again]')) {
      var again = !!e.target.closest('[data-copy-again]');
      var text = message();
      if (!text) return;
      TS.cart.setMeta(currentMeta());
      var res = TS.copyText(text);
      if (res === true) {
        ui.toast('Текст заказа скопирован — вставьте в Директ @' + C.INSTAGRAM.username, { timeout: 6000 });
        showCopied(true, text);
        if (!again) window.open(TS.links.igDirect(), '_blank', 'noopener');
      } else {
        res.then(function (ok) {
          showCopied(ok, text);
          ui.toast(ok ? 'Текст заказа скопирован — вставьте в Директ @' + C.INSTAGRAM.username : 'Скопируйте текст заявки вручную', {
            timeout: 8000, action: { label: 'Открыть Директ', href: TS.links.igDirect(), blank: true }
          });
        });
      }
    }
  });

  var metaTimer;
  root.addEventListener('input', function (e) {
    if (e.target.matches('[data-name], [data-comment]')) {
      clearTimeout(metaTimer);
      metaTimer = setTimeout(function () { TS.cart.setMeta(currentMeta()); }, 300);
      updatePreview();
    }
  });
  root.addEventListener('change', function (e) {
    if (e.target.name === 'point') { TS.cart.setMeta(currentMeta()); }
  });

  // Изменения корзины (в т.ч. из другой вкладки)
  var loaded = false;
  document.addEventListener('ts:cart', function () { if (loaded) render(); });

  TS.data.load().then(function (d) {
    products = d.products;
    loaded = true;
    render();
  });
})();
