export const WHATSAPP_URL = 'https://wa.me/79069560999';
export const WHATSAPP_CONFIRMED = true;
export const TELEGRAM_URL = 'https://t.me/primebarbershopik';
export const MAX_URL = 'https://max.ru/u/f9LHodD0cOKnY6MFmd7EgrsN5yg-aUgpIyPj_pBDs6aJeswp9Gy1t1Lid0Q';

// Право на коммерческое использование подтверждено заказчиком 22.10.2026.
// Центр и филиал взяты из официальной карточки ПРАЙМ в 2ГИС.
export const TWO_GIS_MAP = {
  commercialUseConfirmed: true,
  firmId: '70000001109931210',
  city: 'tomsk',
  center: { lat: 56.453276, lon: 84.976504 },
  zoom: 16,
  profileUrl: 'https://2gis.ru/tomsk/firm/70000001109931210',
  routeUrl: 'https://2gis.ru/tomsk/directions/points/%7C84.976504%2C56.453276%3B70000001109931210',
} as const;

export type BusinessMap = {
  commercialUseConfirmed: boolean;
  firmId: string;
  city: string;
  center: { lat: number; lon: number };
  zoom: number;
  profileUrl: string;
  routeUrl: string;
};

// Ссылка клиента https://go.2gis.com/AmsCC, проверена 25.10.2026.
// Метка взята из ссылки маршрута официальной карточки филиала в 2ГИС.
export const TWO_GIS_KIROVA_MAP = {
  commercialUseConfirmed: TWO_GIS_MAP.commercialUseConfirmed,
  firmId: '70000001116000362',
  city: 'tomsk',
  center: { lat: 56.464469, lon: 84.984764 },
  zoom: 16,
  profileUrl: 'https://2gis.ru/tomsk/firm/70000001116000362',
  routeUrl: 'https://2gis.ru/tomsk/directions/points/%7C84.984764%2C56.464469%3B70000001116000362',
} as const;

export const business = {
  name: 'ПРАЙМ',
  shortDescription: 'Профессиональные стрижки, окрашивание и уход за волосами для мужчин и женщин в Томске.',
  address: 'г. Томск, Красноармейская улица, 135, Кировский район, 634045',
  addressShort: 'Красноармейская, 135',
  mapQuery: 'Томск, Красноармейская улица, 135',
  phoneDisplay: '+7-906-956-09-99',
  phoneHref: 'tel:+79069560999',
  hours: 'Ежедневно с 10:00 до 21:00',
  landmark: 'Остановка «Пл. Южная» — 1 минута пешком, 100 метров.',
  parking: '14 парковок.',
  yandexProfileUrl: 'https://yandex.ru/maps/org/praym/114803116529/',
  yandexGalleryUrl: 'https://yandex.ru/maps/org/praym/114803116529/gallery/',
  twoGis: TWO_GIS_MAP,
  whatsappUrl: WHATSAPP_URL,
  whatsappConfirmed: WHATSAPP_CONFIRMED,
  telegramUrl: TELEGRAM_URL,
  maxUrl: MAX_URL,
} as const;

export type BusinessBranch = {
  id: string;
  address: string;
  addressShort: string;
  phoneDisplay: string;
  phoneHref: string;
  hours: string;
  landmark: string;
  parking: string;
  bookingUrl: string;
  bookingProvider: string;
  email?: string;
  profileUrl?: string;
  routeUrl?: string;
  routeLabel?: string;
  map: BusinessMap;
};

export const branches: readonly [BusinessBranch, BusinessBranch] = [
  {
    id: 'krasnoarmeyskaya-135',
    address: business.address,
    addressShort: business.addressShort,
    phoneDisplay: business.phoneDisplay,
    phoneHref: business.phoneHref,
    hours: business.hours,
    landmark: business.landmark,
    parking: business.parking,
    bookingUrl: 'https://n1870572.yclients.ru/company/1654905/personal/menu?o=',
    bookingProvider: 'YCLIENTS',
    profileUrl: TWO_GIS_MAP.profileUrl,
    routeUrl: TWO_GIS_MAP.routeUrl,
    routeLabel: 'Построить маршрут',
    map: TWO_GIS_MAP,
  },
  {
    id: 'kirova-58',
    address: 'г. Томск, проспект Кирова, 58, Советский район, 634012',
    addressShort: 'Проспект Кирова, 58',
    phoneDisplay: '+7-906-955-66-67',
    phoneHref: 'tel:+79069556667',
    hours: business.hours,
    landmark: 'Остановка «Косарева» — 1 минута пешком, 100 метров.',
    parking: '14 парковок.',
    bookingUrl: 'https://dikidi.net/2105680?p=0.pi',
    bookingProvider: 'DIKIDI',
    email: 'priym.salon@gmail.com',
    profileUrl: TWO_GIS_KIROVA_MAP.profileUrl,
    routeUrl: TWO_GIS_KIROVA_MAP.routeUrl,
    routeLabel: 'Построить маршрут',
    map: TWO_GIS_KIROVA_MAP,
  },
] as const;

export const displayBranches = [branches[1], branches[0]] as const;

// Сведения из присланной клиентом карточки Красноармейской, 135.
// Цены дополнительных услуг не указаны; ко второму филиалу данные не относятся.
export const primaryBranchDetails = [
  {
    label: 'Дополнительные услуги',
    values: ['Детская стрижка', 'Женская химзавивка', 'Плетение кос', 'SPA для головы'],
    note: 'Стоимость и доступность уточняйте при записи.',
  },
  {
    label: 'Солярий',
    values: ['Вертикальный солярий'],
    note: undefined,
  },
  {
    label: 'Для клиентов',
    values: ['Wi-Fi для клиентов', 'Можно с собакой'],
    note: undefined,
  },
  {
    label: 'Способы оплаты',
    values: ['Оплата картой', 'Наличный расчёт', 'Перевод с карты', 'Оплата по QR-коду'],
    note: undefined,
  },
] as const;
