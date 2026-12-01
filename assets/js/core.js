/* TIMESELLER core: утилиты, CSV, нормализация данных, загрузка, корзина, заявки, SVG-иллюстрации.
   Глобальное пространство имён — window.TS. */
(function () {
  'use strict';

  var C = window.TS_CONFIG;
  var TS = (window.TS = window.TS || {});

  /* ───────────────────────── Утилиты ───────────────────────── */

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  TS.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };

  var nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  TS.fmt = function (n) { return nf.format(Math.round(n)).replace(/\s/g, ' '); };
  TS.money = function (n) { return TS.fmt(n) + ' ' + C.CURRENCY; };
  TS.mm = function (d) { return d ? String(d).replace('.', ',') + ' мм' : '—'; };

  TS.slug = function (s) {
    return String(s || '').toLowerCase().trim()
      .replace(/ё/g, 'е')
      .replace(/[^a-z0-9а-я]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  TS.plural = function (n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  };

  TS.storage = {
    get: function (area, key, def) {
      try {
        var raw = window[area].getItem(key);
        return raw == null ? def : JSON.parse(raw);
      } catch (e) { return def; }
    },
    set: function (area, key, val) {
      try { window[area].setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
    }
  };

  TS.param = function (name) {
    return new URLSearchParams(location.search).get(name);
  };

  TS.locationById = function (id) {
    for (var i = 0; i < C.LOCATIONS.length; i++) if (C.LOCATIONS[i].id === id) return C.LOCATIONS[i];
    return null;
  };

  /* ───────────────────────── Справочники ───────────────────────── */

  TS.dict = {
    category: {
      classic: 'Классика', sport: 'Спорт / Дайверы', chrono: 'Хронографы',
      casual: 'Повседневные', women: 'Женские'
    },
    movement: { automatic: 'Механика с автоподзаводом', quartz: 'Кварц', solar: 'Solar' },
    movementShort: { automatic: 'Автоподзавод', quartz: 'Кварц', solar: 'Solar' },
    size: { s: 'до 38 мм', m: '38–41 мм', l: '42+ мм' },
    gender: { men: 'Мужские', women: 'Женские', unisex: 'Унисекс' },
    status: { in_stock: 'В наличии', on_order: 'Под заказ' }
  };

  TS.scenarios = [
    {
      id: 'men', title: 'Мужские', lead: 'Классика, механика и спортивные модели на каждый день',
      test: function (p) { return p.gender !== 'women'; }
    },
    {
      id: 'women', title: 'Женские', lead: 'Изящные корпуса, перламутр и тонкие браслеты',
      test: function (p) { return p.gender === 'women' || p.gender === 'unisex'; }
    },
    {
      id: 'sport', title: 'Спорт и ударопрочность', lead: 'G-Shock, дайверы и часы, которым не страшна вода',
      test: function (p) { return p.category === 'sport' || p.brandSlug === 'g-shock' || p.wr >= 200; }
    },
    {
      id: 'classic', title: 'Классика и механика', lead: 'Автоподзавод, сапфир и строгие циферблаты',
      test: function (p) { return p.category === 'classic' || p.movement === 'automatic'; }
    }
  ];
  TS.scenarioById = function (id) {
    for (var i = 0; i < TS.scenarios.length; i++) if (TS.scenarios[i].id === id) return TS.scenarios[i];
    return null;
  };

  /* ───────────────────────── CSV ───────────────────────── */

  TS.parseCSV = function (text) {
    text = String(text || '').replace(/^﻿/, '');
    var rows = [], row = [], field = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
        } else field += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += ch;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  };

  var HEADER_ALIASES = {
    id: ['id', 'артикул', 'код'],
    brand: ['brand', 'бренд', 'марка'],
    model: ['model', 'модель', 'название'],
    ref: ['ref', 'reference', 'референс', 'реф'],
    price: ['price', 'цена'],
    old_price: ['old_price', 'oldprice', 'старая_цена', 'старая цена', 'цена_до_скидки'],
    status: ['status', 'статус', 'наличие'],
    stock: ['stock', 'qty', 'остаток', 'количество'],
    locations: ['locations', 'location', 'точки', 'точка', 'где', 'где в наличии', 'салоны', 'салон'],
    category: ['category', 'категория'],
    gender: ['gender', 'пол', 'для_кого'],
    movement: ['movement', 'механизм'],
    diameter: ['diameter', 'диаметр', 'размер'],
    water_resistance: ['water_resistance', 'wr', 'водозащита', 'водонепроницаемость'],
    glass: ['glass', 'стекло'],
    strap: ['strap', 'bracelet', 'ремешок', 'браслет'],
    images: ['images', 'image', 'photo', 'фото', 'изображение'],
    description: ['description', 'описание'],
    featured: ['featured', 'хит', 'избранное'],
    added: ['added', 'date', 'дата', 'дата_поступления'],
    dial_color: ['dial_color', 'цвет_циферблата'],
    case_color: ['case_color', 'цвет_корпуса'],
    case_shape: ['case_shape', 'форма_корпуса'],
    digital: ['digital', 'цифровые']
  };
  var HEADER_LOOKUP = {};
  Object.keys(HEADER_ALIASES).forEach(function (k) {
    HEADER_ALIASES[k].forEach(function (a) { HEADER_LOOKUP[a.toLowerCase().replace(/\s+/g, '_')] = k; });
  });

  TS.rowsToObjects = function (rows) {
    if (!rows.length) return [];
    var keys = rows[0].map(function (h) {
      var norm = String(h).trim().toLowerCase().replace(/\s+/g, '_');
      return HEADER_LOOKUP[norm] || norm;
    });
    return rows.slice(1).map(function (r) {
      var o = {};
      keys.forEach(function (k, i) { o[k] = r[i] != null ? String(r[i]).trim() : ''; });
      return o;
    });
  };

  /* ───────────────────────── Нормализация ───────────────────────── */

  function low(v) { return String(v == null ? '' : v).toLowerCase().trim(); }
  function toNum(v) {
    if (typeof v === 'number') return v;
    var s = String(v == null ? '' : v).replace(/\s| /g, '').replace(',', '.').replace(/[^\d.\-]/g, '');
    if (s === '' || s === '.') return null;
    var n = parseFloat(s);
    return isNaN(n) ? null : n;
  }
  /** Целые числа (цены, остаток): «38 900», «38,900», «38.900 сом» → 38900. */
  function toInt(v) {
    if (typeof v === 'number') return Math.round(v);
    var s = String(v == null ? '' : v).replace(/[.,]\d{1,2}\s*$/, '').replace(/[^\d\-]/g, '');
    if (s === '' || s === '-') return null;
    var n = parseInt(s, 10);
    return isNaN(n) ? null : n;
  }
  /** Даты: «2026-11-20», «20.11.2026», «20/11/2026». */
  function toDate(v) {
    var s = String(v || '').trim();
    var m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);
    if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
    var t = Date.parse(s);
    return isNaN(t) ? 0 : t;
  }
  function truthy(v) { return /^(1|yes|true|да|\+|x|хит)$/i.test(String(v || '').trim()); }

  function normStatus(v) {
    var s = low(v);
    if (!s) return 'in_stock';
    if (/(нет|out|sold|продан|закончил|отсутств)/.test(s)) return 'out';
    if (/(заказ|order|ожида|preorder)/.test(s)) return 'on_order';
    return 'in_stock';
  }
  function normCategory(v, raw) {
    var s = low(v);
    if (/(класс|classic|dress)/.test(s)) return 'classic';
    if (/(хроно|chrono)/.test(s)) return 'chrono';
    if (/(спорт|дайв|sport|diver)/.test(s)) return 'sport';
    if (/(жен|women|lady)/.test(s)) return 'women';
    if (/(повсед|casual|daily)/.test(s)) return 'casual';
    if (low(raw.gender).indexOf('жен') === 0 || low(raw.gender) === 'women') return 'women';
    return 'casual';
  }
  function normMovement(v) {
    var s = low(v);
    if (/(solar|солн|tough)/.test(s)) return 'solar';
    if (/(авто|механ|auto|mechan|powermatic)/.test(s)) return 'automatic';
    return 'quartz';
  }
  function normGender(v, category) {
    var s = low(v);
    if (/(жен|women|female|lady)/.test(s)) return 'women';
    if (/(уни|unisex)/.test(s)) return 'unisex';
    if (/(муж|men|male)/.test(s)) return 'men';
    return category === 'women' ? 'women' : 'men';
  }
  function normLocations(v) {
    var s = low(v);
    var out = [];
    if (!s) return out;
    if (/(все|both|all|обе)/.test(s)) return C.LOCATIONS.map(function (l) { return l.id; });
    if (/(гум|gum)/.test(s)) out.push('gum');
    if (/(парк|park)/.test(s)) out.push('park');
    return out;
  }
  function driveUrl(u) {
    var m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200' : u;
  }
  function normCaseColor(v) {
    var s = low(v);
    if (!s) return '';
    if (/(роз|rose)/.test(s)) return 'rose';
    if (/(зол|gold)/.test(s)) return 'gold';
    if (/(чёрн|черн|black|pvd|dlc)/.test(s)) return 'black';
    return 'steel';
  }
  function normShape(v) {
    var s = low(v);
    if (!s) return '';
    if (/(подуш|cushion|tonneau|бочк)/.test(s)) return 'cushion';
    if (/(восьм|octa|окта)/.test(s)) return 'octagon';
    if (/(прямоуг|rect)/.test(s)) return 'rect';
    if (/(квадр|square)/.test(s)) return 'square';
    return 'round';
  }
  function sizeBucket(d) {
    if (!d) return null;
    if (d < 38) return 's';
    if (d < 42) return 'm';
    return 'l';
  }

  var BRAND_DEFAULTS = {
    'g-shock': { caseColor: 'black', shape: 'octagon', dial: '#101112' },
    casio: { caseColor: 'black', shape: 'square', dial: '#101112' }
  };

  TS.normalize = function (raw, index) {
    var brand = TS.canonBrand(raw.brand);
    var model = String(raw.model || '').trim();
    var price = toInt(raw.price);
    if (!brand || !model || !price || price <= 0) return null;

    var category = normCategory(raw.category, raw);
    var oldPrice = toInt(raw.old_price);
    var diameter = toNum(raw.diameter);
    var stock = toInt(raw.stock);
    var status = normStatus(raw.status);
    var brandSlug = TS.slug(brand);
    var defs = BRAND_DEFAULTS[brandSlug] || {};
    var images = String(raw.images || raw.image || '')
      .split(/[|\n]/).map(function (s) { return s.trim(); })
      .filter(function (s) { return /^https?:\/\//i.test(s) || /^(\.\/|\/|assets\/)/.test(s); })
      .map(driveUrl);
    var added = toDate(raw.added);

    var p = {
      id: String(raw.id || '').trim() || TS.slug(brand + '-' + (raw.ref || model)),
      brand: brand,
      brandSlug: brandSlug,
      model: model,
      ref: String(raw.ref || '').trim(),
      price: price,
      oldPrice: oldPrice && oldPrice > price ? oldPrice : null,
      status: status,
      stock: stock,
      locations: status === 'in_stock' ? normLocations(raw.locations) : [],
      category: category,
      gender: normGender(raw.gender, category),
      movement: normMovement(raw.movement),
      diameter: diameter,
      size: sizeBucket(diameter),
      waterResistance: String(raw.water_resistance || '').trim(),
      wr: toNum(raw.water_resistance) || 0,
      glass: String(raw.glass || '').trim(),
      strap: String(raw.strap || '').trim(),
      description: String(raw.description || '').trim(),
      images: images,
      featured: truthy(raw.featured),
      added: added,
      order: index,
      art: {
        dial: /^#[0-9a-f]{6}$/i.test(String(raw.dial_color || '').trim()) ? raw.dial_color.trim() : (defs.dial || '#e8e4dc'),
        caseColor: normCaseColor(raw.case_color) || defs.caseColor || 'steel',
        shape: normShape(raw.case_shape) || defs.shape || 'round',
        digital: truthy(raw.digital)
      }
    };
    p.discount = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    p.title = p.brand + ' ' + p.model;
    return p;
  };

  /** Правило выдачи: «нет в наличии» и нулевой остаток не показываются нигде. */
  TS.isActive = function (p) {
    if (!p || p.status === 'out') return false;
    if (p.status === 'in_stock' && p.stock !== null && p.stock <= 0) return false;
    return true;
  };

  TS.sorters = {
    actual: function (a, b) {
      return (b.featured - a.featured) ||
        ((a.status === 'in_stock' ? 0 : 1) - (b.status === 'in_stock' ? 0 : 1)) ||
        (b.added - a.added) || (a.order - b.order);
    },
    asc: function (a, b) { return a.price - b.price || a.order - b.order; },
    desc: function (a, b) { return b.price - a.price || a.order - b.order; }
  };

  /* ───────────────────────── Загрузка данных ───────────────────────── */

  var CACHE_KEY = 'ts_sheet_cache_v1';   // sessionStorage: быстрые переходы между страницами
  var LKG_KEY = 'ts_sheet_lkg_v1';       // localStorage: последняя удачная загрузка таблицы
  var loadPromise = null;

  /** Принимает любую ссылку на таблицу и превращает её в адрес CSV:
      - «Опубликовать в интернете» → …/pub?output=csv (рекомендуется);
      - …/pubhtml → …/pub?output=csv;
      - обычная ссылка …/spreadsheets/d/ID/edit#gid=N (доступ «все, у кого есть ссылка») → gviz CSV. */
  TS.sheetCsvUrl = function (url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (/\/pubhtml/.test(url)) return url.replace(/\/pubhtml.*$/, '/pub?output=csv' + (url.match(/[?&#]gid=(\d+)/) ? '&gid=' + url.match(/[?&#]gid=(\d+)/)[1] : ''));
    if (/\/pub\?/.test(url) && !/output=csv/.test(url)) return url + '&output=csv';
    var m = url.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})/);
    if (m && !/\/d\/e\//.test(url)) {
      var gid = (url.match(/[?&#]gid=(\d+)/) || [])[1] || '0';
      return 'https://docs.google.com/spreadsheets/d/' + m[1] + '/gviz/tq?tqx=out:csv&gid=' + gid;
    }
    return url;
  };

  function fromRaw(list) {
    var seen = {};
    return list.map(TS.normalize).filter(function (p) {
      if (!p || seen[p.id]) return false;
      seen[p.id] = true;
      return true;
    });
  }

  function fetchSheet(url) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, C.SHEET_TIMEOUT_MS || 8000);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (text) {
        clearTimeout(timer);
        if (/^\s*<(!doctype|html)/i.test(text)) throw new Error('Таблица не опубликована как CSV');
        var all = fromRaw(TS.rowsToObjects(TS.parseCSV(text)));
        if (!all.length) throw new Error('В таблице нет валидных строк');
        return all;
      }, function (e) { clearTimeout(timer); throw e; });
  }

  function buildBrands(products) {
    var counts = {}, names = {};
    products.forEach(function (p) {
      counts[p.brandSlug] = (counts[p.brandSlug] || 0) + 1;
      names[p.brandSlug] = names[p.brandSlug] || p.brand;
    });
    // Только бренды, у которых есть хотя бы одна активная модель. Никаких «зашитых» марок.
    return Object.keys(counts)
      .map(function (s) { return { name: names[s], slug: s, count: counts[s] }; })
      .sort(function (a, b) { return (b.count - a.count) || a.name.localeCompare(b.name, 'ru'); });
  }

  /* Приводит разные написания одного бренда из таблицы к единому виду
     (это не добавляет брендов — только склеивает дубли вроде «g shock» / «G-SHOCK»). */
  var BRAND_ALIASES = [
    [/^(casio\s*)?g[\s-]?shock$/i, 'G-Shock'],
    [/^casio$/i, 'Casio'],
    [/^(bhpc|beverly\s*hills\s*polo(\s*club)?|polo\s*beverly\s*hills)$/i, 'Beverly Hills Polo Club'],
    [/^orient(\s*star)?$/i, function (s) { return /star/i.test(s) ? 'Orient Star' : 'Orient'; }],
    [/^seiko$/i, 'Seiko'],
    [/^tissot$/i, 'Tissot'],
    [/^longines$/i, 'Longines']
  ];
  TS.canonBrand = function (raw) {
    var s = String(raw || '').trim().replace(/\s+/g, ' ');
    for (var i = 0; i < BRAND_ALIASES.length; i++) {
      if (BRAND_ALIASES[i][0].test(s)) {
        var v = BRAND_ALIASES[i][1];
        return typeof v === 'function' ? v(s) : v;
      }
    }
    return s;
  };

  function finish(all, source, error) {
    var products = all.filter(TS.isActive).sort(TS.sorters.actual);
    var res = {
      all: all,
      products: products,
      hidden: all.length - products.length,
      source: source,
      error: error ? String(error.message || error) : null,
      brands: buildBrands(products)
    };
    TS.state = res;
    document.documentElement.setAttribute('data-source', source);
    return res;
  }

  TS.data = {
    load: function () {
      if (loadPromise) return loadPromise;
      var url = TS.sheetCsvUrl(C.GOOGLE_SHEET_CSV_URL);
      var fallback = function (err) {
        // 1) Таблица временно недоступна → показываем последнюю удачную версию, а не демо-товары.
        var lkg = err && TS.storage.get('localStorage', LKG_KEY, null);
        if (lkg && lkg.url === url && lkg.all && lkg.all.length) {
          console.warn('[TIMESELLER] Таблица недоступна, показана последняя сохранённая версия:', err);
          return finish(lkg.all, 'stale', err);
        }
        // 2) Ни разу не загружалась → резервная база из кода.
        if (err) console.warn('[TIMESELLER] Google Таблица недоступна, используется резервная база:', err);
        return finish(fromRaw(window.TS_FALLBACK || []), 'fallback', err);
      };
      if (!url) {
        loadPromise = Promise.resolve(fallback(null));
        return loadPromise;
      }
      var cached = TS.storage.get('sessionStorage', CACHE_KEY, null);
      if (cached && cached.url === url && Date.now() - cached.t < (C.CACHE_TTL_MIN || 5) * 60000 && cached.all) {
        loadPromise = Promise.resolve(finish(cached.all, 'cache'));
        return loadPromise;
      }
      loadPromise = fetchSheet(url).then(function (all) {
        TS.storage.set('sessionStorage', CACHE_KEY, { url: url, t: Date.now(), all: all });
        TS.storage.set('localStorage', LKG_KEY, { url: url, t: Date.now(), all: all });
        return finish(all, 'sheet');
      }).catch(fallback);
      return loadPromise;
    },
    refresh: function () {
      try { sessionStorage.removeItem(CACHE_KEY); } catch (e) { /* ignore */ }
      loadPromise = null;
      return TS.data.load();
    },
    byId: function (list, id) {
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    }
  };

  /* ───────────────────────── Корзина (подборка) ───────────────────────── */

  var CART_KEY = 'ts_cart_v1';
  function emptyCart() { return { items: [], point: '', name: '', comment: '' }; }
  function clampQty(q) { return Math.max(1, Math.min(C.MAX_QTY || 9, Math.round(q) || 1)); }

  TS.cart = {
    read: function () {
      var c = TS.storage.get('localStorage', CART_KEY, null);
      if (!c || !Array.isArray(c.items)) return emptyCart();
      c.items = c.items.filter(function (i) { return i && i.id; });
      return Object.assign(emptyCart(), c);
    },
    write: function (c) {
      TS.storage.set('localStorage', CART_KEY, c);
      document.dispatchEvent(new CustomEvent('ts:cart', { detail: c }));
      return c;
    },
    add: function (id, qty) {
      var c = TS.cart.read();
      var it = c.items.filter(function (i) { return i.id === id; })[0];
      if (it) it.qty = clampQty(it.qty + (qty || 1));
      else c.items.push({ id: id, qty: clampQty(qty || 1) });
      return TS.cart.write(c);
    },
    setQty: function (id, qty) {
      var c = TS.cart.read();
      c.items.forEach(function (i) { if (i.id === id) i.qty = clampQty(qty); });
      return TS.cart.write(c);
    },
    remove: function (id) {
      var c = TS.cart.read();
      c.items = c.items.filter(function (i) { return i.id !== id; });
      return TS.cart.write(c);
    },
    clear: function () {
      var c = TS.cart.read();
      c.items = [];
      return TS.cart.write(c);
    },
    setMeta: function (patch) {
      return TS.cart.write(Object.assign(TS.cart.read(), patch));
    },
    has: function (id) {
      return TS.cart.read().items.some(function (i) { return i.id === id; });
    },
    count: function () {
      return TS.cart.read().items.reduce(function (s, i) { return s + i.qty; }, 0);
    }
  };
  window.addEventListener('storage', function (e) {
    if (e.key === CART_KEY) document.dispatchEvent(new CustomEvent('ts:cart', { detail: TS.cart.read() }));
  });

  /* ───────────────────────── Заявки ───────────────────────── */

  TS.links = {
    wa: function (text) {
      return 'https://wa.me/' + C.WHATSAPP.phone + (text ? '?text=' + encodeURIComponent(text) : '');
    },
    igDirect: function () { return C.INSTAGRAM.directUrl; },
    igProfile: function () { return C.INSTAGRAM.profileUrl; },
    product: function (id) { return 'product.html?id=' + encodeURIComponent(id); },
    productAbs: function (id) {
      if (!/^https?:$/.test(location.protocol)) return '';
      return new URL(TS.links.product(id), location.href).href;
    }
  };

  TS.availabilityText = function (p) {
    if (p.status === 'on_order') return 'Под заказ';
    if (!p.locations.length) return 'В наличии';
    return 'В наличии: ' + p.locations.map(function (id) {
      var l = TS.locationById(id); return l ? l.name : id;
    }).join(', ');
  };

  TS.specLine = function (p) {
    return [
      p.ref ? 'Реф. ' + p.ref : '',
      TS.dict.movement[p.movement],
      p.diameter ? TS.mm(p.diameter) : '',
      p.waterResistance ? 'WR ' + p.waterResistance : ''
    ].filter(Boolean).join(' · ');
  };

  TS.order = {
    /** Сопоставляет корзину с актуальной выдачей. */
    resolve: function (products, cart) {
      var items = [], unavailable = [];
      cart.items.forEach(function (it) {
        var p = TS.data.byId(products, it.id);
        if (p) items.push({ p: p, qty: it.qty, sum: p.price * it.qty, full: (p.oldPrice || p.price) * it.qty });
        else unavailable.push(it);
      });
      var total = items.reduce(function (s, i) { return s + i.sum; }, 0);
      var full = items.reduce(function (s, i) { return s + i.full; }, 0);
      return {
        items: items,
        unavailable: unavailable,
        subtotal: full,
        discount: full - total,
        total: total,
        count: items.reduce(function (s, i) { return s + i.qty; }, 0)
      };
    },

    pointText: function (pointId) {
      var l = TS.locationById(pointId);
      return l ? l.address : 'Уточнить с менеджером';
    },

    buildMessage: function (r, meta) {
      var nl = '\n';
      var out = ['Здравствуйте! Заявка с сайта ' + C.BRAND.name + ':', ''];
      r.items.forEach(function (it, i) {
        var p = it.p;
        out.push((i + 1) + ') ' + p.brand + ' — ' + p.model);
        out.push('   ' + TS.specLine(p).replace(/ /g, ' '));
        out.push('   ' + TS.availabilityText(p));
        out.push('   ' + it.qty + ' × ' + TS.money(p.price).replace(/ /g, ' ') +
          ' = ' + TS.money(it.sum).replace(/ /g, ' '));
        var link = TS.links.productAbs(p.id);
        if (link) out.push('   ' + link);
        out.push('');
      });
      var sp = function (n) { return TS.money(n).replace(/ /g, ' '); };
      out.push('Позиций: ' + r.items.length + ', часов: ' + r.count);
      if (r.discount > 0) {
        out.push('Сумма без скидки: ' + sp(r.subtotal));
        out.push('Скидка: −' + sp(r.discount));
      }
      out.push('Итого: ' + sp(r.total));
      out.push('');
      out.push('Точка примерки / получения: ' + TS.order.pointText(meta.point));
      if (meta.name && meta.name.trim()) out.push('Имя: ' + meta.name.trim());
      if (meta.comment && meta.comment.trim()) out.push('Комментарий: ' + meta.comment.trim());
      return out.join(nl);
    },

    /** Салон для примерки: выбранный в фильтре, иначе единственный, где есть модель; иначе null (оба). */
    tryOnPoint: function (p, pointId) {
      if (p.status !== 'in_stock') return null;
      if (pointId && p.locations.indexOf(pointId) >= 0) return TS.locationById(pointId);
      return p.locations.length === 1 ? TS.locationById(p.locations[0]) : null;
    },

    tryOnMessage: function (p, pointId) {
      var name = p.brand + ' ' + p.model + (p.ref ? ' (' + p.ref + ')' : '');
      var link = TS.links.productAbs(p.id);
      if (p.status === 'on_order') {
        return ['Здравствуйте! Интересует ' + name + ' под заказ.', 'Подскажите срок поставки и стоимость.', link].filter(Boolean).join('\n');
      }
      var l = TS.order.tryOnPoint(p, pointId);
      return [
        'Здравствуйте! Хочу примерить ' + name + (l ? ' в ' + l.short : '') + '.',
        l ? 'Когда можно подойти?' : 'Где удобнее — ГУМ или Бишкек Парк? Когда можно подойти?',
        link
      ].filter(Boolean).join('\n');
    },

    quickMessage: function (p) {
      var lines = [
        'Здравствуйте! Хочу забронировать примерку:',
        p.brand + ' — ' + p.model + (p.ref ? ' (' + p.ref + ')' : ''),
        'Цена на сайте: ' + TS.money(p.price).replace(/ /g, ' '),
        p.status === 'on_order' ? 'Интересует срок поставки под заказ.' : TS.availabilityText(p)
      ];
      var link = TS.links.productAbs(p.id);
      if (link) lines.push(link);
      return lines.join('\n');
    }
  };

  /** Копирует текст. Сначала синхронно (сохраняет «жест» для window.open), затем через Clipboard API.
      Возвращает true, если синхронное копирование удалось; иначе Promise<boolean>. */
  TS.copyText = function (text) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    if (ok) return true;
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    }
    return Promise.resolve(false);
  };

  /* ───────────────────────── SVG-иллюстрации часов ───────────────────────── */

  function hex2rgb(h) {
    h = h.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgb2hex(c) {
    return '#' + c.map(function (v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }
  function mix(a, b, t) {
    var x = hex2rgb(a), y = hex2rgb(b);
    return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  }
  function lum(h) {
    var c = hex2rgb(h);
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  }
  function f(n) { return Math.round(n * 10) / 10; }

  var METALS = {
    steel: ['#f6f5f2', '#cfccc6', '#8d8a84'],
    black: ['#55565a', '#2a2b2e', '#0c0c0d'],
    gold: ['#f5e6bd', '#cfaa62', '#8a6a2e'],
    rose: ['#f6dccf', '#d39c84', '#8f5b48']
  };

  function strapKind(p) {
    var s = low(p.strap);
    if (/(кож|leather)/.test(s)) return 'leather';
    if (/(каучук|смол|резин|силикон|rubber|resin)/.test(s)) return 'rubber';
    if (/(нейлон|nato|ткан)/.test(s)) return 'nylon';
    return 'metal';
  }

  TS.art = {
    watch: function (p) {
      var a = p.art || {};
      var dial = a.dial || '#e8e4dc';
      var metal = METALS[a.caseColor] || METALS.steel;
      var shape = a.shape || 'round';
      var digital = !!a.digital;
      var isGS = p.brandSlug === 'g-shock';
      var small = p.diameter && p.diameter < 30;
      var k = small ? 0.68 : 1;
      var cx = 200, cy = 250, R = 112 * k;
      var lightDial = lum(dial) > 0.55;
      var ink = lightDial ? '#24252a' : '#ecebe6';
      var inkSoft = lightDial ? 'rgba(30,30,34,.45)' : 'rgba(236,235,230,.45)';
      var handC = lightDial ? '#202226' : '#efeee9';
      var secC = '#b0853f';
      var kind = strapKind(p);
      var diver = (p.category === 'sport' || p.wr >= 200) && shape === 'round';
      var chrono = p.category === 'chrono';
      var W = (kind === 'rubber' ? 1.08 : 0.96) * R;
      if (shape === 'rect') W = 0.95 * R;
      var s = [];

      s.push('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">');
      s.push('<defs>' +
        '<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + metal[0] + '"/><stop offset=".45" stop-color="' + metal[1] + '"/><stop offset="1" stop-color="' + metal[2] + '"/></linearGradient>' +
        '<linearGradient id="mb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + metal[2] + '"/><stop offset=".3" stop-color="' + metal[0] + '"/><stop offset=".55" stop-color="' + metal[1] + '"/><stop offset="1" stop-color="' + metal[2] + '"/></linearGradient>' +
        '<radialGradient id="d" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="' + mix(dial, '#ffffff', lightDial ? 0.35 : 0.16) + '"/><stop offset=".6" stop-color="' + dial + '"/><stop offset="1" stop-color="' + mix(dial, '#000000', 0.28) + '"/></radialGradient>' +
        '<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#2a2218" flood-opacity=".22"/></filter>' +
        '</defs>');
      s.push('<g filter="url(#sh)">');

      // Ремешок / браслет
      var strapFill, strapDeco = '';
      if (kind === 'metal') strapFill = 'url(#mb)';
      else if (kind === 'leather') strapFill = lightDial ? '#6b4428' : '#231d19';
      else if (kind === 'nylon') strapFill = '#34392f';
      else strapFill = a.caseColor === 'black' || isGS ? '#18191b' : '#1d1f22';
      var x0 = cx - W / 2;
      var topEnd = cy - R * 0.72, botStart = cy + R * 0.72;
      s.push('<path d="M' + f(x0 + W * 0.04) + ' -10 L' + f(x0 + W * 0.96) + ' -10 L' + f(x0 + W) + ' ' + f(topEnd) + ' L' + f(x0) + ' ' + f(topEnd) + 'Z" fill="' + strapFill + '"/>');
      s.push('<path d="M' + f(x0) + ' ' + f(botStart) + ' L' + f(x0 + W) + ' ' + f(botStart) + ' L' + f(x0 + W * 0.96) + ' 510 L' + f(x0 + W * 0.04) + ' 510Z" fill="' + strapFill + '"/>');
      if (kind === 'metal') {
        for (var y = topEnd - 20; y > -10; y -= 22) strapDeco += '<line x1="' + f(x0) + '" y1="' + f(y) + '" x2="' + f(x0 + W) + '" y2="' + f(y) + '" stroke="rgba(0,0,0,.18)" stroke-width="1.4"/>';
        for (var y2 = botStart + 20; y2 < 510; y2 += 22) strapDeco += '<line x1="' + f(x0) + '" y1="' + f(y2) + '" x2="' + f(x0 + W) + '" y2="' + f(y2) + '" stroke="rgba(0,0,0,.18)" stroke-width="1.4"/>';
        if (shape !== 'rect' && !small) {
          [0.3, 0.7].forEach(function (t) {
            strapDeco += '<line x1="' + f(x0 + W * t) + '" y1="-10" x2="' + f(x0 + W * t) + '" y2="' + f(topEnd) + '" stroke="rgba(0,0,0,.14)" stroke-width="1.2"/>';
            strapDeco += '<line x1="' + f(x0 + W * t) + '" y1="' + f(botStart) + '" x2="' + f(x0 + W * t) + '" y2="510" stroke="rgba(0,0,0,.14)" stroke-width="1.2"/>';
          });
        }
      } else if (kind === 'leather') {
        var inset = 7;
        strapDeco += '<path d="M' + f(x0 + inset) + ' -10 L' + f(x0 + inset) + ' ' + f(topEnd) + ' M' + f(x0 + W - inset) + ' -10 L' + f(x0 + W - inset) + ' ' + f(topEnd) +
          ' M' + f(x0 + inset) + ' ' + f(botStart) + ' L' + f(x0 + inset) + ' 510 M' + f(x0 + W - inset) + ' ' + f(botStart) + ' L' + f(x0 + W - inset) + ' 510" stroke="rgba(255,240,220,.35)" stroke-width="1.2" stroke-dasharray="5 4" fill="none"/>';
      } else {
        for (var y3 = topEnd - 26; y3 > -10; y3 -= 30) strapDeco += '<rect x="' + f(x0 + W * 0.3) + '" y="' + f(y3) + '" width="' + f(W * 0.4) + '" height="4" rx="2" fill="rgba(255,255,255,.05)"/>';
        for (var y4 = botStart + 22; y4 < 510; y4 += 30) strapDeco += '<rect x="' + f(x0 + W * 0.3) + '" y="' + f(y4) + '" width="' + f(W * 0.4) + '" height="4" rx="2" fill="rgba(255,255,255,.05)"/>';
      }
      s.push(strapDeco);

      // Ушки
      if (shape === 'round') {
        s.push('<rect x="' + f(x0 - 8) + '" y="' + f(cy - R * 0.98) + '" width="' + f(W + 16) + '" height="' + f(R * 1.96) + '" rx="14" fill="url(#m)"/>');
      }

      // Заводная головка и кнопки
      var crownX = shape === 'rect' ? cx + R * 0.72 : cx + R * (shape === 'square' ? 0.9 : 0.97);
      if (digital || isGS) {
        [-0.5, 0.5].forEach(function (t) {
          s.push('<rect x="' + f(cx + R * 0.92) + '" y="' + f(cy + t * R - 8) + '" width="18" height="16" rx="3" fill="url(#m)"/>');
          s.push('<rect x="' + f(cx - R * 0.92 - 18) + '" y="' + f(cy + t * R - 8) + '" width="18" height="16" rx="3" fill="url(#m)"/>');
        });
      } else {
        s.push('<rect x="' + f(crownX - 2) + '" y="' + f(cy - 13 * k) + '" width="' + f(15 * k) + '" height="' + f(26 * k) + '" rx="3" fill="url(#m)"/>');
        if (chrono) {
          [-1, 1].forEach(function (t) {
            var ang = t * 0.62, px = cx + Math.cos(ang) * R * 0.98, py = cy + Math.sin(ang) * R * 0.98;
            s.push('<rect x="' + f(px - 2) + '" y="' + f(py - 7) + '" width="13" height="14" rx="2.5" fill="url(#m)" transform="rotate(' + f(t * 35) + ' ' + f(px) + ' ' + f(py) + ')"/>');
          });
        }
      }

      // Корпус
      var dialR, dialShape;
      if (shape === 'cushion') {
        var cw = R * 1.92;
        s.push('<rect x="' + f(cx - cw / 2) + '" y="' + f(cy - cw / 2) + '" width="' + f(cw) + '" height="' + f(cw) + '" rx="' + f(R * 0.5) + '" fill="url(#m)"/>');
        s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + f(R * 0.86) + '" fill="' + metal[2] + '" opacity=".5"/>');
        dialR = R * 0.8; dialShape = 'circle';
      } else if (shape === 'octagon') {
        s.push('<rect x="' + f(cx - R) + '" y="' + f(cy - R * 0.98) + '" width="' + f(R * 2) + '" height="' + f(R * 1.96) + '" rx="' + f(R * 0.32) + '" fill="' + (a.caseColor === 'black' ? '#1a1b1d' : '#26272a') + '"/>');
        var oct = [];
        for (var i = 0; i < 8; i++) {
          var an = (Math.PI / 8) + i * Math.PI / 4;
          oct.push(f(cx + Math.cos(an) * R * 0.9) + ',' + f(cy + Math.sin(an) * R * 0.9));
        }
        s.push('<polygon points="' + oct.join(' ') + '" fill="url(#m)" stroke="rgba(0,0,0,.25)" stroke-width="1.5" stroke-linejoin="round"/>');
        dialR = R * 0.66; dialShape = 'circle';
      } else if (shape === 'square') {
        var sw = R * (digital ? 1.96 : 1.84);
        s.push('<rect x="' + f(cx - sw / 2) + '" y="' + f(cy - sw / 2) + '" width="' + f(sw) + '" height="' + f(sw) + '" rx="' + f(R * (digital ? 0.36 : 0.2)) + '" fill="url(#m)"/>');
        dialR = R * 0.78; dialShape = 'square';
      } else if (shape === 'rect') {
        var rw = R * 1.42, rh = R * 1.9;
        s.push('<rect x="' + f(cx - rw / 2) + '" y="' + f(cy - rh / 2) + '" width="' + f(rw) + '" height="' + f(rh) + '" rx="' + f(R * 0.14) + '" fill="url(#m)"/>');
        dialR = R * 0.62; dialShape = 'rect';
      } else {
        s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + f(R) + '" fill="url(#m)"/>');
        if (diver) {
          var bz = mix(dial, '#000000', 0.35);
          s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + f(R * 0.93) + '" fill="' + bz + '"/>');
          for (var t = 0; t < 60; t += 5) {
            var ba = (t / 60) * Math.PI * 2 - Math.PI / 2;
            var r1 = R * 0.84, r2 = R * (t % 15 === 0 ? 0.92 : 0.9);
            if (t === 0) continue;
            s.push('<line x1="' + f(cx + Math.cos(ba) * r1) + '" y1="' + f(cy + Math.sin(ba) * r1) + '" x2="' + f(cx + Math.cos(ba) * r2) + '" y2="' + f(cy + Math.sin(ba) * r2) + '" stroke="#e9e6de" stroke-width="' + (t % 15 === 0 ? 3 : 1.6) + '" opacity=".8"/>');
          }
          s.push('<polygon points="' + f(cx - 6) + ',' + f(cy - R * 0.91) + ' ' + f(cx + 6) + ',' + f(cy - R * 0.91) + ' ' + cx + ',' + f(cy - R * 0.83) + '" fill="#e9e6de"/>');
          dialR = R * 0.8;
        } else {
          s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + f(R * 0.9) + '" fill="' + metal[1] + '" stroke="' + metal[2] + '" stroke-width="1"/>');
          dialR = R * 0.84;
        }
        dialShape = 'circle';
      }

      // Цифровые часы
      if (digital) {
        var lw = R * 1.3, lh = R * 0.82;
        s.push('<rect x="' + f(cx - R * 0.8) + '" y="' + f(cy - R * 0.8) + '" width="' + f(R * 1.6) + '" height="' + f(R * 1.6) + '" rx="' + f(R * 0.14) + '" fill="#141516"/>');
        s.push('<text x="' + cx + '" y="' + f(cy - R * 0.55) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="' + f(R * 0.13) + '" letter-spacing="1" fill="#e9e7e1">G-SHOCK</text>');
        s.push('<rect x="' + f(cx - lw / 2) + '" y="' + f(cy - lh / 2 + 6) + '" width="' + f(lw) + '" height="' + f(lh) + '" rx="6" fill="#bfc3b2"/>');
        s.push('<text x="' + f(cx + lw / 2 - 10) + '" y="' + f(cy - lh / 2 + 26) + '" text-anchor="end" font-family="Menlo,monospace" font-size="' + f(R * 0.12) + '" fill="#2b2e27">SA 30</text>');
        s.push('<text x="' + cx + '" y="' + f(cy + lh / 2 - 10) + '" text-anchor="middle" font-family="Menlo,Consolas,monospace" font-weight="700" font-size="' + f(R * 0.42) + '" fill="#1e211b">10:08</text>');
        s.push('<text x="' + cx + '" y="' + f(cy + R * 0.7) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="' + f(R * 0.08) + '" letter-spacing="1.5" fill="#a9a59c">TOUGH SOLAR</text>');
        s.push('</g></svg>');
        return s.join('');
      }

      // Циферблат
      if (dialShape === 'circle') {
        s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + f(dialR) + '" fill="url(#d)"/>');
      } else if (dialShape === 'square') {
        s.push('<rect x="' + f(cx - dialR) + '" y="' + f(cy - dialR) + '" width="' + f(dialR * 2) + '" height="' + f(dialR * 2) + '" rx="' + f(dialR * 0.12) + '" fill="url(#d)"/>');
      } else {
        s.push('<rect x="' + f(cx - dialR * 0.95) + '" y="' + f(cy - dialR * 1.32) + '" width="' + f(dialR * 1.9) + '" height="' + f(dialR * 2.64) + '" rx="' + f(dialR * 0.1) + '" fill="url(#d)"/>');
      }

      // Минутная дорожка
      if (!small) {
        for (var mtick = 0; mtick < 60; mtick++) {
          if (mtick % 5 === 0) continue;
          var ma = (mtick / 60) * Math.PI * 2 - Math.PI / 2;
          s.push('<line x1="' + f(cx + Math.cos(ma) * dialR * 0.9) + '" y1="' + f(cy + Math.sin(ma) * dialR * 0.9) + '" x2="' + f(cx + Math.cos(ma) * dialR * 0.95) + '" y2="' + f(cy + Math.sin(ma) * dialR * 0.95) + '" stroke="' + inkSoft + '" stroke-width="1"/>');
        }
      }
      // Часовые индексы
      for (var h = 0; h < 12; h++) {
        var ha = (h / 12) * Math.PI * 2 - Math.PI / 2;
        var major = h % 3 === 0;
        var rIn = dialR * (major ? 0.68 : 0.74), rOut = dialR * 0.88;
        if (chrono && (h === 3 || h === 6 || h === 9)) continue;
        if (!chrono && h === 3 && !small && !isGS) continue; // окно даты
        if (h === 0) {
          [-1, 1].forEach(function (sd) {
            s.push('<line x1="' + f(cx + sd * dialR * 0.04) + '" y1="' + f(cy - rIn) + '" x2="' + f(cx + sd * dialR * 0.04) + '" y2="' + f(cy - rOut) + '" stroke="' + ink + '" stroke-width="' + f(dialR * 0.035) + '" stroke-linecap="round"/>');
          });
          continue;
        }
        s.push('<line x1="' + f(cx + Math.cos(ha) * rIn) + '" y1="' + f(cy + Math.sin(ha) * rIn) + '" x2="' + f(cx + Math.cos(ha) * rOut) + '" y2="' + f(cy + Math.sin(ha) * rOut) + '" stroke="' + ink + '" stroke-width="' + f(dialR * (major ? 0.045 : 0.03)) + '" stroke-linecap="round"/>');
      }

      // Подписи
      var bname = (isGS ? 'CASIO' : p.brand).toUpperCase();
      if (bname.length > 14) bname = bname.split(/\s+/).map(function (w) { return w[0]; }).join('');
      var bsize = dialR * (bname.length > 8 ? 0.12 : 0.15);
      s.push('<text x="' + cx + '" y="' + f(cy - dialR * 0.4) + '" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-size="' + f(bsize) + '" letter-spacing="' + f(dialR * 0.02) + '" fill="' + ink + '">' + TS.esc(bname) + '</text>');
      if (p.movement === 'automatic' && !small) {
        s.push('<text x="' + cx + '" y="' + f(cy + dialR * 0.52) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="' + f(dialR * 0.07) + '" letter-spacing="2" fill="' + inkSoft + '">AUTOMATIC</text>');
      }
      if (isGS && !small) {
        s.push('<rect x="' + f(cx - dialR * 0.32) + '" y="' + f(cy + dialR * 0.3) + '" width="' + f(dialR * 0.64) + '" height="' + f(dialR * 0.22) + '" rx="3" fill="#9ea392"/>');
        s.push('<text x="' + cx + '" y="' + f(cy + dialR * 0.47) + '" text-anchor="middle" font-family="Menlo,monospace" font-size="' + f(dialR * 0.15) + '" fill="#23261f">10:08</text>');
      }

      // Хронограф: счётчики
      if (chrono) {
        [[-1, 0], [1, 0], [0, 1]].forEach(function (v) {
          var sx = cx + v[0] * dialR * 0.46, sy = cy + v[1] * dialR * 0.46, sr = dialR * 0.2;
          s.push('<circle cx="' + f(sx) + '" cy="' + f(sy) + '" r="' + f(sr) + '" fill="' + mix(dial, lightDial ? '#000000' : '#ffffff', 0.08) + '" stroke="' + inkSoft + '" stroke-width="1"/>');
          s.push('<line x1="' + f(sx) + '" y1="' + f(sy) + '" x2="' + f(sx + sr * 0.4) + '" y2="' + f(sy - sr * 0.75) + '" stroke="' + handC + '" stroke-width="1.6" stroke-linecap="round"/>');
        });
      } else if (!small && !isGS) {
        // Окно даты
        var dx = cx + dialR * 0.66, dw = dialR * 0.2, dh = dialR * 0.15;
        s.push('<rect x="' + f(dx - dw / 2) + '" y="' + f(cy - dh / 2) + '" width="' + f(dw) + '" height="' + f(dh) + '" rx="1.5" fill="#f7f6f2" stroke="' + inkSoft + '" stroke-width=".8"/>');
        s.push('<text x="' + f(dx) + '" y="' + f(cy + dh * 0.33) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="' + f(dh * 0.78) + '" fill="#222">30</text>');
      }

      // Стрелки 10:08
      function hand(angleDeg, len, width, color, tail) {
        var ar = (angleDeg - 90) * Math.PI / 180;
        var tx = cx + Math.cos(ar) * len, ty = cy + Math.sin(ar) * len;
        var bx = cx - Math.cos(ar) * tail, by = cy - Math.sin(ar) * tail;
        var nx = -Math.sin(ar) * width / 2, ny = Math.cos(ar) * width / 2;
        return '<polygon points="' + f(bx + nx) + ',' + f(by + ny) + ' ' + f(tx + nx * 0.25) + ',' + f(ty + ny * 0.25) + ' ' + f(tx - nx * 0.25) + ',' + f(ty - ny * 0.25) + ' ' + f(bx - nx) + ',' + f(by - ny) + '" fill="' + color + '"/>';
      }
      s.push(hand(304, dialR * 0.5, dialR * 0.075, handC, dialR * 0.1));
      s.push(hand(48, dialR * 0.78, dialR * 0.055, handC, dialR * 0.12));
      var sa = (200 - 90) * Math.PI / 180;
      s.push('<line x1="' + f(cx - Math.cos(sa) * dialR * 0.2) + '" y1="' + f(cy - Math.sin(sa) * dialR * 0.2) + '" x2="' + f(cx + Math.cos(sa) * dialR * 0.86) + '" y2="' + f(cy + Math.sin(sa) * dialR * 0.86) + '" stroke="' + secC + '" stroke-width="1.6" stroke-linecap="round"/>');
      s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + f(dialR * 0.045) + '" fill="' + secC + '"/>');

      // Блик стекла
      if (dialShape === 'circle') {
        s.push('<path d="M' + f(cx - dialR * 0.85) + ' ' + f(cy - dialR * 0.1) + ' A' + f(dialR * 0.9) + ' ' + f(dialR * 0.9) + ' 0 0 1 ' + f(cx + dialR * 0.2) + ' ' + f(cy - dialR * 0.86) + ' A' + f(dialR * 1.2) + ' ' + f(dialR * 1.2) + ' 0 0 0 ' + f(cx - dialR * 0.85) + ' ' + f(cy - dialR * 0.1) + 'Z" fill="#ffffff" opacity=".07"/>');
      }

      s.push('</g></svg>');
      return s.join('');
    },

    uri: function (p) {
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TS.art.watch(p));
    }
  };
})();
