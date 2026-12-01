import { maxWaterRipples, rippleAspect, type WaterRipple } from "./waterRipples";

const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = vec2(position.x * .5 + .5, .5 - position.y * .5);
  gl_Position = vec4(position, 0., 1.);
}
`;

const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;
uniform sampler2D scene;
uniform vec2 resolution;
uniform vec4 waves[${maxWaterRipples}];
uniform float sizes[${maxWaterRipples}];

void main() {
  vec2 displacement = vec2(0.);
  float glint = 0.;
  float shadow = 0.;
  vec2 point = uv * resolution;
  for (int i = 0; i < ${maxWaterRipples}; i++) {
    vec4 wave = waves[i];
    if (wave.w <= .001) continue;
    float size = sizes[i];
    vec2 d = (point - wave.xy) / vec2(1., ${rippleAspect});
    float radius = length(d * .0625) * 16.;
    vec2 outward = d / max(1., radius);
    float angle = atan(d.y, d.x + .0001);
    float warp = 2.8 * sin(angle * 3. + wave.z * .018)
      + 1.8 * cos(angle * 7. - wave.z * .024);
    float gap = (radius - wave.z) / size + warp * smoothstep(5., 48., radius);
    float packet = (1. - smoothstep(1., 29., gap)) * smoothstep(-64., -9., gap);
    float origin = smoothstep(1., 10., radius);
    float phase = gap * .183 + max(-gap, 0.) * .0012 * max(-gap, 0.);
    float slope = cos(phase) * packet * wave.w * origin;
    displacement += outward * vec2(1., ${rippleAspect}) * slope * 16. * size;
    float facingLight = abs(dot(outward, vec2(-.57, -.82)));
    float reflected = max(0., cos(phase - .62));
    glint += reflected * reflected * (.16 + .84 * facingLight * facingLight)
      * packet * wave.w * origin;
    shadow += max(0., -cos(phase + .4)) * packet * wave.w * origin;
  }
  vec4 color = texture2D(scene, clamp(uv + displacement / resolution, 0., 1.));
  float light = dot(color.rgb, vec3(.26, .59, .15));
  color.rgb *= 1. - min(.35, .23 * shadow);
  color.rgb += vec3(.42, .64, .62) * min(.42, glint * (.19 + .40 * light));
  gl_FragColor = color;
}
`;

function makeRefraction() {
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return null;

  function compile(type: number, source: string) {
    const shader = gl!.createShader(type);
    if (!shader) return null;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) return shader;
    gl!.deleteShader(shader);
    return null;
  }

  const vert = compile(gl.VERTEX_SHADER, vertex);
  const frag = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!vert || !frag || !program || !buffer || !texture) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const resolution = gl.getUniformLocation(program, "resolution");
  const waveUniform = gl.getUniformLocation(program, "waves[0]");
  const sizeUniform = gl.getUniformLocation(program, "sizes[0]");
  const waves = new Float32Array(maxWaterRipples * 4);
  const sizes = new Float32Array(maxWaterRipples);
  surface.dataset.waterOptics = "refraction";

  return (source: HTMLCanvasElement, ripples: WaterRipple[]) => {
    if (gl.isContextLost()) return null;
    const { width, height } = source;
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    gl.viewport(0, 0, width, height);
    waves.fill(0);
    let left = width, top = height, right = 0, bottom = 0;
    ripples.forEach((ripple, index) => {
      const offset = index * 4;
      waves[offset] = ripple.x;
      waves[offset + 1] = ripple.y;
      waves[offset + 2] = ripple.radius;
      waves[offset + 3] = ripple.energy;
      sizes[index] = ripple.scale;
      const extent = ripple.radius + 42 * ripple.scale;
      left = Math.min(left, ripple.x - extent);
      top = Math.min(top, ripple.y - extent * rippleAspect);
      right = Math.max(right, ripple.x + extent);
      bottom = Math.max(bottom, ripple.y + extent * rippleAspect);
    });
    const x = Math.max(0, Math.floor(left)), y = Math.max(0, Math.floor(top));
    const w = Math.min(width, Math.ceil(right)) - x, h = Math.min(height, Math.ceil(bottom)) - y;
    if (w <= 0 || h <= 0) return null;
    gl.uniform2f(resolution, width, height);
    gl.uniform4fv(waveUniform, waves);
    gl.uniform1fv(sizeUniform, sizes);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, height - y - h, w, h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return { surface, x, y, w, h };
  };
}

export function makeWaterOptics() {
  const refract = makeRefraction();
  return (ctx: CanvasRenderingContext2D, ripples: WaterRipple[]) => {
    const canvas = ctx.canvas;
    const result = refract?.(canvas, ripples);
    ctx.save();
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    if (result) {
      const { surface, x, y, w, h } = result;
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(surface, x, y, w, h, x, y, w, h);
    } else {
      // Soft highlights follow the same expanding surface when WebGL is unavailable.
      ctx.globalCompositeOperation = "screen";
      for (const wave of ripples) {
        if (wave.radius < 1) continue;
        const outer = wave.radius + 18 * wave.scale;
        ctx.save();
        ctx.translate(wave.x, wave.y);
        ctx.scale(1, rippleAspect);
        const gradient = ctx.createRadialGradient(0, 0, Math.max(0, wave.radius - 44 * wave.scale), 0, 0, outer);
        gradient.addColorStop(0, "transparent");
        gradient.addColorStop(.37, `rgb(93 144 140 / ${wave.energy * .14})`);
        gradient.addColorStop(.51, "transparent");
        gradient.addColorStop(.75, `rgb(128 179 172 / ${wave.energy * .28})`);
        gradient.addColorStop(1, "transparent");
        ctx.fillStyle = gradient;
        ctx.fillRect(-outer, -outer, outer * 2, outer * 2);
        ctx.restore();
      }
    }
    ctx.restore();
  };
}
