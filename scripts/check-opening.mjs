import assert from 'node:assert/strict';
import { openingRibbonPoint, sampleOpeningRibbon } from '../src/openingRibbon.ts';
import { trackPalmSwipe } from '../src/palmSwipe.ts';

const ribbon = sampleOpeningRibbon(1640);
assert.ok(ribbon[0].main.x > 1100);
assert.ok(ribbon[0].fine.x < 550);
for (const strand of ['main', 'fine']) {
  const { x, y } = ribbon.at(-1)[strand];
  assert.deepEqual({ x, y }, { x: 836, y: 163 });
}
for (const strand of ['main', 'fine']) {
  for (let i = 1; i < ribbon.length - 1; i++) {
    const [a, b, c] = ribbon.slice(i - 1, i + 2).map(pair => pair[strand]);
    const x = b.x - a.x, y = b.y - a.y;
    const dx = c.x - b.x, dy = c.y - b.y;
    assert.ok(Math.abs(Math.atan2(x * dy - y * dx, x * dx + y * dy)) < .4);
  }
}
const a = openingRibbonPoint(.2);
const b = openingRibbonPoint(.2, true);
assert.ok(Math.abs(a.facing + b.facing) < 1e-9);
assert.ok(Math.abs(a.y - b.y) > 30);
assert.ok(Math.abs(openingRibbonPoint(.91).facing + openingRibbonPoint(.91, true).facing) > .15);
const swept = sampleOpeningRibbon(450);
const side = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
let crossings = 0;
for (let i = 1; i < swept.length; i++) {
  const a = swept[i - 1].main, b = swept[i].main;
  for (let j = 1; j < swept.length; j++) {
    const c = swept[j - 1].fine, d = swept[j].fine;
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) crossings++;
  }
}
assert.equal(crossings, 5);

const swipe = trackPalmSwipe();
assert.equal(swipe(.35, 0), false);
assert.equal(swipe(.44, 50), false);
assert.equal(swipe(undefined, 100), false);
assert.equal(swipe(.50, 150), true);
assert.equal(swipe(.31, 200), false);
assert.equal(swipe(.15, 250), false);
assert.equal(swipe(.48, 700), false);
