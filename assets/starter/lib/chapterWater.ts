import { publicAsset } from "@/lib/publicAsset";
import { flowPoint, makeLightFish } from "./lightFish";
import { makeWaterOptics } from "./waterOptics";
import { maxWaterRipples, rippleForce, sampleRipple, type WaterRipple } from "./waterRipples";

// The rock bed and its reflection map share a crop so the light stays on the rocks.
const circle = Math.PI * 2;
const random = (low: number, high: number) => low + Math.random() * (high - low);

function loadPlate(path: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = publicAsset(path);
  return image;
}

// Four views baked from the portfolio's three-stem flower mesh. Paint each patch once,
// then sway the patches separately so distant flowers move less than the near bank.
function meadowPatches(atlas: HTMLImageElement) {
  return Array.from({ length: 8 }, (_, i) => {
    const tile = document.createElement("canvas");
    tile.width = 300;
    tile.height = 152;
    const brush = tile.getContext("2d")!;
    const flowers = Array.from({ length: 70 }, () => {
      const offset = random(-1, 1);
      const depth = random(0, 1);
      return { x: 150 + offset * 130, y: 52 + offset * 19 + depth * 44 + random(-18, 18),
        size: (7 + 19 * depth * depth) * (1.05 - .38 * Math.abs(offset)), depth };
    }).sort((a,b) => a.depth - b.depth);
    for (const bloom of flowers) {
      brush.save();
      brush.translate(bloom.x, bloom.y);
      brush.rotate(random(-.6, .55));
      brush.globalAlpha = .35 + bloom.depth * .55;
      brush.drawImage(atlas, Math.floor(random(0, 4)) * 64, 0, 64, 64, -bloom.size / 2, -bloom.size, bloom.size, bloom.size);
      brush.restore();
    }
    const side = i % 2;
    const layer = Math.floor(i / 2);
    return { tile, x: side ? .61 + .10 * layer : .34 - .11 * layer,
      y: (side ? -1 : 1) * (.28 + .115 * layer), depth: .6 + .14 * layer, phase: random(0, circle) };
  });
}

export function makeChapterWater(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;
  const bed = loadPlate("/images/passage-deep-water.webp");
  const light = loadPlate("/images/passage-reflections.webp");
  const drawFish = makeLightFish(4, 11);
  let drawOptics: ReturnType<typeof makeWaterOptics> | undefined;
  let ripples: { x: number; y: number; start: number }[] = [];
  let scene = -1;
  let water: { horizon: number; tilt: number; span: number } | undefined;

  function clearRipples() {
    ripples = [];
    water = undefined;
  }

  function addRipple(x: number, y: number, seconds: number) {
    if (!water) return;
    const surfaceY = y - water.horizon - water.tilt * (x - .5);
    if (Math.abs(surfaceY) > water.span * .86) return;
    if (ripples.length >= maxWaterRipples) ripples.shift();
    ripples.push({ x, y: surfaceY, start: seconds });
  }

  const atlas = loadPlate("/images/water-flower-atlas.webp");
  let meadow: ReturnType<typeof meadowPatches> | undefined;
  const plankton = Array.from({ length: 146 }, (_, i) => ({
    offset: i / 146 * circle, lane: random(-1.9, 1.9), phase: random(0, circle),
    speed: random(.16, .25), radius: random(.55, 1.65),
  }));
  const dust = Array.from({ length: 85 }, () => ({
    x: Math.random(), y: Math.random(), phase: random(0, circle), size: random(.4, 1.4),
  }));

  function draw(viewWidth: number, viewHeight: number, progress: number, chapter: number, seconds: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.15, 1400 / viewWidth, 900 / viewHeight);
    const w = Math.round(viewWidth * ratio), h = Math.round(viewHeight * ratio);
    if (!w || !h) return;
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const crest = Math.sin(progress * Math.PI);
    const span = h * (.22 + .40 * crest);
    const horizon = h * (1.13 - progress * 1.26);
    const direction = chapter % 2 ? -1 : 1;
    const tilt = h * .048 * direction;
    if (scene !== chapter) {
      clearRipples();
      scene = chapter;
    }
    water = { horizon: horizon / h, tilt: tilt / h, span: span / h };
    ctx.save();
    ctx.transform(1, tilt / w, 0, 1, 0, horizon - tilt / 2);
    ctx.fillStyle = "#0c1415";
    ctx.fillRect(0, -span, w, span * 2);

    // Cover the moving window without stretching the bed on portrait screens.
    if (bed.complete && bed.naturalWidth) {
      const scale = Math.max(w / bed.naturalWidth, span * 2 / bed.naturalHeight) * 1.07;
      const width = bed.naturalWidth * scale, height = bed.naturalHeight * scale;
      const focus = w < h ? .57 : .5;
      const x = (w - width) * (focus + .026 * Math.sin(seconds * .12 + chapter));
      const y = -height / 2 + (progress - .5) * .045 * height;
      ctx.drawImage(bed, x, y, width, height);
      if (light.complete && light.naturalWidth) {
        ctx.globalCompositeOperation = "screen";
        // Slide overlapping, softly pulsing portions of the caustic map with the current.
        const bands = 12;
        for (let band = 0; band < bands; band++) {
          const v = band / bands;
          const ripple = seconds * .89 + v * 9 + chapter;
          const shift = Math.sin(ripple) * width * .0028;
          ctx.globalAlpha = .24 + .23 * Math.cos(ripple * .77);
          ctx.drawImage(light, 0, v * light.naturalHeight, light.naturalWidth, light.naturalHeight / bands,
            x + shift, y + v * height, width, height / bands + .6);
        }
      }
    }
    ctx.globalCompositeOperation = "screen";
    const unit = Math.min(w, h * 1.6);
    if (atlas.complete && atlas.naturalWidth) {
      meadow ??= meadowPatches(atlas);
      for (const patch of meadow) {
        const drift = Math.sin(seconds * .42 + patch.phase);
        const size = unit * (.25 + .13 * patch.depth);
        ctx.save();
        ctx.translate(w * patch.x + drift * unit * .008, span * patch.y - (progress - .5) * patch.depth * h * .09);
        ctx.rotate(.045 * drift + (patch.y > 0 ? -.15 : .14));
        ctx.globalAlpha = .43 + .19 * patch.depth;
        ctx.drawImage(patch.tile, -size / 2, -size / 4, size, size / 2);
        ctx.restore();
      }
    }

    const rippleScale = Math.min(1.25, Math.max(.57, unit / 1000));
    const activeRipples: WaterRipple[] = [];
    ripples = ripples.filter(({ x, y, start }) => {
      const ripple = sampleRipple(x * w, y * h, seconds - start, rippleScale);
      if (!ripple) return start > seconds;
      activeRipples.push(ripple);
      return true;
    });

    // At the two edges of the circular gallery the water occupies half the screen.
    // Keep the light current inside its visible bank throughout the feathered wipe.
    const bankOffset = chapter === 0 ? -.34 : chapter === 1 ? .34 : 0;
    const bankY = span * bankOffset;
    const disturb = activeRipples.length
      ? (x: number, y: number) => rippleForce(x, y + bankY, activeRipples)
      : undefined;
    ctx.save();
    ctx.translate(0, bankY);
    for (const mote of plankton) {
      const angle = seconds * mote.speed + mote.offset + chapter * .42;
      const point = flowPoint(angle, mote.lane, w, span);
      const pulse = .5 + .5 * Math.sin(seconds * 1.7 + mote.phase);
      ctx.globalAlpha = .32 + .64 * pulse;
      ctx.fillStyle = mote.radius > 1.14 ? "#e7d888" : "#b4d5bc";
      ctx.beginPath();
      const x = point.x + unit * .012 * Math.sin(mote.phase);
      const y = point.y + span * .057 * Math.cos(mote.phase);
      const drift = disturb?.(x, y);
      ctx.arc(x + (drift?.x ?? 0) * 8, y + (drift?.y ?? 0) * 8, mote.radius, 0, circle);
      ctx.fill();
    }

    drawFish(ctx, w, span, seconds, chapter * .45, Math.max(17, unit * .029), w < h ? 7 : 11, disturb);
    ctx.restore();
    ctx.fillStyle = "#ccbd8e";
    for (const mote of dust) {
      const px = (mote.x + .014 * Math.sin(mote.phase + seconds * .18)) * w;
      const py = (2 * mote.y - 1) * span + .016 * h * Math.sin(mote.phase + seconds * .29);
      ctx.globalAlpha = .08 + .29 * (.5 + .5 * Math.sin(seconds * .8 + mote.phase));
      ctx.fillRect(px, py, mote.size, mote.size * .7);
    }
    if (activeRipples.length) {
      drawOptics ??= makeWaterOptics();
      drawOptics(ctx, activeRipples.map(wave => ({
        ...wave, y: wave.y + horizon + tilt * (wave.x / w - .5),
      })));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-in";
    const feather = ctx.createLinearGradient(0, -span, 0, span);
    feather.addColorStop(0, "transparent");
    feather.addColorStop(.25, "black");
    feather.addColorStop(.73, "black");
    feather.addColorStop(1, "transparent");
    ctx.fillStyle = feather;
    ctx.fillRect(-1, -h * 3, w + 2, h * 6);
    ctx.restore();
    canvas.style.opacity = String(.98 * Math.min(1, crest * 2.4));
  }

  return { draw, addRipple, clearRipples };
}
