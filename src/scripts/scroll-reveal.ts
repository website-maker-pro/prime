const BACKGROUND_DURATION = 810;
const TARGET_DURATIONS = {
  title: 470,
  text: 470,
  body: 590,
  media: 770,
  fade: 590,
} as const;
const TARGET_LEAD_MINIMUM = 24;
const SCENE_VIEWPORT_PORTION = 0.2;
const STAGGER_STEP = 90;
const MAX_STAGGER = 360;

type RevealKind = keyof typeof TARGET_DURATIONS;

type SceneState = {
  scene: HTMLElement;
  candidates: Set<HTMLElement>;
  started: boolean;
  initiallyVisible: boolean;
  passed: boolean;
  done: boolean;
  startTime: number;
  doneTimer: number | null;
};

type TargetState = {
  scene: SceneState;
  kind: RevealKind;
};

const scenesByElement = new WeakMap<HTMLElement, SceneState>();
const targetStates = new WeakMap<HTMLElement, TargetState>();
const scenes = new Set<SceneState>();
const pending = new Set<HTMLElement>();
const seen = new WeakSet<HTMLElement>();
const finishTimers = new Map<HTMLElement, number>();

let sceneObserver: IntersectionObserver | null = null;
let targetObserver: IntersectionObserver | null = null;
let observersReady = false;
let observerAttempted = false;
let eventsReady = false;
let bootstrapped = false;
let wakeFrame: number | null = null;
let rebuildOnWake = false;
let scrollSafetyTimer: number | null = null;
let staticRelease: (() => void) | null = null;
let reducedMotion: MediaQueryList | null = null;

function now() {
  return window.performance.now();
}

function viewportHeight() {
  return Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
}

function sceneLead() {
  return Math.round(viewportHeight() * SCENE_VIEWPORT_PORTION);
}

function targetLead() {
  return Math.max(TARGET_LEAD_MINIMUM, sceneLead());
}

function isReducedMotion() {
  return reducedMotion?.matches ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isHidden(target: HTMLElement) {
  return Boolean(target.closest('[hidden]'));
}

function isOnScreen(target: Element) {
  const rect = target.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < viewportHeight();
}

function hasPassedAbove(target: Element) {
  return target.getBoundingClientRect().bottom <= 0;
}

function inDocumentOrder(first: HTMLElement, second: HTMLElement) {
  if (first === second) return 0;
  return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

function getKind(target: HTMLElement): RevealKind {
  const declared = target.dataset.revealKind;
  if (declared === 'title' || declared === 'text' || declared === 'media' || declared === 'body' || declared === 'fade') {
    return declared;
  }

  let kind: RevealKind = 'body';
  const className = typeof target.className === 'string' ? target.className : '';
  if (target.dataset.reveal === 'fade') kind = 'fade';
  else if (target.matches('img, picture, video, figure') || target.querySelector('img, picture, video, canvas')
    || /(?:gallery|media|image|photo)/i.test(className)) kind = 'media';
  else if (target.matches('h1, h2, h3, h4, h5, h6') || target.querySelector('h1, h2')) kind = 'title';
  else if (target.matches('p') || /(?:intro|copy|caption|eyebrow|summary)/i.test(className)) kind = 'text';

  target.dataset.revealKind = kind;
  return kind;
}

function revealDelay(state: TargetState, stagger: number) {
  const baseDelay = state.kind === 'title' ? 145 : state.kind === 'text' ? 235 : 290;
  // The initial scene handoff expires, but a newly admitted batch still cascades.
  // A long price list cannot consume an ever-growing queue across scrolls.
  return Math.max(0, Math.round(baseDelay - (now() - state.scene.startTime))) + stagger;
}

function clearTargetTimer(target: HTMLElement) {
  const timer = finishTimers.get(target);
  if (timer !== undefined) window.clearTimeout(timer);
  finishTimers.delete(target);
}

function finishTarget(target: HTMLElement, zeroDelay = false) {
  clearTargetTimer(target);
  pending.delete(target);
  targetObserver?.unobserve(target);
  const state = targetStates.get(target);
  state?.scene.candidates.delete(target);
  seen.add(target);
  targetStates.delete(target);
  target.classList.remove('reveal-ready');
  target.classList.add('is-visible', 'is-reveal-done');
  if (zeroDelay) target.style.setProperty('--reveal-delay', '0ms');
  target.dataset.revealPhase = 'done';
}

function finishScene(state: SceneState) {
  if (state.doneTimer !== null) window.clearTimeout(state.doneTimer);
  state.doneTimer = null;
  state.started = true;
  state.passed = true;
  state.done = true;
  state.scene.classList.add('scene-reveal-ready', 'is-scene-visible', 'is-scene-done');
  sceneObserver?.unobserve(state.scene);
  for (const target of Array.from(state.candidates)) finishTarget(target, true);
  state.candidates.clear();
}

function completeScene(state: SceneState) {
  state.doneTimer = null;
  state.done = true;
  state.scene.classList.add('is-scene-done');
}

function showTarget(target: HTMLElement, stagger: number) {
  const state = targetStates.get(target);
  if (!state || !state.scene.started || !pending.has(target)) return;

  pending.delete(target);
  targetObserver?.unobserve(target);
  const delay = isReducedMotion() ? 0 : revealDelay(state, stagger);
  target.style.setProperty('--reveal-delay', `${delay}ms`);
  target.dataset.revealPhase = 'showing';
  target.classList.add('is-visible');
  seen.add(target);
  finishTimers.set(target, window.setTimeout(
    () => finishTarget(target),
    TARGET_DURATIONS[state.kind] + delay + 48,
  ));
}

function showBatch(targets: Iterable<HTMLElement>) {
  const groupOrders = new Map<Element, number>();
  const ordered = Array.from(targets)
    .filter((target) => pending.has(target) && !isHidden(target))
    .sort(inDocumentOrder);
  for (const target of ordered) {
    const state = targetStates.get(target);
    if (!state?.scene.started) continue;
    let stagger = 0;
    if (state.kind === 'body' || state.kind === 'media' || state.kind === 'fade') {
      const group = target.closest('[data-reveal-group]') ?? target.parentElement ?? target;
      const order = groupOrders.get(group) ?? 0;
      groupOrders.set(group, order + 1);
      stagger = Math.min(MAX_STAGGER, order * STAGGER_STEP);
    }
    showTarget(target, stagger);
  }
}

function armTarget(target: HTMLElement, scene: SceneState) {
  if (scene.passed || isReducedMotion() || seen.has(target) || target.classList.contains('is-reveal-done')) {
    finishTarget(target, isReducedMotion());
    return;
  }
  if (isHidden(target)) return;
  if (hasPassedAbove(target)) {
    finishTarget(target);
    return;
  }
  if (targetStates.has(target)) return;

  const state: TargetState = { scene, kind: getKind(target) };
  targetStates.set(target, state);
  pending.add(target);
  target.classList.add('reveal-ready');
  target.dataset.revealPhase = 'pending';
  try {
    targetObserver?.observe(target);
  } catch {
    finishTarget(target);
  }
}

function armSceneCandidates(state: SceneState) {
  for (const target of Array.from(state.candidates)) {
    if (!target.isConnected) {
      state.candidates.delete(target);
      continue;
    }
    if (state.initiallyVisible && !isHidden(target) && isOnScreen(target)) {
      finishTarget(target);
      continue;
    }
    armTarget(target, state);
  }
}

function startScene(state: SceneState, initiallyVisible = false) {
  if (state.passed) return;
  if (state.started) {
    if (initiallyVisible) state.initiallyVisible = true;
    return;
  }

  state.started = true;
  state.initiallyVisible = initiallyVisible;
  state.startTime = now();
  state.scene.classList.add('scene-reveal-ready', 'is-scene-visible');
  sceneObserver?.unobserve(state.scene);
  armSceneCandidates(state);
  queueWake();
  state.doneTimer = window.setTimeout(() => completeScene(state), BACKGROUND_DURATION + 48);
}

function targetIsAdmitted(rect: DOMRect) {
  // The observer's reduced root enters at roughly 20% of the physical viewport.
  // This remains attainable for targets taller than a viewport, unlike a pure
  // intersection-ratio requirement.
  return rect.bottom > 0 && rect.top < viewportHeight() - targetLead();
}

function flushPending() {
  const incoming: HTMLElement[] = [];
  for (const target of Array.from(finishTimers.keys())) {
    if (!isHidden(target) && target.getBoundingClientRect().bottom <= 0) finishTarget(target);
  }
  for (const target of Array.from(pending)) {
    if (!target.isConnected || isHidden(target)) continue;
    const rect = target.getBoundingClientRect();
    if (rect.bottom <= 0) finishTarget(target);
    else if (targetIsAdmitted(rect)) incoming.push(target);
  }
  showBatch(incoming);
}

function flushScenes() {
  for (const state of scenes) {
    if (state.started || state.passed) continue;
    const rect = state.scene.getBoundingClientRect();
    if (rect.bottom <= 0) finishScene(state);
    else if (rect.bottom > 0 && rect.top < viewportHeight() - sceneLead()) startScene(state);
  }
}

function createObservers() {
  const nextSceneObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const state = scenesByElement.get(entry.target as HTMLElement);
      if (!state || state.started || state.passed) continue;
      if (entry.boundingClientRect.bottom <= 0) finishScene(state);
      else if (entry.isIntersecting) startScene(state);
    }
  }, {
    threshold: 0,
    rootMargin: `0px 0px -${sceneLead()}px 0px`,
  });

  const nextTargetObserver = new IntersectionObserver((entries) => {
    const incoming: HTMLElement[] = [];
    for (const entry of entries) {
      const target = entry.target as HTMLElement;
      if (!pending.has(target)) continue;
      if (entry.boundingClientRect.bottom <= 0) finishTarget(target);
      else if (entry.isIntersecting && targetIsAdmitted(entry.boundingClientRect)) incoming.push(target);
    }
    showBatch(incoming);
  }, {
    // 0 handles a viewport-tall price target safely; .2 preserves meaningful
    // target progress for ordinary cards without a scroll-loop geometry pass.
    threshold: [0, 0.2],
    rootMargin: `0px 0px -${targetLead()}px 0px`,
  });

  sceneObserver?.disconnect();
  targetObserver?.disconnect();
  sceneObserver = nextSceneObserver;
  targetObserver = nextTargetObserver;
}

function revealEverythingImmediately() {
  for (const state of scenes) finishScene(state);
  for (const target of Array.from(pending)) finishTarget(target, true);
  for (const target of Array.from(finishTimers.keys())) finishTarget(target, true);
}

function ensureObservers() {
  if (observersReady) return true;
  if (observerAttempted || typeof IntersectionObserver !== 'function') return false;
  observerAttempted = true;
  try {
    createObservers();
    observersReady = true;
    addEvents();
    return true;
  } catch {
    sceneObserver?.disconnect();
    targetObserver?.disconnect();
    sceneObserver = null;
    targetObserver = null;
    return false;
  }
}

function rebuildObservers() {
  if (!observersReady || isReducedMotion()) return;
  try {
    createObservers();
    for (const state of scenes) {
      if (!state.started && !state.passed) sceneObserver?.observe(state.scene);
    }
    for (const target of pending) targetObserver?.observe(target);
  } catch {
    observersReady = false;
    revealEverythingImmediately();
  }
}

function queueWake(rebuild = false) {
  rebuildOnWake ||= rebuild;
  if (wakeFrame !== null || typeof window === 'undefined') return;
  wakeFrame = window.requestAnimationFrame(() => {
    wakeFrame = null;
    const shouldRebuild = rebuildOnWake;
    rebuildOnWake = false;
    if (shouldRebuild) rebuildObservers();
    flushScenes();
    flushPending();
  });
}

function registerScene(scene: HTMLElement) {
  let state = scenesByElement.get(scene);
  if (state) return state;

  state = {
    scene,
    candidates: new Set(),
    started: false,
    initiallyVisible: false,
    passed: false,
    done: false,
    startTime: 0,
    doneTimer: null,
  };
  scenesByElement.set(scene, state);
  scenes.add(state);

  if (isReducedMotion() || !ensureObservers()) {
    finishScene(state);
    return state;
  }

  scene.classList.add('scene-reveal-ready');
  if (hasPassedAbove(scene)) finishScene(state);
  else if (isOnScreen(scene)) startScene(state, true);
  else sceneObserver?.observe(scene);
  return state;
}

function registerTargets(scene: SceneState, targets: HTMLElement[]) {
  const registered: HTMLElement[] = [];
  for (const target of targets) {
    if (target.closest('[data-reveal-scene]') !== scene.scene || targetStates.has(target)) continue;
    registered.push(target);

    if (scene.passed || isReducedMotion() || seen.has(target) || target.classList.contains('is-reveal-done')) {
      finishTarget(target, isReducedMotion());
      continue;
    }

    scene.candidates.add(target);
    // Prepare only after the scope exists (React hydration included), before entry.
    // Otherwise visible -> hidden at scene entry would produce a flash.
    if (scene.initiallyVisible && !isHidden(target) && isOnScreen(target)) finishTarget(target);
    else armTarget(target, scene);
  }

  return () => {
    for (const target of registered) {
      const state = targetStates.get(target);
      if (state?.scene !== scene) continue;
      if (pending.has(target)) {
        pending.delete(target);
        targetObserver?.unobserve(target);
        targetStates.delete(target);
        target.classList.remove('reveal-ready');
        target.style.removeProperty('--reveal-delay');
        delete target.dataset.revealPhase;
      } else if (finishTimers.has(target)) {
        // A target that has actually begun remains revealed; an unplayed/unmounted
        // category is deliberately not added to the once-only seen set.
        finishTarget(target);
      }
      scene.candidates.delete(target);
    }
  };
}

function onFocus(event: FocusEvent) {
  if (!(event.target instanceof Element)) return;
  let target = event.target.closest<HTMLElement>('[data-reveal]');
  while (target) {
    const scene = target.closest<HTMLElement>('[data-reveal-scene]');
    const sceneState = scene ? registerScene(scene) : null;
    if (sceneState && !sceneState.started) startScene(sceneState);
    finishTarget(target);
    target = target.parentElement?.closest<HTMLElement>('[data-reveal]') ?? null;
  }
}

function onTransitionEnd(event: TransitionEvent) {
  if (event.propertyName === 'opacity' && event.target instanceof HTMLElement && finishTimers.has(event.target)) {
    finishTarget(event.target);
  }
}

function onVisibilityChange() {
  if (!document.hidden) queueWake();
}

function onPageShow() {
  queueWake();
}

function onResize() {
  queueWake(true);
}

function onScrollEnd() {
  if (scrollSafetyTimer !== null) window.clearTimeout(scrollSafetyTimer);
  scrollSafetyTimer = null;
  queueWake();
}

function onScrollSafety() {
  if (!pending.size && !Array.from(scenes).some((scene) => !scene.started && !scene.passed)) return;
  if (scrollSafetyTimer !== null) window.clearTimeout(scrollSafetyTimer);
  // IO does not report a below -> above jump when both samples have ratio zero.
  // Read geometry only once after scrolling pauses, never for every scroll frame.
  scrollSafetyTimer = window.setTimeout(onScrollEnd, 120);
}

function onMotionChange() {
  if (isReducedMotion()) revealEverythingImmediately();
}

function addEvents() {
  if (eventsReady) return;
  document.addEventListener('focusin', onFocus);
  document.addEventListener('transitionend', onTransitionEnd);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onScrollSafety, { passive: true });
  window.addEventListener('scrollend', onScrollEnd);
  reducedMotion ??= window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', onMotionChange);
  eventsReady = true;
}

function removeEvents() {
  if (!eventsReady) return;
  document.removeEventListener('focusin', onFocus);
  document.removeEventListener('transitionend', onTransitionEnd);
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('pageshow', onPageShow);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('scroll', onScrollSafety);
  window.removeEventListener('scrollend', onScrollEnd);
  if (scrollSafetyTimer !== null) window.clearTimeout(scrollSafetyTimer);
  scrollSafetyTimer = null;
  reducedMotion?.removeEventListener('change', onMotionChange);
  eventsReady = false;
}

export function observeRevealScope(scope: ParentNode | null): () => void {
  if (!scope || typeof document === 'undefined' || typeof window === 'undefined') return () => {};
  const element = scope instanceof Element ? scope : null;
  const scene = element?.closest<HTMLElement>('[data-reveal-scene]');
  if (!scene) return () => {};
  const state = registerScene(scene);
  return registerTargets(state, Array.from(scope.querySelectorAll<HTMLElement>('[data-reveal]')));
}

export function initializeScrollReveal() {
  if (bootstrapped || typeof document === 'undefined' || typeof window === 'undefined') return;
  bootstrapped = true;
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const releases: Array<() => void> = [];
  const staticScenes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal-scene]'))
    // React islands register their own targets after hydration; do not hide them first.
    .filter((scene) => !scene.closest('astro-island'));

  for (const scene of staticScenes) {
    const state = registerScene(scene);
    const targets = Array.from(scene.querySelectorAll<HTMLElement>('[data-reveal]'))
      .filter((target) => !target.closest('astro-island'));
    releases.push(registerTargets(state, targets));
  }
  staticRelease = () => releases.forEach((release) => release());
}

import.meta.hot?.dispose(() => {
  if (typeof window === 'undefined') return;
  if (wakeFrame !== null) window.cancelAnimationFrame(wakeFrame);
  wakeFrame = null;
  staticRelease?.();
  staticRelease = null;

  for (const target of new Set([...pending, ...finishTimers.keys()])) {
    clearTargetTimer(target);
    pending.delete(target);
    target.classList.remove('reveal-ready', 'is-visible', 'is-reveal-done');
    target.style.removeProperty('--reveal-delay');
    delete target.dataset.revealPhase;
  }
  for (const state of scenes) {
    if (state.doneTimer !== null) window.clearTimeout(state.doneTimer);
    state.scene.classList.remove('scene-reveal-ready', 'is-scene-visible', 'is-scene-done');
  }
  sceneObserver?.disconnect();
  targetObserver?.disconnect();
  sceneObserver = null;
  targetObserver = null;
  removeEvents();
});
