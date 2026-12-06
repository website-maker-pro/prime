import { serviceCategories, generalPriceNote, type PriceCategory } from '../data/services';
import {
  DEFAULT_GALLERY_CATEGORIES,
  galleryItems,
  type GalleryCategoryConfig,
  type GalleryItem,
} from '../data/gallery';
import { business, displayBranches } from '../config/business';
import { assetUrl } from './asset';
import { getSupabaseClient, isSupabaseConfigured, MEDIA_BUCKET } from './supabase';

export type ServicesContent = {
  categories: PriceCategory[];
  generalNote: string;
};

export type GalleryContent = {
  categories: GalleryCategoryConfig[];
  items: GalleryItem[];
};

export type EditableBranch = {
  id: string;
  title: string;
  addressShort: string;
  address: string;
  phoneDisplay: string;
  phoneHref: string;
  hours: string;
  landmark: string;
  parking: string;
  bookingProvider: string;
  bookingUrl: string;
  whatsappUrl: string;
  telegramUrl: string;
  maxUrl: string;
};

export type BusinessContent = {
  branches: EditableBranch[];
};

export type PromoContent = {
  enabled: boolean;
  badge: string;
  text: string;
  linkLabel: string;
  linkHref: string;
};

export type HeroContent = {
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  line: string;
  imageUrl: string;
};

export type ReviewItem = {
  id: string;
  author: string;
  branch: string;
  rating: number;
  date: string;
  text: string;
};

export type ReviewsContent = {
  enabled: boolean;
  title: string;
  items: ReviewItem[];
};

export type SiteContent = {
  services: ServicesContent;
  gallery: GalleryContent;
  business: BusinessContent;
  promo: PromoContent;
  hero: HeroContent;
  reviews: ReviewsContent;
};

export type SiteContentKey = keyof SiteContent;

export function formatPhoneHref(phoneDisplay: string): string {
  const digits = phoneDisplay.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('8')) {
    return `tel:+7${digits.slice(1)}`;
  }
  return `tel:+${digits}`;
}

export function sanitizeHref(href: string): string {
  const trimmed = (href ?? '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://')
    || trimmed.startsWith('http://')
    || trimmed.startsWith('tel:')
    || trimmed.startsWith('mailto:')
    || trimmed.startsWith('#')
    || trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  services: {
    categories: serviceCategories.map((category) => ({
      ...category,
      items: category.items.map((item) => ({ ...item })),
    })),
    generalNote: generalPriceNote,
  },
  gallery: {
    categories: DEFAULT_GALLERY_CATEGORIES.map((category) => ({
      ...category,
      caption: [...category.caption] as [string, string],
    })),
    items: galleryItems.map((item) => ({ ...item })),
  },
  business: {
    branches: displayBranches.map((branch) => {
      const isPrimary = branch.id === 'krasnoarmeyskaya-135';
      return {
        id: branch.id,
        title: branch.id === 'kirova-58' ? 'Филиал на Кирова' : 'Филиал на Красноармейской',
        addressShort: branch.addressShort,
        address: branch.address,
        phoneDisplay: branch.phoneDisplay,
        phoneHref: branch.phoneHref,
        hours: branch.hours,
        landmark: branch.landmark,
        parking: branch.parking,
        bookingProvider: branch.bookingProvider,
        bookingUrl: branch.bookingUrl,
        whatsappUrl: isPrimary ? business.whatsappUrl : '',
        telegramUrl: isPrimary ? business.telegramUrl : '',
        maxUrl: isPrimary ? business.maxUrl : '',
      };
    }),
  },
  promo: {
    enabled: false,
    badge: 'АКЦИЯ',
    text: '',
    linkLabel: '',
    linkHref: '',
  },
  hero: {
    kicker: 'ПАРИКМАХЕРСКАЯ В ТОМСКЕ',
    titleLine1: 'ТВОЙ СТИЛЬ.',
    titleLine2: 'ТВОИ ПРАВИЛА.',
    subtitle: 'Профессиональные стрижки, окрашивание и уход за волосами для мужчин и женщин в Томске',
    line: 'Твой образ начинается в ПРАЙМ',
    imageUrl: assetUrl('/media/prime-hero-user-provided.webp'),
  },
  reviews: {
    enabled: false,
    title: 'Отзывы клиентов',
    items: [],
  },
};

function mergeBranch(fallback: EditableBranch, incoming: Partial<EditableBranch>): EditableBranch {
  const phoneDisplay = typeof incoming.phoneDisplay === 'string' && incoming.phoneDisplay.trim()
    ? incoming.phoneDisplay.trim()
    : fallback.phoneDisplay;
  return {
    id: fallback.id,
    title: typeof incoming.title === 'string' && incoming.title.trim() ? incoming.title.trim() : fallback.title,
    addressShort: typeof incoming.addressShort === 'string' && incoming.addressShort.trim()
      ? incoming.addressShort.trim()
      : fallback.addressShort,
    address: typeof incoming.address === 'string' && incoming.address.trim() ? incoming.address.trim() : fallback.address,
    phoneDisplay,
    phoneHref: typeof incoming.phoneHref === 'string' && incoming.phoneHref.trim()
      ? incoming.phoneHref.trim()
      : formatPhoneHref(phoneDisplay) || fallback.phoneHref,
    hours: typeof incoming.hours === 'string' && incoming.hours.trim() ? incoming.hours.trim() : fallback.hours,
    landmark: typeof incoming.landmark === 'string' ? incoming.landmark.trim() : fallback.landmark,
    parking: typeof incoming.parking === 'string' ? incoming.parking.trim() : fallback.parking,
    bookingProvider: typeof incoming.bookingProvider === 'string' && incoming.bookingProvider.trim()
      ? incoming.bookingProvider.trim()
      : fallback.bookingProvider,
    bookingUrl: typeof incoming.bookingUrl === 'string' ? sanitizeHref(incoming.bookingUrl) || fallback.bookingUrl : fallback.bookingUrl,
    whatsappUrl: typeof incoming.whatsappUrl === 'string' ? sanitizeHref(incoming.whatsappUrl) : fallback.whatsappUrl,
    telegramUrl: typeof incoming.telegramUrl === 'string' ? sanitizeHref(incoming.telegramUrl) : fallback.telegramUrl,
    maxUrl: typeof incoming.maxUrl === 'string' ? sanitizeHref(incoming.maxUrl) : fallback.maxUrl,
  };
}

function mergeSiteContent(rows: Array<{ key: string; data: unknown }>): SiteContent {
  const merged: SiteContent = {
    services: { ...DEFAULT_SITE_CONTENT.services },
    gallery: { ...DEFAULT_SITE_CONTENT.gallery },
    business: { branches: DEFAULT_SITE_CONTENT.business.branches.map((b) => ({ ...b })) },
    promo: { ...DEFAULT_SITE_CONTENT.promo },
    hero: { ...DEFAULT_SITE_CONTENT.hero },
    reviews: { ...DEFAULT_SITE_CONTENT.reviews },
  };

  for (const row of rows) {
    if (!row || typeof row.key !== 'string' || !row.data || typeof row.data !== 'object') continue;
    const raw = row.data as Record<string, unknown>;

    if (row.key === 'services' && Array.isArray(raw.categories)) {
      merged.services = {
        categories: raw.categories as PriceCategory[],
        generalNote: typeof raw.generalNote === 'string' ? raw.generalNote : DEFAULT_SITE_CONTENT.services.generalNote,
      };
    } else if (row.key === 'gallery' && Array.isArray(raw.items)) {
      merged.gallery = {
        categories: Array.isArray(raw.categories) && raw.categories.length > 0
          ? (raw.categories as GalleryCategoryConfig[])
          : DEFAULT_SITE_CONTENT.gallery.categories,
        items: raw.items as GalleryItem[],
      };
    } else if (row.key === 'business' && Array.isArray(raw.branches)) {
      const incomingBranches = raw.branches as Array<Partial<EditableBranch>>;
      merged.business = {
        branches: DEFAULT_SITE_CONTENT.business.branches.map((fallback) => {
          const match = incomingBranches.find((item) => item?.id === fallback.id);
          return match ? mergeBranch(fallback, match) : fallback;
        }),
      };
    } else if (row.key === 'promo') {
      merged.promo = {
        enabled: Boolean(raw.enabled),
        badge: typeof raw.badge === 'string' ? raw.badge : DEFAULT_SITE_CONTENT.promo.badge,
        text: typeof raw.text === 'string' ? raw.text : '',
        linkLabel: typeof raw.linkLabel === 'string' ? raw.linkLabel : '',
        linkHref: typeof raw.linkHref === 'string' ? sanitizeHref(raw.linkHref) : '',
      };
    } else if (row.key === 'hero') {
      merged.hero = {
        kicker: typeof raw.kicker === 'string' && raw.kicker.trim() ? raw.kicker : DEFAULT_SITE_CONTENT.hero.kicker,
        titleLine1: typeof raw.titleLine1 === 'string' && raw.titleLine1.trim() ? raw.titleLine1 : DEFAULT_SITE_CONTENT.hero.titleLine1,
        titleLine2: typeof raw.titleLine2 === 'string' ? raw.titleLine2 : DEFAULT_SITE_CONTENT.hero.titleLine2,
        subtitle: typeof raw.subtitle === 'string' && raw.subtitle.trim() ? raw.subtitle : DEFAULT_SITE_CONTENT.hero.subtitle,
        line: typeof raw.line === 'string' ? raw.line : DEFAULT_SITE_CONTENT.hero.line,
        imageUrl: typeof raw.imageUrl === 'string' && sanitizeHref(raw.imageUrl)
          ? sanitizeHref(raw.imageUrl)
          : DEFAULT_SITE_CONTENT.hero.imageUrl,
      };
    } else if (row.key === 'reviews') {
      merged.reviews = {
        enabled: Boolean(raw.enabled),
        title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : DEFAULT_SITE_CONTENT.reviews.title,
        items: Array.isArray(raw.items) ? (raw.items as ReviewItem[]) : [],
      };
    }
  }

  return merged;
}

let cachedPromise: Promise<SiteContent> | null = null;

export function invalidateSiteContentCache(): void {
  cachedPromise = null;
}

export async function fetchLiveSiteContent(force = false): Promise<SiteContent> {
  if (!isSupabaseConfigured) return DEFAULT_SITE_CONTENT;
  if (!force && cachedPromise) return cachedPromise;

  const client = getSupabaseClient();
  if (!client) return DEFAULT_SITE_CONTENT;

  const request = (async (): Promise<SiteContent> => {
    try {
      const { data, error } = await client.from('site_content').select('key, data');
      if (error || !data) return DEFAULT_SITE_CONTENT;
      return mergeSiteContent(data);
    } catch {
      return DEFAULT_SITE_CONTENT;
    }
  })();

  cachedPromise = request;
  return request;
}

export async function saveContentSection<K extends SiteContentKey>(key: K, data: SiteContent[K]): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase не настроен. Укажите PUBLIC_SUPABASE_URL и PUBLIC_SUPABASE_ANON_KEY.');
  }
  const { error } = await client
    .from('site_content')
    .upsert({ key, data, updated_at: new Date().toISOString() }, { onConflict: 'key' });

  if (error) {
    throw new Error(error.message || 'Не удалось сохранить изменения в Supabase.');
  }
  invalidateSiteContentCache();
}

export async function compressImageToWebP(
  file: File,
  maxDimension = 1920,
  quality = 0.85,
): Promise<{ blob: Blob; ext: string; mimeType: string; width: number; height: number }> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
      el.src = imageUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Браузер не поддерживает обработку изображений.');
    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (webpBlob && webpBlob.size > 0) {
      return { blob: webpBlob, ext: 'webp', mimeType: 'image/webp', width, height };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    if (jpegBlob && jpegBlob.size > 0) {
      return { blob: jpegBlob, ext: 'jpg', mimeType: 'image/jpeg', width, height };
    }

    throw new Error('Не удалось сжать изображение.');
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export async function uploadMediaFile(
  file: File,
  folder: string,
): Promise<{ publicUrl: string; width?: number; height?: number; mediaType: 'image' | 'video'; mimeType: string; bytes: number }> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase не настроен.');
  }

  const isVideo = file.type.startsWith('video/');
  let uploadBody: Blob = file;
  let ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  let mimeType = file.type || 'application/octet-stream';
  let width: number | undefined;
  let height: number | undefined;

  if (isVideo) {
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('Видео превышает 15 МБ. Сожмите ролик перед загрузкой.');
    }
    ext = 'mp4';
    mimeType = file.type || 'video/mp4';
  } else {
    const compressed = await compressImageToWebP(file);
    uploadBody = compressed.blob;
    ext = compressed.ext;
    mimeType = compressed.mimeType;
    width = compressed.width;
    height = compressed.height;
  }

  const safeFolder = folder.replace(/[^a-z0-9_-]/gi, '') || 'uploads';
  const filePath = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await client.storage.from(MEDIA_BUCKET).upload(filePath, uploadBody, {
    contentType: mimeType,
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'Ошибка загрузки файла в Supabase Storage.');
  }

  const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
  return {
    publicUrl: data.publicUrl,
    width,
    height,
    mediaType: isVideo ? 'video' : 'image',
    mimeType,
    bytes: uploadBody.size,
  };
}

export async function deleteMediaByUrl(url: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !url) return;
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const objectPath = decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
  if (!objectPath) return;
  try {
    await client.storage.from(MEDIA_BUCKET).remove([objectPath]);
  } catch {
    // Non-fatal cleanup
  }
}
