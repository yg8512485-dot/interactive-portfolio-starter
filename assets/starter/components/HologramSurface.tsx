"use client";

import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

export type WavePointer = { x: number; y: number; movedAt: number };

// Both the shaded surface and its loose grains use the same wave in camera space.
// This keeps the disturbed strip under the pointer even as the sculpture turns.
const wave = `
  uniform float uTime, uPower, uAspect, uDpr;
  uniform vec2 uPointer;
  float bandAt(vec2 screen) {
    float along = (screen.x - uPointer.x) * uAspect;
    float curl = sin(along * 8.0 - uTime * 4.0) * 0.025;
    float distanceY = (screen.y - uPointer.y - curl) / 0.155;
    return uPower * exp(-distanceY * distanceY)
      * exp(-0.6 * along * along);
  }
  float bend(float height) {
    return 0.12 * sin(height * 11.0 - uTime * 4.0)
      + 0.023 * sin(height * 53.0 + uTime * 3.0);
  }
`;

const surfaceVertex = `
  ${wave}
  varying vec2 vUv;
  varying vec3 vNormal, vViewPosition;
  varying float vBand;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vec4 clip = projectionMatrix * view;
    vec2 screen = clip.xy / clip.w;
    vBand = bandAt(screen);
    clip.x += clip.w * vBand / uAspect * bend(screen.y);
    vViewPosition = view.xyz;
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    gl_Position = clip;
  }
`;

const surfaceFragment = `
  #define USE_NORMALMAP_TANGENTSPACE
  #include <normalmap_pars_fragment>
  uniform sampler2D uAlbedo, uNormal, uRoughMetal;
  uniform vec2 uNormalScale;
  uniform float uDpr;
  varying vec2 vUv;
  varying vec3 vNormal, vViewPosition;
  varying float vBand;
  float grain(vec2 pixel) {
    return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
  }
  void main() {
    vec3 base = texture2D(uAlbedo, vUv).rgb;
    vec2 finish = texture2D(uRoughMetal, vUv).gb;
    float roughness = clamp(finish.x, 0.17, 0.95);
    float warmPigment = smoothstep(0.045, 0.24, base.r - base.b);
    // Add a subtle material weave to cool-colored rough surfaces.
    // Fade each thread out below pixel size to avoid shimmer during rotation.
    float fabric = smoothstep(0.004, 0.020, base.b - base.r) * smoothstep(0.20, 0.59, roughness);
    vec2 thread = vUv * vec2(520.0, 465.0);
    vec2 resolved = 1.0 - smoothstep(vec2(0.2), vec2(0.47), fwidth(thread));
    vec2 weave = sin(thread * 6.283185) * resolved;
    base *= 1.0 + fabric * dot(weave, vec2(0.046, 0.031));
    vec3 normal = normalize(vNormal);
    vec3 detail = texture2D(uNormal, vUv).xyz * 2.0 - 1.0;
    detail.xy *= uNormalScale * mix(0.77, 0.36, warmPigment);
    vec3 n = normalize(getTangentFrame(vViewPosition, normal, vUv) * detail);
    vec3 eye = normalize(-vViewPosition);
    vec3 key = normalize(vec3(-0.46, 0.65, 0.65));
    float incidence = dot(n, key);
    // Wide, softly joined light bands give the large forms a painted animation finish.
    float lit = smoothstep(-0.45, 0.28, incidence);
    float topLight = smoothstep(0.27, 0.83, incidence);
    vec3 lighting = mix(vec3(0.66, 0.71, 0.81), vec3(0.98, 0.99, 1.00), lit)
      + topLight * vec3(0.16, 0.13, 0.10);
    vec3 color = base * lighting;
    float gloss = pow(max(dot(n, normalize(key + eye)), 0.0), mix(124.0, 14.0, roughness));
    vec3 specular = mix(vec3(1.0, 0.95, 0.88), base, finish.y);
    color += specular * gloss * mix(0.28, 0.019, roughness) * (1.0 - 0.57 * fabric);
    float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.4) * smoothstep(-0.35, 0.8, n.x);
    color += rim * vec3(0.055, 0.080, 0.12) * (1.15 - 0.5 * roughness);

    float dissolve = smoothstep(0.10, 0.91, vBand);
    if (dissolve > 0.0) {
      vec2 pixel = gl_FragCoord.xy / uDpr;
      float noise = grain(floor(pixel * 1.45));
      if (noise < dissolve * 0.50) discard;
      vec2 grid = mat2(0.978, -0.208, 0.208, 0.978) * pixel / 2.85;
      float dots = 1.0 - smoothstep(0.26, 0.49, length(fract(grid) - 0.5));
      vec3 localGlow = mix(vec3(0.025, 0.065, 0.11), vec3(0.12, 0.06, 0.024), warmPigment);
      color = mix(color, color * (0.65 + 0.90 * dots) + localGlow * dots, dissolve);
    }
    gl_FragColor = vec4(color, 1.0 - 0.34 * dissolve);
    #include <colorspace_fragment>
  }
`;

const grainVertex = `
  ${wave}
  uniform sampler2D uAlbedo;
  attribute float seed;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vec4 clip = projectionMatrix * view;
    vec2 screen = clip.xy / clip.w;
    float band = bandAt(screen);
    vec3 n = normalize(normalMatrix * normal);
    float phase = uTime * 3.7 + screen.y * 10.0;
    clip.x += clip.w * band / uAspect * (bend(screen.y) + (seed - 0.5) * 0.28);
    clip.y += clip.w * band * sin(seed * 193.0 + phase) * 0.045;
    vec3 pigment = texture2D(uAlbedo, uv).rgb;
    vColor = pigment * (1.1 + seed) + mix(vec3(0.07, 0.14, 0.22), vec3(0.23, 0.13, 0.07), smoothstep(0.04, 0.25, pigment.r - pigment.b));
    vAlpha = smoothstep(0.08, 0.8, band) * smoothstep(-0.08, 0.55, n.z)
      * (0.4 + 0.55 * seed);
    gl_Position = vAlpha > 0.01 ? clip : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = (0.8 + seed * 1.05) * uDpr;
  }
`;

const grainFragment = `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float alpha = 1.0 - smoothstep(0.22, 0.5, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(vColor, alpha * vAlpha);
    #include <colorspace_fragment>
  }
`;

function scatterOnSurface(mesh: THREE.Mesh, count: number) {
  const sampler = new MeshSurfaceSampler(mesh).build();
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const uvs = new Float32Array(count * 2);
  const uv = new THREE.Vector2();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(point, normal, undefined, uv);
    uv.toArray(uvs, i * 2);
    point.toArray(positions, i * 3);
    normal.toArray(normals, i * 3);
    seeds[i] = Math.random();
  }
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  cloud.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  cloud.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  cloud.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  return cloud;
}

export function HologramSurface({ mesh, compact, pointer, moving, onDraw }: {
  compact: boolean;
  mesh: THREE.Mesh;
  pointer: RefObject<WavePointer>;
  moving: boolean;
  onDraw: () => void;
}) {
  const turntable = useRef<THREE.Group>(null);
  const particles = useRef<THREE.Points>(null);
  const { cloud, surface, grains, uniforms } = useMemo(() => {
    const original = mesh.material as THREE.MeshStandardMaterial;
    const uniforms = {
      uTime: { value: 0 }, uPower: { value: 0 }, uAspect: { value: 1 }, uDpr: { value: 1 },
      uPointer: { value: new THREE.Vector2() }, uAlbedo: { value: original.map },
      uNormal: { value: original.normalMap }, uNormalScale: { value: original.normalScale },
      uRoughMetal: { value: original.roughnessMap },
    };
    return {
      uniforms,
      cloud: scatterOnSurface(mesh, compact ? 7500 : 42000),
      surface: new THREE.ShaderMaterial({ uniforms, vertexShader: surfaceVertex, fragmentShader: surfaceFragment, transparent: true }),
      grains: new THREE.ShaderMaterial({ uniforms, vertexShader: grainVertex, fragmentShader: grainFragment, transparent: true, depthWrite: false }),
    };
  }, [mesh, compact]);

  useEffect(() => () => { cloud.dispose(); surface.dispose(); grains.dispose(); }, [cloud, surface, grains]);

  useFrame(({ gl, size }, delta) => {
    const dt = Math.min(delta, 0.06);
    const input = pointer.current;
    uniforms.uAspect.value = size.width / size.height;
    uniforms.uDpr.value = gl.getPixelRatio();
    if (moving) uniforms.uTime.value += dt;
    const recent = Math.max(0, 1 - (performance.now() - input.movedAt) / 1200);
    if (recent > 0 && uniforms.uPower.value < 0.025) uniforms.uPointer.value.set(input.x, input.y);
    uniforms.uPower.value = moving ? THREE.MathUtils.damp(uniforms.uPower.value, recent, recent ? 14 : 6, dt) : 0;
    const follow = 1 - Math.exp(-22 * dt);
    uniforms.uPointer.value.x += (input.x - uniforms.uPointer.value.x) * follow;
    uniforms.uPointer.value.y += (input.y - uniforms.uPointer.value.y) * follow;
    if (turntable.current) {
      turntable.current.rotation.y = -0.12 + 0.58 * Math.sin(uniforms.uTime.value * 0.21);
    }
    if (particles.current) particles.current.visible = uniforms.uPower.value > 0.075;
  });

  return (
    <group ref={turntable}>
      <mesh onAfterRender={onDraw}
        geometry={mesh.geometry} material={surface} matrix={mesh.matrixWorld} matrixAutoUpdate={false} />
      <points ref={particles} geometry={cloud} material={grains} matrix={mesh.matrixWorld} matrixAutoUpdate={false} renderOrder={2} />
    </group>
  );
}
