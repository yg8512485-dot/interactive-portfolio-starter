export const printWidth = 320;
export const printHeight = 386;
export const turn = 2 * Math.PI;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const modulo = (v: number, period: number) => ((v % period) + period) % period;

// The camera sits outside a ring of upright prints. Project each plane with
// the same lens so nearby covers overlap and the far arc recedes together.
export function paintGallery(prints: readonly HTMLElement[], phase: number, width: number, height: number, unfold: number) {
  if (!prints.length || !width || !height) return;
  const radius = 1;
  const camera = 1.30;
  const focal = Math.min(width * .405, height * .91) * Math.sqrt(camera ** 2 - radius ** 2);
  const step = turn / prints.length;
  const printArc = 2 * radius * Math.tan(step / 2) * .89;
  const cardWidth = Math.min(width * .19, height * .34);
  const stride = cardWidth * 1.055;
  const rowOffset = (cardWidth * printHeight / printWidth + stride - cardWidth) / 2;
  const wall = unfold * unfold * (3 - 2 * unfold);

  prints.forEach((print, index) => {
    const angle = phase + index * step;
    const sine = Math.sin(angle);
    const cosine = Math.cos(angle);
    const depth = camera - radius * cosine;
    const ringX = focal * radius * sine / depth;
    const ringY = height * .055 + focal * .025 * cosine / depth;
    const scale = focal * printArc / (depth * printWidth);
    // Turn the back print toward its viewer, keeping artwork legible from both sides.
    const face = cosine - radius * sine * sine / depth >= 0 ? 1 : -1;
    const row = index % 2;
    const count = Math.ceil((prints.length - row) / 2);
    const slot = Math.floor(index / 2) + (row ? -1 : 1) * phase / turn * count + row * .42;
    const wallX = (modulo(slot + count / 2, count) - count / 2) * stride;
    const wallY = (row ? 1 : -1) * rowOffset;
    const wallScale = cardWidth / printWidth;
    const x = mix(ringX, wallX, wall);
    const y = mix(ringY, wallY, wall);
    const projection = sine * scale / focal * face;
    // Fade prints crossing a row's wrap point only while the layouts overlap.
    const wrapFade = Math.min(1, (count * stride / 2 - Math.abs(wallX)) / stride);
    const overlap = 4 * wall * (1 - wall);
    print.style.opacity = String(1 - overlap * (1 - wrapFade));
    const m11 = mix(cosine * scale * face, wallScale, wall);
    const m14 = projection * (1 - wall);
    const m22 = mix(scale, wallScale, wall);
    print.style.transform = 'matrix3d(' + [m11, 0, 0, m14, 0, m22, 0, 0, 0, 0, 1, 0, x, y, 0, 1].join(',') + ')';
    print.style.zIndex = String(Math.round(300 + 100 * cosine));
    print.style.setProperty('--shade', String((1 - cosine) * .29 * (1 - wall)));
  });
}
