import * as React from 'react';
import './viewfinder-flip-carousel.css';

export type ViewfinderFlipItem = { title: string; src?: string; alt?: string };
export type ViewfinderFlipCarouselProps = {
  items: ViewfinderFlipItem[];
  height?: string;
  size?: number;
  foldedWidth?: number;
  openWidth?: number;
  tilt?: number;
  roll?: number;
  radius?: number;
  frame?: boolean;
  duration?: number;
  bounce?: number;
  lockWhileMoving?: boolean;
  titles?: boolean;
  controls?: boolean;
  background?: string;
  color?: string;
  fontFamily?: string;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  onSelect?: (item: ViewfinderFlipItem, index: number) => void;
  ariaLabel?: string;
  className?: string;
};

export const sideOf = (i: number, active: number) => i < active ? 1 : i > active ? -1 : 0;
export const foldTransform = (i: number, active: number, tilt: number, roll: number) =>
  `rotateY(${sideOf(i, active) * tilt}deg) rotateZ(${sideOf(i, active) * roll}deg)`;
export const stripOffset = (active: number, foldedWidth: number) => -(foldedWidth * active);
export const stackOrder = (i: number, active: number, n: number) => n - Math.abs(active - i);
export const clampIndex = (i: number, n: number) => n <= 0 ? 0 : Math.min(Math.max(Math.round(i), 0), n - 1);

export function springAt(t: number, bounce: number, duration: number) {
  const zeta = 1 - Math.min(Math.max(bounce, 0), 0.9);
  const w = (2 * Math.PI) / Math.max(duration, 0.05);
  if (zeta >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
}

export function springEasing(bounce: number, duration: number, samples = 48) {
  const zeta = 1 - Math.min(Math.max(bounce, 0), 0.9);
  const w = (2 * Math.PI) / Math.max(duration, 0.05);
  const total = Math.log(1000) / (zeta * w);
  const points = Array.from({ length: samples + 1 }, (_, k) =>
    k === samples ? '1' : springAt((k / samples) * total, bounce, duration).toFixed(4));
  return { easing: `linear(${points.join(', ')})`, ms: Math.round(total * 1000) };
}

function Chevron({ dir }: { dir: -1 | 1 }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} /></svg>;
}

export default function ViewfinderFlipCarousel({
  items, height = '360px', size = 220, foldedWidth = 60, openWidth = 300,
  tilt = 60, roll = 90, radius = 6, frame = true, duration = 0.65,
  bounce = 0.2, lockWhileMoving = false, titles = true, controls = true,
  color = 'inherit', background = 'transparent', fontFamily = 'inherit',
  index, defaultIndex = 0, onIndexChange, onSelect,
  ariaLabel = 'Просмотр фотографий', className = '',
}: ViewfinderFlipCarouselProps) {
  const n = items.length;
  const [inner, setInner] = React.useState(clampIndex(index ?? defaultIndex, n));
  const active = clampIndex(index ?? inner, n);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [rootWidth, setRootWidth] = React.useState(1000);
  const [linearSupported, setLinearSupported] = React.useState(false);
  const [failed, setFailed] = React.useState<Set<string>>(() => new Set());
  const spring = React.useMemo(() => springEasing(bounce, duration), [bounce, duration]);
  const movingUntil = React.useRef(0);
  const reduced = React.useRef(false);
  const swipe = React.useRef({ id: -1, x: 0, y: 0, done: false });

  React.useEffect(() => {
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const update = () => { reduced.current = mq?.matches ?? false; };
    update();
    mq?.addEventListener?.('change', update);
    setLinearSupported(typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('transition-timing-function', 'linear(0, 1)'));
    const element = rootRef.current;
    const measure = () => { if (element) setRootWidth(element.clientWidth); };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (element) observer?.observe(element);
    const release = () => {
      swipe.current.id = -1;
      window.setTimeout(() => { swipe.current.done = false; }, 0);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    window.addEventListener('resize', measure);
    return () => {
      mq?.removeEventListener?.('change', update);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  const photoSize = Math.min(size, Math.max(120, rootWidth - 64));
  const ratio = photoSize / size;
  const openSpace = openWidth * ratio;
  const foldedSpace = foldedWidth * ratio;
  const current = items[active];
  const go = (i: number) => {
    const next = clampIndex(i, n);
    if (next === active) return;
    const now = performance.now();
    if (lockWhileMoving && now < movingUntil.current) return;
    movingUntil.current = reduced.current ? 0 : now + duration * 1000;
    setInner(next);
    onIndexChange?.(next);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    let next: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = active + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = active - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = n - 1;
    else return;
    event.preventDefault();
    go(next);
  };
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, done: false };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const s = swipe.current;
    if (s.id !== event.pointerId || s.done) return;
    const dx = event.clientX - s.x;
    const dy = event.clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      s.done = true;
      go(active + (dx < 0 ? 1 : -1));
    }
  };
  const endPointer = () => {
    swipe.current.id = -1;
    window.setTimeout(() => { swipe.current.done = false; }, 0);
  };
  const fold = `${duration * 1000}ms cubic-bezier(1, -0.03, 0.413, 0.965)`;
  const stripEase = linearSupported ? spring.easing : 'cubic-bezier(.2,.8,.2,1)';

  return (
    <div ref={rootRef} className={`vfc-root ${className}`} style={{ height, background, color, fontFamily }}
      role="region" aria-roledescription="карусель" aria-label={ariaLabel} tabIndex={0}
      onKeyDown={onKeyDown} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={endPointer} onPointerCancel={endPointer}>
      <div className="vfc-stage" style={{ width: openSpace, height: photoSize, '--vfc-d': `${duration * 1000}ms` } as React.CSSProperties}>
        <div className="vfc-strip" style={{ transform: `translateX(${stripOffset(active, foldedSpace)}px)`, transition: `transform ${spring.ms}ms ${stripEase}` }}>
          {items.map((item, i) => {
            const isActive = i === active;
            return (
              <div key={`${item.src ?? item.title}-${i}`} className={`vfc-slot${isActive ? ' is-active' : ''}`} style={{ zIndex: stackOrder(i, active, n) }}>
                <div className="vfc-holder" style={{ width: isActive ? openSpace : foldedSpace, height: photoSize, transform: foldTransform(i, active, tilt, roll), transition: `width ${fold}, transform ${fold}` }}>
                  <button type="button" className="vfc-photo" aria-label={`${i + 1} из ${n}: ${item.title}${isActive && onSelect ? '. Открыть крупнее' : ''}`}
                    aria-current={isActive ? 'true' : undefined} tabIndex={isActive ? 0 : -1}
                    onClick={(event) => { if (event.detail > 0 && swipe.current.done) return; if (isActive) onSelect?.(item, i); else go(i); }}
                    style={{ width: photoSize, height: photoSize, borderRadius: radius }}>
                    {item.src && !failed.has(item.src) ? <img src={item.src} alt={item.alt ?? item.title} draggable={false} decoding="async" loading="lazy" width={photoSize} height={photoSize}
                      onError={() => { const src = item.src; if (src) setFailed((previous) => new Set(previous).add(src)); }} /> : <span className="vfc-error">Фото временно недоступно</span>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {frame && current && <div key={active} className="vfc-frame" aria-hidden="true" style={{ width: photoSize + 16, height: photoSize + 16, borderRadius: radius + 4 }} />}
      </div>
      {titles && current && <div className="vfc-title"><span key={active}>{current.title}</span></div>}
      {controls && n > 0 && <div className="vfc-controls" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" className="vfc-btn" aria-label="Предыдущее фото" disabled={active <= 0} onClick={() => go(active - 1)}><Chevron dir={-1} /></button>
        {n <= 8 && rootWidth >= 380 && <div className="vfc-dots">{items.map((item, i) => <button key={i} type="button" className="vfc-dot" aria-label={`Перейти к фото ${i + 1}: ${item.title}`} aria-current={i === active ? 'true' : undefined} onClick={() => go(i)} />)}</div>}
        <span className="vfc-count" aria-hidden="true">{active + 1} из {n}</span>
        <button type="button" className="vfc-btn" aria-label="Следующее фото" disabled={active >= n - 1} onClick={() => go(active + 1)}><Chevron dir={1} /></button>
      </div>}
      <div className="vfc-sr" aria-live="polite" aria-atomic="true">{current ? `Фото ${active + 1} из ${n}: ${current.title}` : 'В этой категории пока нет фотографий'}</div>
    </div>
  );
}
