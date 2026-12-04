import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GalleryCategory, GalleryItem } from '../data/gallery';
import { useRevealScope } from '../hooks/useRevealScope';
import GalleryLightbox from './GalleryLightbox';
import '../styles/gallery-carousel.css';

type GalleryProps = { items: GalleryItem[] };
type Selection = GalleryCategory | 'all';
type Cover = {
  category: GalleryCategory;
  photoId: string;
  tag: string;
  caption: [string, string];
};

// Source order and the mobile grid follow the approved preview exactly.
const covers: Cover[] = [
  { category: 'interior', photoId: 'prime-interior-user-01', tag: 'Интерьер', caption: ['Пространство', 'для своего стиля'] },
  { category: 'men', photoId: 'prime-men-01', tag: 'Мужской зал', caption: ['Точность', 'в деталях'] },
  { category: 'beard', photoId: 'prime-styling-beard-01', tag: 'Укладка и борода', caption: ['Укладка', 'и борода'] },
  { category: 'women', photoId: 'prime-women-04', tag: 'Женский зал', caption: ['Новая', 'форма'] },
  { category: 'color', photoId: 'prime-color-01', tag: 'Окрашивание', caption: ['Цвет', 'с характером'] },
];

function CategoryCover({ cover, item, available, onOpen }: {
  cover: Cover;
  item?: GalleryItem;
  available: boolean;
  onOpen: (cover: Cover, button: HTMLButtonElement) => void;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item?.src]);

  return (
    <button
      type="button"
      className={`gallery-mosaic-cover gallery-mosaic-cover--${cover.category}`}
      data-gallery-category={cover.category}
      data-gallery-photo={item?.id}
      data-reveal
      data-reveal-kind="media"
      disabled={!available}
      aria-label={`Посмотреть ${cover.category === 'interior' ? 'фотографии и видео' : 'фотографии'}: ${item?.categoryLabel || cover.tag}`}
      onClick={(event) => onOpen(cover, event.currentTarget)}
    >
      {item && !failed ? (
        <img
          className="gallery-mosaic-image"
          src={item.src}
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

export default function Gallery({ items }: GalleryProps) {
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

  const openCategory = (cover: Cover, button: HTMLButtonElement) => {
    const categoryItems = items.filter((item) => item.category === cover.category);
    if (!categoryItems.length) return;
    openerRef.current = button;
    setSelection(cover.category);
    // Open the actual photo clicked, while keeping every category photo navigable.
    setDialogIndex(Math.max(0, categoryItems.findIndex((item) => item.id === cover.photoId)));
    setOpen(true);
  };

  return (
    <div className="gallery-widget gallery-widget--mosaic" ref={revealRef}>
      <div className="gallery-mosaic-grid" data-reveal-group aria-label="Направления галереи">
        {covers.map((cover) => {
          const categoryItems = items.filter((item) => item.category === cover.category);
          const item = categoryItems.find((photo) => photo.id === cover.photoId) || categoryItems[0];
          return <CategoryCover key={cover.category} cover={cover} item={item} available={categoryItems.length > 0} onOpen={openCategory} />;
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
