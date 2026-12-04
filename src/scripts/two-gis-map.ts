type Coordinates = number[];
type MapControlPosition = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
type MapAnimationOptions = { animate?: boolean; duration?: number };
type MapOptions = {
  key: string;
  center: Coordinates;
  zoom: number;
  disableZoomOnScroll: boolean;
  enableTrackResize: boolean;
  disableDragging: boolean;
  enableTwoFingerDragging: boolean;
  zoomControl: MapControlPosition | boolean;
  defaultBackgroundColor: string;
};

type MapApi = {
  on(event: string, listener: () => void): MapApi;
  getZoom(): number;
  getCenter(): Coordinates;
  getSize(): Coordinates;
  project(point: Coordinates): Coordinates;
  unproject(point: Coordinates): Coordinates;
  isIdle(): boolean;
  setCenter(center: Coordinates, options?: MapAnimationOptions): MapApi;
  setZoom(zoom: number, options?: MapAnimationOptions): MapApi;
  setLanguage(language: string): MapApi;
  destroy(): void;
};
type MarkerApi = {
  setLabel(options: { text: string }): MarkerApi;
  destroy(): void;
};
type ControlApi = {
  getContainer(): HTMLDivElement;
  destroy(): void;
};
type MapSdk = {
  Map: new (container: string, options: MapOptions) => MapApi;
  Marker: new (map: MapApi, options: { coordinates: Coordinates }) => MarkerApi;
  Control: new (map: MapApi, content: string | HTMLElement, options?: { position: MapControlPosition }) => ControlApi;
};
type MapHost = HTMLDivElement & {
  getMapMetrics?: (pixel?: Coordinates, coordinate?: Coordinates) => {
    zoom: number;
    center: Coordinates;
    size: Coordinates;
    anchor?: Coordinates;
    projected?: Coordinates;
  } | null;
};

declare global {
  interface Window {
    mapgl?: MapSdk;
    primeTwoGisSdkPromise?: Promise<MapSdk>;
  }
}

const SDK_SCRIPT_SELECTOR = 'script[data-prime-two-gis-sdk]';
const key = import.meta.env.PUBLIC_TWO_GIS_MAPGL_KEY?.trim();

function loadSdk(): Promise<MapSdk> {
  if (window.mapgl) return Promise.resolve(window.mapgl);
  if (window.primeTwoGisSdkPromise) return window.primeTwoGisSdkPromise;

  window.primeTwoGisSdkPromise = new Promise<MapSdk>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(SDK_SCRIPT_SELECTOR);
    const script = existingScript || document.createElement('script');
    const isNewScript = !existingScript;
    let timeout = 0;

    const cleanup = () => {
      clearTimeout(timeout);
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };
    const fail = () => {
      cleanup();
      if (isNewScript) script.remove();
      window.primeTwoGisSdkPromise = undefined;
      reject(new Error('sdk-unavailable'));
    };
    const onLoad = () => {
      cleanup();
      if (window.mapgl) resolve(window.mapgl);
      else fail();
    };
    const onError = () => fail();

    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });
    timeout = window.setTimeout(fail, 15000);
    if (isNewScript) {
      script.src = 'https://mapgl.2gis.com/api/js/v1';
      script.async = true;
      script.dataset.primeTwoGisSdk = 'true';
      document.head.append(script);
    }
  });

  return window.primeTwoGisSdkPromise;
}

function createMapHost(host: MapHost) {
  const canvas = host.querySelector<HTMLDivElement>('.contacts-mapgl-canvas')!;
  const fallback = host.querySelector<HTMLIFrameElement>('.contacts-map-fallback')!;
  const status = host.querySelector<HTMLElement>('[data-map-status]')!;
  const help = document.getElementById(host.dataset.helpId || 'prime-2gis-help');
  let map: MapApi | null = null;
  let marker: MarkerApi | null = null;
  let returnControl: ControlApi | null = null;
  let generation = 0;
  let started = false;
  let readinessTimer = 0;
  let observer: IntersectionObserver | null = null;

  const updateMetrics = () => {
    if (!map) return;
    host.dataset.mapZoom = map.getZoom().toFixed(5);
  };
  host.getMapMetrics = (pixel, coordinate) => map ? {
    zoom: map.getZoom(),
    center: map.getCenter(),
    size: map.getSize(),
    anchor: pixel ? map.unproject(pixel) : undefined,
    projected: coordinate ? map.project(coordinate) : undefined,
  } : null;

  const destroyMap = () => {
    clearInterval(readinessTimer);
    readinessTimer = 0;
    returnControl?.destroy();
    returnControl = null;
    marker?.destroy();
    marker = null;
    map?.destroy();
    map = null;
  };

  const showFallback = () => {
    if (host.dataset.mapState === 'fallback') return;
    host.dataset.mapState = 'fallback';
    generation += 1;
    destroyMap();
    canvas.hidden = true;
    status.hidden = false;
    status.textContent = 'Загружаем резервную карту…';
    if (help) help.textContent = 'Показан резервный виджет 2ГИС. Доступны +/− и перемещение; зум колёсиком временно недоступен. Проверьте доступ ключа к Maps или откройте карточку ПРАЙМ.';
    if (host.dataset.authorized !== 'true') {
      status.textContent = 'Карта доступна после подтверждения права использования.';
      return;
    }
    fallback.addEventListener('load', () => { status.hidden = true; }, { once: true });
    fallback.hidden = false;
    fallback.src = fallback.dataset.fallbackSrc || '';
  };

  const onContextLost = () => {
    if (map && ['loading', 'ready'].includes(host.dataset.mapState || '')) showFallback();
  };
  canvas.addEventListener('webglcontextlost', onContextLost, true);

  const initialize = async () => {
    if (started || !host.isConnected) return;
    started = true;
    const current = ++generation;
    host.dataset.mapState = 'loading';
    status.hidden = false;
    status.textContent = 'Загружаем карту 2ГИС…';
    canvas.hidden = false;
    fallback.hidden = true;
    if (!key || host.dataset.authorized !== 'true') {
      showFallback();
      return;
    }
    try {
      const sdk = await loadSdk();
      if (current !== generation || !host.isConnected) return;
      const center = [Number(host.dataset.longitude), Number(host.dataset.latitude)];
      const initialZoom = Number(host.dataset.initialZoom);
      map = new sdk.Map(canvas.id, {
        key,
        center,
        zoom: initialZoom,
        disableZoomOnScroll: false,
        enableTrackResize: true,
        disableDragging: false,
        enableTwoFingerDragging: true,
        zoomControl: 'topRight',
        defaultBackgroundColor: '#eeeee9',
      });
      map.setLanguage('ru');
      marker = new sdk.Marker(map, { coordinates: center });
      marker.setLabel({ text: 'ПРАЙМ' });
      returnControl = new sdk.Control(
        map,
        '<button class="contacts-map-return-control" type="button" aria-label="Вернуть карту к ПРАЙМ">К ПРАЙМ</button>',
        { position: 'topRight' },
      );
      returnControl.getContainer().querySelector<HTMLButtonElement>('.contacts-map-return-control')?.addEventListener('click', () => {
        if (!map || current !== generation) return;
        const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const animation = { animate, duration: animate ? 300 : 0 };
        map.setCenter(center, animation);
        map.setZoom(initialZoom, animation);
      });
      let styleLoaded = false;
      map.on('styleload', () => { styleLoaded = true; });
      map.on('styleloaderror', showFallback);
      map.on('zoom', updateMetrics);
      map.on('moveend', updateMetrics);
      updateMetrics();
      let ticks = 0;
      readinessTimer = window.setInterval(() => {
        if (current !== generation || !map) {
          clearInterval(readinessTimer);
          readinessTimer = 0;
          return;
        }
        ticks += 1;
        if (styleLoaded && map.isIdle()) {
          clearInterval(readinessTimer);
          readinessTimer = 0;
          host.dataset.mapState = 'ready';
          status.hidden = true;
          if (help) help.textContent = 'Колёсико изменяет масштаб. Перетаскивайте карту мышью или одним пальцем; двумя пальцами меняйте масштаб. «К ПРАЙМ» возвращает к салону.';
          updateMetrics();
        } else if (ticks >= 60) {
          showFallback();
        }
      }, 250);
    } catch {
      if (current === generation) showFallback();
    }
  };

  const observe = () => {
    observer?.disconnect();
    observer = null;
    if (!('IntersectionObserver' in window)) {
      void initialize();
      return;
    }
    observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer?.disconnect();
        observer = null;
        void initialize();
      }
    }, { rootMargin: '200px' });
    observer.observe(host);
  };

  const onPageHide = () => {
    generation += 1;
    started = false;
    host.dataset.mapState = 'idle';
    observer?.disconnect();
    observer = null;
    destroyMap();
  };
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) observe();
  };
  const dispose = () => {
    onPageHide();
    canvas.removeEventListener('webglcontextlost', onContextLost, true);
    delete host.getMapMetrics;
  };

  observe();

  return { onPageHide, onPageShow, dispose };
}

const mapHosts = Array.from(document.querySelectorAll<MapHost>('[data-two-gis-map]')).map(createMapHost);
const onPageHide = () => mapHosts.forEach(host => host.onPageHide());
const onPageShow = (event: PageTransitionEvent) => mapHosts.forEach(host => host.onPageShow(event));

if (mapHosts.length) {
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
}

import.meta.hot?.dispose(() => {
  mapHosts.forEach(host => host.dispose());
  window.removeEventListener('pagehide', onPageHide);
  window.removeEventListener('pageshow', onPageShow);
});
