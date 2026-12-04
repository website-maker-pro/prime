import Lenis from 'lenis';
import '../styles/smooth-scroll.css';

const reducedQuery = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
const pointerQuery = typeof window.matchMedia === 'function'
  ? window.matchMedia('(hover: hover) and (pointer: fine)')
  : null;

let lenis: Lenis | null = null;
let rafId = 0;

function shouldEnable(): boolean {
  return !reducedQuery?.matches && Boolean(pointerQuery?.matches);
}

function stopLoop() {
  if (rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function tick(time: number) {
  if (!lenis || document.hidden) {
    rafId = 0;
    return;
  }
  lenis.raf(time);
  rafId = window.requestAnimationFrame(tick);
}

function startLoop() {
  if (!lenis || rafId || document.hidden) return;
  rafId = window.requestAnimationFrame(tick);
}

function initLenis() {
  if (lenis || !shouldEnable()) return;
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
    prevent: (node) => {
      if (document.querySelector('dialog[open], .gallery-lightbox[open]')) return true;
      return Boolean(
        node.closest('dialog[open], [data-two-gis-map], .contacts-mapgl, .gallery-lightbox, [data-lenis-prevent]'),
      );
    },
  });
  startLoop();
}

function destroyLenis() {
  stopLoop();
  if (!lenis) return;
  lenis.destroy();
  lenis = null;
}

function syncLenis() {
  if (shouldEnable()) initLenis();
  else destroyLenis();
}

function onVisibilityChange() {
  if (document.hidden) stopLoop();
  else startLoop();
}

function onAnchorClick(event: MouseEvent) {
  if (!lenis || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  const target = event.target;
  if (!(target instanceof Element)) return;

  if (target.closest('.hwf-up')) {
    event.preventDefault();
    event.stopPropagation();
    lenis.scrollTo(0, { duration: 1.25 });
    return;
  }

  const link = target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || link.hasAttribute('data-booking-trigger')) return;
  const hash = link.getAttribute('href') ?? '';
  if (hash.length < 2) return;
  const destination = hash === '#top' ? null : document.getElementById(hash.slice(1));
  if (hash !== '#top' && !destination) return;

  event.preventDefault();
  lenis.scrollTo(destination ?? 0, { duration: 1.25 });
}

syncLenis();
document.addEventListener('visibilitychange', onVisibilityChange);
document.addEventListener('click', onAnchorClick, true);
window.addEventListener('pagehide', stopLoop);
window.addEventListener('pageshow', startLoop);
reducedQuery?.addEventListener?.('change', syncLenis);
pointerQuery?.addEventListener?.('change', syncLenis);

import.meta.hot?.dispose(() => {
  destroyLenis();
  document.removeEventListener('visibilitychange', onVisibilityChange);
  document.removeEventListener('click', onAnchorClick, true);
  window.removeEventListener('pagehide', stopLoop);
  window.removeEventListener('pageshow', startLoop);
  reducedQuery?.removeEventListener?.('change', syncLenis);
  pointerQuery?.removeEventListener?.('change', syncLenis);
});
