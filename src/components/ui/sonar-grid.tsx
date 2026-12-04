import * as React from 'react';
import './sonar-grid.css';

export interface SonarGridProps extends React.ComponentPropsWithoutRef<'div'> {
  /** Distance between dots in CSS pixels. */
  spacing?: number;
  /** Dot radius at rest, in CSS pixels. */
  dotRadius?: number;
  /** Resting dot opacity (0–1). Dots on a wavefront go to 1. */
  baseOpacity?: number;
  /** Any CSS color. Defaults to the inherited foreground color. */
  color?: string;
  /** Seconds between ambient pings. Set 0 to disable them. */
  pingEvery?: number;
  /** Wavefront speed in CSS pixels per second. */
  speed?: number;
  /** Thickness of the wavefront in CSS pixels. */
  ringWidth?: number;
  /** How much a dot grows at the wave peak (0 = no growth, 2 = triple size). */
  amplitude?: number;
  /** Emit a ping where the user taps or clicks. */
  interactive?: boolean;
  /** Maximum simultaneous rings. Older rings are dropped first. */
  maxRings?: number;
  /** Start with one ring already mid-expansion when the field first enters view. */
  seedPing?: boolean;
  /** Where pings may spawn, as fractions of the currently visible canvas band: [x0, y0, x1, y1]. */
  pingArea?: [number, number, number, number];
  /** Keep the canvas raster to the host's visible viewport band rather than its full height. */
  viewportBounded?: boolean;
  /** Selector for the element that should emit interaction pings. Defaults to the host. */
  interactionTarget?: string;
  /** On primary touch-only devices, keep ambient pings but ignore all interaction pings. */
  touchAmbientOnly?: boolean;
}

type Ring = {
  x: number;
  y: number;
  born: number;
};

type Options = Required<Pick<SonarGridProps,
  'spacing' | 'dotRadius' | 'baseOpacity' | 'pingEvery' | 'speed' | 'ringWidth' |
  'amplitude' | 'interactive' | 'maxRings' | 'seedPing' | 'pingArea' | 'viewportBounded' | 'touchAmbientOnly'
>>;

const TAU = Math.PI * 2;
const FRAME_MS = 1000 / 30;
const DEFAULT_PING_AREA: [number, number, number, number] = [0.15, 0.2, 0.85, 0.8];

function finite(value: number | undefined, fallback: number) {
  return Number.isFinite(value) ? (value as number) : fallback;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function pingBounds(area: [number, number, number, number]): [number, number, number, number] {
  const x0 = clamp(finite(area[0], DEFAULT_PING_AREA[0]), 0, 1);
  const y0 = clamp(finite(area[1], DEFAULT_PING_AREA[1]), 0, 1);
  const x1 = clamp(finite(area[2], DEFAULT_PING_AREA[2]), 0, 1);
  const y1 = clamp(finite(area[3], DEFAULT_PING_AREA[3]), 0, 1);
  return [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
}

function makeOptions(props: Pick<SonarGridProps,
  'spacing' | 'dotRadius' | 'baseOpacity' | 'pingEvery' | 'speed' | 'ringWidth' |
  'amplitude' | 'interactive' | 'maxRings' | 'seedPing' | 'pingArea' | 'viewportBounded' | 'touchAmbientOnly'
>): Options {
  const bounds = pingBounds(props.pingArea ?? DEFAULT_PING_AREA);
  return {
    spacing: Math.max(4, finite(props.spacing, 26)),
    dotRadius: Math.max(0.1, finite(props.dotRadius, 1.4)),
    baseOpacity: clamp(finite(props.baseOpacity, 0.28), 0, 1),
    pingEvery: Math.max(0, finite(props.pingEvery, 2.4)),
    speed: Math.max(1, finite(props.speed, 260)),
    ringWidth: Math.max(0.1, finite(props.ringWidth, 90)),
    amplitude: Math.max(0, finite(props.amplitude, 2.2)),
    interactive: props.interactive ?? true,
    maxRings: Math.max(0, Math.floor(finite(props.maxRings, 6))),
    seedPing: props.seedPing ?? true,
    pingArea: bounds,
    viewportBounded: props.viewportBounded ?? true,
    touchAmbientOnly: props.touchAmbientOnly ?? false,
  };
}

/**
 * Decorative, two-pass canvas dot field. Its canvas is rasterized only for the
 * portion of the host currently inside the viewport, while wave coordinates
 * remain relative to the full host so scrolls never reset the pattern.
 */
export const SonarGrid = React.forwardRef<HTMLDivElement, SonarGridProps>(function SonarGrid(
  {
    spacing = 26,
    dotRadius = 1.4,
    baseOpacity = 0.28,
    color,
    pingEvery = 2.4,
    speed = 260,
    ringWidth = 90,
    amplitude = 2.2,
    interactive = true,
    maxRings = 6,
    seedPing = true,
    pingArea = DEFAULT_PING_AREA,
    viewportBounded = true,
    interactionTarget,
    touchAmbientOnly = false,
    className = '',
    children,
    style,
    ...rest
  },
  forwardedRef,
) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const ringsRef = React.useRef<Ring[]>([]);
  const emitClientPointRef = React.useRef<(x: number, y: number, now: number) => void>(() => {});
  const refreshRef = React.useRef<() => void>(() => {});
  const optionsRef = React.useRef<Options>(makeOptions({
    spacing, dotRadius, baseOpacity, pingEvery, speed, ringWidth, amplitude,
    interactive, maxRings, seedPing, pingArea, viewportBounded, touchAmbientOnly,
  }));

  optionsRef.current = makeOptions({
    spacing, dotRadius, baseOpacity, pingEvery, speed, ringWidth, amplitude,
    interactive, maxRings, seedPing, pingArea, viewportBounded, touchAmbientOnly,
  });

  const setHost = React.useCallback((node: HTMLDivElement | null) => {
    hostRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const touchOnlyInput = window.matchMedia?.('(hover: none) and (pointer: coarse)');
    let isReduced = reducedMotion?.matches ?? false;
    let width = 0;
    let hostHeight = 0;
    let bandTop = 0;
    let bandHeight = 0;
    let dpr = 1;
    let visible = false;
    let geometryDirty = true;
    let geometryReady = false;
    let seeded = false;
    let stroke = '';
    let nextPing = Number.POSITIVE_INFINITY;
    let raf = 0;
    let timer = 0;
    let lastPaint = -FRAME_MS;

    const readColor = () => {
      stroke = getComputedStyle(canvas).color || 'currentColor';
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      if (timer) window.clearTimeout(timer);
      raf = 0;
      timer = 0;
    };

    const schedule = (delay = 0) => {
      if (!visible || document.hidden || raf || timer) return;
      const queueFrame = () => {
        timer = 0;
        if (!visible || document.hidden || raf) return;
        raf = requestAnimationFrame(tick);
      };
      if (delay > 0) timer = window.setTimeout(queueFrame, Math.max(0, delay));
      else queueFrame();
    };

    const wake = (immediate = true) => {
      if (!visible || document.hidden) return;
      if (immediate && timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      schedule(immediate ? 0 : FRAME_MS);
    };

    const addRing = (x: number, y: number, born: number) => {
      const options = optionsRef.current;
      if (options.maxRings <= 0) return;
      readColor();
      const rings = ringsRef.current;
      rings.push({ x, y, born });
      while (rings.length > options.maxRings) rings.shift();
    };

    const measure = () => {
      geometryDirty = false;
      const rect = host.getBoundingClientRect();
      const viewportHeight = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
      const nextWidth = Math.max(0, rect.width);
      const nextHostHeight = Math.max(0, rect.height);
      const inViewport = rect.bottom > 0 && rect.top < viewportHeight && rect.right > 0 && rect.left < window.innerWidth;
      const options = optionsRef.current;
      const nextBandTop = options.viewportBounded ? clamp(-rect.top, 0, nextHostHeight) : 0;
      const nextBandBottom = options.viewportBounded
        ? clamp(viewportHeight - rect.top, 0, nextHostHeight)
        : nextHostHeight;
      const nextBandHeight = Math.min(viewportHeight, Math.max(0, nextBandBottom - nextBandTop));
      const isTouch = (window.matchMedia?.('(pointer: coarse)').matches ?? false) || navigator.maxTouchPoints > 0;
      const nextDpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1 : 1.5);

      width = nextWidth;
      hostHeight = nextHostHeight;
      bandTop = nextBandTop;
      bandHeight = nextBandHeight;
      dpr = nextDpr;
      visible = inViewport && width > 0 && bandHeight > 0;
      geometryReady = visible;

      host.style.setProperty('--sonar-grid-canvas-top', `${bandTop}px`);
      host.style.setProperty('--sonar-grid-canvas-height', `${Math.max(1, bandHeight)}px`);

      const pixelWidth = Math.max(1, Math.round(width * dpr));
      const pixelHeight = Math.max(1, Math.round(Math.max(1, bandHeight) * dpr));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      if (!geometryReady) return;

      const options = optionsRef.current;
      const lifetimeHeight = options.viewportBounded ? bandHeight : hostHeight;
      const lifetime = (Math.hypot(width, lifetimeHeight) + options.ringWidth) / options.speed;
      ringsRef.current = ringsRef.current.filter((ring) => (now - ring.born) / 1000 < lifetime);
      if (ringsRef.current.length > options.maxRings) {
        ringsRef.current.splice(0, ringsRef.current.length - options.maxRings);
      }

      const live = isReduced ? [] : ringsRef.current.map((ring) => {
        const age = (now - ring.born) / 1000;
        const radius = age * options.speed;
        return {
          x: ring.x,
          y: ring.y,
          radius,
          reach: radius + options.ringWidth,
          fade: 1 - age / lifetime,
        };
      });

      context.clearRect(0, 0, width, bandHeight);
      context.fillStyle = stroke;

      const cols = Math.ceil(width / options.spacing) + 1;
      const rows = Math.ceil(hostHeight / options.spacing) + 1;
      const offsetX = (width - (cols - 1) * options.spacing) / 2;
      const offsetY = (hostHeight - (rows - 1) * options.spacing) / 2;
      const firstRow = Math.max(0, Math.ceil((bandTop - options.dotRadius - offsetY) / options.spacing));
      const lastRow = Math.min(rows - 1, Math.floor((bandTop + bandHeight + options.dotRadius - offsetY) / options.spacing));
      const hot: number[] = [];

      // Pass 1: all resting dots share one path and one fill operation.
      context.globalAlpha = options.baseOpacity;
      context.beginPath();
      for (let column = 0; column < cols; column += 1) {
        const x = offsetX + column * options.spacing;
        for (let row = firstRow; row <= lastRow; row += 1) {
          const globalY = offsetY + row * options.spacing;
          let energy = 0;
          for (const ring of live) {
            const dx = x - ring.x;
            const dy = globalY - ring.y;
            if (Math.abs(dx) > ring.reach || Math.abs(dy) > ring.reach) continue;
            const distance = Math.abs(Math.hypot(dx, dy) - ring.radius);
            if (distance >= options.ringWidth) continue;
            const t = 1 - distance / options.ringWidth;
            const intensity = t * t * (3 - 2 * t) * ring.fade;
            if (intensity > energy) energy = intensity;
          }
          const localY = globalY - bandTop;
          if (energy < 0.01) {
            context.moveTo(x + options.dotRadius, localY);
            context.arc(x, localY, options.dotRadius, 0, TAU);
          } else {
            hot.push(x, localY, energy);
          }
        }
      }
      context.fill();

      // Pass 2: only wavefront dots receive their individual alpha and radius.
      for (let index = 0; index < hot.length; index += 3) {
        const intensity = hot[index + 2] ?? 0;
        context.globalAlpha = options.baseOpacity + (1 - options.baseOpacity) * intensity;
        context.beginPath();
        context.arc(
          hot[index] ?? 0,
          hot[index + 1] ?? 0,
          options.dotRadius * (1 + options.amplitude * intensity),
          0,
          TAU,
        );
        context.fill();
      }
      context.globalAlpha = 1;
      canvas.dataset.ready = 'true';
    };

    const spawnVisiblePing = (now: number, seed = false) => {
      const [x0, y0, x1, y1] = optionsRef.current.pingArea;
      const xFraction = seed ? x0 + (x1 - x0) * 0.68 : x0 + Math.random() * (x1 - x0);
      const yFraction = seed ? y0 + (y1 - y0) * 0.34 : y0 + Math.random() * (y1 - y0);
      addRing(width * xFraction, bandTop + bandHeight * yFraction, now - (seed ? 500 : 0));
    };

    function tick(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      if (geometryDirty) measure();
      if (!geometryReady || !visible) return;

      if (!isReduced && now - lastPaint < FRAME_MS) {
        schedule(FRAME_MS - (now - lastPaint));
        return;
      }

      const options = optionsRef.current;
      if (isReduced) {
        ringsRef.current = [];
        draw(now);
        lastPaint = now;
        return;
      }

      if (!seeded) {
        seeded = true;
        if (options.seedPing) spawnVisiblePing(now, true);
      }
      if (options.pingEvery > 0 && now >= nextPing) {
        spawnVisiblePing(now);
        nextPing = now + options.pingEvery * 1000;
      }
      draw(now);
      lastPaint = now;

      if (ringsRef.current.length > 0) schedule(FRAME_MS);
      else if (options.pingEvery > 0) schedule(Math.max(0, nextPing - now));
    }

    const refresh = () => {
      const options = optionsRef.current;
      readColor();
      geometryDirty = true;
      const now = performance.now();
      nextPing = options.pingEvery > 0
        ? Math.min(nextPing, now + options.pingEvery * 1000)
        : Number.POSITIVE_INFINITY;
      wake();
    };

    emitClientPointRef.current = (clientX, clientY, now) => {
      const options = optionsRef.current;
      if (!options.interactive || isReduced || (options.touchAmbientOnly && touchOnlyInput?.matches)) return;
      const rect = host.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return;
      addRing(clientX - rect.left, clientY - rect.top, now);
      wake();
    };
    refreshRef.current = refresh;

    const onResize = () => {
      geometryDirty = true;
      wake();
    };
    const onScroll = () => {
      geometryDirty = true;
      if (typeof IntersectionObserver === 'undefined') measure();
      wake();
    };
    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else {
        geometryDirty = true;
        wake();
      }
    };
    const onReducedMotionChange = () => {
      isReduced = reducedMotion?.matches ?? false;
      if (isReduced) ringsRef.current = [];
      geometryDirty = true;
      wake();
    };

    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    const intersectionObserver = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
        visible = Boolean(
          entry?.isIntersecting
          && entry.intersectionRect.width > 0
          && entry.intersectionRect.height > 0,
        );
        geometryDirty = true;
        if (visible) wake();
        else stop();
      }, { threshold: [0, 0.00001] });

    readColor();
    measure();
    nextPing = performance.now() + optionsRef.current.pingEvery * 1000;
    resizeObserver?.observe(host);
    intersectionObserver?.observe(host);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotion?.addEventListener?.('change', onReducedMotionChange);
    wake();

    return () => {
      stop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.visualViewport?.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotion?.removeEventListener?.('change', onReducedMotionChange);
      delete canvas.dataset.ready;
      emitClientPointRef.current = () => {};
      refreshRef.current = () => {};
    };
  }, []);

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let target: HTMLElement | null = host;
    if (interactionTarget) {
      try {
        target = document.querySelector<HTMLElement>(interactionTarget) ?? host;
      } catch {
        target = host;
      }
    }

    let lastInput = { x: Number.NaN, y: Number.NaN, at: -Infinity };
    const emit = (x: number, y: number) => {
      const now = performance.now();
      const dx = x - lastInput.x;
      const dy = y - lastInput.y;
      if (now - lastInput.at < 800 && dx * dx + dy * dy < 1024) return;
      lastInput = { x, y, at: now };
      emitClientPointRef.current(x, y, now);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType !== 'touch') return;
      emit(event.clientX, event.clientY);
    };
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (touch) emit(touch.clientX, touch.clientY);
    };
    const onClick = (event: MouseEvent) => emit(event.clientX, event.clientY);

    target.addEventListener('pointerdown', onPointerDown, { passive: true });
    target.addEventListener('touchstart', onTouchStart, { passive: true });
    target.addEventListener('click', onClick, { passive: true });
    return () => {
      target?.removeEventListener('pointerdown', onPointerDown);
      target?.removeEventListener('touchstart', onTouchStart);
      target?.removeEventListener('click', onClick);
    };
  }, [interactionTarget]);

  React.useEffect(() => {
    refreshRef.current();
  }, [
    spacing, dotRadius, baseOpacity, color, pingEvery, speed, ringWidth,
    amplitude, interactive, maxRings, seedPing, pingArea, viewportBounded, touchAmbientOnly,
  ]);

  const componentStyle = {
    ...style,
    '--sonar-grid-spacing': `${optionsRef.current.spacing}px`,
    '--sonar-grid-dot-radius': `${optionsRef.current.dotRadius}px`,
    '--sonar-grid-base-opacity': `${optionsRef.current.baseOpacity}`,
    '--sonar-grid-color': color ?? 'currentColor',
  } as React.CSSProperties;

  return (
    <div
      {...rest}
      ref={setHost}
      data-slot="sonar-grid"
      className={`sonar-grid${className ? ` ${className}` : ''}`}
      style={componentStyle}
    >
      <canvas ref={canvasRef} className="sonar-grid__canvas" aria-hidden="true" />
      <div className="sonar-grid__fallback" aria-hidden="true" />
      {children}
    </div>
  );
});

SonarGrid.displayName = 'SonarGrid';

export default SonarGrid;
