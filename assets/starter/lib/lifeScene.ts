import { makeLifeStars } from "./lifeStars";

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const wrap = (value: number, period: number) => ((value % period) + period) % period;

// Each photograph is placed once across the field. The camera only travels down its depth axis.
const positions = [
  [ .255, -.115, -2],
  [-.280,  .170,  3],
  [-.120, -.260, -2],
  [ .338,  .223,  2],
  [ .072,  .275, -2],
  [-.345, -.040,  2],
  [ .258, -.275,  3],
];

function smoothstep(low: number, high: number, value: number) {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}

export function startLifeScene(stage: HTMLElement, onSelect: (index: number, manual: boolean) => void,
  onInspect: (open: boolean) => void) {
  const cards = Array.from(stage.querySelectorAll<HTMLElement>(".life-card"));
  const stars = stage.querySelectorAll<HTMLCanvasElement>(".life-stars");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const starfield = stars.length === 2 ? makeLifeStars(stage, stars[0], stars[1], reduced) : null;
  let width = 0, height = 0, lens = 1, stride = 1;
  let phase = 0, goal = 0, raf = 0;
  let playing = false, visible = false, last = 0, velocity = 0, resumeAt = 0;
  let dirty = false;
  let focused: number | null = null, focusCard: number | null = null, focusAmount = 0;
  let suppressPhotoClick = false;
  let wheel = 0;
  let wheelPhase: number | null = null;
  let settle: { from: number; start: number; duration: number } | null = null;
  let drag: { id: number; x: number; y: number; from: number; active: boolean } | null = null;

  function depthOf(index: number) {
    return wrap(index - phase + 1.03, cards.length) - 1.03;
  }

  function paint() {
    const narrow = width < 540;
    for (let i = 0; i < cards.length; i++) {
      const depth = depthOf(i);
      const [u, v, tilt] = positions[i % positions.length];
      const portrait = i === focusCard ? focusAmount : 0;
      const x = u * width * (narrow ? .76 : 1) * (1 - portrait);
      const y = v * height * (narrow ? .79 : 1) * (1 - portrait);
      const z = lens * (-.69 * depth * (1 - portrait) + .075 * portrait);
      const tunnelFade = smoothstep(-1.03, -.53, depth) * (1 - smoothstep(4.45, 5.97, depth))
        * (1 - .066 * Math.max(0, depth));
      const alpha = i === focusCard
        ? tunnelFade + (1 - tunnelFade) * portrait
        : tunnelFade * (1 - .78 * focusAmount);
      const card = cards[i];
      card.style.transform = `translate3d(${x}px,${y}px,${z}px) rotate(${tilt * (1 - portrait)}deg)`;
      card.style.opacity = String(alpha);
      card.toggleAttribute("data-pickable", alpha > .19 && (focused === null || focused === i));
      card.toggleAttribute("data-inspecting", focused === i);
    }
  }

  function resize() {
    if (width === stage.clientWidth && height === stage.clientHeight) return;
    width = Math.max(1, stage.clientWidth);
    height = Math.max(1, stage.clientHeight);
    lens = clamp(width * .76, 340, 860);
    stride = clamp(width * .182, 84, 192);
    stage.style.setProperty("--life-lens", `${lens}px`);
    starfield?.resize(width, height);
    paint();
  }

  function canPlay() {
    const active = document.activeElement;
    const readingPhoto = active?.matches(".life-card__hit:focus-visible") && stage.contains(active);
    return visible && !document.hidden && playing && !drag && wheelPhase === null && focused === null
      && !readingPhoto;
  }

  function draw(now: number) {
    raf = 0;
    const dt = last ? Math.min(.042, (now - last) / 1000) : 1 / 60;
    last = now;
    let advance = false;
    if (settle) {
      const progress = clamp((now - settle.start) / settle.duration, 0, 1);
      phase = settle.from + (goal - settle.from) * (1 - (1 - progress) ** 3);
      if (progress === 1) settle = null;
      advance = true;
    } else if (canPlay() && now >= resumeAt && focusAmount === 0) {
      const pace = .54 + .10 * Math.sin(phase * Math.PI * 2);
      velocity += (pace - velocity) * (1 - Math.exp(-dt * 4));
      phase += velocity * dt;
      const next = Math.floor(phase + .39);
      if (next !== goal) {
        goal = next;
        onSelect(wrap(goal, cards.length), false);
      }
      advance = true;
    }

    const focusGoal = focused === null ? 0 : 1;
    const focusChanged = focusAmount !== focusGoal;
    if (focusChanged) {
      focusAmount += (focusGoal - focusAmount) * (1 - Math.exp(-dt * 11));
      if (Math.abs(focusGoal - focusAmount) < .004) focusAmount = focusGoal;
      if (focusAmount === 0) focusCard = null;
    }
    if (advance || focusChanged || dirty) {
      dirty = false;
      paint();
    }
    if (settle || focusAmount !== focusGoal || canPlay()) requestFrame();
    else last = 0;
  }

  function requestFrame() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(draw);
  }

  function requestPaint() {
    dirty = true;
    requestFrame();
  }

  function restartClock() {
    if (document.hidden || (!visible && !drag)) {
      starfield?.reset();
      cancelAnimationFrame(raf);
      last = raf = 0;
      velocity = 0;
    } else requestPaint();
  }

  function holdPlayback() {
    resumeAt = performance.now() + 1000;
    velocity = 0;
  }

  function cancelWheel() {
    window.clearTimeout(wheel);
    wheelPhase = null;
  }

  function select(next: number, inspection = false) {
    cancelWheel();
    holdPlayback();
    goal = next;
    onSelect(wrap(goal, cards.length), true);
    if (reduced.matches || Math.abs(goal - phase) < .001) {
      settle = null;
      phase = goal;
    } else {
      const distance = Math.abs(goal - phase);
      const duration = inspection ? Math.min(625, 340 + distance * 64) : Math.min(310, 190 + distance * 31);
      settle = { from: phase, start: performance.now(), duration };
    }
    requestPaint();
  }

  function showPhoto(index: number | null) {
    if (index === focused) return;
    focused = index;
    if (index !== null) focusCard = index;
    if (reduced.matches) {
      focusCard = index;
      focusAmount = index === null ? 0 : 1;
    }
    onInspect(index !== null);
    holdPlayback();
    requestPaint();
  }

  function down(event: PointerEvent) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const button = (event.target as Element).closest("button");
    if (button && !button.matches(".life-card__hit")) return;
    cancelWheel();
    suppressPhotoClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: phase, active: false };
    settle = null;
  }

  function pointer(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = drag.x - event.clientX;
    if (!drag.active) {
      const dy = Math.abs(drag.y - event.clientY);
      if (Math.abs(dx) < 5 || (event.pointerType !== "mouse" && Math.abs(dx) < dy)) return;
      drag.active = true;
      stage.dataset.dragging = "";
      stage.setPointerCapture(event.pointerId);
      showPhoto(null);
    }
    if (reduced.matches) return;
    phase = drag.from + dx / stride;
    requestPaint();
  }

  function finish(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const { active, from, x } = drag;
    drag = null;
    delete stage.dataset.dragging;
    suppressPhotoClick = active;
    if (active) {
      select(event.type === "pointerup" ? Math.round(from + (x - event.clientX) / stride) : goal);
    } else {
      holdPlayback();
      requestPaint();
    }
  }

  function leave(event: PointerEvent) {
    if (!drag?.active) finish(event);
  }

  function scroll(event: WheelEvent) {
    // Vertical scrolling continues down the About page.
    const horizontal = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX;
    if (drag || event.ctrlKey || !horizontal || (!event.shiftKey && Math.abs(event.deltaY) >= Math.abs(horizontal))) return;
    event.preventDefault();
    showPhoto(null);
    settle = null;
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? width : 1;
    wheelPhase = (wheelPhase ?? phase) + clamp(horizontal * unit / stride, -2, 2);
    if (!reduced.matches) {
      phase = wheelPhase;
      requestPaint();
    }
    window.clearTimeout(wheel);
    wheel = window.setTimeout(() => select(Math.round(wheelPhase ?? phase)), 130);
  }

  function motionPreference() {
    starfield?.reset();
    cancelWheel();
    drag = null;
    delete stage.dataset.dragging;
    settle = null;
    phase = goal;
    focusCard = focused;
    focusAmount = focused === null ? 0 : 1;
    requestPaint();
  }

  const observer = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .23;
    restartClock();
  }, { threshold: .23 });
  observer.observe(stage);
  intersection.observe(stage);
  resize();
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", pointer, { passive: true });
  stage.addEventListener("pointerup", finish);
  stage.addEventListener("pointercancel", finish);
  stage.addEventListener("lostpointercapture", finish);
  stage.addEventListener("pointerleave", leave);
  stage.addEventListener("wheel", scroll, { passive: false });
  stage.addEventListener("focusout", requestFrame);
  document.addEventListener("visibilitychange", restartClock);
  reduced.addEventListener("change", motionPreference);

  return {
    move(delta: number) {
      if (drag) return;
      showPhoto(null);
      select(goal + delta);
    },
    inspect(index: number, keyboard: boolean) {
      if (drag || (suppressPhotoClick && !keyboard)) return;
      if (focused === index) {
        showPhoto(null);
        return;
      }
      showPhoto(index);
      select(Math.round(phase + depthOf(index)), true);
    },
    close() {
      showPhoto(null);
    },
    setPlaying(enabled: boolean) {
      playing = enabled;
      velocity = 0;
      if (enabled) showPhoto(null);
      requestPaint();
    },
    dispose() {
      starfield?.dispose();
      observer.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(raf);
      cancelWheel();
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", pointer);
      stage.removeEventListener("pointerup", finish);
      stage.removeEventListener("pointercancel", finish);
      stage.removeEventListener("lostpointercapture", finish);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("wheel", scroll);
      stage.removeEventListener("focusout", requestFrame);
      document.removeEventListener("visibilitychange", restartClock);
      reduced.removeEventListener("change", motionPreference);
    },
  };
}
