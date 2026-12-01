/* Резервная база: используется, когда Google Таблица не подключена или недоступна.
   Только подтверждённые бренды магазина: Casio / G-Shock, Orient, Beverly Hills Polo Club, Seiko, Tissot, Longines.
   Формат совпадает с колонками таблицы (см. CLAUDE.md) и проходит ту же нормализацию.
   Бренды на сайте строятся ТОЛЬКО из этих записей (или из CSV) — вручную нигде не перечисляются. */
window.TS_FALLBACK = [
  /* ───── Casio / G-Shock ───── */
  {
    id: 'gshock-ga2100', brand: 'G-Shock', model: 'GA-2100 «CasiOak»', ref: 'GA-2100-1A1ER',
    price: 9900, old_price: '', status: 'in_stock', stock: 6, locations: 'gum,park',
    category: 'casual', gender: 'unisex', movement: 'quartz', diameter: 45.4,
    water_resistance: '200 м', glass: 'Минеральное', strap: 'Ремешок из смолы',
    description: 'Самый тонкий аналогово-цифровой G-Shock с восьмигранным безелем и карбоновым модулем Carbon Core Guard. Ударопрочность, подсветка, мировое время.',
    featured: 'yes', added: '2026-11-18', dial_color: '#0e0f10', case_color: 'black', case_shape: 'octagon'
  },
  {
    id: 'gshock-gwm5610', brand: 'G-Shock', model: 'GW-M5610U', ref: 'GW-M5610U-1ER',
    price: 13500, old_price: '', status: 'in_stock', stock: 3, locations: 'gum',
    category: 'sport', gender: 'men', movement: 'solar', diameter: 43.2,
    water_resistance: '200 м', glass: 'Минеральное', strap: 'Ремешок из смолы',
    description: 'Легендарный квадратный G-Shock на солнечной батарее Tough Solar с радиосинхронизацией времени. Не требует замены батарейки.',
    featured: '', added: '2026-10-22', dial_color: '#0d0e0f', case_color: 'black', case_shape: 'square', digital: 'yes'
  },
  {
    id: 'gshock-gm2100', brand: 'G-Shock', model: 'GM-2100 Metal', ref: 'GM-2100-1AER',
    price: 18900, old_price: 21500, status: 'in_stock', stock: 2, locations: 'park',
    category: 'sport', gender: 'men', movement: 'quartz', diameter: 44.4,
    water_resistance: '200 м', glass: 'Минеральное', strap: 'Ремешок из смолы',
    description: 'Восьмигранный безель из нержавеющей стали поверх ударопрочного корпуса. Тот же «CasiOak», но собраннее и статуснее.',
    featured: '', added: '2026-11-02', dial_color: '#121314', case_color: 'steel', case_shape: 'octagon'
  },
  {
    id: 'casio-edifice-efv540', brand: 'Casio', model: 'Edifice Chronograph', ref: 'EFV-540D-1AVUEF',
    price: 8900, old_price: '', status: 'in_stock', stock: 4, locations: 'gum,park',
    category: 'chrono', gender: 'men', movement: 'quartz', diameter: 47,
    water_resistance: '100 м', glass: 'Минеральное', strap: 'Стальной браслет',
    description: 'Хронограф Edifice с тахиметром, датой и стальным браслетом. Крупный, уверенный и доступный — отличный первый «серьёзный» Casio.',
    featured: '', added: '2026-11-10', dial_color: '#111214', case_color: 'steel', case_shape: 'round'
  },

  /* ───── Orient ───── */
  {
    id: 'orient-bambino', brand: 'Orient', model: 'Bambino', ref: 'RA-AC0M03Y10B',
    price: 21900, old_price: '', status: 'in_stock', stock: 2, locations: 'park',
    category: 'classic', gender: 'men', movement: 'automatic', diameter: 38.4,
    water_resistance: '30 м', glass: 'Минеральное (выпуклое)', strap: 'Кожаный ремешок',
    description: 'Классика в стиле 1950-х: выпуклое стекло, кремовый циферблат и тонкие стрелки. Японская механика с автоподзаводом по честной цене.',
    featured: 'yes', added: '2026-11-22', dial_color: '#efe4cf', case_color: 'steel', case_shape: 'round'
  },
  {
    id: 'orient-kamasu', brand: 'Orient', model: 'Kamasu', ref: 'RA-AA0003R19B',
    price: 32500, old_price: 35900, status: 'in_stock', stock: 1, locations: 'gum',
    category: 'sport', gender: 'men', movement: 'automatic', diameter: 41.8,
    water_resistance: '200 м', glass: 'Сапфировое', strap: 'Стальной браслет',
    description: 'Дайвер с сапфировым стеклом и глубоким красным «солнечным» циферблатом. Калибр F6922 с ручным подзаводом и остановкой секундной стрелки.',
    featured: '', added: '2026-11-05', dial_color: '#7c1d1f', case_color: 'steel', case_shape: 'round'
  },

  /* ───── Beverly Hills Polo Club ─────
     Замените модель и референс на реальную позицию из наличия. */
  {
    id: 'bhpc-lady-gold', brand: 'Beverly Hills Polo Club', model: 'Женские, браслет «миланез»', ref: '',
    price: 4900, old_price: '', status: 'in_stock', stock: 3, locations: 'gum,park',
    category: 'women', gender: 'women', movement: 'quartz', diameter: 28,
    water_resistance: '30 м', glass: 'Минеральное', strap: 'Сетчатый браслет «миланез»',
    description: 'Лёгкие женские часы в золотистом корпусе с сетчатым браслетом. Удобный вариант на каждый день и в подарок.',
    featured: '', added: '2026-11-14', dial_color: '#f3ead8', case_color: 'gold', case_shape: 'round'
  },

  /* ───── Seiko ───── */
  {
    id: 'seiko-srpb43', brand: 'Seiko', model: 'Presage Cocktail Time «Blue Acapulco»', ref: 'SRPB43J1',
    price: 38900, old_price: '', status: 'in_stock', stock: 3, locations: 'gum,park',
    category: 'classic', gender: 'men', movement: 'automatic', diameter: 40.5,
    water_resistance: '50 м', glass: 'Hardlex (выпуклое)', strap: 'Стальной браслет',
    description: 'Циферблат с глубоким синим «солнечным» узором, вдохновлённый коктейлем. Японский калибр 4R35 с автоподзаводом и запасом хода около 41 часа, задняя крышка с окном.',
    featured: 'yes', added: '2026-11-20', dial_color: '#1f3f78', case_color: 'steel', case_shape: 'round'
  },
  {
    id: 'seiko-srpd55', brand: 'Seiko', model: '5 Sports', ref: 'SRPD55K1',
    price: 27500, old_price: '', status: 'in_stock', stock: 2, locations: 'park',
    category: 'sport', gender: 'men', movement: 'automatic', diameter: 42.5,
    water_resistance: '100 м', glass: 'Hardlex', strap: 'Стальной браслет',
    description: 'Спортивный дайвер-силуэт с вращающимся безелем и калибром 4R36: автоподзавод, ручной подзавод и остановка секундной стрелки. Надёжная повседневная механика.',
    featured: '', added: '2026-10-28', dial_color: '#141516', case_color: 'steel', case_shape: 'round'
  },

  /* ───── Tissot ───── */
  {
    id: 'tissot-prx-40-quartz', brand: 'Tissot', model: 'PRX 40 205', ref: 'T137.410.11.031.00',
    price: 46500, old_price: '', status: 'in_stock', stock: 2, locations: 'gum',
    category: 'casual', gender: 'unisex', movement: 'quartz', diameter: 40,
    water_resistance: '100 м', glass: 'Сапфировое', strap: 'Интегрированный стальной браслет',
    description: 'Возрождение модели 1978 года: интегрированный браслет, плоский корпус, лаконичный белый циферблат. Быстрая смена браслета без инструментов.',
    featured: '', added: '2026-11-12', dial_color: '#f1efe9', case_color: 'steel', case_shape: 'cushion'
  },
  {
    id: 'tissot-prx-powermatic', brand: 'Tissot', model: 'PRX Powermatic 80', ref: 'T137.407.11.041.00',
    price: 79900, old_price: '', status: 'in_stock', stock: 1, locations: 'gum,park',
    category: 'classic', gender: 'men', movement: 'automatic', diameter: 40,
    water_resistance: '100 м', glass: 'Сапфировое', strap: 'Интегрированный стальной браслет',
    description: 'Механический PRX с калибром Powermatic 80 — запас хода до 80 часов. Синий циферблат с гильоше «вафля», прозрачная задняя крышка.',
    featured: 'yes', added: '2026-11-25', dial_color: '#203a66', case_color: 'steel', case_shape: 'cushion'
  },
  {
    id: 'tissot-lovely-square', brand: 'Tissot', model: 'Lovely Square', ref: 'T058.109.11.036.00',
    price: 32900, old_price: '', status: 'in_stock', stock: 2, locations: 'gum,park',
    category: 'women', gender: 'women', movement: 'quartz', diameter: 20,
    water_resistance: '30 м', glass: 'Сапфировое', strap: 'Стальной браслет',
    description: 'Миниатюрный квадратный корпус и тонкий браслет-«цепочка». Перламутровый циферблат — лёгкие часы на каждый день и к вечеру.',
    featured: '', added: '2026-11-15', dial_color: '#f3efe8', case_color: 'steel', case_shape: 'square'
  },

  /* ───── Longines ───── */
  {
    id: 'longines-hydroconquest', brand: 'Longines', model: 'HydroConquest', ref: 'L3.781.4.56.6',
    price: 215000, old_price: '', status: 'on_order', stock: '', locations: '',
    category: 'sport', gender: 'men', movement: 'automatic', diameter: 41,
    water_resistance: '300 м', glass: 'Сапфировое', strap: 'Стальной браслет',
    description: 'Швейцарский дайвер с керамической вставкой безеля и калибром L888 — запас хода до 72 часов. Привезём под заказ, сроки уточнит менеджер.',
    featured: '', added: '2026-09-02', dial_color: '#163763', case_color: 'steel', case_shape: 'round'
  },
  {
    id: 'longines-master', brand: 'Longines', model: 'Master Collection', ref: 'L2.793.4.78.3',
    price: 238000, old_price: '', status: 'in_stock', stock: 1, locations: 'gum',
    category: 'classic', gender: 'men', movement: 'automatic', diameter: 40,
    water_resistance: '30 м', glass: 'Сапфировое', strap: 'Стальной браслет',
    description: 'Флагманская классика Longines: серебристый циферблат «ячменное зерно», синие стрелки, дата. Механика с автоподзаводом и прозрачной крышкой.',
    featured: '', added: '2026-11-08', dial_color: '#e4e1da', case_color: 'steel', case_shape: 'round'
  }
];
