import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_GALLERY_CATEGORIES,
  type GalleryCategory,
  type GalleryCategoryConfig,
  type GalleryItem,
} from '../data/gallery';
import { useRevealScope } from '../hooks/useRevealScope';
import { useSiteContent } from '../hooks/useSiteContent';
import GalleryLightbox from './GalleryLightbox';
import '../styles/gallery-carousel.css';

type GalleryProps = { items: GalleryItem[] };
type Selection = GalleryCategory | 'all';

function CategoryCover({ cover, item, available, onOpen }: {
  cover: GalleryCategoryConfig;
  item?: GalleryItem;
  available: boolean;
  onOpen: (cover: GalleryCategoryConfig, button: HTMLButtonElement, activeItem?: GalleryItem) => void;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item?.src]);

  const previewSrc = item?.mediaType === 'video' ? (item.poster || item.src) : item?.src;

  return (
    <button
      type="button"
      className={`gallery-mosaic-cover gallery-mosaic-cover--${cover.id}`}
      data-gallery-category={cover.id}
      data-gallery-photo={item?.id}
      data-reveal
      data-reveal-kind="media"
      disabled={!available}
      aria-label={`Посмотреть ${cover.id === 'interior' ? 'фотографии и видео' : 'фотографии'}: ${item?.categoryLabel || cover.tag}`}
      onClick={(event) => onOpen(cover, event.currentTarget, item)}
    >
      {item && previewSrc && !failed ? (
        <img
          className="gallery-mosaic-image"
          src={previewSrc}
          alt={item.alt}
          width={item.width}
          height={item.height}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="gallery-mosaic-error" role="img" aria-label={item?.alt || cover.tag}>
          {available ? 'Нажми, чтобы открыть фотографии' : 'Фотографии скоро появятся'}
        </span>
      )}
      <span className="gallery-mosaic-shade" aria-hidden="true" />
      <span className="gallery-mosaic-tag">{cover.tag}</span>
      <span className="gallery-mosaic-caption">
        <span>{cover.caption[0]}</span>
        <span>{cover.caption[1]}</span>
        {item?.illustrative && <span className="gallery-mosaic-illustration">Иллюстрация</span>}
      </span>
    </button>
  );
}

export default function Gallery({ items: initialItems }: GalleryProps) {
  const { content, loaded } = useSiteContent();
  const items = loaded ? content.gallery.items : initialItems;
  const covers = loaded ? content.gallery.categories : DEFAULT_GALLERY_CATEGORIES;

  const [selection, setSelection] = useState<Selection>('men');
  const [dialogIndex, setDialogIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const revealRef = useRevealScope();
  const selectedItems = useMemo(
    () => selection === 'all' ? items : items.filter((item) => item.category === selection),
    [items, selection],
  );
  const closeViewer = useCallback(() => setOpen(false), []);
  const changePhoto = useCallback((index: number) => setDialogIndex(index), []);

  const openCategory = (cover: GalleryCategoryConfig, button: HTMLButtonElement, activeItem?: GalleryItem) => {
    const categoryItems = items.filter((item) => item.category === cover.id);
    if (!categoryItems.length) return;
    openerRef.current = button;
    setSelection(cover.id);
    const targetIndex = activeItem ? categoryItems.findIndex((item) => item.id === activeItem.id) : -1;
    setDialogIndex(Math.max(0, targetIndex));
    setOpen(true);
  };

  return (
    <div className="gallery-widget gallery-widget--mosaic" ref={revealRef}>
      <div className="gallery-mosaic-grid" data-reveal-group aria-label="Направления галереи">
        {covers.map((cover) => {
          const categoryItems = items.filter((item) => item.category === cover.id);
          const item = (cover.photoId ? categoryItems.find((photo) => photo.id === cover.photoId) : undefined)
            || categoryItems.find((photo) => photo.mediaType !== 'video')
            || categoryItems[0];
          return <CategoryCover key={cover.id} cover={cover} item={item} available={categoryItems.length > 0} onOpen={openCategory} />;
        })}
      </div>
      <button
        type="button"
        className="gallery-mosaic-all"
        data-gallery-category="all"
        data-reveal
        disabled={!items.length}
        aria-label="Посмотреть все фотографии и видео"
        onClick={(event) => {
          openerRef.current = event.currentTarget;
          setSelection('all');
          setDialogIndex(0);
          setOpen(true);
        }}
      >
        Все фотографии <span aria-hidden="true">↗</span>
      </button>
      {open && selectedItems.length > 0 && (
        <GalleryLightbox items={selectedItems} index={dialogIndex} onIndexChange={changePhoto} onClose={closeViewer} restoreFocusTo={openerRef.current} />
      )}
    </div>
  );
}
