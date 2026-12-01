/* TIMESELLER — единая конфигурация магазина.
   Меняйте контакты, адреса и источник данных только здесь. */
window.TS_CONFIG = {
  BRAND: {
    name: 'TIMESELLER',
    tagline: 'Watch store · Бишкек',
    positioning: 'Только оригинал',
    description: 'Мужские и женские наручные часы в Бишкеке',
    instagramFollowers: '108 тыс.'
  },

  INSTAGRAM: {
    username: 'timeseller_2',
    directUrl: 'https://ig.me/m/timeseller_2',
    profileUrl: 'https://www.instagram.com/timeseller_2/'
  },

  WHATSAPP: {
    phone: '996703245996',
    display: '+996 703 245 996'
  },

  // Точки продаж / примерки. id используются в данных (колонка locations) и в корзине.
  LOCATIONS: [
    {
      id: 'gum',
      name: 'ГУМ',
      short: 'ГУМ, 1 этаж',
      address: 'ГУМ, 1 этаж, оа 26',
      mapUrl: 'https://2gis.kg/bishkek/search/%D0%93%D0%A3%D0%9C%20%D0%A7%D1%8B%D0%BD%D0%B0%D1%80',
      hours: null // например: 'Ежедневно 10:00–20:00'
    },
    {
      id: 'park',
      name: 'Бишкек Парк',
      short: 'Бишкек Парк, 1 этаж',
      address: 'ТРЦ «Бишкек Парк», 1 этаж',
      mapUrl: 'https://2gis.kg/bishkek/search/Bishkek%20Park',
      hours: null
    }
  ],

  // Google Таблица с товарами. Подходит любая из ссылок:
  //  • Файл → Поделиться → Опубликовать в интернете → лист «Товары» → CSV  (рекомендуется)
  //  • обычная ссылка на таблицу с доступом «Все, у кого есть ссылка → Читатель»
  // Пусто → используется резервная база из fallback-data.js. Инструкция: docs/owner-guide.md
  GOOGLE_SHEET_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSqW6p2q7iccReuW-yBRkfplf0grhRm2DN03U86jY8DFqE3L6rA8vDJ1gugDDEw7iMSQVK8b1WDKbUx/pub?gid=0&single=true&output=csv',
  SHEET_TIMEOUT_MS: 8000,
  CACHE_TTL_MIN: 5,

  // Бренды НЕ перечисляются вручную: список строится только из реальных записей базы / таблицы
  // (см. buildBrands в core.js). Порядок — по количеству моделей в выдаче, затем по алфавиту.

  CURRENCY: 'сом',
  MAX_QTY: 9,
  // Панель «Твики» (настройки оформления) покупателям не показывается.
  // Для дизайнера: откройте любую страницу с ?tweaks=1 (выключить — ?tweaks=0) или поставьте true.
  SHOW_TWEAKS: false
};
