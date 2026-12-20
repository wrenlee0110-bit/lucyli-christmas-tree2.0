import assert from 'node:assert/strict';
import { trackFingerTurn } from '../src/fingerTurn.ts';

for (const orientation of [-1, 1]) {
  const track = trackFingerTurn();
  const detected = Array.from({ length: 22 }, (_, i) => {
    const angle = orientation * i * 0.14;
    return track(i === 6 || i === 7 ? undefined : {
      x: 0.5 + 0.045 * Math.cos(angle), y: 0.5 + 0.045 * Math.sin(angle),
    }, i * 45);
  });
  assert(detected.some(Boolean), 'A short arc should register in either direction despite dropped frames');
}
const trackLine = trackFingerTurn();
assert(!Array.from({ length: 36 }, (_, i) => trackLine({ x: 0.2 + i * .008, y: .5 }, i * 45)).some(Boolean));
