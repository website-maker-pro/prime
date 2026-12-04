"use client"

// Halftone Wordmark Footer — a site footer whose wordmark is set enormous and
// cropped by the bottom edge, printed as a field of halftone dots. Each dot is
// sized by how much of the letter covers its cell, so the type keeps its edges
// at any scale. Move across it and the dots part around the pointer on springs,
// warming in colour as they are pushed off their place; click and a shock ring
// runs through the word. Above it sit the studio line, tracked link columns and
// a back-to-top, separated by a hairline, all over a fine print grain.
//
// One file, React only. A 2D canvas for the dots and the grain, real anchors
// for the links. Every rule in the scoped <style> is .hwf- prefixed and nothing
// is fetched: the faces come from the host page or the fallback stacks.

import * as React from "react"

export interface HalftonePalette {
  /** The footer background. */
  background: string
  /** The dots at rest, and the text. */
  ink: string
  /** The colour a dot warms toward as it is pushed off its place. */
  warm: string
}

export type HalftonePreset = "night" | "paper" | "ember" | "cobalt"

export interface FooterLink {
  label: string
  href?: string
}

export interface FooterColumn {
  title: string
  links: FooterLink[]
}

export interface HalftoneWordmarkFooterProps {
  /** The giant word printed in dots. Lowercase reads best. */
  wordmark?: string
  /** Top-left studio line. */
  label?: string
  /** The muted line under it. */
  meta?: string
  /** Link columns along the top. */
  columns?: FooterColumn[]
  /** Show the back-to-top link. It scrolls the window to 0. Defaults to true. */
  backToTop?: boolean
  /** Starting colours. Defaults to "night". */
  preset?: HalftonePreset
  /** Colour overrides, merged over the preset. */
  palette?: { background?: string; ink?: string; warm?: string }
  /** Distance between dot centres, in CSS px. Defaults to 6. */
  dotGap?: number
  /** How far the pointer pushes, in CSS px. Defaults to 80. */
  radius?: number
  /** How much of the word's cap height hangs below the bottom edge, 0–0.6. Defaults to 0.2. */
  crop?: number
  /** Print grain over everything, 0–1. Defaults to 0.5. */
  grain?: number
  /** Pointer and click response. Defaults to true. */
  interactive?: boolean
  /** Face for the wordmark. Heavy grotesks print best. */
  fontFamily?: string
  /** Weight of the wordmark. Defaults to 800. */
  fontWeight?: number
  /** Face for the small type. */
  monoFamily?: string
  /** Root height. A definite length, never a percentage. */
  height?: string
  /** Extra root class names. */
  className?: string
}

const PRESETS: { [K in HalftonePreset]: HalftonePalette } = {
  night: { background: "#0c0c0b", ink: "#e9e4da", warm: "#e9762b" },
  paper: { background: "#efebe3", ink: "#17150f", warm: "#c2361c" },
  ember: { background: "#160a06", ink: "#f2c48c", warm: "#ff5a1f" },
  cobalt: { background: "#0d1b4d", ink: "#dfe7ff", warm: "#ffcd3c" },
}

const DEFAULT_COLUMNS: FooterColumn[] = []

const SANS_STACK = '"Inter Tight", "Inter Variable", "Inter", "Helvetica Neue", Arial, system-ui, sans-serif'
const MONO_STACK = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace'

// #region halftone
// Pure helpers, lifted out and executed by tests/halftone-wordmark-footer.test.mjs.

/** Hex → [r, g, b] in 0–255, or null for anything that isn't #rgb / #rrggbb. */
export function hwfHex(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || "").trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1]
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

/** Dot radius for a cell coverage in [0, 1]: area-true, so tone stays even. */
export function hwfRadius(coverage: number, gap: number) {
  const c = coverage < 0 ? 0 : coverage > 1 ? 1 : coverage
  return Math.sqrt(c) * gap * 0.56
}

/**
 * One step of a dot's spring back to home, plus the push from a pointer at
 * (px, py) within radius r. Returns [x, y, vx, vy]. Away from the pointer a
 * displaced dot always heads home and comes to rest.
 */
export function hwfStep(
  x: number, y: number, vx: number, vy: number,
  hx: number, hy: number, px: number, py: number, r: number,
) {
  const dx = x - px
  const dy = y - py
  const d2 = dx * dx + dy * dy
  if (r > 0 && d2 < r * r) {
    const d = Math.sqrt(d2) + 0.001
    const f = (1 - d / r) * 2.6
    vx += (dx / d) * f
    vy += (dy / d) * f
  }
  vx = (vx + (hx - x) * 0.05) * 0.84
  vy = (vy + (hy - y) * 0.05) * 0.84
  return [x + vx, y + vy, vx, vy]
}

/** How warm a dot is drawn: 0 at home, 1 once it is `span` px or more away. */
export function hwfWarmth(x: number, y: number, hx: number, hy: number, span: number) {
  const d = Math.hypot(x - hx, y - hy)
  return span > 0 ? Math.min(1, d / span) : 0
}

/** Font size that sets `measured` (width at 100px) to fill `width` exactly. */
export function hwfFitSize(measured: number, width: number) {
  return measured > 0 ? (width / measured) * 100 : 0
}
// #endregion

const HWF_CSS = `
.hwf-root {
  position: relative; width: 100%; overflow: hidden; isolation: isolate;
  background: var(--hwf-bg); color: var(--hwf-ink); -webkit-font-smoothing: antialiased;
  touch-action: pan-y;
}
.site-footer--wordmark { padding-bottom: 0; }
.hwf-root canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; max-width: none; opacity: 0; touch-action: pan-y; }
.hwf-root[data-ready='true'] canvas { opacity: 1; }
.hwf-fallback { position: absolute; bottom: var(--hwf-padding); left: 50%; transform: translateX(-50%); margin: 0; font-family: var(--hwf-face); font-weight: 800; font-size: min(clamp(72px, 24vw, 640px), calc(var(--hwf-height) - 64px - var(--hwf-padding))); letter-spacing: -.04em; line-height: 1; white-space: nowrap; }
.hwf-root[data-ready='true'] .hwf-fallback { visibility: hidden; }
.hwf-top {
  position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1.25fr) repeat(3, minmax(0, 1fr));
  gap: 24px; padding: clamp(22px, 3.4vw, 40px) clamp(20px, 3.4vw, 44px) 0;
  font-family: var(--hwf-mono); font-size: 10.5px; letter-spacing: .18em; text-transform: uppercase; line-height: 1.75;
}
.hwf-brand strong { display: block; font-weight: 500; }
.hwf-brand span { opacity: .7; }
.hwf-col h3 { margin: 0; font: inherit; opacity: .4; font-weight: 500; }
.hwf-col ul { list-style: none; margin: 0; padding: 0; }
.hwf-col a, .hwf-up {
  color: inherit; text-decoration: none; opacity: .78; background: none; border: 0; padding: 0;
  font: inherit; letter-spacing: inherit; text-transform: inherit; cursor: pointer;
  background-image: linear-gradient(currentColor, currentColor); background-size: 0% 1px;
  background-repeat: no-repeat; background-position: 0 100%; transition: opacity .25s ease, background-size .35s cubic-bezier(.2,.7,.1,1);
}
.hwf-col a:hover, .hwf-up:hover { opacity: 1; background-size: 100% 1px; }
.hwf-col a:focus-visible, .hwf-up:focus-visible { outline: 1px solid currentColor; outline-offset: 3px; opacity: 1; }
.hwf-rule {
  position: relative; z-index: 1; display: flex; justify-content: flex-end; align-items: center; gap: 16px;
  margin: clamp(18px, 2.6vw, 30px) clamp(20px, 3.4vw, 44px) 0; padding-top: 12px;
  border-top: 0.5px solid color-mix(in srgb, var(--hwf-ink) 16%, transparent);
  font-family: var(--hwf-mono); font-size: 10.5px; letter-spacing: .18em; text-transform: uppercase;
}
.hwf-root--integrated .hwf-rule { border-top: 0; margin-top: 0; padding-top: 0; }
.hwf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 720px) {
  .hwf-top { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); row-gap: 18px; }
  .hwf-brand { grid-column: 1 / -1; }
}
@media (prefers-reduced-motion: reduce) {
  .hwf-col a, .hwf-up { transition: none; }
}
`

export default function HalftoneWordmarkFooter({
  wordmark = "PRIME",
  label = "ПРАЙМ • ТОМСК",
  meta = "Твой стиль. Твои правила.",
  columns = DEFAULT_COLUMNS,
  backToTop = true,
  preset = "night",
  palette,
  dotGap = 6,
  radius = 80,
  crop = 0.2,
  grain = 0.5,
  interactive = true,
  fontFamily = SANS_STACK,
  fontWeight = 800,
  monoFamily = MONO_STACK,
  height = "560px",
  className = "",
}: HalftoneWordmarkFooterProps) {
  const colors = { ...(PRESETS[preset] || PRESETS.night), ...(palette || {}) }
  const [ready, setReady] = React.useState(false)
  const rootRef = React.useRef(null as HTMLElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const opts = React.useRef({ colors, dotGap, radius, crop, grain, interactive, fontFamily, fontWeight, wordmark })
  opts.current = { colors, dotGap, radius, crop, grain, interactive, fontFamily, fontWeight, wordmark }
  const key = [wordmark, dotGap, crop, grain, fontFamily, fontWeight, colors.background, colors.ink, colors.warm].join("|")

  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let w = 0
    let h = 0
    let dpr = 1
    let px = -1e5
    let py = -1e5
    let pointerUntil = 0
    let raf = 0
    let visible = true
    let observerReady = false
    let awake = true
    let activePointerId: number | null = null
    let activePointerType: string | null = null
    let activeTouchId: number | null = null
    let touchFallbackActive = false
    let lastPointerGesture: { x: number; y: number; t: number } | null = null
    let lastPointerTouch: { x: number; y: number; t: number } | null = null
    let lastTouchGesture: { x: number; y: number; t: number } | null = null
    let ring = { x: 0, y: 0, t: -1 }
    // Flat arrays: x, y, vx, vy, hx, hy, r per dot.
    let dots = new Float32Array(0)
    let count = 0
    let grainTile = null as HTMLCanvasElement | null
    const ink = hwfHex(opts.current.colors.ink) || [233, 228, 218]
    const warm = hwfHex(opts.current.colors.warm) || [233, 118, 43]

    const layout = () => {
      const o = opts.current
      const rect = root.getBoundingClientRect()
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)

      // Set the word once, at a size that fills the width, on a 1x mask.
      const mask = document.createElement("canvas")
      mask.width = w
      mask.height = h
      const m = mask.getContext("2d", { willReadFrequently: true })
      if (!m) return false
      const face = o.fontWeight + " 100px " + o.fontFamily
      m.font = face
      const word = o.wordmark || " "
      const measured = m.measureText(word)
      const c = Math.max(0, Math.min(0.6, o.crop))
      const padding = Math.max(18, Math.min(44, w * 0.025))
      const topRule = root.querySelector(".hwf-rule")
      const reserved = topRule ? topRule.getBoundingClientRect().bottom - rect.top + 24 : 90
      const maxFit = 100 * Math.max(40, h - reserved - padding) / ((measured.actualBoundingBoxAscent || 72) * (1 - c))
      const measuredWidth = Math.max(measured.width, (measured.actualBoundingBoxLeft || 0) + (measured.actualBoundingBoxRight || measured.width))
      const fit = Math.min(hwfFitSize(measuredWidth, Math.max(1, w - padding * 2)), maxFit)
      m.font = o.fontWeight + " " + fit + "px " + o.fontFamily
      const box = m.measureText(word)
      const cap = box.actualBoundingBoxAscent || fit * 0.72
      m.fillStyle = "#000"
      m.textBaseline = "alphabetic"
      m.fillText(word, (w - box.width) / 2, h - padding + cap * c)
      const img = m.getImageData(0, 0, w, h).data

      const gap = Math.max(3, o.dotGap)
      const cols = Math.ceil(w / gap)
      const rows = Math.ceil(h / gap)
      const tmp = []
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          // Coverage: average alpha over a 3×3 sample of the cell.
          let sum = 0
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * gap + ((sx + 0.5) * gap) / 3))
              const y = Math.min(h - 1, Math.floor(gy * gap + ((sy + 0.5) * gap) / 3))
              sum += img[(y * w + x) * 4 + 3]
            }
          }
          const cov = sum / (9 * 255)
          if (cov < 0.06) continue
          const hx = gx * gap + gap / 2
          const hy = gy * gap + gap / 2
          tmp.push(hx, hy, 0, 0, hx, hy, hwfRadius(cov, gap))
        }
      }
      dots = new Float32Array(tmp)
      count = tmp.length / 7

      // A fixed tile of print grain, drawn once and laid over every frame.
      grainTile = null
      if (o.grain > 0) {
        grainTile = document.createElement("canvas")
        grainTile.width = 256
        grainTile.height = 256
        const g = grainTile.getContext("2d")
        if (g) {
          const id = g.createImageData(256, 256)
          for (let i = 0; i < id.data.length; i += 4) {
            const v = Math.random() * 255
            id.data[i] = id.data[i + 1] = id.data[i + 2] = v
            id.data[i + 3] = Math.random() < 0.5 ? 0 : 255
          }
          g.putImageData(id, 0, 0)
        }
      }
      awake = true
      return true
    }

    const draw = (now: number) => {
      const o = opts.current
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = o.colors.background
      ctx.fillRect(0, 0, w, h)

      const r = o.interactive ? Math.max(0, o.radius) : 0
      const pointerX = o.interactive && pointerUntil > now ? px : -1e5
      const pointerY = o.interactive && pointerUntil > now ? py : -1e5
      const ringAge = ring.t < 0 ? 1e9 : now - ring.t
      const ringR = ringAge * 0.9
      let moving = false
      for (let i = 0; i < count; i++) {
        const j = i * 7
        let x = dots[j]
        let y = dots[j + 1]
        let vx = dots[j + 2]
        let vy = dots[j + 3]
        const hx = dots[j + 4]
        const hy = dots[j + 5]
        if (ringAge < 900) {
          const dx = hx - ring.x
          const dy = hy - ring.y
          const d = Math.sqrt(dx * dx + dy * dy) + 0.001
          const band = 1 - Math.min(1, Math.abs(d - ringR) / 26)
          if (band > 0) {
            const f = band * 3.2 * (1 - ringAge / 900)
            vx += (dx / d) * f
            vy += (dy / d) * f
          }
        }
        const s = hwfStep(x, y, vx, vy, hx, hy, pointerX, pointerY, r)
        x = s[0]
        y = s[1]
        vx = s[2]
        vy = s[3]
        if (Math.abs(vx) + Math.abs(vy) > 0.02 || Math.abs(x - hx) + Math.abs(y - hy) > 0.05) moving = true
        else {
          x = hx
          y = hy
          vx = 0
          vy = 0
        }
        dots[j] = x
        dots[j + 1] = y
        dots[j + 2] = vx
        dots[j + 3] = vy
        const k = hwfWarmth(x, y, hx, hy, 28)
        ctx.fillStyle =
          k > 0.02
            ? "rgb(" +
              Math.round(ink[0] + (warm[0] - ink[0]) * k) + "," +
              Math.round(ink[1] + (warm[1] - ink[1]) * k) + "," +
              Math.round(ink[2] + (warm[2] - ink[2]) * k) + ")"
            : o.colors.ink
        ctx.beginPath()
        ctx.arc(x, y, dots[j + 6], 0, 6.2832)
        ctx.fill()
      }

      if (grainTile && o.grain > 0) {
        ctx.globalAlpha = Math.min(1, o.grain) * 0.09
        ctx.globalCompositeOperation = "overlay"
        const pattern = ctx.createPattern(grainTile, "repeat")
        if (pattern) {
          ctx.fillStyle = pattern
          ctx.fillRect(0, 0, w, h)
        }
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = "source-over"
      }
      // Sleep once everything is home and nothing is pushing.
      awake = moving || ringAge < 900 || (o.interactive && pointerUntil > now)
    }

    const loop = (now: number) => {
      raf = 0
      if (!visible || document.hidden) return
      draw(now)
      if (awake) raf = requestAnimationFrame(loop)
    }
    const wake = (checkViewport = false) => {
      awake = true
      if (checkViewport && !observerReady) visible = isInViewport()
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop)
    }

    const toLocal = (clientX: number, clientY: number): [number, number] => {
      const b = canvas.getBoundingClientRect()
      return [clientX - b.left, clientY - b.top]
    }
    const isInViewport = () => {
      const b = root.getBoundingClientRect()
      return b.bottom > 0 && b.right > 0 && b.top < window.innerHeight && b.left < window.innerWidth
    }
    const isInteractiveTarget = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest("a, button"))
    const isRecent = (
      gesture: { x: number; y: number; t: number } | null,
      x: number,
      y: number,
      within: number,
    ) => Boolean(gesture && performance.now() - gesture.t < within && Math.hypot(gesture.x - x, gesture.y - y) < 28)
    const clearPointer = () => {
      px = -1e5
      py = -1e5
      pointerUntil = 0
      wake()
    }
    const releaseActivePointer = (cancelled = false) => {
      const pointerId = activePointerId
      activePointerId = null
      activePointerType = null
      activeTouchId = null
      touchFallbackActive = false
      if (pointerId !== null && root.hasPointerCapture?.(pointerId)) {
        try { root.releasePointerCapture(pointerId) } catch { /* Native scrolling may already have dropped capture. */ }
      }
      if (cancelled) ring.t = -1
      clearPointer()
    }
    const finishPointer = (e: PointerEv, cancelled = false) => {
      if (activePointerId !== e.pointerId) return
      lastPointerGesture = { x: e.clientX, y: e.clientY, t: performance.now() }
      releaseActivePointer(cancelled)
    }
    // All input paths arrive here so a physical press always starts the same wave.
    const launchWave = (clientX: number, clientY: number) => {
      if (!opts.current.interactive) return false
      const p = toLocal(clientX, clientY)
      px = p[0]
      py = p[1]
      const now = performance.now()
      pointerUntil = now + 120
      ring = { x: p[0], y: p[1], t: now }
      // A direct tap can precede IntersectionObserver's first callback. This
      // checks bounds without bypassing the hidden-tab safeguard in wake().
      wake(true)
      return true
    }
    const onMove = (e: PointerEv) => {
      if (!opts.current.interactive) return
      // Touch WebViews can synthesize a stationary mouse after releasing a finger.
      if (e.pointerType === "mouse" && window.matchMedia("(pointer: coarse)").matches) return
      if (!e.isPrimary || (e.pointerType === "touch" && activePointerId !== e.pointerId)) return
      if (activePointerId !== null && activePointerId !== e.pointerId) return
      const p = toLocal(e.clientX, e.clientY)
      px = p[0]
      py = p[1]
      pointerUntil = performance.now() + 120
      wake()
    }
    const onLeave = () => {
      if (activePointerId !== null) return
      clearPointer()
    }
    const onDown = (e: PointerEv) => {
      if (!opts.current.interactive || !e.isPrimary) return
      if (isInteractiveTarget(e.target)) return
      activePointerId = e.pointerId
      activePointerType = e.pointerType
      const gesture = { x: e.clientX, y: e.clientY, t: performance.now() }
      lastPointerGesture = gesture
      if (e.pointerType === "touch") lastPointerTouch = gesture
      launchWave(e.clientX, e.clientY)
      try { root.setPointerCapture(e.pointerId) } catch { /* Older touch implementations can still bubble up/cancel. */ }
    }
    const onTouchStart = (e: TouchEvent) => {
      if (!opts.current.interactive || isInteractiveTarget(e.target)) return
      const touch = e.changedTouches.item(0)
      if (!touch || (activeTouchId !== null && activeTouchId !== touch.identifier)) return
      activeTouchId = touch.identifier
      // PointerEvent fires before touchstart where it is supported. Do not create
      // a second ring for that finger, but allow the next quick tap normally.
      if (isRecent(lastPointerTouch, touch.clientX, touch.clientY, 140)) {
        touchFallbackActive = false
        return
      }
      touchFallbackActive = launchWave(touch.clientX, touch.clientY)
      if (touchFallbackActive) {
        lastTouchGesture = { x: touch.clientX, y: touch.clientY, t: performance.now() }
      }
    }
    const finishTouch = (e: TouchEvent, cancelled = false) => {
      const touch = Array.from(e.changedTouches).find((item) => item.identifier === activeTouchId)
      if (!touch) return
      const wasFallback = touchFallbackActive
      activeTouchId = null
      if (activePointerType === "touch" && activePointerId !== null) {
        lastPointerGesture = { x: touch.clientX, y: touch.clientY, t: performance.now() }
        releaseActivePointer(cancelled)
        return
      }
      touchFallbackActive = false
      if (wasFallback) {
        lastTouchGesture = { x: touch.clientX, y: touch.clientY, t: performance.now() }
        if (cancelled) ring.t = -1
        clearPointer()
      }
    }
    const onClick = (e: MouseEvent) => {
      if (!opts.current.interactive || isInteractiveTarget(e.target)) return
      // A compatibility click follows pointer/touch in many WebViews. It is a
      // fallback only, never a second wave; standalone fast clicks still launch.
      if (isRecent(lastPointerGesture, e.clientX, e.clientY, 750) || isRecent(lastTouchGesture, e.clientX, e.clientY, 750)) return
      launchWave(e.clientX, e.clientY)
      // A click-only browser has no later pointerup to clear the repulsion point.
      clearPointer()
    }
    const onTouchCancel = (e: TouchEvent) => finishTouch(e, true)

    if (!layout()) {
      setReady(false)
      return
    }
    draw(performance.now())
    setReady(true)
    wake()

    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)
    root.addEventListener("pointerdown", onDown)
    root.addEventListener("pointerup", finishPointer)
    const onPointerCancel = (e: PointerEv) => finishPointer(e, true)
    const onLostPointerCapture = (e: PointerEv) => finishPointer(e, true)
    root.addEventListener("pointercancel", onPointerCancel)
    root.addEventListener("lostpointercapture", onLostPointerCapture)
    // These native listeners deliberately remain passive: a swipe must keep
    // scrolling the page, while touchend/cancel still clear any saved point.
    root.addEventListener("touchstart", onTouchStart, { passive: true })
    root.addEventListener("touchend", finishTouch, { passive: true })
    root.addEventListener("touchcancel", onTouchCancel, { passive: true })
    root.addEventListener("click", onClick)
    // Pointer capture normally sends the terminal event to `root`; window covers
    // browsers that drop capture as a native page scroll begins.
    const onWindowPointerUp = (e: PointerEv) => finishPointer(e)
    const onWindowPointerCancel = (e: PointerEv) => finishPointer(e, true)
    window.addEventListener("pointerup", onWindowPointerUp, { passive: true })
    window.addEventListener("pointercancel", onWindowPointerCancel, { passive: true })
    const resize = () => {
      if (layout()) {
        setReady(true)
        wake()
      } else {
        setReady(false)
      }
    }
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null
    ro?.observe(root)
    if (!ro) window.addEventListener("resize", resize)
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((entries) => {
      observerReady = true
      visible = entries[0] ? entries[0].isIntersecting : true
      if (visible) wake()
      else { cancelAnimationFrame(raf); raf = 0 }
    }) : null
    io?.observe(root)
    const visibility = () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0 }
      else wake(!observerReady)
    }
    document.addEventListener("visibilitychange", visibility)
    // A web font that lands late re-sets the word in its real face.
    let alive = true
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!alive) return
        layout()
        wake()
      })
    }

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro?.disconnect()
      io?.disconnect()
      window.removeEventListener("resize", resize)
      document.removeEventListener("visibilitychange", visibility)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
      root.removeEventListener("pointerdown", onDown)
      root.removeEventListener("pointerup", finishPointer)
      root.removeEventListener("pointercancel", onPointerCancel)
      root.removeEventListener("lostpointercapture", onLostPointerCapture)
      root.removeEventListener("touchstart", onTouchStart)
      root.removeEventListener("touchend", finishTouch)
      root.removeEventListener("touchcancel", onTouchCancel)
      root.removeEventListener("click", onClick)
      window.removeEventListener("pointerup", onWindowPointerUp)
      window.removeEventListener("pointercancel", onWindowPointerCancel)
    }
  }, [key])

  const toTop = () => {
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" })
  }

  return (
    <section
      ref={rootRef}
      className={"hwf-root " + className}
      data-ready={ready ? "true" : "false"}
      aria-label="PRIME — интерактивная надпись"
      style={
        {
          height,
          "--hwf-height": height,
          "--hwf-padding": "clamp(18px, 2.5vw, 44px)",
          "--hwf-bg": colors.background,
          "--hwf-ink": colors.ink,
          "--hwf-mono": monoFamily,
          "--hwf-face": fontFamily,
        } as React.CSSProperties
      }
    >
      <style>{HWF_CSS}</style>
      <canvas ref={canvasRef} aria-hidden="true" />
      <span className="hwf-fallback" aria-hidden="true">{wordmark}</span>
      <span className="hwf-sr">{wordmark}</span>
      {(label || meta || columns.length > 0) && <div className="hwf-top" style={columns.length ? undefined : { gridTemplateColumns: "1fr" }}>
        <div className="hwf-brand">
          <strong>{label}</strong>
          <span>{meta}</span>
        </div>
        {columns.map((col) => (
          <nav className="hwf-col" key={col.title} aria-label={col.title}>
            <h3>{col.title}</h3>
            <ul>
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.href ? <a href={l.href}>{l.label}</a> : <span>{l.label}</span>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>}
      <div className="hwf-rule">
        {backToTop ? (
          <button type="button" className="hwf-up" onClick={toTop}>
            Наверх ↑
          </button>
        ) : null}
      </div>
    </section>
  )
}

type PointerEv = PointerEvent
