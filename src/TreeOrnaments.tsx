import { usePalette } from './theme';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { AdditiveBlending, Color, DoubleSide, Group, Shape, Vector2, Vector3, CatmullRomCurve3 } from 'three';

export function OrnamentHalo({ uniforms, size = 3.1, depth = 0.5 }: {
  uniforms: { tint: { value: Color } };
  size?: number;
  depth?: number;
}) {
  return (
    <mesh position={[0, 0, depth]} renderOrder={2}>
      <planeGeometry args={[size, size]} />
      <shaderMaterial key={uniforms.tint.value.getHex()} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending}
        vertexShader={`varying vec2 p;
          void main() {
            p = uv - 0.5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }`}
        fragmentShader={`uniform vec3 tint; varying vec2 p;
          void main() {
            float r = length(p);
            float halo = exp(-r*r*20.) * (1. - smoothstep(.26,.5,r));
            float edge = (r - .16) * 16.;
            float rim = exp(-edge * edge);
            gl_FragColor = vec4(tint, .30 * halo + .16 * rim);
          }`} />
    </mesh>
  );
}
const ribbonTail = new Shape()
  .moveTo(-0.09, 0.2).quadraticCurveTo(-0.08, -0.03, -0.15, -0.31)
  .lineTo(-0.015, -0.23).lineTo(0.11, -0.33)
  .quadraticCurveTo(0.065, -0.04, 0.09, 0.2).closePath();
const bellProfile = [
  [0, 0.35], [0.16, 0.35], [0.24, 0.27], [0.29, 0.15], [0.33, -0.05],
  [0.42, -0.27], [0.52, -0.36], [0.51, -0.43], [0.43, -0.42], [0.35, -0.29],
  [0.26, -0.08], [0.18, 0.19], [0, 0.21],
].map(([radius, height]) => new Vector2(radius, height));

// Each row places several decorations around the branches, including the back.
const placements = [
  [5.4, 2.4, 0.88, 'ball'], [3.5, 4.0, 2.25, 'bell'], [1.85, 4.0, 0.62, 'bow'],
  [0.4, 5.45, 1.36, 'wreath'], [-1.3, 6.2, 2.49, 'ball'], [-2.2, 6.8, 0.62, 'bell'],
  [-4.9, 6.8, 1.84, 'bow'], [-6.0, 8.35, 2.47, 'wreath'], [-6.6, 9.0, 0.66, 'ball'],
  [3.8, 3.75, 4.74, 'ball'], [0.4, 5.5, 3.65, 'bow'], [-2.3, 6.7, 5.21, 'wreath'],
  [-5.1, 8.5, 4.14, 'bell'], [-6.3, 9.1, 5.78, 'ball'],
] as const;

const candyPlacements = [
  [2.4, 4.65, 1.65, 'cane'], [-3.6, 7.3, 1.15, 'sweet'], [-7.3, 9.5, 2.03, 'cane'],
  [2.1, 4.6, 5.68, 'sweet'], [-2.7, 7.1, 4.19, 'cane'], [-5.7, 8.9, 5.02, 'sweet'],
] as const;

const accentPlacements = [
  [6.65, 2.05, 2.65], [2.85, 3.43, 3.37],
  [0.95, 5.12, 4.78], [-1.25, 6.05, 1.77],
  [-3.95, 6.54, 2.92], [-5.55, 7.73, 0.18],
  [-7.75, 9.46, 4.67], [-8.15, 9.9, 1.32],
] as const;

const snowballPlacements = [
  [4.65, 3.25, 3.72, 'snowball'], [-.48, 5.95, .18, 'snowball'],
  [-4.3, 7.72, 5.64, 'snowball'], [-6.5, 9.1, 1.52, 'snowball'],
] as const;

function Cherries() {
  return <group rotation-z={-.18}>
    {[-1, 1].map(side => <group key={side} scale-x={side}>
      <mesh position={[.14, .16, 0]} rotation-z={.44}>
        <cylinderGeometry args={[.023, .017, .67, 6]} />
        <meshBasicMaterial color="#90bf60" toneMapped={false} />
      </mesh>
      <mesh position={[.28, -.19, 0]} scale={[1, .95, 1]}>
        <sphereGeometry args={[.263, 18, 12]} />
        <meshStandardMaterial color="#ffabb0" emissive="#ff526c" emissiveIntensity={2.25} roughness={.24} />
      </mesh>
      <mesh position={[.28 - side * .09, -.09, .223]}>
        <sphereGeometry args={[.045, 8, 6]} />
        <meshBasicMaterial color="#ffeff1" toneMapped={false} />
      </mesh>
    </group>)}
    <mesh position={[.19, .48, .015]} rotation-z={.36} scale={[.25, .10, .055]}>
      <sphereGeometry args={[1, 14, 8]} />
      <meshBasicMaterial color="#84dd83" toneMapped={false} />
    </mesh>
  </group>;
}

function Blossom({ index }: { index: number }) {
  const { silver } = usePalette();

  return <group rotation-z={index * 1.7} scale={index % 2 ? .82 : 1}>
    {[0, 1, 2, 3, 4].map(i => <group key={i} rotation-z={i * Math.PI * 2 / 5}>
      <mesh position={[0, .245, 0]} rotation-x={.26} scale={[.15, .235, .085]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={silver ? '#ffe1ed' : '#ecdaff'} emissive={!silver ? (index % 2 ? '#bc76fa' : '#a66aff') : index % 2 ? '#ffd2e4' : '#ffbdd9'}
          emissiveIntensity={.92} roughness={.3} />
      </mesh>
    </group>)}
    <mesh position={[0, 0, .1]}>
      <sphereGeometry args={[.105, 12, 8]} />
      <meshBasicMaterial color={silver ? '#fffff0' : '#fff4dd'} toneMapped={false} />
    </mesh>
  </group>;
}

const hook = new CatmullRomCurve3([
  new Vector3(-.31,-.85,0), new Vector3(-.31,.37,0),
  ...Array.from({ length: 10 }, (_, i) => {
    const a = (i + 1) * Math.PI / 10;
    return new Vector3(-.31 * Math.cos(a), .37 + .31 * Math.sin(a), 0);
  }),
]);

function Candy({ cane }: { cane: boolean }) {
  const { theme, green, silver, lavender } = usePalette();

  return <Billboard>
    <group scale={.74} rotation-z={cane ? -.35 : .38}>
      {cane ? <>
        <mesh>
          <tubeGeometry args={[hook, 64, .135, 14, false]} />
          <shaderMaterial key={theme} vertexShader={`
            varying vec2 v;
            varying vec3 n;
            void main(){
              v=uv;
              n=normalMatrix*normal;
              gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`}
            fragmentShader={`
            varying vec2 v;
            varying vec3 n;
            void main(){
              float band = cos(6.283185*(v.x*5.+v.y));
              float stripe = smoothstep(-.5,.1,band);
              vec3 sugar = mix(vec3(${green ? '.991,.123,.159' : silver ? '.78,.65,1.' : lavender ? '.57,.68,1.' : '.64,.48,1.'}),vec3(.96,.99,1.),stripe);
              float light = max(0.,dot(normalize(n),normalize(vec3(-.4,.5,1.))));
              gl_FragColor=vec4(sugar*(.82+.18*light)+.25*pow(light,12.),1.);
            }`} />
        </mesh>
        {[0,1].map(end => <mesh key={end} position={hook.getPoint(end)}>
          <sphereGeometry args={[.135,12,8]} />
          <meshBasicMaterial color="#f4f9ff" toneMapped={false} />
        </mesh>)}
      </> : <>
        {[-1,1].map(side => <group key={side} position={[side*.44,0,0]}>
          {[-1,0,1].map(fold => <mesh key={fold} position={[side*.18,fold*.094,0]}
            rotation-z={side*(Math.PI/2 + fold*.44)}>
            <cylinderGeometry args={[.045,.116,.42,5]} />
            <meshBasicMaterial color={green ? (fold === 0 ? '#d2edff' : '#7dc6fd') : fold === 0 ? '#faf6ff' : silver ? '#d3bcff' : lavender ? '#ffccab' : '#a9bafa'} toneMapped={false} />
          </mesh>)}
        </group>)}
        <mesh scale={[1.18,.88,.88]}>
          <sphereGeometry args={[.41,24,16]} />
          <meshPhysicalMaterial color={green ? '#8dceff' : '#f0ebff'} emissive={green ? '#55b1fa' : silver ? '#b68aff' : lavender ? '#ffa47c' : '#a191e8'} emissiveIntensity={.96} clearcoat={1} />
        </mesh>
        <mesh position={[-.14,.14,.3]} scale={[1.5,.7,1]} rotation-z={.4}>
          <sphereGeometry args={[.092,12,8]} />
          <meshBasicMaterial color={green ? '#ffe39b' : '#ffffff'} toneMapped={false} />
        </mesh>
      </>}
    </group>
  </Billboard>;
}

function Bow() {
  const { silver, lavender, pastel } = usePalette();
  const gold = (silver ? '#ffebc5' : lavender ? '#ffebbd' : '#ffe3b5');
  const rose = (silver ? '#ffbfda' : lavender ? '#ffbbbc' : '#f1a4ba');

  return <>
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 0.34, 0.09, 0]} rotation={[0, 0.15 * side, 0.32 * side]} scale={[1.45, 0.85, 1]}>
        <torusGeometry args={[0.24, 0.078, 10, 28]} />
        <meshPhysicalMaterial color={rose} emissive={pastel ? (silver ? '#f582b3' : lavender ? '#ef83b0' : '#ed82ad') : '#ac4165'} emissiveIntensity={pastel ? 0.78 : 0.42} roughness={0.32} sheen={1} sheenColor="#fff2f5" />
      </mesh>
      <mesh position={[side * 0.2, -0.27, 0]} rotation={[0.18, 0, side * 0.48]}>
        <shapeGeometry args={[ribbonTail]} />
        <meshStandardMaterial color={rose} emissive={pastel ? (silver ? '#f582b3' : lavender ? '#ef83b0' : '#ed82ad') : '#ac4165'} emissiveIntensity={pastel ? 0.82 : 0.46} side={DoubleSide} />
      </mesh>
    </group>)}
    <mesh scale={[1, 0.83, 0.65]}>
      <sphereGeometry args={[0.16, 12, 8]} />
      <meshStandardMaterial color={gold} emissive={silver ? '#ffe2ae' : lavender ? '#ffd38e' : '#bb703e'} emissiveIntensity={0.45} />
    </mesh>
  </>;
}

export default function TreeOrnaments() {
  const { theme, green, silver, lavender, pastel, dense } = usePalette();
  const gold = (silver ? '#ffebc5' : lavender ? '#ffebbd' : '#ffe3b5');
  const ornamentGlow = {
    star: { tint: { value: new Color(green ? '#ffd062' : '#e5f6ff') } },
    cherry: { tint: { value: new Color('#ff7193').multiplyScalar(1.65) } },
    snowball: { tint: { value: new Color('#f8fbff') } },
    flower: { tint: { value: new Color(silver ? '#ffcfdf' : '#b377ff') } },
    cane: { tint: { value: new Color(green ? '#ce646f' : silver ? '#cdb4ff' : lavender ? '#a4baff' : '#b798ff') } },
    sweet: { tint: { value: new Color(green ? '#71bfff' : silver ? '#cdb4ff' : lavender ? '#ffb893' : '#b2baff') } },
    pearl: { tint: { value: green ? new Color('#c86270').multiplyScalar(1.45) : new Color((silver ? '#7ecaff' : lavender ? '#79ccff' : '#83caff')) } },
    ball: { tint: { value: new Color('#ff87b7') } },
    bell: { tint: { value: new Color((dense ? '#ffd184' : '#ffd18f')) } },
    wreath: { tint: { value: green ? new Color('#ffc654').multiplyScalar(1.85) : new Color((silver ? '#23df86' : lavender ? '#ffafd9' : '#baf2ca')) } },
    bow: { tint: { value: new Color((silver ? '#ff92ba' : lavender ? '#ff91a9' : '#ff95b6')) } },
  };

  const accent = theme === 'pink' ? 'cherry' : (green || theme === 'babyblue') ? 'star' : 'flower';
  const ornamentsByTheme = [
    ...placements, ...(pastel ? candyPlacements : []),
    ...accentPlacements.map(position => [...position, accent] as const), ...(green ? [
      [5.1, 3.1, 1.94, 'wreath'] as const, [-1.6, 6.3, 0.06, 'wreath'] as const,
      [-6.9, 9.15, 3.54, 'wreath'] as const,
    ] : []), ...(silver ? snowballPlacements : []),
  ];


  const ornaments = useRef<Group>(null);
  const starGlow = useRef<Group>(null);
  const halos = useRef<Array<Group | null>>([]);
  const age = useRef(0);
  const star = useMemo(() => {
    const shape = new Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? 0.43 : 1;
      if (i === 0) shape.moveTo(0, radius);
      else shape.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
    }
    shape.closePath();
    return shape;
  }, []);
  useFrame((_, delta) => {
    age.current += delta;
    starGlow.current?.scale.setScalar(1 + Math.sin(age.current * 2.1) * 0.09);
    halos.current.forEach((halo, index) => {
      halo?.scale.setScalar(1 + Math.sin(age.current * 2.2 + index * 1.8) * 0.14);
    });
    ornaments.current?.children.forEach((item, index) => {
      const t = Math.min(1, Math.max(0, (age.current - index * 0.045) / 0.46));
      item.scale.setScalar(Math.max(0.001, (1 - (1 - t) ** 3) * (index === 0 ? 1 : green && ornamentsByTheme[index - 1][3] === 'wreath' ? 1.06 : 0.85)));
    });
  });
  return <group ref={ornaments}>
    <group position={[0, 11.4, 0]} scale={0.001}>
      <Billboard>
        <mesh position={[0, 0, -0.12]}>
          <extrudeGeometry args={[star, { depth: 0.24, bevelSize: 0.075, bevelThickness: 0.06, bevelSegments: 2 }]} />
          <meshBasicMaterial color={green ? '#ffe08f' : silver ? '#fbffff' : lavender ? '#fcf4ff' : '#fff2cb'} toneMapped={false} />
        </mesh>
        <group ref={starGlow}>
          <mesh renderOrder={3}>
            <planeGeometry args={[15, 9]} />
            <shaderMaterial key={theme} transparent depthTest={false} depthWrite={false} blending={AdditiveBlending}
              vertexShader={`varying vec2 p;
                void main() {
                  p = uv - 0.5;
                  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }`}
              fragmentShader={`varying vec2 p;
                void main() {
                  vec2 q = abs(p * vec2(1.67, 1.0));
                  float r = length(q);
                  float glow = (exp(-r*r*48.) * .48 + exp(-r*r*540.) * .42) * (1. - smoothstep(.32,.5,r));
                  float horizontal = exp(-q.y * 440.) * (1. - smoothstep(.0,.77,q.x)) * .56;
                  float vertical = exp(-q.x * 480.) * (1. - smoothstep(.0,.32,q.y)) * .4;
                  gl_FragColor = vec4(${green ? '1., .61 + .31 * exp(-r*12.), .11 + .38 * exp(-r*12.)' : silver ? '.74 + .24 * exp(-r*12.), .84 + .15 * exp(-r*12.), 1.' : lavender ? '.82 + .16 * exp(-r*12.), .64 + .31 * exp(-r*12.), 1.' : pastel ? '.36 + .56 * exp(-r*12.), .72 + .24 * exp(-r*12.), 1.' : '1., .59 + .32 * exp(-r*12.), .55 + .27 * exp(-r*12.)'}, glow + horizontal + vertical);
                }`} />
          </mesh>
        </group>
      </Billboard>
      <pointLight color={green ? '#ffe1b4' : silver ? '#edf6ff' : lavender ? '#eadbff' : '#ffe1b4'} intensity={20} distance={8} />
    </group>
    {ornamentsByTheme.map(([y, radius, angle, kind], index) => (
      <group key={index} position={[radius * Math.cos(angle), y, radius * Math.sin(angle)]}
        rotation={[0, Math.atan2(Math.cos(angle), Math.sin(angle)), Math.sin(index) * 0.13]} scale={0.001}>
        <Billboard>
          <group position-y={kind === 'cherry' ? -.18 : 0} ref={halo => { halos.current[index] = halo; }}>
            <OrnamentHalo depth={kind === 'snowball' || kind === 'cherry' ? -.45 : undefined} size={kind === 'cherry' ? 3.2 : kind === accent || kind === 'cane' || kind === 'sweet' ? 2.25 : undefined} uniforms={ornamentGlow[pastel && kind === 'ball' ? 'pearl' : kind]} />
          </group>
          {kind === 'star' && <mesh scale={index % 2 ? .38 : .47} rotation-z={Math.sin(index) * .28}>
            <shapeGeometry args={[star]} />
            <meshBasicMaterial color={green ? '#ffe39b' : '#ffffff'} toneMapped={false} />
          </mesh>}
          {kind === 'cherry' && <Cherries />}
          {kind === 'snowball' && <mesh>
            <sphereGeometry args={[.36, 24, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#fafbff" emissiveIntensity={2.8} roughness={.22} />
          </mesh>}
          {kind === 'flower' && <Blossom index={index} />}
        </Billboard>
        {kind === accent || kind === 'snowball' ? null : kind === 'cane' || kind === 'sweet' ? <Candy cane={kind === 'cane'} /> :
        <mesh position={[0, 0.62, 0]}>
          <torusGeometry args={[0.11, 0.027, 6, 14]} />
          <meshBasicMaterial color={gold} />
        </mesh>}
        {kind === 'ball' && <>
          <mesh>
            <sphereGeometry args={[0.48, 24, 16]} />
            <meshPhysicalMaterial color={green ? '#da6470' : pastel ? (silver ? '#c2eaff' : lavender ? '#dcf5ff' : '#edf6ff') : index % 2 ? '#ffd1dd' : '#ef92ad'} emissive={green ? '#d75b6a' : pastel ? (silver ? '#63b4fa' : lavender ? '#82b6fc' : '#81bff2') : '#c17190'}
              emissiveIntensity={pastel ? 0.91 : 0.54} roughness={0.19} metalness={0.18} clearcoat={1} iridescence={green ? 0.04 : 0.55} />
          </mesh>
          <mesh rotation={[1.1, -0.42, 0]}>
            <torusGeometry args={[0.477, 0.015, 6, 36]} />
            <meshBasicMaterial color={gold} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.135, 0.15, 0.13, 12]} />
            <meshStandardMaterial color={gold} emissive={silver ? '#d7a667' : lavender ? '#dca357' : '#b06830'} emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[-0.17, 0.17, 0.41]} rotation={[0, -0.3, -0.6]} scale={[0.65, 1.7, 0.34]}>
            <sphereGeometry args={[0.067, 12, 8]} />
            <meshBasicMaterial color={silver ? '#fff5ff' : lavender ? '#fff5ff' : '#ffe0ec'} />
          </mesh>
        </>}
        {kind === 'bell' && <>
          <mesh>
            <latheGeometry args={[bellProfile, 24]} />
            <meshStandardMaterial color={gold} emissive={pastel ? (silver ? '#ffc575' : lavender ? '#ffb956' : '#f5bf83') : '#dc9453'} emissiveIntensity={pastel ? 1.12 : 0.74} roughness={0.32} metalness={0.38} />
          </mesh>
          <mesh position={[0, -0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.50, 0.024, 8, 28]} />
            <meshBasicMaterial color={gold} />
          </mesh>
          <mesh position={[0, -0.43, 0]}>
            <sphereGeometry args={[0.12, 12, 8]} />
            <meshBasicMaterial color={gold} />
          </mesh>
        </>}
        {kind === 'wreath' && <>
          <mesh>
            <torusGeometry args={[0.4, green ? 0.072 : 0.068, 10, 30]} />
            <meshStandardMaterial color={green ? '#ffc73a' : silver ? '#128454' : lavender ? '#e9acce' : '#758f7a'} emissive={green ? '#e68c11' : silver ? '#03955b' : lavender ? '#e18ab1' : '#516d5b'} emissiveIntensity={green ? 1.55 : pastel ? 0.87 : 0.5} roughness={0.64} />
          </mesh>
          {Array.from({ length: 12 }, (_, leaf) => {
            const angle = leaf * Math.PI / 6;
            return <mesh key={leaf} position={[0.43 * Math.cos(angle), 0.43 * Math.sin(angle), 0.035]}
              rotation={[0, 0, angle + 0.8]} scale={[1.75, 0.62, 0.56]}>
              <sphereGeometry args={[0.12, 10, 7]} />
              <meshStandardMaterial color={green ? (leaf % 2 ? '#32b571' : '#047633') : leaf % 2 ? (silver ? '#9dfbae' : lavender ? '#ffe6f2' : '#b1c3ad') : (silver ? '#39d779' : lavender ? '#ffa3cb' : '#83a494')} emissive={green ? '#04953b' : pastel ? (silver ? '#17bc69' : lavender ? '#ff8fc9' : '#79c5ab') : '#697962'} emissiveIntensity={pastel ? 0.75 : 0.48} />
            </mesh>;
          })}
          {[0.4, 1.8, 2.7, 4.05, 5.48].map(berry => <mesh key={berry}
            position={[Math.cos(berry) * 0.43, Math.sin(berry) * 0.43, 0.116]}>
            <sphereGeometry args={[green ? 0.095 : 0.062, 8, 6]} />
            <meshBasicMaterial color={berry > 4 ? gold : green ? '#e66470' : (dense ? '#fff7ff' : '#f0768f')} />
          </mesh>)}
          <group position={[0, -0.44, 0.15]} scale={0.36}><Bow /></group>
        </>}
        {kind === 'bow' && <Bow />}
      </group>
    ))}
  </group>;
}
