import { assetUrl } from '../lib/asset';

export type GalleryCategory = string;

export type GalleryCategoryConfig = {
  id: GalleryCategory;
  tag: string;
  caption: [string, string];
  photoId?: string;
};

export const DEFAULT_GALLERY_CATEGORIES: GalleryCategoryConfig[] = [
  { id: 'interior', photoId: 'prime-interior-user-01', tag: 'Интерьер', caption: ['Пространство', 'для своего стиля'] },
  { id: 'men', photoId: 'prime-men-01', tag: 'Мужской зал', caption: ['Точность', 'в деталях'] },
  { id: 'beard', photoId: 'prime-styling-beard-01', tag: 'Укладка и борода', caption: ['Укладка', 'и борода'] },
  { id: 'women', photoId: 'prime-women-04', tag: 'Женский зал', caption: ['Новая', 'форма'] },
  { id: 'color', photoId: 'prime-color-01', tag: 'Окрашивание', caption: ['Цвет', 'с характером'] },
];

export type GalleryItem = {
  id: string;
  category: GalleryCategory;
  categoryLabel: string;
  caption: string;
  alt: string;
  src: string;
  sourceUrl?: string;
  sourceLabel: string;
  illustrative: boolean;
  userProvided?: boolean;
  width?: number;
  height?: number;
  comparisonLabel?: 'До' | 'После';
  mediaType?: 'image' | 'video';
  poster?: string;
  mimeType?: string;
};

const menPhotos = [
  {
    id: 'prime-men-01',
    caption: 'Текстурная стрижка',
    alt: 'Мужская стрижка с текстурным верхом и короткими висками, вид сбоку',
    src: '/media/men/prime-men-01.webp',
    width: 634,
    height: 811,
  },
  {
    id: 'prime-men-02',
    caption: 'Короткий переход',
    alt: 'Мужская стрижка с коротким переходом у виска и объёмным верхом',
    src: '/media/men/prime-men-02.webp',
    width: 633,
    height: 812,
  },
  {
    id: 'prime-men-03',
    caption: 'Аккуратная форма',
    alt: 'Мужская стрижка с волосами, уложенными назад, вид с затылка и сбоку',
    src: '/media/men/prime-men-03.webp',
    width: 640,
    height: 807,
  },
  {
    id: 'prime-men-04',
    caption: 'Короткая стрижка с переходом',
    alt: 'Короткая мужская стрижка с плавным переходом по бокам, вид сбоку',
    src: '/media/men/prime-men-04.webp',
    width: 636,
    height: 815,
  },
  {
    id: 'prime-men-05',
    caption: 'Мужская стрижка — до и после',
    alt: 'Коллаж мужской стрижки: слева исходная причёска с подписью «До», справа результат с подписью «После»',
    src: '/media/men/prime-men-05.webp',
    width: 1204,
    height: 803,
  },
].map((photo): GalleryItem => ({
  ...photo,
  category: 'men',
  categoryLabel: 'Мужские стрижки',
  sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
  illustrative: false,
  userProvided: true,
}));

const womenPhotos = [
  {
    id: 'prime-women-01',
    caption: 'Каре с прямой чёлкой',
    alt: 'Женская стрижка каре с прямой чёлкой, вид сбоку',
    src: '/media/women/prime-women-01.webp',
    width: 1730,
    height: 2048,
  },
  {
    id: 'prime-women-02',
    caption: 'Стрижка с удлинённой чёлкой',
    alt: 'Женская стрижка на волосы средней длины с удлинённой чёлкой',
    src: '/media/women/prime-women-02.webp',
    width: 1152,
    height: 2048,
  },
  {
    id: 'prime-women-03',
    caption: 'Каре с удлинением',
    alt: 'Женское каре с более длинными прядями у лица, вид сбоку',
    src: '/media/women/prime-women-03.webp',
    width: 1542,
    height: 2048,
  },
  {
    id: 'prime-women-04',
    caption: 'Мягкий контур каре',
    alt: 'Женская стрижка каре с округлым контуром, вид сбоку в салоне',
    src: '/media/women/prime-women-04.webp',
    width: 634,
    height: 819,
  },
  {
    id: 'prime-women-05',
    caption: 'Стрижка на длинные волосы',
    alt: 'Женская стрижка на длинные тёмные волосы с прядями у лица',
    src: '/media/women/prime-women-05.webp',
    width: 602,
    height: 819,
  },
  {
    id: 'prime-women-06',
    caption: 'Ровное каре',
    alt: 'Женская стрижка ровное каре на тёмных волосах, вид сбоку',
    src: '/media/women/prime-women-06.webp',
    width: 636,
    height: 821,
  },
].map((photo): GalleryItem => ({
  ...photo,
  category: 'women',
  categoryLabel: 'Женские стрижки',
  sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
  illustrative: false,
  userProvided: true,
}));

const stylingBeardPhotos = [
  {
    id: 'prime-styling-beard-01',
    caption: 'Чёткий контур бороды',
    alt: 'Короткая мужская стрижка и аккуратно оформленная борода, вид сбоку',
    src: '/media/styling-beard/prime-styling-beard-01.webp',
    width: 640,
    height: 844,
  },
  {
    id: 'prime-styling-beard-02',
    caption: 'Объёмная укладка',
    alt: 'Объёмная укладка волнистых волос, вид с затылка и сбоку',
    src: '/media/styling-beard/prime-styling-beard-02.webp',
    width: 637,
    height: 820,
  },
  {
    id: 'prime-styling-beard-03',
    caption: 'Стрижка и оформление бороды',
    alt: 'Мужская стрижка с плавным переходом и оформленная борода, вид сбоку',
    src: '/media/styling-beard/prime-styling-beard-03.webp',
    width: 635,
    height: 809,
  },
  {
    id: 'prime-styling-beard-04',
    caption: 'Мягкие волны',
    alt: 'Укладка волос средней длины с мягкими волнами, вид сбоку',
    src: '/media/styling-beard/prime-styling-beard-04.webp',
    width: 480,
    height: 822,
  },
  {
    id: 'prime-styling-beard-05',
    caption: 'Укладка назад',
    alt: 'Мужские волосы, аккуратно уложенные назад, вид с затылка и сбоку',
    src: '/media/styling-beard/prime-styling-beard-05.webp',
    width: 635,
    height: 810,
  },
].map((photo): GalleryItem => ({
  ...photo,
  category: 'beard',
  categoryLabel: 'Укладка и борода',
  sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
  illustrative: false,
  userProvided: true,
}));

const colorPhotos = [
  {
    id: 'prime-color-01',
    caption: 'Синий оттенок',
    alt: 'Окрашивание длинных волос в насыщенный синий оттенок с прямой чёлкой',
    src: '/media/color/prime-color-01.webp',
    width: 637,
    height: 810,
  },
  {
    id: 'prime-color-02',
    caption: 'Бордовый оттенок',
    alt: 'Каре с окрашиванием в бордовый оттенок, вид сбоку',
    src: '/media/color/prime-color-02.webp',
    width: 900,
    height: 1198,
  },
  {
    id: 'prime-color-03',
    caption: 'До окрашивания',
    alt: 'До окрашивания: длинные волосы с более светлыми прядями, вид сбоку',
    src: '/media/color/prime-color-03.webp',
    width: 671,
    height: 1198,
    comparisonLabel: 'До',
  },
  {
    id: 'prime-color-04',
    caption: 'После окрашивания',
    alt: 'После окрашивания: длинные волосы в ровном тёмном оттенке, вид сбоку',
    src: '/media/color/prime-color-04.webp',
    width: 673,
    height: 1199,
    comparisonLabel: 'После',
  },
].map((photo): GalleryItem => ({
  ...photo,
  category: 'color',
  categoryLabel: 'Окрашивание',
  sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
  illustrative: false,
  userProvided: true,
  comparisonLabel: photo.comparisonLabel as GalleryItem['comparisonLabel'],
}));

const rawGalleryItems: GalleryItem[] = [
  ...menPhotos,
  ...stylingBeardPhotos,
  ...womenPhotos,
  ...colorPhotos,
  {
    id: 'prime-interior-user-01',
    category: 'interior',
    categoryLabel: 'Интерьер',
    caption: 'Пространство ПРАЙМ',
    alt: 'Интерьер ПРАЙМ: светлый зал, зеркала, кресла и мраморный пол',
    src: '/media/interior-user/prime-interior-user-01.webp',
    width: 892,
    height: 1198,
    sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
    illustrative: false,
    userProvided: true,
  },
  {
    id: 'prime-interior-user-02',
    category: 'interior',
    categoryLabel: 'Интерьер',
    caption: 'Кресла и зеркала',
    alt: 'Рабочие места ПРАЙМ с чёрными креслами, большими зеркалами и линейной подсветкой',
    src: '/media/interior-user/prime-interior-user-02.webp',
    width: 1599,
    height: 1197,
    sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
    illustrative: false,
    userProvided: true,
  },
  {
    id: 'prime-interior-user-03',
    category: 'interior',
    categoryLabel: 'Интерьер',
    caption: 'Праздничный ПРАЙМ',
    alt: 'Интерьер ПРАЙМ с синими и серебристыми воздушными шарами над рабочими местами',
    src: '/media/interior-user/prime-interior-user-03.webp',
    width: 640,
    height: 819,
    sourceLabel: 'Фото предоставлено для сайта ПРАЙМ',
    illustrative: false,
    userProvided: true,
  },
  {
    id: 'prime-interior-video-01',
    category: 'interior',
    categoryLabel: 'Интерьер',
    caption: 'Видео интерьера — 01',
    alt: 'Видео интерьера ПРАЙМ, первый ролик',
    src: '/media/interior-user/prime-interior-video-01.mp4',
    poster: '/media/interior-user/prime-interior-video-01-poster.webp',
    mediaType: 'video',
    mimeType: 'video/mp4',
    width: 720,
    height: 1280,
    sourceLabel: 'Видео предоставлено для сайта ПРАЙМ',
    illustrative: false,
    userProvided: true,
  },
  {
    id: 'prime-interior-video-02',
    category: 'interior',
    categoryLabel: 'Интерьер',
    caption: 'Видео интерьера — 02',
    alt: 'Видео интерьера ПРАЙМ, второй ролик',
    src: '/media/interior-user/prime-interior-video-02.mp4',
    poster: '/media/interior-user/prime-interior-video-02-poster.webp',
    mediaType: 'video',
    mimeType: 'video/mp4',
    width: 720,
    height: 1280,
    sourceLabel: 'Видео предоставлено для сайта ПРАЙМ',
    illustrative: false,
    userProvided: true,
  },
  {
    id: 'prime-interior-video-03',
    category: 'interior',
    categoryLabel: 'Интерьер',
    caption: 'Видео интерьера — 03',
    alt: 'Видео интерьера ПРАЙМ, третий ролик',
    src: '/media/interior-user/prime-interior-video-03.mp4',
    poster: '/media/interior-user/prime-interior-video-03-poster.webp',
    mediaType: 'video',
    mimeType: 'video/mp4',
    width: 720,
    height: 1280,
    sourceLabel: 'Видео предоставлено для сайта ПРАЙМ',
    illustrative: false,
    userProvided: true,
  },
];

export const galleryItems: GalleryItem[] = rawGalleryItems.map((item) => ({
  ...item,
  src: assetUrl(item.src),
  ...(item.poster ? { poster: assetUrl(item.poster) } : {}),
}));
