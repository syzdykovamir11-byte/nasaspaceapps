/**
 * Smooth scrolling for the mouse wheel, touchpad and keyboard, with the same behaviour and settings as the
 * SmoothScroll library (animationTime 800, stepSize 75, acceleration, "pulse" easing), written here so that:
 *  - the offline demo needs no script from a CDN,
 *  - it only acts on the given scroll areas, never on the map (the mouse wheel there zooms the map).
 * Off when the user prefers reduced motion.
 */

export const SMOOTH_SCROLL = {
  /** Scroll time in ms (400 = 0.4 s). */
  animationTime: 800,
  /** Step per mouse-wheel notch, in px. */
  stepSize: 75,
  /** Wheel events closer than this (ms) speed the scroll up... */
  accelerationDelta: 30,
  /** ...by at most this factor. */
  accelerationMax: 2,
  keyboardSupport: true,
  /** Arrow-key step in px. */
  arrowScroll: 50,
  /** "Viscous fluid" easing with a pulse: ratio of tail to acceleration. */
  pulseAlgorithm: true,
  pulseScale: 4,
  pulseNormalize: 1,
  touchpadSupport: true,
};

const o = SMOOTH_SCROLL;

function pulseRaw(x: number): number {
  x *= o.pulseScale;
  if (x < 1) return x - (1 - Math.exp(-x));
  const start = Math.exp(-1);
  return start + (1 - Math.exp(-(x - 1))) * (1 - start);
}
const PULSE_NORM = 1 / pulseRaw(1);
function ease(x: number): number {
  if (x >= 1) return 1;
  if (x <= 0) return 0;
  return o.pulseAlgorithm ? pulseRaw(x) * PULSE_NORM * o.pulseNormalize : x;
}

interface Item {
  y: number;
  done: number;
  start: number;
}

/** One animator per scroll area: queued steps play out together, each over animationTime with the pulse easing. */
function animator(getEl: () => HTMLElement) {
  let queue: Item[] = [];
  let frame = 0;
  let lastWheel = 0;
  let carry = 0; // sub-pixel remainder, so slow tails do not stall

  const tick = (now: number) => {
    let move = 0;
    queue = queue.filter((it) => {
      const p = Math.min(1, (now - it.start) / o.animationTime);
      const want = it.y * ease(p);
      move += want - it.done;
      it.done = want;
      return p < 1;
    });
    move += carry;
    const whole = Math.trunc(move);
    carry = move - whole;
    if (whole) getEl().scrollTop += whole;
    frame = queue.length ? requestAnimationFrame(tick) : 0;
    if (!frame) carry = 0;
  };

  return {
    push(dy: number, accelerate: boolean) {
      const now = performance.now();
      if (accelerate) {
        const gap = now - lastWheel;
        if (gap < o.accelerationDelta) {
          const factor = Math.min((1 + 50 / Math.max(gap, 1)) / 2, o.accelerationMax);
          if (factor > 1) dy *= factor;
        }
        lastWheel = now;
      }
      queue.push({ y: dy, done: 0, start: now });
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      queue = [];
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canScroll = (el: HTMLElement, dy: number) =>
  el.scrollHeight > el.clientHeight + 1 && (dy < 0 ? el.scrollTop > 0 : el.scrollTop < el.scrollHeight - el.clientHeight - 1);
const isEditable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** Wheel delta in px: a mouse notch becomes stepSize; touchpad pixel steps keep their size. */
function wheelPixels(e: WheelEvent, el: HTMLElement): { dy: number; touchpad: boolean } {
  if (e.deltaMode === 1) return { dy: Math.sign(e.deltaY) * o.stepSize * Math.max(1, Math.abs(e.deltaY) / 3), touchpad: false };
  if (e.deltaMode === 2) return { dy: Math.sign(e.deltaY) * el.clientHeight * 0.9, touchpad: false };
  // Mouse wheels send whole notches (about 100 or 120 px); touchpads send many small, uneven steps.
  const notch = Math.abs(e.deltaY) >= 50 && (Math.abs(e.deltaY) % 100 === 0 || Math.abs(e.deltaY) % 120 === 0);
  if (notch) return { dy: (e.deltaY / (Math.abs(e.deltaY) % 120 === 0 ? 120 : 100)) * o.stepSize, touchpad: false };
  return { dy: e.deltaY, touchpad: true };
}

function keyPixels(e: KeyboardEvent, el: HTMLElement): number | null {
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  const page = el.clientHeight * 0.9;
  switch (e.key) {
    case "ArrowDown":
      return o.arrowScroll;
    case "ArrowUp":
      return -o.arrowScroll;
    case "PageDown":
      return page;
    case "PageUp":
      return -page;
    case " ":
      return e.shiftKey ? -page : page;
    case "Home":
      return -el.scrollTop;
    case "End":
      return el.scrollHeight - el.clientHeight - el.scrollTop;
    default:
      return null;
  }
}

/**
 * Smooth scrolling for one scroll area (a floating panel). Events it cannot use (the panel is already at its end,
 * or is not a scroll area on narrow screens) go on to the page.
 */
export function smoothWheel(el: HTMLElement): () => void {
  const anim = animator(() => el);
  const onWheel = (e: WheelEvent) => {
    if (reduceMotion() || e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const { dy, touchpad } = wheelPixels(e, el);
    if (touchpad && !o.touchpadSupport) return;
    if (!canScroll(el, dy)) return;
    e.preventDefault();
    anim.push(dy, !touchpad);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!o.keyboardSupport || reduceMotion() || e.defaultPrevented || isEditable(e.target)) return;
    // Space and arrows on buttons, summaries and tabs keep their own meaning.
    if ((e.key === " " || e.key.startsWith("Arrow")) && e.target !== el && e.target instanceof HTMLElement && e.target.closest("button, summary, [role=tab], a, [role=switch], [role=radio]")) return;
    const dy = keyPixels(e, el);
    if (dy === null || !canScroll(el, dy)) return;
    e.preventDefault();
    anim.push(dy, false);
  };
  const onUser = () => anim.stop(); // grabbing the scrollbar or touching stops a running glide
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("keydown", onKey);
  el.addEventListener("pointerdown", onUser);
  return () => {
    el.removeEventListener("wheel", onWheel);
    el.removeEventListener("keydown", onKey);
    el.removeEventListener("pointerdown", onUser);
    anim.stop();
  };
}

/**
 * Smooth scrolling for the whole page (narrow screens, where the panels sit in the page flow). The map is left
 * alone: there the mouse wheel zooms the map.
 */
export function smoothPage(): () => void {
  if (typeof window === "undefined") return () => {};
  const root = () => (document.scrollingElement ?? document.documentElement) as HTMLElement;
  const anim = animator(root);
  const skip = (t: EventTarget | null) => t instanceof Element && !!t.closest(".leaflet-container");
  const onWheel = (e: WheelEvent) => {
    if (reduceMotion() || e.ctrlKey || e.defaultPrevented || skip(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const { dy, touchpad } = wheelPixels(e, root());
    if (touchpad && !o.touchpadSupport) return;
    if (!canScroll(root(), dy)) return;
    e.preventDefault();
    anim.push(dy, !touchpad);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!o.keyboardSupport || reduceMotion() || e.defaultPrevented || isEditable(e.target) || skip(e.target)) return;
    if (e.target instanceof HTMLElement && e.target !== document.body && e.target.closest("button, summary, [role=tab], a, [role=switch], [role=radio]")) return;
    const dy = keyPixels(e, root());
    if (dy === null || !canScroll(root(), dy)) return;
    e.preventDefault();
    anim.push(dy, false);
  };
  const onUser = () => anim.stop();
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);
  window.addEventListener("pointerdown", onUser);
  return () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("pointerdown", onUser);
    anim.stop();
  };
}
