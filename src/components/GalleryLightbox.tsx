import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import type { GalleryItem } from '../data/gallery';
import '../styles/gallery-lightbox.css';

type GalleryLightboxProps = {
  items: GalleryItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  restoreFocusTo: HTMLElement | null;
};

type SwipeStart = {
  pointerId: number;
  x: number;
  y: number;
};

type RenderedImageBounds = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type PhotoLabelPosition = {
  left: number;
  bottom: number;
};

const PHOTO_LABEL_INSET = 12;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'video[controls]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function clampIndex(index: number, total: number) {
  if (total < 1) return 0;
  if (!Number.isFinite(index)) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), total - 1);
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute('disabled') && element.tabIndex >= 0 && element.getClientRects().length > 0,
  );
}

function isVideoTarget(target: EventTarget | null) {
  return target instanceof Element && target.closest('video') !== null;
}

function getRenderedImageBounds(image: HTMLImageElement): RenderedImageBounds | null {
  if (!image.naturalWidth || !image.naturalHeight) return null;

  const imageBounds = image.getBoundingClientRect();
  if (!imageBounds.width || !imageBounds.height) return null;

  let width = imageBounds.width;
  let height = imageBounds.height;
  if (window.getComputedStyle(image).objectFit === 'contain') {
    const naturalAspect = image.naturalWidth / image.naturalHeight;
    const boxAspect = imageBounds.width / imageBounds.height;
    if (naturalAspect > boxAspect) {
      height = imageBounds.width / naturalAspect;
    } else {
      width = imageBounds.height * naturalAspect;
    }
  }

  return {
    left: imageBounds.left + (imageBounds.width - width) / 2,
    top: imageBounds.top + (imageBounds.height - height) / 2,
    width,
    height,
  };
}

function hasSamePhotoLabelPosition(
  current: PhotoLabelPosition | null,
  next: PhotoLabelPosition | null,
) {
  return current?.left === next?.left && current?.bottom === next?.bottom;
}

function PhotoLabel({
  label,
  imageRef,
  metaRef,
}: {
  label: 'До' | 'После';
  imageRef: React.RefObject<HTMLImageElement | null>;
  metaRef: React.RefObject<HTMLDivElement | null>;
}) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const positionRef = useRef<PhotoLabelPosition | null>(null);
  const [position, setPosition] = useState<PhotoLabelPosition | null>(null);

  useLayoutEffect(() => {
    let frame: number | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const measure = () => {
      const imageBounds = imageRef.current && getRenderedImageBounds(imageRef.current);
      if (!imageBounds) {
        if (positionRef.current !== null) {
          positionRef.current = null;
          setPosition(null);
        }
        return;
      }

      const labelBounds = labelRef.current?.getBoundingClientRect();
      const metaBounds = metaRef.current?.getBoundingClientRect();
      const labelWidth = labelBounds?.width ?? 0;
      const labelHeight = labelBounds?.height ?? 0;
      let bottom = imageBounds.top + imageBounds.height - PHOTO_LABEL_INSET;

      if (metaBounds && labelWidth && labelHeight) {
        const labelLeft = imageBounds.left + (imageBounds.width - labelWidth) / 2;
        const labelTop = bottom - labelHeight;
        const overlapsMeta = (
          labelLeft < metaBounds.right
          && labelLeft + labelWidth > metaBounds.left
          && labelTop < metaBounds.bottom
          && bottom > metaBounds.top
        );

        if (overlapsMeta) {
          bottom = Math.max(
            imageBounds.top + labelHeight + PHOTO_LABEL_INSET,
            metaBounds.top - PHOTO_LABEL_INSET,
          );
        }
      }

      const next = {
        left: Math.round((imageBounds.left + imageBounds.width / 2) * 100) / 100,
        bottom: Math.round(bottom * 100) / 100,
      };
      if (hasSamePhotoLabelPosition(positionRef.current, next)) return;
      positionRef.current = next;
      setPosition(next);
    };

    const scheduleMeasure = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = null;
        measure();
      });
    };

    scheduleMeasure();
    window.addEventListener('resize', scheduleMeasure);

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      if (imageRef.current) resizeObserver.observe(imageRef.current);
      if (metaRef.current) resizeObserver.observe(metaRef.current);
      if (labelRef.current) resizeObserver.observe(labelRef.current);
    }

    return () => {
      window.removeEventListener('resize', scheduleMeasure);
      if (frame !== null) window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
    };
  }, [imageRef, label, metaRef]);

  const style: CSSProperties = position
    ? { left: `${position.left}px`, top: `${position.bottom}px` }
    : { visibility: 'hidden' };

  return (
    <span
      ref={labelRef}
      className="gallery-lightbox__comparison-label"
      role="status"
      aria-label={`Сравнительное фото: ${label}`}
      data-comparison-label={label}
      style={style}
    >
      {label}
    </span>
  );
}

type GalleryVideoProps = {
  item: GalleryItem;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  metaId: string;
  onReady: () => void;
  onError: () => void;
};

function GalleryVideo({ item, videoRef, metaId, onReady, onError }: GalleryVideoProps) {
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      video?.pause();
    };
  }, [item.id, videoRef]);

  return (
    <video
      ref={videoRef}
      className="gallery-lightbox__video"
      controls
      playsInline
      preload="metadata"
      poster={item.poster}
      aria-label={`Видео: ${item.caption}`}
      aria-describedby={metaId}
      onLoadedMetadata={onReady}
      onLoadedData={onReady}
      onCanPlay={onReady}
      onError={onError}
    >
      <source src={item.src} type={item.mimeType} />
      Ваш браузер не поддерживает воспроизведение видео.
    </video>
  );
}

export default function GalleryLightbox({
  items,
  index,
  onIndexChange,
  onClose,
  restoreFocusTo,
}: GalleryLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const requestedIndexRef = useRef(0);
  const restoreFocusRef = useRef<HTMLElement | null>(restoreFocusTo);
  const fallbackRef = useRef(false);
  const closingRef = useRef(false);
  const restoreFocusFrameRef = useRef<number | null>(null);
  const swipeStartRef = useRef<SwipeStart | null>(null);
  const suppressStageClickRef = useRef(false);
  const [loadedImageId, setLoadedImageId] = useState<string | null>(null);
  const [failedImageId, setFailedImageId] = useState<string | null>(null);
  const [loadedVideoId, setLoadedVideoId] = useState<string | null>(null);
  const [failedVideoId, setFailedVideoId] = useState<string | null>(null);
  const titleId = useId();
  const metaId = useId();
  const errorId = useId();

  const total = items.length;
  const currentIndex = clampIndex(index, total);
  const currentItem = items[currentIndex];
  const isVideo = currentItem?.mediaType === 'video';
  const singleItem = total <= 1;

  useEffect(() => {
    requestedIndexRef.current = currentIndex;
  }, [currentIndex, total]);

  useEffect(() => {
    restoreFocusRef.current = restoreFocusTo;
  }, [restoreFocusTo]);

  useEffect(() => {
    const pauseWhenDocumentIsHidden = () => {
      if (document.hidden) videoRef.current?.pause();
    };

    document.addEventListener('visibilitychange', pauseWhenDocumentIsHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenDocumentIsHidden);
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    videoRef.current?.pause();
    onClose();
  }, [onClose]);

  const navigate = useCallback((direction: -1 | 1) => {
    if (items.length <= 1) return;
    const nextIndex = (requestedIndexRef.current + direction + items.length) % items.length;
    requestedIndexRef.current = nextIndex;
    onIndexChange(nextIndex);
  }, [items.length, onIndexChange]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (restoreFocusFrameRef.current !== null) {
      window.cancelAnimationFrame(restoreFocusFrameRef.current);
      restoreFocusFrameRef.current = null;
    }
    closingRef.current = false;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let isNativeDialog = false;
    try {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
        isNativeDialog = true;
      }
    } catch {
      // A dialog detached from the document or blocked by another modal still works as a fixed fallback.
      isNativeDialog = false;
    }

    fallbackRef.current = !isNativeDialog;
    if (!isNativeDialog) {
      dialog.setAttribute('open', '');
      dialog.dataset.dialogFallback = 'true';
    }

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      closingRef.current = true;

      if (isNativeDialog && dialog.open) {
        dialog.close();
      }
      if (!isNativeDialog) {
        dialog.removeAttribute('open');
        delete dialog.dataset.dialogFallback;
      }

      const focusTarget = restoreFocusRef.current;
      if (!focusTarget?.isConnected) return;
      restoreFocusFrameRef.current = window.requestAnimationFrame(() => {
        restoreFocusFrameRef.current = null;
        try {
          focusTarget.focus({ preventScroll: true });
        } catch {
          focusTarget.focus();
        }
      });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      if (isVideoTarget(event.target) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return;

      if (event.key === 'ArrowLeft' && !singleItem) {
        event.preventDefault();
        navigate(-1);
        return;
      }

      if (event.key === 'ArrowRight' && !singleItem) {
        event.preventDefault();
        navigate(1);
        return;
      }

      if (event.key === 'Escape' && fallbackRef.current) {
        event.preventDefault();
        requestClose();
        return;
      }

      if (event.key !== 'Tab' || !fallbackRef.current) return;

      const focusable = getFocusableElements(dialog);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;

      if (!dialog.contains(activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [navigate, requestClose, singleItem]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target;
    if (isVideoTarget(target)) return;
    if (target instanceof Element && target.closest('button, a, input, select, textarea, [role="button"]')) return;

    suppressStageClickRef.current = false;
    swipeStartRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isVideoTarget(event.target)) {
      swipeStartRef.current = null;
      suppressStageClickRef.current = false;
      return;
    }

    const swipeStart = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!swipeStart || swipeStart.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - swipeStart.x;
    const deltaY = event.clientY - swipeStart.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    suppressStageClickRef.current = true;
    navigate(deltaX < 0 ? 1 : -1);
  };

  const handlePointerCancel = () => {
    swipeStartRef.current = null;
    suppressStageClickRef.current = false;
  };

  const handleNativeCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    requestClose();
  };

  const handleNativeClose = () => {
    if (!closingRef.current) requestClose();
  };

  if (typeof document === 'undefined' || !currentItem) return null;

  const imageFailed = failedImageId === currentItem.id;
  const imageLoading = loadedImageId !== currentItem.id && !imageFailed;
  const videoFailed = failedVideoId === currentItem.id;
  const videoLoading = loadedVideoId !== currentItem.id && !videoFailed;
  const mediaFailed = isVideo ? videoFailed : imageFailed;
  const mediaLoading = isVideo ? videoLoading : imageLoading;
  const comparisonLabel = currentItem.comparisonLabel;
  const describedBy = mediaFailed ? `${metaId} ${errorId}` : metaId;

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`gallery-lightbox${singleItem ? ' is-single' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      onCancel={handleNativeCancel}
      onClose={handleNativeClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="gallery-lightbox__shell">
        <button
          ref={closeButtonRef}
          className="gallery-lightbox__close"
          type="button"
          aria-label="Закрыть увеличенное фото"
          onClick={requestClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" /></svg>
        </button>

        <button
          className="gallery-lightbox__nav gallery-lightbox__nav--previous"
          type="button"
          aria-label="Предыдущее фото"
          disabled={singleItem}
          onClick={() => navigate(-1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg>
        </button>

        <div
          className={`gallery-lightbox__stage${isVideo ? ' gallery-lightbox__stage--video' : ''}`}
          aria-busy={mediaLoading}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onClick={(event) => {
            if (isVideoTarget(event.target)) return;
            if (suppressStageClickRef.current) {
              suppressStageClickRef.current = false;
              return;
            }
            const image = event.currentTarget.querySelector('img');
            if (!image?.naturalWidth || !image.naturalHeight) return;
            const bounds = image.getBoundingClientRect();
            const naturalAspect = image.naturalWidth / image.naturalHeight;
            const objectFit = window.getComputedStyle(image).objectFit;
            const boxAspect = bounds.width / bounds.height;
            let width = bounds.width;
            let height = bounds.height;

            if (objectFit === 'contain') {
              if (naturalAspect > boxAspect) {
                height = bounds.width / naturalAspect;
              } else {
                width = bounds.height * naturalAspect;
              }
            }

            const left = bounds.left + (bounds.width - width) / 2;
            const top = bounds.top + (bounds.height - height) / 2;
            if (event.clientX < left || event.clientX > left + width || event.clientY < top || event.clientY > top + height) requestClose();
          }}
        >
          {isVideo ? (
            <GalleryVideo
              key={currentItem.id}
              item={currentItem}
              videoRef={videoRef}
              metaId={metaId}
              onReady={() => {
                setLoadedVideoId(currentItem.id);
                setFailedVideoId((failed) => failed === currentItem.id ? null : failed);
              }}
              onError={() => setFailedVideoId(currentItem.id)}
            />
          ) : (
            <img
              key={currentItem.id}
              ref={imageRef}
              className="gallery-lightbox__image"
              src={currentItem.src}
              alt={currentItem.alt}
              draggable={false}
              onLoad={() => {
                setLoadedImageId(currentItem.id);
                setFailedImageId((failed) => failed === currentItem.id ? null : failed);
              }}
              onError={() => setFailedImageId(currentItem.id)}
            />
          )}
          {!isVideo && comparisonLabel && !mediaLoading && !mediaFailed && (
            <PhotoLabel
              label={comparisonLabel}
              imageRef={imageRef}
              metaRef={metaRef}
            />
          )}
          {mediaLoading && <span className="gallery-lightbox__loading" aria-live="polite">{isVideo ? 'Загрузка видео' : 'Загрузка фото'}</span>}
          {mediaFailed && (
            <span id={errorId} className="gallery-lightbox__error" role="alert">
              {isVideo
                ? (singleItem ? 'Не удалось загрузить видео. Закройте просмотр и попробуйте ещё раз.' : 'Не удалось загрузить это видео. Можно перейти к следующему.')
                : (singleItem ? 'Не удалось загрузить фото. Закройте просмотр и попробуйте ещё раз.' : 'Не удалось загрузить это фото. Можно перейти к следующему.')}
            </span>
          )}
        </div>

        <button
          className="gallery-lightbox__nav gallery-lightbox__nav--next"
          type="button"
          aria-label="Следующее фото"
          disabled={singleItem}
          onClick={() => navigate(1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7" /></svg>
        </button>

        <div ref={metaRef} id={metaId} className="gallery-lightbox__meta">
          <span id={titleId} className="gallery-lightbox__caption">{currentItem.caption}</span>
          {currentItem.illustrative && <span className="gallery-lightbox__illustration">Иллюстрация, не работа ПРАЙМ</span>}
          {currentItem.sourceUrl && (
            <a className="gallery-lightbox__source" href={currentItem.sourceUrl} target="_blank" rel="noopener noreferrer">
              {currentItem.sourceLabel || 'Источник'}
            </a>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
