export type ProjectOpenHandler = (id: string, frame?: HTMLElement) => void;

export function visibleFrame(element: HTMLElement) {
  let bounds = element.getBoundingClientRect();
  const imageWidth = element instanceof HTMLImageElement ? element.naturalWidth : 0;
  const imageHeight = element instanceof HTMLImageElement ? element.naturalHeight : 0;
  if (imageWidth && imageHeight && getComputedStyle(element).objectFit === "contain") {
    const scale = Math.min(bounds.width / imageWidth, bounds.height / imageHeight);
    const width = imageWidth * scale;
    const height = imageHeight * scale;
    bounds = new DOMRect(bounds.left + (bounds.width - width) / 2, bounds.top + (bounds.height - height) / 2, width, height);
  }
  const stage = element.closest(".gallery-orbit__view")?.getBoundingClientRect();
  const left = Math.max(0, bounds.left, stage?.left ?? 0);
  const right = Math.min(window.innerWidth, bounds.right, stage?.right ?? window.innerWidth);
  const top = Math.max(76, bounds.top, stage?.top ?? 0);
  const bottom = Math.min(window.innerHeight, bounds.bottom, stage?.bottom ?? window.innerHeight);
  return right - left >= 48 && bottom - top >= 48
    ? new DOMRect(left, top, right - left, bottom - top)
    : null;
}

export function currentProjectFrame() {
  const chapter = document.querySelector<HTMLElement>('[aria-modal="true"] [data-project-chapter="media"]');
  return chapter?.querySelector<HTMLElement>("video, .project-detail__cover") ?? chapter;
}

export function playCoverFlight(from: DOMRect, to: DOMRect, cover: string, direction: "enter" | "return") {
  const layer = document.createElement("img");
  layer.alt = "";
  layer.src = cover;
  layer.className = "cover-flight";
  layer.dataset.flight = direction;
  layer.setAttribute("aria-hidden", "true");

  const geometry = ({ x, y, width, height }: DOMRect): Keyframe => ({
    transform: `translate3d(${x}px, ${y}px, 0)`,
    width: `${width}px`,
    height: `${height}px`,
  });

  document.body.appendChild(layer);
  const animation = layer.animate([
    { ...geometry(from), opacity: 1, borderRadius: "2px" },
    { ...geometry(to), opacity: 1, borderRadius: "0px", offset: 0.78 },
    { ...geometry(to), opacity: 0, borderRadius: "0px" },
  ], {
    duration: direction === "enter" ? 660 : 460,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    fill: "both",
  });

  void animation.finished.then(() => layer.remove(), () => layer.remove());
  return () => {
    animation.cancel();
    layer.remove();
  };
}
