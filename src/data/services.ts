export type PriceItem = {
  id: string;
  name: string;
  price: string;
  note?: string;
  hidden?: boolean;
};

export type PriceCategory = {
  id: string;
  name: string;
  intro?: string;
  hidden?: boolean;
  items: PriceItem[];
};

export const serviceCategories: PriceCategory[] = [
  {
    id: 'men',
    name: 'Мужской зал',
    items: [
      { id: 'mens-cut', name: 'Мужская стрижка', price: '600 ₽' },
      { id: 'mens-cut-complex', name: 'Мужская стрижка сложная', price: '800 ₽' },
      { id: 'cascade-cut', name: 'Мужская стрижка удлинённая «Каскад»', price: '900 ₽' },
      { id: 'hair-contour', name: 'Окантовка стрижки', price: '150 ₽' },
      { id: 'beard-machine', name: 'Стрижка бороды машинкой', price: '150 ₽' },
      { id: 'beard-shape', name: 'Оформление бороды', price: '350 ₽' },
      { id: 'beard-contour', name: 'Окантовка бороды', price: '150 ₽' },
      { id: 'beard-razor', name: 'Оформление бороды опасным лезвием', price: '400 ₽' },
      { id: 'beard-tone', name: 'Тонирование бороды', price: '1 000 ₽' },
      { id: 'hair-tone', name: 'Тонирование волос', price: '1 000 ₽' },
      { id: 'hair-beard-tone', name: 'Тонирование волос + борода', price: '1 800 ₽' },
      { id: 'wax', name: 'Восковая коррекция (1 зона)', price: '100 ₽' },
      { id: 'men-wash-dry', name: 'Комплекс (мытьё + сушка)', price: '200 ₽' },
    ],
  },
  {
    id: 'women',
    name: 'Женский зал',
    items: [
      { id: 'bangs', name: 'Стрижка чёлки', price: '250 ₽' },
      { id: 'womens-cut', name: 'Женская стрижка', price: '800 ₽' },
      { id: 'womens-cut-complex', name: 'Сложная стрижка (каскад, каре, сессон, пикси, маллет)', price: '1 000 ₽' },
      { id: 'styling', name: 'Укладка (мытьё + сушка + фиксация)', price: 'от 500 до 1 000 ₽', note: 'Стоимость зависит от длины и густоты волос' },
      { id: 'curls-straightening', name: 'Укладка локонов / выпрямление', price: '600–1 000 ₽', note: 'Доплата за густоту и длину — 500 ₽' },
      { id: 'polishing', name: 'Полировка волос', price: '600–1 000 ₽' },
      { id: 'women-wash-dry', name: 'Комплекс (мытьё + сушка)', price: '300 ₽' },
    ],
  },
  {
    id: 'solarium',
    name: 'Солярий',
    intro: 'Новый мощный солярий-коллагенарий, новые лампы',
    items: [
      { id: 'solarium-minute', name: 'Стоимость минуты', price: '40 ₽' },
      { id: 'stickini-cap', name: 'Стикини и шапочка', price: 'Бесплатно', note: 'Включены в стоимость минуты' },
      { id: 'tanning-cream', name: 'Крем для загара', price: 'от 170 ₽' },
    ],
  },
  {
    id: 'single-color',
    name: 'Окрашивание и тонирование в один тон',
    intro: 'Окрашивание и тонирование в один тон. Работа мастера.',
    items: [
      { id: 'single-short', name: 'Короткие волосы — работа мастера', price: '1 800 ₽' },
      { id: 'single-medium', name: 'Средние волосы — работа мастера', price: '2 100 ₽' },
      { id: 'single-long', name: 'Длинные волосы — работа мастера', price: '2 300 ₽' },
      { id: 'contouring', name: 'Контуринг — работа мастера', price: '1 000 ₽' },
      { id: 'single-dye', name: 'Краситель', price: '14 ₽ за 1 мл', note: 'Краситель рассчитывается отдельно — 14 ₽ за 1 мл' },
    ],
  },
  {
    id: 'complex-color',
    name: 'Сложное окрашивание волос',
    intro: 'Airtouch, балаяж, мелирование. Работа мастера.',
    items: [
      { id: 'complex-short', name: 'Короткие волосы — работа мастера', price: '2 300 ₽' },
      { id: 'complex-medium', name: 'Средние волосы — работа мастера', price: '3 100 ₽' },
      { id: 'complex-long', name: 'Длинные волосы — работа мастера', price: 'от 3 800 ₽' },
      { id: 'complex-dye', name: 'Краситель', price: 'от 14 ₽ за 1 мл', note: 'Краситель рассчитывается отдельно. Итоговая стоимость зависит от выбранной услуги и расхода материала' },
    ],
  },
  {
    id: 'total-blond',
    name: 'TOTAL BLOND',
    intro: 'Работа мастера.',
    items: [
      { id: 'blond-short', name: 'Короткие волосы — работа мастера', price: '2 300 ₽' },
      { id: 'blond-medium', name: 'Средние волосы — работа мастера', price: '2 800 ₽' },
      { id: 'blond-long', name: 'Длинные волосы — работа мастера', price: '3 500 ₽' },
    ],
  },
];

export const generalPriceNote = 'Указаны цены на услуги. Уточнить детали и доступность можно при записи';
