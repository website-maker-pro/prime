const scene = document.querySelector<HTMLElement>('.hero-scene');
const sticky = scene?.querySelector<HTMLElement>('.hero-sticky');
const touchViewport = window.matchMedia('(pointer: coarse)');

if (scene && sticky) {
  const heroScene = scene;
  const heroSticky = sticky;
  let frame = 0;
  let geometryDirty = true;
  let nestedScroll = false;
  let sceneStart = 0;
  let range = 0;
  let previousOffset = '';
  let previousRegion = '';
  let previousPinned = false;
  let previousActive = false;

  function render() {
    frame = 0;
    // Read layout before writes; heights only change with layout/viewport updates.
    let top: number;
    if (geometryDirty) {
      // Document offsets stay coherent when a WebView resizes and scrolls together.
      sceneStart = 0;
      let offsetNode: HTMLElement | null = heroScene;
      while (offsetNode) {
        sceneStart += offsetNode.offsetTop;
        offsetNode = offsetNode.offsetParent instanceof HTMLElement ? offsetNode.offsetParent : null;
      }
      range = Math.max(0, heroScene.offsetHeight - heroSticky.offsetHeight);
      top = nestedScroll ? heroScene.getBoundingClientRect().top : sceneStart - window.scrollY;
      geometryDirty = false;
    } else {
      top = nestedScroll ? heroScene.getBoundingClientRect().top : sceneStart - window.scrollY;
    }
    const distance = Math.max(0, Math.min(range, -top));
    const active = top <= 0 && -top < range;
    const pinned = active && touchViewport.matches;
    previousRegion = top > 0 ? 'before' : (-top >= range ? 'after' : 'active');

    if (pinned !== previousPinned) {
      heroSticky.classList.toggle('is-mobile-pinned', pinned);
      previousPinned = pinned;
    }
    if (active !== previousActive) {
      heroSticky.classList.toggle('is-scroll-active', active);
      previousActive = active;
    }
    const offset = `${-Number(distance.toFixed(3))}px`;
    if (offset !== previousOffset) {
      // Limit inherited-variable style invalidation to the hero, not the whole page.
      heroSticky.style.setProperty('--hero-foreground-offset', offset);
      previousOffset = offset;
    }
  }

  function schedule() {
    if (!geometryDirty && !nestedScroll) {
      const y = window.scrollY;
      if (previousRegion === 'after' && y >= sceneStart + range) return;
      if (previousRegion === 'before' && y < sceneStart) return;
    }
    if (!frame) frame = window.requestAnimationFrame(render);
  }

  function onScroll(event: Event) {
    // A scrolling ancestor in an embedded viewer needs its viewport rect, not scrollY.
    const target = event.target;
    if (target instanceof HTMLElement && target !== document.scrollingElement && target.contains(heroScene)
      && (target !== document.body || target.scrollTop > 0)) nestedScroll = true;
    schedule();
  }

  function refreshGeometry() {
    geometryDirty = true;
    schedule();
  }

  function onPageHide() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  window.addEventListener('resize', refreshGeometry, { passive: true });
  window.addEventListener('pageshow', refreshGeometry);
  window.addEventListener('pagehide', onPageHide);
  touchViewport.addEventListener?.('change', refreshGeometry);
  window.visualViewport?.addEventListener('resize', refreshGeometry, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedule, { passive: true });
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(refreshGeometry) : null;
  observer?.observe(heroScene);
  observer?.observe(heroSticky);
  schedule();

  import.meta.hot?.dispose(() => {
    onPageHide();
    observer?.disconnect();
    heroSticky.classList.remove('is-mobile-pinned', 'is-scroll-active');
    heroSticky.style.removeProperty('--hero-foreground-offset');
    document.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', refreshGeometry);
    window.removeEventListener('pageshow', refreshGeometry);
    window.removeEventListener('pagehide', onPageHide);
    touchViewport.removeEventListener?.('change', refreshGeometry);
    window.visualViewport?.removeEventListener('resize', refreshGeometry);
    window.visualViewport?.removeEventListener('scroll', schedule);
  });
}
