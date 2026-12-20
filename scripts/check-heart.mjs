import assert from 'node:assert/strict';
import { detectHeart, trackHeart, snowPinchX } from '../src/heartGesture.ts';

const pose = points => Array.from({ length: 21 }, (_, i) => {
  const [x, y] = points[i] ?? [0, 0];
  return { x, y, z: 0 };
});
const fingerHeart = pose({
  0: [0, 2], 4: [.55, -.65], 5: [.6, .7], 8: [.6, -.7],
  9: [0, .55], 10: [0, .1], 12: [0, .4],
  13: [-.3, .6], 14: [-.4, .1], 16: [-.4, .5],
  17: [-.6, .7], 18: [-.7, .2], 20: [-.7, .6],
});
assert.equal(detectHeart([fingerHeart], 1), false);
const left = pose({ 0: [-1, 1.5], 4: [-.05, .7], 8: [-.06, 0], 9: [-.8, .7] });
const right = left.map(({ x, ...point }) => ({ ...point, x: -x }));
assert.equal(detectHeart([left, right], 1), true);
assert.equal(detectHeart([left, right.map(point => ({ ...point, x: point.x + 1 }))], 1), false);

const track = trackHeart();
assert.equal(track(true, 0), false);
assert.equal(track(true, 160), true);
assert.equal(track(true, 250), false);
assert.equal(track(false, 500), false);
assert.equal(track(true, 550), false);
assert.equal(track(true, 720), true);

const pinch = pose({
  0: [.3,.52], 3: [.26,.24], 4: [.29,.19], 5: [.25,.36],
  7: [.3,.23], 8: [.31,.2], 9: [.3,.33], 17: [.38,.36],
});
assert.equal(snowPinchX([pinch], 4/3), .7);
assert.equal(snowPinchX([pinch.map(p => ({...p, y: p.y + .35}))], 4/3), undefined);
pinch[8].x = .55;
assert.equal(snowPinchX([pinch], 4/3), undefined);
pinch[8].x = .23;
assert.equal(snowPinchX([pinch], 4/3), .74);
assert.equal(snowPinchX([], 4/3), undefined);
