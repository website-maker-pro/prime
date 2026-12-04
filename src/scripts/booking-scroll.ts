const scene = document.querySelector<HTMLElement>('.booking-scene');
const sticky = scene?.querySelector<HTMLElement>('.booking-sticky');
const section = scene?.querySelector<HTMLElement>('.booking-section');
const foreground = scene?.querySelector<HTMLElement>('[data-booking-foreground]');
const footer = document.querySelector<HTMLElement>('.site-footer');
const preference = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
const stickySupported = typeof CSS !== 'undefined'
  && typeof CSS.supports === 'function'
  && CSS.supports('position', 'sticky');

if (scene && sticky && section && foreground && stickySupported) {
  let scrollFrame = 0;
  let layoutFrame = 0;
  let sceneSize = 0;
  let overlapSize = -1;

  function updateForeground() {
    scrollFrame = 0;
    if (!scene || !sticky) return;
    if (preference?.matches || !scene.classList.contains('is-pinned')) {
      scene.style.setProperty('--booking-foreground-offset', '0px');
      return;
    }
    const range = Math.max(0, scene.offsetHeight - sticky.offsetHeight);
    const distance = Math.max(0, Math.min(range, -scene.getBoundingClientRect().top));
    scene.style.setProperty('--booking-foreground-offset', `${-Math.round(distance)}px`);
  }

  function scheduleForeground() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateForeground);
  }

  function updateLayout() {
    layoutFrame = 0;
    if (!scene || !section || !foreground) return;
    if (preference?.matches) {
      scene.classList.remove('is-pinned');
      scene.style.setProperty('--booking-foreground-offset', '0px');
      scene.style.removeProperty('--booking-overlap');
      overlapSize = -1;
      return;
    }
    scene.classList.add('is-pinned');
    const style = getComputedStyle(section);
    const viewport = parseFloat(style.minHeight) || window.innerHeight;
    const contentHeight = foreground.offsetHeight
      + (parseFloat(style.paddingTop) || 0)
      + (parseFloat(style.paddingBottom) || 0);
    const size = Math.ceil(Math.max(viewport, contentHeight));
    if (size !== sceneSize) {
      sceneSize = size;
      scene.style.setProperty('--booking-scene-size', `${size}px`);
    }
    const footerHeight = footer ? footer.getBoundingClientRect().height : size;
    const footerMarginTop = footer ? (parseFloat(getComputedStyle(footer).marginTop) || 0) : 0;
    const overlap = Math.max(0, Math.min(size, Math.floor(footerHeight + footerMarginTop) - 1));
    if (overlap !== overlapSize) {
      overlapSize = overlap;
      scene.style.setProperty('--booking-overlap', `${overlap}px`);
    }
    scheduleForeground();
  }

  function scheduleLayout() {
    if (!layoutFrame) layoutFrame = window.requestAnimationFrame(updateLayout);
  }

  updateLayout();
  window.addEventListener('scroll', scheduleForeground, { passive: true });
  window.addEventListener('resize', scheduleLayout, { passive: true });
  window.addEventListener('pageshow', scheduleLayout);
  window.addEventListener('prime:service-selected', scheduleLayout);
  if (typeof preference?.addEventListener === 'function') {
    preference.addEventListener('change', scheduleLayout);
  }
  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver(scheduleLayout)
    : null;
  observer?.observe(foreground);
  if (footer) observer?.observe(footer);
  document.fonts?.ready.then(scheduleLayout);
  window.addEventListener('pagehide', () => {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    scrollFrame = 0;
    layoutFrame = 0;
  });
}
