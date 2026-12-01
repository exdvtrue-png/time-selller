/**
 * TIMESELLER — помощник Google Таблицы с товарами.
 *
 * Установка (один раз):
 *   1. Откройте таблицу → Расширения → Apps Script.
 *   2. Удалите всё в файле Code.gs, вставьте этот файл целиком, нажмите «Сохранить».
 *   3. Вернитесь в таблицу и обновите страницу — появится меню «TIMESELLER».
 *   4. TIMESELLER → «Оформить таблицу». Google попросит разрешение — это нормально,
 *      скрипт работает только с этой таблицей и (по кнопке) с вашими фото на Google Диске.
 *
 * Сайт читает лист «Товары» как CSV. Скрипт сайту не нужен — он только помогает
 * не ошибаться при заполнении: выпадающие списки, автоматический id и дата, проверка, доступ к фото.
 */

var SHEET_NAME = 'Товары';
var HELP_SHEET = 'Инструкция';

/** Колонки в нужном порядке: заголовок, ширина, подсказка. Сайт узнаёт колонки по заголовку. */
var COLUMNS = [
  ['id', 110, 'Заполняется автоматически. Не меняйте у существующих товаров — на нём держится корзина.'],
  ['Бренд', 130, 'Например: Seiko, Tissot, G-Shock, Casio, Orient, Longines. Новый бренд сам появится на сайте.'],
  ['Модель', 220, 'Название модели: Presage Cocktail Time, PRX Powermatic 80…'],
  ['Референс', 150, 'Артикул производителя: SRPB43J1. Можно оставить пустым.'],
  ['Цена', 90, 'В сомах, только число: 38900'],
  ['Старая цена', 100, 'Если есть скидка — цена до скидки. Иначе пусто.'],
  ['Статус', 120, 'В наличии / Под заказ / Нет в наличии. «Нет в наличии» скрывает товар с сайта.'],
  ['Остаток', 80, 'Сколько штук. 0 у товара «В наличии» тоже скрывает его с сайта.'],
  ['Где в наличии', 150, 'ГУМ / Бишкек Парк / ГУМ и Бишкек Парк. Для «Под заказ» — пусто.'],
  ['Категория', 120, 'Классика / Спорт / Хронограф / Повседневные / Женские'],
  ['Для кого', 100, 'Мужские / Женские / Унисекс'],
  ['Механизм', 120, 'Автоподзавод / Кварц / Solar'],
  ['Диаметр', 80, 'Диаметр корпуса в мм: 40,5'],
  ['Водозащита', 100, 'Например: 100 м'],
  ['Стекло', 130, 'Сапфировое / Минеральное / Hardlex…'],
  ['Ремешок', 170, 'Стальной браслет / Кожаный ремешок / Ремешок из смолы…'],
  ['Фото', 260, 'Ссылка на фото. Несколько фото — через | (вертикальная черта). Google Диск: «Поделиться → Все, у кого есть ссылка» или меню TIMESELLER → «Открыть доступ к фото».'],
  ['Описание', 320, 'Пара предложений о модели.'],
  ['Хит', 60, '«да» — модель поднимется выше и получит метку «Хит».'],
  ['Дата поступления', 120, 'Ставится автоматически при добавлении. Новые выше в сортировке «по актуальности».'],
  ['Цвет циферблата', 110, 'Необязательно. Цвет для рисунка, если нет фото: #1f3f78'],
  ['Цвет корпуса', 110, 'Необязательно: сталь / чёрный / золото / розовое золото'],
  ['Форма корпуса', 120, 'Необязательно: круглый / подушка / восьмигранный / квадратный / прямоугольный'],
  ['Цифровые', 80, 'Необязательно: «да» для электронных часов (рисунок с дисплеем)'],
  ['Превью фото', 110, 'Считается автоматически — не заполняйте.']
];

var LISTS = {
  'Статус': ['В наличии', 'Под заказ', 'Нет в наличии'],
  'Где в наличии': ['ГУМ', 'Бишкек Парк', 'ГУМ и Бишкек Парк'],
  'Категория': ['Классика', 'Спорт', 'Хронограф', 'Повседневные', 'Женские'],
  'Для кого': ['Мужские', 'Женские', 'Унисекс'],
  'Механизм': ['Автоподзавод', 'Кварц', 'Solar'],
  'Хит': ['да'],
  'Цифровые': ['да'],
  'Цвет корпуса': ['сталь', 'чёрный', 'золото', 'розовое золото'],
  'Форма корпуса': ['круглый', 'подушка', 'восьмигранный', 'квадратный', 'прямоугольный']
};

/* ───────────────────────── Меню ───────────────────────── */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('TIMESELLER')
    .addItem('Оформить таблицу', 'setupSheet')
    .addItem('Проверить товары', 'checkProducts')
    .addItem('Открыть доступ к фото на Google Диске', 'shareDrivePhotos')
    .addSeparator()
    .addItem('Ссылка для сайта', 'showSiteLink')
    .addToUi();
}

/* ───────────────────────── Оформление ───────────────────────── */

function setupSheet() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  sh.setName(SHEET_NAME);

  // Заголовки: если лист пуст — пишем все; если нет — добавляем недостающие колонки в конец.
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  if (!headers.join('')) {
    headers = COLUMNS.map(function (c) { return c[0]; });
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    COLUMNS.forEach(function (c) {
      if (headers.indexOf(c[0]) < 0) {
        headers.push(c[0]);
        sh.getRange(1, headers.length).setValue(c[0]);
      }
    });
  }

  var maxRows = Math.max(sh.getMaxRows(), 500);
  if (sh.getMaxRows() < maxRows) sh.insertRowsAfter(sh.getMaxRows(), maxRows - sh.getMaxRows());
  var n = maxRows - 1;

  // Внешний вид шапки
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  var head = sh.getRange(1, 1, 1, headers.length);
  head.setFontWeight('bold').setBackground('#1C1A16').setFontColor('#F3EFE7').setWrap(true).setVerticalAlignment('middle');
  sh.setRowHeight(1, 42);

  COLUMNS.forEach(function (c) {
    var col = headers.indexOf(c[0]) + 1;
    sh.setColumnWidth(col, c[1]);
    sh.getRange(1, col).setNote(c[2]);
    var range = sh.getRange(2, col, n, 1);
    range.clearDataValidations();

    if (LISTS[c[0]]) {
      range.setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(LISTS[c[0]], true)
        .setAllowInvalid(false)
        .setHelpText(c[2]).build());
    }
    if (c[0] === 'Цена' || c[0] === 'Старая цена' || c[0] === 'Остаток') {
      range.setDataValidation(SpreadsheetApp.newDataValidation()
        .requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).setHelpText(c[2]).build());
      range.setNumberFormat('0');
    }
    if (c[0] === 'Диаметр') {
      range.setDataValidation(SpreadsheetApp.newDataValidation()
        .requireNumberBetween(10, 70).setAllowInvalid(false).setHelpText(c[2]).build());
    }
    if (c[0] === 'Дата поступления') {
      range.setDataValidation(SpreadsheetApp.newDataValidation()
        .requireDate().setAllowInvalid(false).setHelpText(c[2]).build());
      range.setNumberFormat('dd.mm.yyyy');
    }
    if (c[0] === 'Описание' || c[0] === 'Фото') range.setWrap(true);
  });

  // Превью первой фотографии прямо в таблице
  var photoCol = headers.indexOf('Фото') + 1;
  var prevCol = headers.indexOf('Превью фото') + 1;
  if (photoCol && prevCol) {
    var L = columnLetter(photoCol);
    var src = L + '2:' + L;
    sh.getRange(2, prevCol, n, 1).clearContent();
    // setFormula всегда принимает формулы в «английском» синтаксисе (запятые), независимо от языка таблицы.
    sh.getRange(2, prevCol).setFormula(
      '=ARRAYFORMULA(IF(' + src + '="","",IFERROR(IMAGE(IF(REGEXMATCH(' + src + ',"drive\\.google\\.com"),' +
      '"https://drive.google.com/thumbnail?id="&REGEXEXTRACT(' + src + ',"[-\\w]{25,}")&"&sz=w300",' +
      'TRIM(REGEXEXTRACT(' + src + ',"^[^|]+")))),"")))'
    );
    sh.getRange(2, prevCol, n, 1).setBackground('#F6F3EC');
  }

  // Подсветка статусов
  var statusCol = headers.indexOf('Статус') + 1;
  if (statusCol) {
    var all = sh.getRange(2, 1, n, headers.length);
    var S = '$' + columnLetter(statusCol) + '2';
    sh.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=' + S + '="Нет в наличии"')
        .setFontColor('#9A9488').setBackground('#EFEDE8').setRanges([all]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=' + S + '="Под заказ"')
        .setBackground('#FBF4E4').setRanges([all]).build()
    ]);
  }

  // Шапку случайно не удалить
  sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { if (p.getDescription() === 'Шапка') p.remove(); });
  head.protect().setDescription('Шапка').setWarningOnly(true);

  buildHelpSheet(ss);
  ss.setActiveSheet(sh);
  SpreadsheetApp.getUi().alert('Готово', 'Таблица оформлена: выпадающие списки, подсказки на заголовках, превью фото.\n\nДальше: TIMESELLER → «Ссылка для сайта».', SpreadsheetApp.getUi().ButtonSet.OK);
}

function buildHelpSheet(ss) {
  var h = ss.getSheetByName(HELP_SHEET) || ss.insertSheet(HELP_SHEET);
  h.clear();
  var lines = [
    ['Как управлять товарами на сайте TIMESELLER'],
    [''],
    ['Добавить товар — заполните новую строку на листе «Товары». Обязательно: Бренд, Модель, Цена, Статус, Категория, Механизм, Диаметр.'],
    ['id и Дата поступления проставятся сами.'],
    ['Убрать товар с сайта — поставьте Статус «Нет в наличии» (или Остаток 0). Строку можно и удалить, но статус удобнее: товар легко вернуть.'],
    ['Изменить цену — просто поменяйте число. Скидка — впишите старую цену в «Старая цена».'],
    ['Фото — загрузите в папку на Google Диске, нажмите «Поделиться → Копировать ссылку» и вставьте в колонку «Фото».'],
    ['   Несколько фото: ссылка | ссылка | ссылка. Первая — главная.'],
    ['   Если превью не появилось — меню TIMESELLER → «Открыть доступ к фото на Google Диске».'],
    ['Новый бренд — просто впишите его в колонку «Бренд»: на сайте он появится автоматически.'],
    ['Проверка — меню TIMESELLER → «Проверить товары»: ошибки подсветятся красным.'],
    [''],
    ['Изменения появляются на сайте примерно через 5 минут (так Google обновляет опубликованную таблицу).'],
    ['Не переименовывайте заголовки колонок и лист «Товары» — по ним сайт находит данные.']
  ];
  h.getRange(1, 1, lines.length, 1).setValues(lines).setWrap(true);
  h.setColumnWidth(1, 900);
  h.getRange(1, 1).setFontSize(16).setFontWeight('bold');
}

/* ───────────────────────── Автозаполнение ───────────────────────── */

function onEdit(e) {
  var sh = e.range.getSheet();
  if (sh.getName() !== SHEET_NAME || e.range.getRow() < 2) return;
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var col = function (name) { return headers.indexOf(name) + 1; };
  var idC = col('id'), brandC = col('Бренд'), modelC = col('Модель'), refC = col('Референс'), dateC = col('Дата поступления'), photoC = col('Фото');

  for (var r = e.range.getRow(); r < e.range.getRow() + e.range.getNumRows(); r++) {
    var brand = brandC ? String(sh.getRange(r, brandC).getValue()).trim() : '';
    var model = modelC ? String(sh.getRange(r, modelC).getValue()).trim() : '';
    if (!brand || !model) continue;

    if (idC && !String(sh.getRange(r, idC).getValue()).trim()) {
      var ref = refC ? String(sh.getRange(r, refC).getValue()).trim() : '';
      sh.getRange(r, idC).setValue(uniqueId(sh, idC, slug(brand + '-' + (ref || model))));
    }
    if (dateC && !sh.getRange(r, dateC).getValue()) sh.getRange(r, dateC).setValue(new Date());
    if (photoC) {
      var ph = sh.getRange(r, photoC);
      var v = String(ph.getValue());
      var cleaned = v.split(/[|\n]/).map(function (s) { return s.trim(); }).filter(String).join(' | ');
      if (cleaned !== v) ph.setValue(cleaned);
    }
  }
}

function slug(s) {
  return String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-z0-9а-я]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

function uniqueId(sh, idC, base) {
  var ids = sh.getRange(2, idC, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(function (r) { return String(r[0]); });
  var id = base, i = 2;
  while (ids.indexOf(id) >= 0) id = base + '-' + (i++);
  return id;
}

/* ───────────────────────── Проверка ───────────────────────── */

function checkProducts() {
  var ui = SpreadsheetApp.getUi();
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sh) return ui.alert('Нет листа «' + SHEET_NAME + '». Сначала TIMESELLER → «Оформить таблицу».');
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return ui.alert('Товаров пока нет.');
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var data = sh.getRange(2, 1, lastRow - 1, headers.length).getValues();
  var col = function (name) { return headers.indexOf(name); };

  // Снимаем прошлую подсветку ошибок
  var checked = ['id', 'Бренд', 'Модель', 'Цена', 'Старая цена', 'Статус', 'Категория', 'Механизм', 'Диаметр', 'Фото', 'Где в наличии'];
  checked.forEach(function (name) {
    var c = col(name);
    if (c >= 0) sh.getRange(2, c + 1, lastRow - 1, 1).setBackground(null).clearNote();
  });

  var problems = [], ids = {}, shown = 0, hidden = 0;
  function bad(r, name, msg) {
    var c = col(name);
    if (c < 0) return;
    sh.getRange(r + 2, c + 1).setBackground('#F6D5CF').setNote(msg);
    problems.push('Строка ' + (r + 2) + ', «' + name + '»: ' + msg);
  }

  data.forEach(function (row, r) {
    var get = function (name) { var c = col(name); return c < 0 ? '' : row[c]; };
    if (!String(get('Бренд')).trim() && !String(get('Модель')).trim() && !get('Цена')) return; // пустая строка

    if (!String(get('Бренд')).trim()) bad(r, 'Бренд', 'Не указан бренд');
    if (!String(get('Модель')).trim()) bad(r, 'Модель', 'Не указана модель');
    var price = Number(get('Цена'));
    if (!price || price <= 0) bad(r, 'Цена', 'Цена должна быть числом больше 0');
    var old = get('Старая цена');
    if (old !== '' && Number(old) <= price) bad(r, 'Старая цена', 'Старая цена должна быть больше текущей — иначе скидка не покажется');
    var status = String(get('Статус')).trim();
    if (!status) bad(r, 'Статус', 'Выберите статус');
    if (!String(get('Категория')).trim()) bad(r, 'Категория', 'Выберите категорию — иначе модель попадёт в «Повседневные»');
    if (!String(get('Механизм')).trim()) bad(r, 'Механизм', 'Выберите механизм — иначе будет «Кварц»');
    if (!get('Диаметр')) bad(r, 'Диаметр', 'Без диаметра модель не попадёт в фильтр по размеру');
    if (status === 'В наличии' && !String(get('Где в наличии')).trim()) bad(r, 'Где в наличии', 'Укажите салон — иначе на сайте будет «точку уточнит менеджер»');

    var id = String(get('id')).trim();
    if (id) {
      if (ids[id]) bad(r, 'id', 'Такой id уже есть в строке ' + ids[id] + ' — сделайте уникальным');
      ids[id] = r + 2;
    }

    String(get('Фото')).split('|').map(function (s) { return s.trim(); }).filter(String).forEach(function (u) {
      if (!/^https?:\/\//i.test(u)) bad(r, 'Фото', 'Ссылка должна начинаться с https://');
      else if (/drive\.google\.com\/drive\/folders/.test(u)) bad(r, 'Фото', 'Это ссылка на папку. Нужна ссылка на конкретный файл с фото');
      else if (/instagram\.com/.test(u)) bad(r, 'Фото', 'Фото из Instagram нельзя встроить на сайт. Загрузите файл на Google Диск');
    });

    var stock = get('Остаток');
    if (status === 'Нет в наличии' || (status === 'В наличии' && stock !== '' && Number(stock) <= 0)) hidden++;
    else shown++;
  });

  var msg = 'На сайте будет показано: ' + shown + ', скрыто: ' + hidden + '.\n\n';
  msg += problems.length
    ? 'Найдено замечаний: ' + problems.length + ' (подсвечены красным, подробности — в примечании ячейки):\n\n' + problems.slice(0, 15).join('\n') + (problems.length > 15 ? '\n…' : '')
    : 'Ошибок не найдено.';
  ui.alert('Проверка товаров', msg, ui.ButtonSet.OK);
}

/* ───────────────────────── Фото на Google Диске ───────────────────────── */

function shareDrivePhotos() {
  var ui = SpreadsheetApp.getUi();
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var c = headers.indexOf('Фото');
  if (c < 0 || sh.getLastRow() < 2) return ui.alert('Нет фото для обработки.');
  var values = sh.getRange(2, c + 1, sh.getLastRow() - 1, 1).getValues();
  var ok = 0, fail = [];
  values.forEach(function (row, i) {
    String(row[0]).split('|').forEach(function (u) {
      var m = String(u).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([-\w]{20,})/);
      if (!m) return;
      try {
        var f = DriveApp.getFileById(m[1]);
        if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK && f.getSharingAccess() !== DriveApp.Access.ANYONE) {
          f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
        ok++;
      } catch (err) {
        fail.push('Строка ' + (i + 2) + ': нет доступа к файлу (он не ваш или удалён)');
      }
    });
  });
  ui.alert('Фото', 'Доступ «по ссылке» открыт для фото: ' + ok + (fail.length ? '\n\nНе получилось:\n' + fail.join('\n') : ''), ui.ButtonSet.OK);
}

/* ───────────────────────── Ссылка для сайта ───────────────────────── */

function showSiteLink() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  var html = HtmlService.createHtmlOutput(
    '<div style="font:14px/1.5 Arial,sans-serif">' +
    '<p><b>Способ 1 (рекомендуется).</b> Файл → Поделиться → Опубликовать в интернете → ' +
    'выберите лист «' + SHEET_NAME + '» и формат «Значения, разделённые запятыми (.csv)» → Опубликовать. ' +
    'Скопируйте ссылку и передайте разработчику (вставляется в <code>GOOGLE_SHEET_CSV_URL</code> в файле <code>assets/js/config.js</code>).</p>' +
    '<p><b>Способ 2.</b> Настройки доступа «Все, у кого есть ссылка → Читатель» и эта ссылка:</p>' +
    '<textarea style="width:100%;height:70px" readonly onclick="this.select()">' + ss.getUrl().replace(/\/edit.*$/, '') + '/edit#gid=' + sh.getSheetId() + '</textarea>' +
    '<p style="color:#777">Ссылку нужно вставить на сайт только один раз. Дальше всё, что вы меняете в таблице, само появляется на сайте примерно через 5 минут.</p>' +
    '</div>'
  ).setWidth(520).setHeight(330);
  SpreadsheetApp.getUi().showModalDialog(html, 'Ссылка для сайта');
}

/* ───────────────────────── Утилиты ───────────────────────── */

function columnLetter(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
