import { usePalette } from './theme';
import { useEffect, useRef } from 'react';
import SeedLight from './SeedLight';
import { sampleOpeningRibbon } from './openingRibbon';
export const spiralDuration = 2080;
const leadIn = 280;
const steps = 1640;
const ribbon = sampleOpeningRibbon(steps);
const points = ribbon.map(({ main }) => main);
const segmentLengths = points.slice(1).map((b, i) => Math.max(1, Math.hypot(b.x - points[i].x, b.y - points[i].y)));
const turns = segmentLengths.map((length, i) => 1 - Math.abs(points[i + 1].x - points[i].x) / length);
const originalDust = ['#f69cc9', '#fff0f8'];
const glowLevels = 8;
const specks = Array.from({ length: 5200 }, (_, i) => ({
  offset: (i * 0.61803399) % 1,
  speed: .035 + (i % 19) * .003,
  spread: Math.sin(i * 12.9898) * (2 + 44 * ((i % 61) / 60) ** 2.9),
  phase: i * 2.39996,
  radius: i % 43 === 0 ? 2.05 : .48 + (i % 9) * .115,
  tint: i % 2 === 0 ? 1 : 0,
  tipDust: i % 7 === 0,
}));
const raindrops = Array.from({ length: 1450 }, (_, i) => ({
  lag: .025 + .95 * ((i * .618033989) % 1) ** 1.35,
  phase: (i * .381966011 + i * i * .017453293) % 1,
  lifetime: 1.05 + (i % 37) * .025,
  drift: Math.sin(i * 2.399963) * (3 + (i % 17) * .8),
  fall: 1 + (i % 23) / 22,
  radius: i % 37 === 0 ? 1.45 : .34 + (i % 11) * .07,
}));

export default function SpiralOpening({ phase }: { phase: 'tracing' | 'outline' }) {
  const head = useRef<SVGGElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);
  const startedAt = useRef<number>();

  const { green } = usePalette();
  useEffect(() => {
    const palette = green ? ['#ffbb36', '#ffe46b'] : originalDust;
    if (!head.current || !dust.current) return;
    const light = head.current;
    const ctx = dust.current.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = startedAt.current ??= performance.now();
    let frame = 0;
    function draw(now: number) {
      const seconds = now / 1000;
      const elapsed = now - start;
      const progress = phase === 'outline' || reduceMotion ? 1 : Math.max(0, Math.min(1, (elapsed - leadIn) / (spiralDuration - leadIn)));
      const end = Math.min(steps - 1, Math.floor(progress * steps));
      const fraction = progress * steps - end;
      const startPoint = points[end];
      const nextPoint = points[end + 1];
      const x = startPoint.x + (nextPoint.x - startPoint.x) * fraction;
      const y = startPoint.y + (nextPoint.y - startPoint.y) * fraction;
      const launch = Math.min(1, elapsed / leadIn);
      light.setAttribute('transform', phase === 'tracing' && elapsed < leadIn && !reduceMotion
        ? `translate(${839 + (x - 839) * launch} ${359 + (y - 359) * launch})`
        : `translate(${x} ${y})`);
      if (ctx) {
        ctx.clearRect(0, 0, 1672, 941);
        const filament = Array.from({ length: glowLevels }, () => new Path2D());
        const crossing = Array.from({ length: glowLevels }, () => new Path2D());
        let previousMain = 0;
        let previousFine = 0;
        for (let i = 0; i <= end; i++) {
          const u = i / steps;
          const nearHead = Math.exp(-(progress - u) * 7);
          const fade = Math.min(1, u * 14);
          const nearLight = .17 * nearHead + .035 * Math.cos(u * 31 - seconds * 2);
          const main = Math.round(fade * (.52 + .30 * points[i].facing + nearLight) * (glowLevels - 1));
          const a = ribbon[i].fine;
          const b = ribbon[i + 1].fine;
          const fine = Math.round(fade * (.46 + .32 * a.facing + nearLight) * (glowLevels - 1));
          if (main > 0) {
            if (main !== previousMain) filament[main].moveTo(points[i].x, points[i].y);
            filament[main].lineTo(i === end ? x : points[i + 1].x, i === end ? y : points[i + 1].y);
          }
          if (fine > 0) {
            if (fine !== previousFine) crossing[fine].moveTo(a.x, a.y);
            const t = i === end ? fraction : 1;
            crossing[fine].lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
          }
          previousMain = main;
          previousFine = fine;
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let level = 1; level < glowLevels; level++) {
          const strength = level / glowLevels;
          ctx.lineWidth = 9;
          ctx.strokeStyle = green ? '#08b964' : '#ef72b7';
          ctx.globalAlpha = .58 * strength;
          ctx.stroke(filament[level]);
          ctx.lineWidth = 3.1;
          ctx.strokeStyle = green ? '#57f59b' : '#fff0f8';
          ctx.globalAlpha = Math.min(1, strength * 1.24);
          ctx.stroke(filament[level]);
          ctx.lineWidth = 6;
          ctx.strokeStyle = green ? '#f89b1d' : '#ec5fa9';
          ctx.globalAlpha = .24 * strength;
          ctx.stroke(crossing[level]);
          ctx.lineWidth = 2;
          ctx.strokeStyle = green ? '#ffc248' : '#ffa8dc';
          ctx.globalAlpha = .86 * strength;
          ctx.stroke(crossing[level]);
        }
        const batches = Array.from({ length: palette.length * glowLevels }, () => new Path2D());
        for (const speck of specks) {
          const flow = (speck.offset + seconds * speck.speed * (speck.tipDust ? 6 : 1)) % 1;
          const offset = speck.tipDust ? progress - .22 * flow ** 1.65 : flow;
          if (offset < 0 || offset >= progress) continue;
          const index = Math.floor(offset * steps);
          const a = points[index];
          const b = points[index + 1];
          const along = offset * steps - index;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const turn = turns[index];
          const sway = speck.spread * (.65 + .7 * turn) * (.75 + .25 * Math.sin(seconds * 1.25 + speck.phase));
          const normal = sway / segmentLengths[index];
          const nearHead = Math.exp(-(progress - offset) * 6);
          const alpha = Math.min(1, offset * 10) * (speck.tipDust ? 1 - .7 * flow : .67 + .33 * nearHead)
            * (.42 + .38 * turn + .20 * Math.sin(seconds * 2.8 + speck.phase))
            * (1 - Math.abs(speck.spread) / 90) * (.8 + .2 * a.facing);
          const level = Math.min(glowLevels, Math.round(alpha * 1.5 * glowLevels));
          if (level === 0) continue;
          const batch = batches[speck.tint * glowLevels + level - 1];
          const x = a.x + dx * along - dy * normal;
          const y = a.y + dy * along + dx * normal;
          batch.moveTo(x + speck.radius, y);
          batch.arc(x, y, speck.radius, 0, Math.PI * 2);
        }
        for (const drop of raindrops) {
          const age = (seconds / drop.lifetime + drop.phase) % 1;
          // Sample where the light had reached at emission, so falling dust stays behind.
          const emittedAt = elapsed - leadIn - age * drop.lifetime * 1000;
          const source = reduceMotion ? 1 : Math.min(progress, emittedAt / (spiralDuration - leadIn));
          if (source <= 0) continue;
          const offset = Math.min(.99999, source * (1 - drop.lag));
          const nearHead = Math.exp(-(progress - offset) * 5.6);
          const opacity = Math.min(1, age * 12) * (1 - age) ** 1.7 * (.28 + .46 * nearHead);
          const level = Math.round(opacity * glowLevels);
          if (level === 0) continue;
          const index = Math.floor(offset * steps);
          const t = offset * steps - index;
          const a = points[index];
          const b = points[index + 1];
          const x = a.x + (b.x - a.x) * t + drop.drift * (1.1 + age);
          const y = a.y + (b.y - a.y) * t + drop.fall * (9 * age + (19 + 9 * nearHead) * age * age);
          const tail = drop.radius + age * drop.fall * 1.2;
          const tint = nearHead > .72 && drop.radius > .76 ? 1 : 0;
          const batch = batches[tint * glowLevels + level - 1];
          batch.moveTo(x + drop.radius, y - tail * .62);
          batch.ellipse(x, y - tail * .62, drop.radius, tail, 0, 0, Math.PI * 2);
        }
        for (const [i, batch] of batches.entries()) {
          ctx.globalAlpha = (i % glowLevels + 1) / glowLevels;
          ctx.fillStyle = palette[Math.floor(i / glowLevels)];
          ctx.fill(batch);
        }
      }
      if (!reduceMotion) frame = requestAnimationFrame(draw);
    }
    draw(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [phase, green]);

  return (
    <div className="spiral-opening" aria-hidden="true">
      <svg className="gift-art" viewBox="0 0 1672 941">
        <g fill="#fbe1ef">
          {Array.from({ length: 113 }, (_, i) => (
            <circle key={i} cx={(i * 327.43) % 1672} cy={(i * 203.21) % 941}
              r={i % 6 === 0 ? 1.1 : .68} opacity={.2 + i % 7 * .085} />
          ))}
        </g>
        <foreignObject width="1672" height="941"><canvas ref={dust} width={1672} height={941} /></foreignObject>
        <g ref={head} transform="translate(839 359)"><SeedLight /></g>
      </svg>
    </div>
  );
}
