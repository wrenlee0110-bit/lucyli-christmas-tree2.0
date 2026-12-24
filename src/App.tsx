import Recording from './Recording';
import type { Ratio } from './capture';
import { useState, useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  shaderMaterial,
  Billboard,
  Edges,
  RoundedBox,
  Stars,
  Sparkles,
} from '@react-three/drei';
import * as THREE from 'three';
import { MathUtils } from 'three';
import { GestureRecognizer, FilesetResolver } from "@mediapipe/tasks-vision";
import './App.css';
import GiftOpening from './GiftOpening';
import SpiralOpening, { spiralDuration } from './SpiralOpening';
import { trackFingerTurn } from './fingerTurn';
import { scatterSnow } from './snow';
import { detectHeart, trackHeart, snowPinchX } from './heartGesture';
import { trackPalmSwipe } from './palmSwipe';
import TreeOrnaments, { OrnamentHalo } from './TreeOrnaments';

import { params, themes, ThemeContext, initialTheme, palette, usePalette, type Theme } from './theme';

// --- Visual settings ---
const CONFIG = {
  tree: { height: 22, radius: 11.8 },
};
type Stage = 'gift' | 'seed' | 'tracing' | 'outline' | 'burst' | 'fallen' | 'growing' | 'formed';
const burstDuration = 2720;
type Tracking = 'loading' | 'ready' | 'unavailable';
const colorNames = {pink: '樱花粉', babyblue: '浅蓝', lavender: '薰衣草紫', silver: '银白', green: '绿色'};

// --- Shader Material (Foliage) ---
const FoliageMaterial = shaderMaterial(
  { uStroke: new Float32Array(48), uAge: new Float32Array(12), uCount: 0, uViewport: new THREE.Vector2(), uPalette: 0, uTime: 0, uProgress: 0, uOpacity: 1, uBurstAge: -1 },
  `uniform vec4 uStroke[12]; uniform float uAge[12]; uniform int uCount; uniform vec2 uViewport;
  uniform float uTime; uniform float uProgress; uniform float uBurstAge;
  attribute vec3 aTargetPos; attribute float aRandom; attribute float aEdge; attribute vec3 aTint;
  varying float vShine; varying float vAge; varying float vEdge; varying float vMist; varying float vBase; varying vec3 vTint;
  varying float vFlight; varying float vEmit; varying vec2 vTrail;
  void main() {
    vec3 noise = sin(uTime * vec3(1.4, 1.1, 1.3) + position * 1.7) * mix(.07, .39, step(.91, aRandom));
    float height = clamp((aTargetPos.y + 11.0) / 22.0, 0.0, 1.0);
    float t = smoothstep(height * 0.56, height * 0.56 + 0.44, uProgress);
    vec3 finalPos = mix(position, aTargetPos + noise, t);
    vFlight = 0.;
    vEmit = 1.;
    vTrail = vec2(0., 1.);
    vec3 travel = vec3(0.);
    float turning = sin(t * 3.14159);
    if (turning > .001) {
      float angle = turning * (1.3 + aRandom * .75);
      float c = cos(angle), s = sin(angle);
      finalPos.xz = mat2(c, s, -s, c) * finalPos.xz;
      finalPos.y += turning * (1.1 + 1.7 * aRandom);
      travel = aTargetPos - position;
      travel.xz = mat2(c, s, -s, c) * travel.xz
        + vec2(-finalPos.z, finalPos.x) * (1.3 + aRandom * .75) * 3.14159 * cos(t * 3.14159);
      vFlight = turning * mix(.14, .86, step(.78, aRandom));
    }
    if (uBurstAge >= 0.) {
      float delay = fract(aRandom * 17.71) * .38;
      float age = uBurstAge - delay;
      float duration = .91 + fract(aRandom * 31.77) * 1.34;
      float s = clamp(age / duration, 0., 1.);
      float horizontal = (1. - exp(-2.5 * s)) / (1. - exp(-2.5));
      float velocityY = mix(-13., 30., aRandom);
      float drop = 11.12 + velocityY - position.y;
      finalPos = vec3(position.x * horizontal, 11.12 + velocityY * s - drop * s * s, position.z * horizontal);
      vEmit = smoothstep(0., .11, age);
      vFlight = (1. - smoothstep(.77, 1., s)) * vEmit;
      travel = vec3(position.x * 2.72 * exp(-2.5*s), velocityY - 2.*drop*s, position.z * 2.72 * exp(-2.5*s));
    }
    if (vFlight > .001) {
      vec2 screen = (mat3(modelViewMatrix) * travel).xy;
      vTrail = screen / max(length(screen), .0001);
    }
    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    float twinkle = pow(0.5 + 0.5 * sin(uTime * (1.35 + aRandom * 0.9) + aRandom * 180.0), 5.0);
    float front = smoothstep(-6.0, 5.0, mvPosition.z - modelViewMatrix[3].z);
    vEdge = aEdge * t * mix(0.5, 1.0, front);
    vShine = smoothstep(0.88, 1.0, aRandom) * twinkle;
    // Keep a luminous inner volume between the reference's bright branch rims.
    // This closes the dark gaps without turning the tree into a solid blob.
    vMist = step(0.86, aRandom) * t;
    vBase = (1. - smoothstep(.085, .29, height)) * t * aEdge;
    vAge = aRandom;
    vTint = aTint;
    float tailSize = vFlight * (32. + smoothstep(.90, .994, aRandom) * 520.);
    float mistSize = 180. + 95. * vEdge;
    float branchLight = t * (1. - smoothstep(.35, .96, height));
    float outskirts = length(position.xz * vec2(.055, .08));
    float groundFade = exp(-.5 * outskirts) * mix(.72, 1., aRandom);
    vEmit *= mix(groundFade, 1., max(t, vFlight));
    gl_PointSize = clamp((59.0 + 47.0 * aRandom + 58.0 * vEdge + 254.0 * vShine + vMist * mistSize + 32. * branchLight + tailSize) / max(1., -mvPosition.z), 1., 26.);
    gl_Position = projectionMatrix * mvPosition;
    // A short swept trail lets fast passes reach particles between pointer samples.
    if (uCount > 0) {
      vec2 pixel = (gl_Position.xy / gl_Position.w * .5 + .5) * uViewport;
      float radius = clamp(min(uViewport.x, uViewport.y) * .125, 44., 112.);
      vec3 seed = fract(aRandom * vec3(173.13, 409.7, 937.43));
      float reach = radius * (.54 + .87 * seed.x);
      float strength = 0.;
      vec2 flow = vec2(0.);
      for (int i = 0; i < 12; i++) {
        if (i >= uCount) break;
        vec2 stepPx = uStroke[i].zw - uStroke[i].xy;
        vec2 d = pixel - uStroke[i].xy;
        d -= stepPx * clamp(dot(d,stepPx) / max(1.,dot(stepPx,stepPx)),0.,1.);
        float age = uAge[i];
        float life = smoothstep(0., .13, age + .04) * (1. - smoothstep(.12, .66 + .54 * seed.y, age));
        float w = life * (1. - smoothstep(0., reach, length(d)));
        if (w > strength) {
          strength = w;
          flow = stepPx / max(length(stepPx), 5.);
        }
      }
      float angle = seed.z * 6.283 + uTime * (.4 + seed.x);
      vec2 drift = .68 * flow + vec2(cos(angle), sin(angle) + .18);
      float flight = .12 + .45 * seed.x + 2.25 * pow(seed.y, 5.);
      vec2 offset = drift * strength * flight * radius;
      // Shape the near field around the latest cursor, leaving distant sparks alone.
      vec2 fromCursor = pixel + offset - uStroke[0].zw;
      float distancePx = length(fromCursor);
      float brushRadius = radius * 1.587;
      float pulse = 1. - smoothstep(.10, .62, uAge[0]);
      float push = pulse * (1. - smoothstep(0., brushRadius, distancePx));
      offset += fromCursor / max(distancePx, 1.) * brushRadius * (.32 + .16 * seed.x) * push;
      gl_Position.xy += offset * 2. * gl_Position.w / uViewport;
      vShine += strength * (.15 + .35 * seed.y);
    }
  }`,
  `uniform int uPalette; uniform float uOpacity; varying float vShine; varying float vAge; varying float vEdge; varying float vMist; varying float vBase; varying vec3 vTint;
  varying float vFlight; varying float vEmit; varying vec2 vTrail;
  void main() {
    vec2 p = abs(gl_PointCoord - 0.5);
    float radius = length(p);
    float core = 1.0 - smoothstep(0.055, 0.39, radius);
    float halo = (1.0 - smoothstep(0.1, 0.5, radius)) * (0.18 * vEdge + 0.33 * vShine);
    float rays = exp(-38.0 * min(p.x, p.y)) * (1.0 - smoothstep(0.04, 0.48, max(p.x, p.y)));
    vec3 tint = mix(vTint, vec3(1., 0.91, 0.96), clamp(vEdge * 0.35 + vShine * 0.8, 0., 1.));
    tint = mix(tint, vec3(1.,.61,.73), vBase * .33);
    float spark = core * (0.34 + vAge * 0.29 + vEdge * 0.41 + vBase * 0.34) + halo + rays * vShine * 0.64;
    float mist = exp(-radius * radius * 17.0) * (0.13 + vEdge * 0.28 + vBase * 0.14);
    tint = mix(tint, vec3(1.,.54,.73), vMist * .38);
    vec2 local = gl_PointCoord - .5;
    local.y = -local.y;
    float along = dot(local, vTrail);
    float across = dot(local, vec2(-vTrail.y, vTrail.x));
    float tightCore = 1. - smoothstep(.04, .19, length(local - .12 * vTrail));
    float tail = exp(-across*across*520.) * smoothstep(-.49, .08, along) * (1. - smoothstep(.08, .19, along));
    float flying = .93 * tightCore + .55 * tail;
    float alpha = mix(mix(spark, mist + rays * vShine * .14, vMist), flying, vFlight);
    vec3 treeTint = uPalette == 0 ? mix(tint, vec3(1.,.77,.86), vFlight * .57)
      : uPalette == 1 ? mix(vec3(.36,.69,.97), vec3(.78,.93,1.), smoothstep(.63,.98,tint.g))
      : uPalette == 2 ? mix(vec3(.79,.63,1.), vec3(.97,.9,1.), smoothstep(.60,.97,tint.g))
      : mix(vec3(.62,.71,.83), vec3(.98,.99,1.), smoothstep(.60,.97,tint.g));
    if (uPalette == 4) {
      treeTint = mix(vec3(.012,.275,.126), vec3(.165,.655,.32), smoothstep(.54,.98,tint.g));
      treeTint = mix(treeTint, vec3(1.,.79,.34), .48*vShine + .35*vFlight);
    }
    gl_FragColor = vec4(treeTint, uOpacity * vEmit * min(1., alpha * 1.02));
  }`
);
extend({ FoliageMaterial });

// --- Helper: Tree Shape ---
function getTreePosition(dense: boolean, outerOnly: boolean) {
  // ZekangLi-Zico/Christmas-Tree: tapered radius, branch wave and spiral dust.
  const spiral = outerOnly || Math.random() < (dense ? 0.36 : 0.23);
  const u = Math.random();
  const h = u ** 1.35;
  const angle = spiral ? u * Math.PI * 18 + (Math.random() - 0.5) * 0.52 : Math.random() * Math.PI * 2;
  const needles = Math.cos(angle * 12 + h * 47) * 0.045 + Math.sin(angle * 21 - h * 53) * 0.025;
  // The branch envelope depends on height, so its radius is the same at every angle.
  const wave = Math.max(0, Math.cos(h * 5.8 * Math.PI * 2)) ** 1.9;
  const fill = spiral ? 0.82 + Math.random() * 0.18 : Math.random() ** 0.37;
  const radius = CONFIG.tree.radius * (1 - h) ** 1.13 * (0.78 + 0.26 * wave) * fill;
  const rim = MathUtils.smoothstep(fill, 0.57, 1) * (0.36 + wave * 0.64) * (0.92 + needles);
  return [
    Math.cos(angle) * radius,
    MathUtils.lerp(-9.9, 11.05, h) + ((1 - fill) * 1.05 + (Math.random() - 0.5) * 0.48) * (1 - h),
    Math.sin(angle) * radius,
    rim,
  ];
}

// --- Component: Foliage ---
const Foliage = ({ stage, decorated }: { stage: Stage; decorated: boolean }) => {
  const canvas = useThree(state => state.gl.domElement);
  const trail = useRef<{ x: number; y: number; time: number }[]>([]);
  useEffect(() => {
    if (!decorated || stage !== 'formed') return;
    const stop = () => { trail.current.length = 0; };
    const move = (event: PointerEvent) => {
      if (event.buttons || event.pointerType !== 'mouse') return stop();
      const bounds = canvas.getBoundingClientRect();
      const time = performance.now();
      const path = trail.current;
      const last = path[path.length - 1];
      if (last && time - last.time > 220) stop();
      const point = { x: event.clientX - bounds.left, y: bounds.bottom - event.clientY, time };
      if (path.length > 1 && time - path[path.length - 2].time < 85) path.pop();
      path.push(point);
      if (path.length > 13) path.shift();
    };
    canvas.addEventListener('pointermove', move, { passive: true });
    canvas.addEventListener('pointerdown', stop);
    return () => {
      stop();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', stop);
    };
  }, [canvas, decorated, stage]);
  const { theme, tone, green, dense } = usePalette();
  const paletteIndex = themes.findIndex(t => t.id === theme);
  const materialRef = useRef<InstanceType<typeof FoliageMaterial>>(null);
  const treeShadow = useRef<InstanceType<typeof FoliageMaterial>>(null);
  const flash = useRef<THREE.Group>(null);
  const lastStage = useRef<Stage>();
  const burstStarted = useRef(0);
  const baseCount = dense ? 72000 : 50000;
  const { geometry, reflection } = useMemo(() => {
    // Append only spiral dust, leaving the original interior and reflection intact.
    const count = baseCount + (green ? 8500 : dense ? 0 : 12000);
    const positions = new Float32Array(count * 3); const targetPositions = new Float32Array(count * 3); const randoms = new Float32Array(count);
    const edges = new Float32Array(count);
    const colors = new Uint8Array(count * 3);
    const reflection = new Float32Array(Math.ceil(baseCount / 8) * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      // Two overlapping Gaussian spreads give the cloud a soft, sparse outer halo.
      const distant = Math.random() < 0.22;
      const spread = distant ? 23 : 10;
      const distance = Math.sqrt(-2 * Math.log(1 - Math.random())) * spread;
      positions[i * 3] = Math.cos(angle) * distance + Math.sin(angle * 2) * distance * 0.16;
      positions[i * 3 + 1] = -11.89 + Math.random() * 0.12 + (distant ? Math.random() ** 2 * 3.7 : 0);
      positions[i * 3 + 2] = Math.sin(angle) * distance * 0.78;
      const [tx, ty, tz, rim] = getTreePosition(dense, i >= baseCount);
      const warmth = Math.random();
      colors[i * 3] = 255;
      colors[i * 3 + 1] = Math.round(171 + 73 * warmth - 23 * rim);
      colors[i * 3 + 2] = Math.round(200 + 49 * warmth - 13 * rim);
      targetPositions[i*3] = tx; targetPositions[i*3+1] = ty; targetPositions[i*3+2] = tz;
      randoms[i] = Math.random();
      edges[i] = rim;
      if (i < baseCount && i % 8 === 0) {
        const j = i / 8 * 3;
        reflection[j] = tx + (Math.random() - 0.5) * 0.36;
        reflection[j + 1] = -11.98;
        reflection[j + 2] = tz * 0.65 + Math.max(0, ty + 11) * 0.75;
      }
    }
    const geometry = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(positions, 3))
      .setAttribute('aTargetPos', new THREE.BufferAttribute(targetPositions, 3))
      .setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1))
      .setAttribute('aEdge', new THREE.BufferAttribute(edges, 1))
      .setAttribute('aTint', new THREE.BufferAttribute(colors, 3, true));
    return { geometry, reflection };
  }, [dense, green, baseCount]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((rootState, delta) => {
    const material = materialRef.current;
    if (!material) return;
    geometry.setDrawRange(0, stage === 'growing' || stage === 'formed' ? Infinity : baseCount);
    const uniforms = material.uniforms;
    uniforms.uTime.value = rootState.clock.elapsedTime;
    const path = trail.current;
    const now = performance.now();
    let count = 0;
    for (let i = path.length - 1; i > 0; i--) {
      const age = (now - path[i].time) / 1000;
      if (age >= 1.2) break;
      const offset = count * 4;
      const stroke = uniforms.uStroke.value;
      stroke[offset] = path[i - 1].x;
      stroke[offset + 1] = path[i - 1].y;
      stroke[offset + 2] = path[i].x;
      stroke[offset + 3] = path[i].y;
      uniforms.uAge.value[count++] = age;
    }
    uniforms.uCount.value = count;
    uniforms.uViewport.value.set(rootState.size.width, rootState.size.height);
    if (stage === 'burst') {
      if (lastStage.current !== 'burst') burstStarted.current = performance.now();
      const age = (performance.now() - burstStarted.current) / 1000;
      uniforms.uBurstAge.value = age;
      uniforms.uProgress.value = 0;
      uniforms.uOpacity.value = 1 - MathUtils.smoothstep(age, 1.25, 2.6) * 0.45;
      if (treeShadow.current) {
        const shadow = treeShadow.current.uniforms;
        shadow.uTime.value = uniforms.uTime.value;
        shadow.uProgress.value = 1;
        shadow.uOpacity.value = 0.36 * MathUtils.smoothstep(age, 0, 0.24) * (1 - MathUtils.smoothstep(age, 0.79, 1.75));
      }
      if (flash.current) {
        flash.current.visible = age < 1.32;
        flash.current.scale.setScalar(Math.max(0.02, 1.62 * (1 - MathUtils.smoothstep(age, 0.15, 1.32))));
      }
    } else {
      uniforms.uBurstAge.value = -1;
      uniforms.uOpacity.value = MathUtils.damp(uniforms.uOpacity.value, stage === 'fallen' ? 0.55 : 1, 7, delta);
      uniforms.uProgress.value = stage === 'fallen' ? 0 : Math.min(1, uniforms.uProgress.value + delta / 1.5);
    }
    lastStage.current = stage;
  });
  return (
    <>
    <points geometry={geometry} frustumCulled={false}>
      {/* @ts-ignore */}
      <foliageMaterial uPalette={paletteIndex} ref={materialRef} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
    {stage === 'burst' && <>
      <points geometry={geometry} frustumCulled={false}>
        {/* @ts-expect-error drei custom shader registered above */}
        <foliageMaterial uPalette={paletteIndex} ref={treeShadow} uOpacity={0} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <group ref={flash} position={[0, 11.12, 0]}><Flare /></group>
    </>}
    {stage === 'formed' && <points>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[reflection, 3]} /></bufferGeometry>
      <shaderMaterial key={theme} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`varying float fade;
          void main() {
            vec4 view = modelViewMatrix * vec4(position, 1.);
            gl_Position = projectionMatrix * view;
            gl_PointSize = clamp(190. / -view.z, 2., 7.);
            fade = (1. - smoothstep(2., 16., position.z)) * (1. - smoothstep(2., 11., abs(position.x)));
          }`}
        fragmentShader={`varying float fade;
          void main() {
            vec2 p = (gl_PointCoord - .5) * vec2(2.8, 1.65);
            gl_FragColor = vec4(${tone('1., .48, .66', '.44,.73,1.', '.82,.68,1.', '.78,.86,1.', '.05,.55,.31')}, exp(-dot(p,p)*5.) * fade * .27);
          }`} />
    </points>}
    </>
  );
};


const Heart = () => {
  const { tone } = usePalette();
  const geometry = useMemo(() => {
    const positions = new Float32Array(650 * 3);
    for (let i = 0; i < 650; i++) {
      const angle = i / 650 * Math.PI * 2;
      const scale = 0.061 * (0.86 + Math.random() * 0.2);
      positions[i * 3] = 16 * Math.sin(angle) ** 3 * scale;
      positions[i * 3 + 1] = (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) * scale;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.22;
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3));
  }, []);

  return (
    <Billboard position={[0, CONFIG.tree.height / 2 + 2.15, 0]} scale={1.12}>
      <points geometry={geometry}>
        <pointsMaterial color={tone('#ffc4dd', '#d7ecff', '#f2deff', '#ffe1ed', '#ffedb9')} size={0.065} transparent opacity={0.82} depthWrite={false} />
      </points>
    </Billboard>
  );
};

function Flare({ position = [0, 0, 0], spread = 1 }: { position?: [number, number, number]; spread?: number }) {
  const { theme, tone } = usePalette();
  return (
    <Billboard position={position}>
      <mesh scale={spread}>
        <planeGeometry args={[18, 4.4]} />
        <shaderMaterial key={theme} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending}
          vertexShader={`varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 p; void main(){
            vec2 q=vec2(p.x*4.2,p.y); float glow=exp(-dot(q,q)*49.);
            float streak=exp(-abs(p.y)*240.)*exp(-abs(p.x)*11.);
            float core=exp(-dot(q,q)*320.);
            gl_FragColor=vec4(${tone('1.,.38+.38*core,.64+.26*core', '.34+.58*core,.71+.26*core,1.', '.8+.19*core,.62+.34*core,1.', '.75+.24*core,.84+.15*core,1.', '1.,.63+.32*core,.13+.47*core')},.46*glow+.27*streak+.37*core);
          }`} />
      </mesh>
    </Billboard>
  );
}

const GiftBox = ({ stage, onOpen }: { stage: Stage; onOpen: () => void }) => {
  const { theme, tone, green, silver, lavender, pastel, ribbon } = usePalette();
  const group = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const giftRibbon = {
    color: ribbon, emissive: green ? '#d6a251' : silver ? '#f68eac' : lavender ? '#ffd2e6' : theme === 'babyblue' ? '#d4ddeb' : '#ffd0a1', emissiveIntensity: 1.5, metalness: 0.28, roughness: 0.34,
  };
  const giftGlow = { tint: { value: new THREE.Color(tone('#ff9ec6', '#87c7f7', '#d9bcff', '#e7f1ff', '#83cda8')) } };
  const giftBowGlow = { tint: { value: new THREE.Color(green ? '#ffcf75' : silver ? '#ffb6ce' : lavender ? '#ffb9da' : pastel ? '#eaf2ff' : '#ffd18f') } };

  const opened = stage !== 'gift';
  const atBase = stage !== 'gift' && stage !== 'seed' && stage !== 'tracing' && stage !== 'outline';
  const { crystal, bow } = useMemo(() => {
    const dots = new Float32Array(2700 * 3);
    const size = [2.4, 1.7, 2.4];
    for (let i = 0; i < dots.length; i += 3) {
      const axis = (i / 3) % 3;
      for (let j = 0; j < 3; j++) dots[i + j] = (Math.random() - 0.5) * size[j];
      dots[i + axis] = ((i / 9 | 0) % 2 ? -0.503 : 0.503) * size[axis];
    }
    const loop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.15, 0),
      new THREE.Vector3(0.48, 0.67, 0.02),
      new THREE.Vector3(0.85, 0.68, 0.04),
      new THREE.Vector3(0.89, 0.44, 0.05),
      new THREE.Vector3(0.54, 0.22, 0.03),
    ], true);
    return {
      crystal: new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dots, 3)),
      bow: new THREE.TubeGeometry(loop, 45, 0.044, 6, true),
    };
  }, []);
  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.rotation.y = Math.PI / 4 + Math.sin(Date.now() * 0.00055) * 0.16;
    const y = atBase ? -11.3 : -6.1 + Math.sin(Date.now() * 0.0015) * 0.12;
    group.current.position.y = MathUtils.damp(group.current.position.y, y, 4, delta);
    group.current.scale.setScalar(MathUtils.damp(group.current.scale.x, atBase ? 0.56 : stage === 'tracing' || stage === 'outline' ? 0.03 : 1.64, 4, delta));
    if (lid.current) {
      lid.current.position.y = MathUtils.damp(lid.current.position.y, stage === 'seed' ? 1.7 : 0.9, 6, delta);
      lid.current.rotation.z = MathUtils.damp(lid.current.rotation.z, stage === 'seed' ? -0.48 : 0, 6, delta);
      lid.current.position.x = MathUtils.damp(lid.current.position.x, stage === 'seed' ? 0.8 : 0, 6, delta);
    }
  });
  return (
    <group ref={group} position={[0, -6.1, 1]} onClick={opened ? undefined : onOpen}>
      {atBase ? <>
        <Billboard position={[0, 0.25, 0]}>
          <OrnamentHalo uniforms={giftGlow} size={7} depth={1.8} />
        </Billboard>
        <Billboard position={[0, 1.34, 0]}>
          <OrnamentHalo uniforms={giftBowGlow} size={3.1} depth={1} />
        </Billboard>
        <RoundedBox args={[2.4, 1.7, 2.4]} radius={0.15} smoothness={3}>
          <meshPhysicalMaterial color={tone('#ebb0c5', '#acd5ff', '#d9bbff', '#dbe6f5', '#568f76')} emissive={tone('#ed83ae', '#73b5ec', '#c9a5f8', '#b4c1d5', '#428463')} emissiveIntensity={1.35} roughness={0.38} clearcoat={0.6} />
        </RoundedBox>
        {[0, Math.PI / 2].map(angle => (
          <group key={angle} rotation-y={angle}>
            <RoundedBox args={[0.34, 1.57, 2.43]} radius={0.045} smoothness={2}>
              <meshStandardMaterial {...giftRibbon} />
            </RoundedBox>
            <RoundedBox args={[0.35, 0.36, 2.65]} position={[0, 0.91, 0]} radius={0.045} smoothness={2}>
              <meshStandardMaterial {...giftRibbon} />
            </RoundedBox>
          </group>
        ))}
        <RoundedBox args={[2.6, 0.31, 2.6]} position={[0, 0.9, 0]} radius={0.095} smoothness={3}>
          <meshPhysicalMaterial color={tone('#ffd9e4', '#e1f3ff', '#f4e6ff', '#f6fbff', '#acdcca')} emissive={tone('#ffaccb', '#a2d8fa', '#d7baff', '#dae6f5', '#64a889')} emissiveIntensity={1.35} roughness={0.32} clearcoat={0.6} />
        </RoundedBox>
        <group position={[0, 1.04, 0]} rotation-y={-0.38}>
          {[-1, 1].map(side => <group key={side} scale={[side, 1, 1]}>
            <mesh geometry={bow} scale={[1.08, 1.05, 3.1]}>
              <meshStandardMaterial {...giftRibbon} />
            </mesh>
            <RoundedBox args={[0.22, 0.075, 0.82]} position={[0.29, 0.08, 0.34]}
              rotation-y={0.59} radius={0.03} smoothness={2}>
              <meshStandardMaterial {...giftRibbon} />
            </RoundedBox>
          </group>)}
          <mesh position={[0, 0.16, 0]} scale={[1.25, 0.78, 0.92]}>
            <sphereGeometry args={[0.18, 16, 10]} />
            <meshStandardMaterial {...giftRibbon} />
          </mesh>
        </group>
      </> : <>
      <mesh>
        <boxGeometry args={[2.4, 1.7, 2.4]} />
        <meshBasicMaterial color={green ? '#23c975' : silver ? '#bdd3eb' : '#ed86b5'} transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide} />
        <Edges color={green ? '#c7ffde' : silver ? '#f6ffff' : '#ffd8e9'} />
      </mesh>
      <points geometry={crystal}>
        <pointsMaterial color={green ? '#8df4bf' : silver ? '#eaf5ff' : '#ffd1ea'} size={0.038} transparent opacity={0.64} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.23, 1.67, 2.43]} /><meshBasicMaterial color={green ? '#f2bc57' : silver ? '#ffbacb' : '#ffdae4'} transparent opacity={0.43} depthWrite={false} /></mesh>
      <mesh position={[0, 0.03, 0]}><boxGeometry args={[2.43, 1.67, 0.23]} /><meshBasicMaterial color={green ? '#f2bc57' : silver ? '#ffbacb' : '#ffdae4'} transparent opacity={0.43} depthWrite={false} /></mesh>
      <group ref={lid} position={[0, 0.9, 0]}>
      <mesh><boxGeometry args={[2.6, 0.3, 2.6]} /><meshBasicMaterial color={green ? '#32bd79' : silver ? '#cddff2' : '#ffb7d4'} transparent opacity={0.46} depthWrite={false} /><Edges color={green ? '#caffda' : silver ? '#f5ffff' : '#ffedf7'} /></mesh>
      {[-1, 1].map(side => (
        <mesh key={side} geometry={bow} scale={[side, 1, 1]}>
          <meshBasicMaterial color={green ? '#ffc446' : silver ? '#ffb6cc' : '#ffd5e9'} />
        </mesh>
      ))}
      </group>
        <Sparkles count={390} scale={[3.5, 3.2, 3.5]} opacity={0.43} color={green ? '#ffd366' : silver ? '#f9faff' : '#ffc4df'} size={2.3} speed={0.34} />
        <Flare position={[0, 1.11, 0]} spread={1.65} />
      </>}
    </group>
  );
};

const seedPosition = new THREE.Vector3(0.12, 3.1, 1.15);

const Spiral = ({ stage, decorated }: { stage: Stage; decorated: boolean }) => {
  const { theme, tone, green, dense } = usePalette();
  const head = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const tracing = stage === 'tracing';
  const hasRibbon = tracing || stage === 'outline' || stage === 'growing' || stage === 'formed';
  const { curve, geometry, dust } = useMemo(() => {
    // Use the upstream polar construction, with wider turns below the crown.
    const nodes = Array.from({ length: 181 }, (_, index) => {
      const u = index / 180;
      const h = 1 - (1 - u) ** 1.18;
      const angle = (u * 3.02 + 0.215) * Math.PI * 2;
      const radius = CONFIG.tree.radius * 1.15 * (1 - h) ** 1.22;
      return new THREE.Vector3(radius * Math.cos(angle), MathUtils.lerp(-8.25, 11.12, h), -radius * Math.sin(angle));
    });
    const curve = new THREE.CatmullRomCurve3(nodes);
    const dustCount = green ? 12000 : dense ? 8500 : 2000;
    const dustPositions = new Float32Array(dustCount * 3);
    const sample = new THREE.Vector3();
    for (let i = 0; i < dustCount; i++) {
      curve.getPointAt(i / (dustCount - 1), sample);
      const spread = 0.18 + Math.random() ** 2.4 * 1.25;
      dustPositions[i * 3] = sample.x + (Math.random() - 0.5) * spread;
      dustPositions[i * 3 + 1] = sample.y + (Math.random() - 0.5) * spread;
      dustPositions[i * 3 + 2] = sample.z + (Math.random() - 0.5) * spread;
    }
    return {
      curve,
      geometry: new THREE.TubeGeometry(curve, 360, 0.048, 6, false),
      dust: new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustPositions, 3)),
    };
  }, [dense, green]);
  useEffect(() => () => {
    geometry.dispose();
    dust.dispose();
  }, [geometry, dust]);
  useFrame((_, delta) => {
    progress.current = !hasRibbon ? 0 : tracing || stage === 'growing' ? Math.min(1, progress.current + delta * 0.72) : 1;
    const ribbonProgress = tracing ? MathUtils.clamp((progress.current - 0.15) / 0.85, 0, 1) : progress.current;
    geometry.setDrawRange(0, Math.floor(360 * ribbonProgress) * 36);
    dust.setDrawRange(0, Math.floor(dust.attributes.position.count * ribbonProgress));
    if (!head.current) return;
    if (stage === 'seed') {
      head.current.position.set(seedPosition.x, MathUtils.damp(head.current.position.y, seedPosition.y, 3, delta), seedPosition.z);
    } else if (tracing && progress.current < 0.15) {
      const start = 1 - progress.current / 0.15;
      curve.getPointAt(0, head.current.position);
      head.current.position.multiplyScalar(1 - start).addScaledVector(seedPosition, start);
    } else if (hasRibbon) {
      curve.getPointAt(ribbonProgress, head.current.position);
    }
  });
  return (
    <>
    <mesh geometry={geometry} visible={hasRibbon}>
        <shaderMaterial key={theme} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={`varying float nearSide; varying float ribbonU;
            void main() {
              vec4 view = modelViewMatrix * vec4(position, 1.);
              nearSide = smoothstep(-6.0, 0.6, view.z - modelViewMatrix[3].z);
              ribbonU = uv.x;
              gl_Position = projectionMatrix * view;
            }`}
          fragmentShader={`varying float nearSide; varying float ribbonU;
            void main(){gl_FragColor=vec4(${tone('1.,.60+.28*nearSide,.76+.20*nearSide', '.46+.39*nearSide,.77+.18*nearSide,1.', '.83+.15*nearSide,.69+.25*nearSide,1.', '.68+.30*nearSide,.76+.23*nearSide,1.', '1.,.49+.23*nearSide,.09+.21*nearSide')},(.052+.948*nearSide)*smoothstep(0.,.07,ribbonU));}`} />
      </mesh>
      <mesh geometry={geometry} visible={hasRibbon}>
        <shaderMaterial key={theme} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={`varying float halo;
            void main() {
              vec4 view = modelViewMatrix * vec4(position + normal * 0.20, 1.);
              float facing = pow(max(0., dot(normalize(normalMatrix * normal), normalize(-view.xyz))), 2.);
              halo = facing * mix(.12, 1., smoothstep(-6.2, 3.3, view.z - modelViewMatrix[3].z));
              gl_Position = projectionMatrix * view;
            }`}
          fragmentShader={`varying float halo; void main(){gl_FragColor=vec4(${tone('1.,.35,.62', '.37,.72,1.', '.8,.61,1.', '.71,.81,1.', '1.,.47,.07')},${green ? '.39' : '.36'}*halo);}`} />
      </mesh>
      <points geometry={dust} visible={hasRibbon}>
        <pointsMaterial color={tone('#ffc2df', '#b1e3ff', '#e0c3ff', '#ebf3ff', '#ffc04d')} size={0.076} transparent opacity={0.54} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <group ref={head} visible={stage === 'seed' || hasRibbon} position={[0.25, -6, 1.15]}>
        {!decorated && <mesh><sphereGeometry args={[0.175, 12, 8]} /><meshBasicMaterial color={[1.65, 1.06, 1.32]} toneMapped={false} /></mesh>}
        {!decorated && <Flare spread={stage === 'formed' ? 1.28 : 1.12} />}
      </group>
    </>
  );
};

// --- Main Scene Experience ---
const Experience = ({ stage, rotationTarget, onGiftOpen, greeting, decorated, split, zoom }: {
  zoom: number;
  split: boolean;
  stage: Stage; rotationTarget: { current: { angle: number; lastMove: number } }; onGiftOpen: () => void;
  greeting: boolean;
  decorated: boolean;
}) => {
  const { theme, tone } = usePalette();
  const stageGroup = useRef<THREE.Group>(null);
  const rotatingScene = useRef<THREE.Group>(null);
  const offset = useRef(0);
  const idleSpeed = useRef(0);
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const cameraRight = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }, delta) => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = stage === 'formed' && !greeting ? 37.5 : 43;
      const aspect = size.width / Math.max(1, size.height);
      const fit = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(fov / 2)) * Math.max(1, 0.98 / aspect)));
      const next = MathUtils.damp(camera.fov, fit, 4.8, delta);
      if (camera.zoom !== zoom || Math.abs(camera.fov - next) > 0.002) {
        camera.zoom = zoom;
        camera.fov = next;
        camera.updateProjectionMatrix();
      }
    }
    if (stageGroup.current) {
      const sideBySide = !split && size.width > 720 && size.width > size.height;
      offset.current = MathUtils.damp(offset.current, greeting && sideBySide ? -8.9 : 0, 4, delta);
      cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(offset.current);
      stageGroup.current.position.set(cameraRight.x, -6, cameraRight.z);
    }
    if (rotatingScene.current) {
      const turn = rotationTarget.current;
      const idle = stage === 'formed' && !reducedMotion.matches && performance.now() - turn.lastMove > 1000;
      idleSpeed.current = idle ? MathUtils.damp(idleSpeed.current, 0.192, 2.6, delta) : 0;
      turn.angle += idleSpeed.current * Math.min(delta, 0.05);
      const scene = rotatingScene.current;
      scene.rotation.y = MathUtils.damp(scene.rotation.y, turn.angle, 8, delta);
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, -3.3, 43]} fov={43} />
      <OrbitControls target={[0, -6.55, 0]} enablePan={false} enableZoom={false} maxPolarAngle={Math.PI / 1.7} />

      <color attach="background" args={['#02040b']} />
      <Stars radius={100} depth={55} count={1250} factor={4.25} saturation={0} fade speed={0.15} />
      <ambientLight intensity={0.35} color={tone('#4b183e', '#243956', '#411f62', '#28384a', '#244532')} />
      <pointLight position={[0, 12, 8]} intensity={120} color={tone('#ff9ccc', '#e1f3ff', '#f0dcff', '#eff8ff', '#ffedc5')} />
      <pointLight position={[-18, 4, -10]} intensity={65} color={tone('#d85da6', '#85afff', '#ac7bff', '#aec9e8', '#6fc99c')} />
      <pointLight position={[0, -16, 10]} intensity={45} color="#fff0fa" />

      <group ref={stageGroup} position={[0, -6, 0]}>
        <group ref={rotatingScene}>
        {(['burst', 'fallen', 'growing', 'formed'] as Stage[]).includes(stage) && <Foliage stage={stage} decorated={decorated} />}
        {stage === 'formed' && (decorated ? <TreeOrnaments /> : greeting && <Heart />)}
        <Spiral stage={stage} decorated={decorated} />
        </group>
        <GiftBox stage={stage} onOpen={onGiftOpen} />
        {stage === 'formed' && <Flare position={[0, -11.88, 1.4]} spread={0.66} />}
        <mesh position={[0, -12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[37, 29]} />
          <shaderMaterial key={theme} transparent depthWrite={false} uniforms={{ uRings: { value: stage === 'burst' || stage === 'fallen' ? 0 : 1 } }}
            vertexShader={`varying vec2 vUv;
              void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
            fragmentShader={`uniform float uRings; varying vec2 vUv;
              void main() {
                float r = length((vUv - 0.5) * 2.0);
                float glow = exp(-r*r*20.0) * 0.36;
                float rings = pow(0.5 + 0.5 * cos(r * 116.0), 16.0) * exp(-abs(r - 0.34) * 9.0) * 0.075 * uRings;
                vec2 p = vUv - vec2(0.5, 0.32);
                float reflection = exp(-p.x*p.x*270.0 - p.y*p.y*19.0);
                float ripples = 0.84 + 0.16 * sin(p.y * 114.0 + sin(p.x * 59.0) * 1.5);
                float core = exp(-r*r*155.0) * 0.6;
                vec2 washOffset = (vUv - vec2(.5, .40)) * vec2(3.3, 8.);
                float wash = exp(-dot(washOffset, washOffset)) * .11;
                vec2 border = 1. - smoothstep(vec2(.35), vec2(.5), abs(vUv - .5));
                gl_FragColor = vec4(${tone('0.98, 0.47 + core * 0.58, 0.68 + core * 0.36', '.32+.46*core,.68+.23*core,1.', '.76+.2*core,.59+.3*core,1.', '.66+.28*core,.76+.21*core,.92', '.08+.55*core,.53+.32*core,.28+.13*core')}, (glow + core + rings + wash + reflection * ripples * 0.32) * border.x * border.y);
              }`} />
        </mesh>
        <Sparkles count={740} position={[0, -11.9, 0]} scale={[34, 0.38, 11]} size={2.8} speed={0.19} opacity={0.34} color={tone('#ffc3e4', '#94cefa', '#e1caff', '#dfefff', '#fadb88')} />
      </group>

    </>
  );
};

// --- Gesture Controller ---
type GestureControllerProps = {
  onGesture: (gesture: 'CHAOS' | 'FORMED') => void;
  onMove: (angleDelta: number) => void;
  onTurn: () => void;
  onSwipe: () => void;
  onRightFist: () => void;
  onHeart: () => void;
  onSnow?: (x: number) => void;
  heartEnabled: boolean;
  cameraOn: boolean;
  zh: boolean;
  onTracking: (status: Tracking) => void;
};

const GestureController = (props: GestureControllerProps) => {
  const { cameraOn, zh } = props;
  const [cameraStatus, setCameraStatus] = useState<'opening' | 'blocked' | ''>('opening');
  const videoRef = useRef<HTMLVideoElement>(null);
  const latest = useRef(props);
  useEffect(() => { latest.current = props; }, [props]);

  useEffect(() => {
    if (!cameraOn || !videoRef.current) return;
    const video: HTMLVideoElement = videoRef.current;

    let recognizer: GestureRecognizer | undefined;
    let stream: MediaStream | undefined;
    let frame = 0;
    let stopped = false;
    let lastFrame = -1;
    let lastPrediction = -Infinity;
    let lastLeft = '';
    let lastRight = '';
    let lastSnow = -Infinity;
    let lastRightX: number | undefined;
    const palmSwipe = trackPalmSwipe();
    const fingerTurn = trackFingerTurn();
    const heartGesture = trackHeart();

    function stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      video.srcObject = null;
      stream?.getTracks().forEach(track => track.stop());
      recognizer?.close();
    }

    function fail(error: unknown) {
      if (stopped) return;
      latest.current.onTracking('unavailable');
      console.error('Gesture recognition failed', error);
      if (!stream || video.paused) stop();
      else recognizer?.close();
      recognizer = undefined;
    }

    function predict(now: number) {
      try {
        if (recognizer && video.readyState >= 2 && video.currentTime !== lastFrame && now - lastPrediction >= 45) {
          lastFrame = video.currentTime;
          lastPrediction = now;
          const results = recognizer.recognizeForVideo(video, now);
          const { onGesture, onMove, onSwipe, onTurn, onRightFist, heartEnabled, onHeart, onSnow } = latest.current;
          const leftIndex = results.handedness.findIndex(hand => hand[0]?.categoryName === 'Left');
          const rightIndex = results.handedness.findIndex(hand => hand[0]?.categoryName === 'Right');
          const left = results.gestures[leftIndex]?.[0];
          const right = results.gestures[rightIndex]?.[0];
          const leftGesture = left && left.score > 0.5 ? left.categoryName : '';
          const rightGesture = right && right.score > 0.5 ? right.categoryName : '';
          const hand = results.landmarks[rightIndex];
          const heart = heartEnabled && leftIndex >= 0 && rightIndex >= 0 &&
            detectHeart([results.landmarks[leftIndex], hand], video.videoWidth / video.videoHeight);
          if (heartGesture(heart, now)) onHeart();
          const pinch = onSnow && !heart ? snowPinchX(results.landmarks, video.videoWidth / video.videoHeight) : undefined;
          if (pinch !== undefined) {
            lastSnow = now;
            onSnow?.(pinch);
          }
          // Avoid releasing the tree or rotating it as the fingers separate.
          const snowActive = !!onSnow && now - lastSnow < 260;
          const distance = (a: number, b: number) => hand ? Math.hypot(
            (hand[a].x - hand[b].x) * video.videoWidth / video.videoHeight, hand[a].y - hand[b].y,
          ) : 0;
          const palmOpen = !!hand && (rightGesture === 'Open_Palm' || (!rightGesture || rightGesture === 'None') &&
            [5, 9, 13, 17].filter(base =>
              distance(base, base + 3) > .83 * (distance(base, base + 1) + distance(base + 1, base + 2) + distance(base + 2, base + 3)) &&
              distance(0, base + 3) > distance(0, base + 1) + .25 * distance(0, 9),
            ).length >= 3);
          const pointing = !!hand && !palmOpen && rightGesture !== 'Closed_Fist' &&
            (rightGesture === 'Pointing_Up' ||
              (distance(5, 8) > (distance(5, 6) + distance(6, 7) + distance(7, 8)) * .79 &&
               distance(9, 12) < (distance(9, 10) + distance(10, 11) + distance(11, 12)) * .81));
          const leftLabel = leftIndex < 0 ? '' : heart ? 'Heart' : leftGesture || 'None';
          const rightLabel = rightIndex < 0 ? '' : heart ? 'Heart' : palmOpen ? 'Open_Palm' : pointing ? 'Pointing_Up' : rightGesture || 'None';
          if (leftLabel !== lastLeft || rightLabel !== lastRight) {
            if (!snowActive && !heart && leftLabel !== lastLeft && leftGesture === 'Closed_Fist') onGesture('FORMED');
            if (!snowActive && !heart && lastLeft !== 'Heart' && leftLabel !== lastLeft && leftGesture === 'Open_Palm') onGesture('CHAOS');
            if (!snowActive && !heart && rightLabel !== lastRight && rightGesture === 'Closed_Fist') onRightFist();
            lastLeft = leftLabel;
            lastRight = rightLabel;
          }

          const tip = hand && pointing ? { x: (1 - hand[8].x) * video.videoWidth / video.videoHeight, y: hand[8].y } : undefined;
          if (fingerTurn(tip, now)) onTurn();
          const palmX = hand && !snowActive && !heart && palmOpen ? 1 - (hand[0].x + hand[5].x + hand[17].x) / 3 : undefined;
          if (palmSwipe(palmX, now)) onSwipe();
          if (palmX !== undefined) {
            const x = palmX;
            const movement = lastRightX === undefined ? 0 : x - lastRightX;
            lastRightX = x;
            if (Math.abs(movement) > 0.0015) onMove(MathUtils.clamp(movement * 11, -0.45, 0.45));
          } else {
            lastRightX = undefined;
          }
        }
        frame = requestAnimationFrame(predict);
      } catch (error) {
        fail(error);
      }
    }

    async function setup() {
      setCameraStatus('opening');
      latest.current.onTracking('loading');
      try {
        const camera = await navigator.mediaDevices.getUserMedia({ video: true });
        if (stopped) {
          camera.getTracks().forEach(track => track.stop());
          return;
        }
        stream = camera;
        video.srcObject = stream;
        await video.play();
        if (stopped) return;
        setCameraStatus('');
      } catch (error) {
        if (!stopped) setCameraStatus('blocked');
        fail(error);
        return;
      }
      try {
        const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
        if (stopped) return;
        const model = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
        });
        if (stopped) {
          model.close();
          return;
        }
        recognizer = model;
        latest.current.onTracking('ready');
        frame = requestAnimationFrame(predict);
      } catch (error) {
        fail(error);
      }
    }

    queueMicrotask(() => { if (!stopped) void setup(); });
    return stop;
  }, [cameraOn]);
  return (
    <>
      <video id="gesture-preview" ref={videoRef} className="gesture-preview"
        hidden={!cameraOn} aria-label={zh ? '摄像头预览' : 'Camera preview'} playsInline muted autoPlay />
      {cameraOn && cameraStatus && <span className="camera-status" role="status">
        {cameraStatus === 'opening' ? (zh ? '正在打开摄像头…' : 'Opening camera…')
          : (zh ? '无法打开摄像头，请检查权限' : 'Camera unavailable · Check permissions')}
      </span>}
    </>
  );
};

const automaticStages: Partial<Record<Stage, { next: Stage; delay: number }>> = {
  tracing: { next: 'outline', delay: spiralDuration },
  burst: { next: 'fallen', delay: burstDuration },
  growing: { next: 'formed', delay: 1650 },
};

export default function GrandTreeApp() {
  const [zh, setZh] = useState(false);
  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
  }, [zh]);
  const [tracking, setTracking] = useState<Tracking>('loading');
  const t = (en: string, cn: string) => zh ? cn : en;
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const { green, silver, lavender, pastel, ribbon } = palette(theme);
  const colorIndex = themes.findIndex(item => item.id === theme);
  const wheel = useRef({ time: -Infinity, distance: 0, moved: false });
  const swipe = useRef({ y: 0, moved: false });
  function colorSlot(index: number, center: number) {
    return (index - center + themes.length + 2) % themes.length - 2;
  }
  function stepColor(direction: number) {
    selectTheme(themes[(colorIndex + direction + themes.length) % themes.length].id);
  }
  function swipeColor(y: number) {
    const distance = swipe.current.y - y;
    if (swipe.current.moved || Math.abs(distance) < 14) return;
    swipe.current.moved = true;
    stepColor(Math.sign(distance));
  }
  function scrollColors(event: React.WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const gesture = wheel.current;
    if (event.timeStamp - gesture.time > 160) {
      gesture.distance = 0;
      gesture.moved = false;
    }
    gesture.time = event.timeStamp;
    if (gesture.moved) return;
    gesture.distance += event.deltaY * (event.deltaMode ? 32 : 1);
    if (Math.abs(gesture.distance) >= 24) {
      gesture.moved = true;
      stepColor(Math.sign(gesture.distance));
    }
  }
  function selectTheme(id: Theme) {
    if (theme === id) return;
    const next = themes.findIndex(item => item.id === id);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll<HTMLButtonElement>('.color-scroll button').forEach((button, index) => {
        const from = colorSlot(index, colorIndex);
        const to = colorSlot(index, next);
        const position = (slot: number) => ({ translate: `0 ${slot * 112}%` });
        // Wrap at the ends without moving across the selected swatch.
        const frames = Math.abs(to - from) > 2
          ? [position(from), { ...position(Math.sign(from) * 3), offset: .48 },
             { ...position(Math.sign(to) * 3), offset: .48 }, position(to)]
          : [position(from), position(to)];
        button.animate(frames, { duration: 440, easing: 'cubic-bezier(.22,.75,.22,1)' });
      });
    }
    const url = new URL(location.href);
    url.searchParams.set('theme', id);
    history.replaceState(history.state, '', url);
    if (document.activeElement?.closest('.color-scroll')) {
      document.querySelector<HTMLButtonElement>(`.color-scroll button[data-color="${id}"]`)?.focus({ preventScroll: true });
    }
    setTheme(id);
  }
  const [stage, setStage] = useState<Stage>(() =>
    params.get('view') === 'tree' ? 'formed' : 'gift',
  );
  const rotationTarget = useRef({ angle: 0, lastMove: performance.now() });
  const [cameraOn, setCameraOn] = useState(true);
  const [ratio, setRatio] = useState<Ratio>('Original');
  const [recordingOpen, setRecordingOpen] = useState(false);
  const split = ratio !== 'Original' && cameraOn;
  const [instructionsVisible, setInstructionsVisible] = useState(false);
  const tap = useRef<React.Touch | null>(null);
  function dismissPanels(event: React.TouchEvent) {
    const start = tap.current;
    tap.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    if (Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 10) return;
    if (instructionsVisible) setInstructionsVisible(false);
    else setRecordingOpen(false);
  }
  const [messageVisible, setMessageVisible] = useState(false);
  const snowLayer = useRef<HTMLDivElement>(null);
  const [heartLights, setHeartLights] = useState(0);
  const [decorated, setDecorated] = useState(stage === 'formed' && params.has('decorated'));
  const composition = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const area = composition.current!;
    let previous = 0;
    function magnify(factor: number) {
      setZoom(value => Math.max(0.5, Math.min(1.75, value * factor)));
    }
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      magnify(Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.002)));
    }
    function pinch(event: TouchEvent) {
      if (event.touches.length !== 2) { previous = 0; return; }
      event.preventDefault();
      const [a, b] = event.touches;
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (previous && distance) magnify(distance / previous);
      previous = distance;
    }
    // Safari on macOS sends gesture events instead of Ctrl+wheel.
    let lastScale = 1;
    function gesture(event: Event) {
      event.preventDefault();
      const { scale } = event as Event & { scale: number };
      if (!previous && event.type === 'gesturechange' && scale > 0) magnify(scale / lastScale);
      lastScale = scale || 1;
    }
    const controller = new AbortController();
    const options = { passive: false, signal: controller.signal };
    area.addEventListener('wheel', wheel, options);
    for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
      area.addEventListener(name, pinch, options);
    area.addEventListener('gesturestart', gesture, options);
    area.addEventListener('gesturechange', gesture, options);
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const transition = automaticStages[stage];
    if (!transition) return;
    const timeout = window.setTimeout(() => setStage(transition.next), transition.delay);
    return () => window.clearTimeout(timeout);
  }, [stage]);

  const openGift = () => setStage(current => current === 'gift' ? 'seed' : current);
  const turn = () => setStage(current => current === 'seed' ? 'tracing' : current === 'fallen' ? 'growing' : current);
  const decorate = () => { if (stage === 'formed') setDecorated(true); };
  const lightGreeting = () => {
    setMessageVisible(true);
    setHeartLights(count => count + 1);
  };
  const explode = () => {
    if (stage !== 'outline' && stage !== 'formed') return;
    setMessageVisible(false);
    setHeartLights(0);
    setDecorated(false);
    setStage('burst');
  };
  const right = t('Right hand', '右手');
  const left = t('Left hand', '左手');
  const scatter = [left, t('Open your palm to scatter the stars', '张开手掌，让星光散落')];
  const steps: Record<Stage, string[][]> = {
    gift: [[left, t('Make a fist to open the gift', '握拳，打开礼盒')]],
    seed: [[right, t('Circle your index finger to trace the tree', '食指画圈，勾勒树形')]],
    tracing: [['', t('Watch the light spiral up', '等待光点绕出树形')]],
    outline: [scatter],
    burst: [['', t('Wait for the stars to settle', '等待星光落下')]],
    fallen: [
      [right, t('Circle your index finger to grow the tree', '食指画圈，长出圣诞树')],
      [left, t('Or make a fist to grow the tree', '也可握拳，长出圣诞树')],
    ],
    growing: [['', t('Watch the tree grow', '等待圣诞树长成')]],
    formed: [
      ...(!decorated ? [[right, t('Make a fist to add ornaments', '握拳，挂上装饰')]] : []),
      ...(!messageVisible ? [[right, t('Swipe right to send a greeting', '向右挥，送出圣诞祝福')]] : []),
      [right, t('Move an open palm sideways to rotate the tree', '张开手掌左右移动，旋转圣诞树')],
      scatter,
      heartLights > 0
        ? [t('Either hand', '任一只手'), t('Pinch near the top and slide sideways for snow', '在画面上方捏合拇指和食指，横移撒雪')]
        : [t('Both hands', '双手'), t('Make a heart to light the greeting', '比心，点亮祝福')],
    ],
  };
  const instructions = steps[stage];
  const current = stage === 'formed' && messageVisible ? instructions.at(-1)! : instructions[0];
  const hint = current.filter(Boolean).join(zh ? '' : ' · ');
  const action = stage === 'gift' ? [t('Open Gift', '打开礼盒'), openGift] as const
    : stage === 'seed' ? [t('Trace the Light', '勾勒树形'), turn] as const
    : stage === 'outline' || stage === 'formed' ? [t('Release Stardust', '散落星光'), explode] as const
    : stage === 'fallen' ? [t('Grow the Tree', '长出圣诞树'), turn] as const
    : null;

  return (
    <ThemeContext.Provider value={theme}>
    <main className="christmas-stage" data-theme={theme}
      onTouchStartCapture={event => {
        tap.current = event.touches.length === 1 && (instructionsVisible || recordingOpen)
          && !(event.target as Element).closest('.scene-controls, .live-hint, .color-rail, dialog')
          ? event.touches[0] : null;
      }}
      onTouchEndCapture={dismissPanels}
      style={{ '--ribbon': ribbon, '--accent': themes.find(item => item.id === theme)?.color } as React.CSSProperties}>
      <div className="color-rail" role="group" aria-label={t('Christmas tree color', '圣诞树颜色')}
        onWheel={scrollColors}
        onTouchStart={event => {
          swipe.current = { y: event.touches[0].clientY, moved: event.touches.length !== 1 };
        }}
        onTouchMove={event => {
          if (event.touches.length === 1) swipeColor(event.touches[0].clientY);
        }}
        onTouchEnd={event => swipeColor(event.changedTouches[0].clientY)}
        onPointerDown={event => {
          if (!event.isPrimary || event.pointerType === 'touch') return;
          swipe.current = { y: event.clientY, moved: false };
          (event.target as Element).setPointerCapture(event.pointerId);
        }}
        onPointerUp={event => {
          if (event.isPrimary && event.pointerType !== 'touch') swipeColor(event.clientY);
        }}
        onKeyDown={event => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          stepColor(event.key === 'ArrowUp' ? -1 : 1);
        }}>
        <span aria-hidden="true">{t('COLOR', '颜色')}</span>
        <div className="color-scroll">
          {themes.map(({ id, label, color }, index) => {
            const slot = colorSlot(index, colorIndex);
            return (
              <button key={id} data-color={id} type="button" aria-label={t(label, colorNames[id])} title={t(label, colorNames[id])}
                style={{ '--slot': slot } as React.CSSProperties}
                aria-pressed={theme === id} tabIndex={slot === 0 ? 0 : -1}
                onClick={event => { if (!event.detail || !swipe.current.moved) selectTheme(id); }}>
                <i style={{ backgroundColor: color }} />
              </button>
            );
          })}
        </div>
        <span aria-hidden="true">{zh ? colorNames[theme] : themes.find(t => t.id === theme)?.label}</span>
      </div>
      {pastel && <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        {green && <filter id="gold-light" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 .07 0 0  .48 .44 0 0 0  -.22 .68 .07 0 0  0 0 0 1 0" />
        </filter>}
        <filter id="pearl-pastel" colorInterpolationFilters="sRGB">
          <feColorMatrix values={green ? ".015 .58 .14 0 0  .46 .35 .09 0 0  .25 .34 .15 0 0  0 0 0 1 0" : silver
            ? ".26 .54 .14 0 0  .29 .55 .14 0 0  .33 .54 .16 0 0  0 0 0 1 0"
            : lavender ? ".36 .44 .12 0 0  .18 .64 .06 0 0  .76 .12 .21 0 0  0 0 0 1 0"
            : ".16 .58 0 0 0  .45 .49 0 0 0  1.02 0 .05 0 0  0 0 0 1 0"} />
        </filter>
      </svg>}
      <div ref={composition} style={{ '--scene-zoom': zoom } as React.CSSProperties}
        className={split ? 'composition split' : 'composition'} data-ratio={ratio === 'Original' ? undefined : ratio}>
        <div className="tree-area">
          <div className="christmas-canvas">
            <Canvas dpr={[1, 1.25]} gl={{ toneMapping: THREE.ReinhardToneMapping, antialias: false }}>
              <Experience zoom={zoom} stage={stage} rotationTarget={rotationTarget} onGiftOpen={openGift} split={split} greeting={messageVisible} decorated={decorated} />
            </Canvas>
          </div>
          {(stage === 'gift' || stage === 'seed' || stage === 'tracing') && <GiftOpening openLabel={t('Open gift box', '打开礼盒')} phase={stage} onOpen={openGift} size={0.66 * zoom} />}
          {(stage === 'tracing' || stage === 'outline') && <SpiralOpening phase={stage} />}
          {heartLights > 0 && <div ref={snowLayer} className="snowfall" aria-hidden="true"
            style={{ color: green ? '#ffda78' : themes.find(t => t.id === theme)?.color }} />}
          {messageVisible && (
            <div className="christmas-message">
              <div className="greeting-lockup">
                <span className="greeting-reveal"><span className={heartLights ? 'greeting-lit' : undefined}>Merry Christmas</span></span>
                {heartLights > 0 && <div key={heartLights} className="greeting-hearts" aria-hidden="true">
                  <svg className="greeting-heart-colors" width="0" height="0">
                    <defs>
                      <path id="greeting-heart-shape" d="M16 28C13 25 3 19 3 11.5C3 4.5 11 2 16 8C21 2 29 4.5 29 11.5C29 19 19 25 16 28Z" />
                      <radialGradient id="greeting-heart-fill" cx={pastel ? "34%" : "47%"} cy="36%" r="73%">
                        <stop stopColor={green ? '#fff7ce' : silver ? '#fffafd' : lavender ? '#fcf3ff' : pastel ? '#edfaff' : '#ffafd4'} />
                        <stop offset=".62" stopColor={green ? '#ffd454' : silver ? '#ffe1eb' : lavender ? '#dab2ff' : pastel ? '#95d3fa' : '#f579b4'} stopOpacity=".75" />
                        <stop offset="1" stopColor={green ? '#f39a19' : silver ? '#ffc5dc' : lavender ? '#995de4' : pastel ? '#65aae7' : '#ffb3d6'} stopOpacity=".8" />
                      </radialGradient>
                    </defs>
                  </svg>
                  {[0, 1].map(group => <div key={group} className="greeting-heart-cluster">
                      {Array.from({ length: group === 0 ? 5 : 2 }, (_, index) => (
                      <svg key={index} viewBox="0 0 32 32">
                        <g>
                          <use href="#greeting-heart-shape" className="greeting-heart-bloom" />
                          <use href="#greeting-heart-shape" />
                        </g>
                      </svg>
                    ))}
                  </div>)}
                </div>}
              </div>
            </div>
          )}
        </div>
        <GestureController zh={zh} onTracking={setTracking}
          onSnow={heartLights > 0 ? x => { if (snowLayer.current) scatterSnow(snowLayer.current, x); } : undefined}
          onGesture={gesture => {
            if (gesture === 'CHAOS') explode();
            else if (stage === 'fallen') turn();
            else openGift();
          }}
          onMove={angleDelta => {
            if (stage === 'formed' || stage === 'fallen') {
              rotationTarget.current.angle += angleDelta;
              rotationTarget.current.lastMove = performance.now();
            }
          }}
          onTurn={turn}
          onRightFist={decorate}
          heartEnabled={stage === 'formed'}
          onHeart={lightGreeting}
          onSwipe={() => { if (stage === 'formed') setMessageVisible(true); }}
          cameraOn={cameraOn} />
      </div>
      <button type="button" className="live-hint" aria-controls="gesture-instructions"
        aria-expanded={instructionsVisible} onClick={() => setInstructionsVisible(v => !v)}>
        <span aria-live="polite" aria-atomic="true">{hint}</span>
        {(!cameraOn || tracking !== 'ready') && <small>{!cameraOn
          ? t('Camera off · Tap for controls', '摄像头已关闭，点此手动操作')
          : tracking === 'loading'
          ? t('Loading gestures…', '正在加载手势识别…')
          : t('Gestures unavailable · Tap for controls', '手势识别不可用，点此手动操作')}</small>}
      </button>
      <div className="scene-controls">
        <div id="gesture-instructions" className="gesture-instructions" hidden={!instructionsVisible}>
          <div className="language-switch" role="group" aria-label={t('Language', '语言')}>
            <span>{t('Language', '语言')}</span>
            <button type="button" lang="en" aria-pressed={!zh} onClick={() => setZh(false)}>English</button>
            <button type="button" lang="zh-CN" aria-pressed={zh} onClick={() => setZh(true)}>中文</button>
          </div>
          <ul className="gesture-steps">
            {instructions.map(step => (
              <li key={step[1]}>
                {step[0] && <strong>{step[0]}</strong>}{step[1]}
              </li>
            ))}
          </ul>
          <div>
            {stage === 'formed' && !messageVisible && <button type="button" onClick={() => setMessageVisible(true)}>{t('Show Greeting', '显示祝福')}</button>}
            {stage === 'formed' && <button type="button" onClick={lightGreeting}>{t('Light Up Greeting', '点亮祝福')}</button>}
            {stage === 'formed' && !decorated && <button type="button" onClick={decorate}>{t('Decorate Tree', '挂上装饰')}</button>}
            {action && <button type="button" onClick={action[1]}>{action[0]}</button>}
          </div>
        </div>
        <div className="scene-toggles">
          <Recording zh={zh} cameraOn={cameraOn} toggleCamera={() => setCameraOn(value => !value)}
            ratio={ratio} select={setRatio} open={recordingOpen} toggle={() => setRecordingOpen(value => !value)} />
          <button type="button" aria-controls="gesture-instructions" aria-expanded={instructionsVisible}
            onClick={() => setInstructionsVisible(value => !value)}>{t('Gesture Guide', '手势指南')}</button>
        </div>
      </div>
    </main>
    </ThemeContext.Provider>
  );
}
