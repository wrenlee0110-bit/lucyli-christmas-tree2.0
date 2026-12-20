type Landmark = { x: number; y: number };

export function detectHeart(hands: Landmark[][], aspect: number) {
  const distance = (a: Landmark, b: Landmark) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
  const palm = (hand: Landmark[]) => Math.max(distance(hand[0], hand[9]), distance(hand[5], hand[17]));
  const [a, b] = hands;
  if (!a || !b) return false;
  const unit = (palm(a) + palm(b)) / 2;
  return unit > 0 && distance(a[0], b[0]) > unit &&
    distance(a[4], b[4]) < unit * .4 && distance(a[8], b[8]) < unit * .4 &&
    (a[4].y + b[4].y - a[8].y - b[8].y) / 2 > unit * .28;
}

export function trackHeart() {
  let since: number | undefined;
  let lastSeen = -Infinity;
  let fired = false;
  return (present: boolean, now: number) => {
    if (now - lastSeen > 200) {
      since = undefined;
      fired = false;
    }
    if (!present) return false;
    lastSeen = now;
    since ??= now;
    if (fired || now - since < 160) return false;
    fired = true;
    return true;
  };
}

// A fingertip pinch or a small finger-heart cross, measured in palm widths.
export function snowPinchX(hands: Landmark[][], aspect: number) {
  for (const hand of hands) {
    const distance = (a: number, b: number) =>
      Math.hypot((hand[a].x - hand[b].x) * aspect, hand[a].y - hand[b].y);
    const palm = Math.max(distance(0, 9), distance(5, 17));
    const top = (hand[4].y + hand[8].y) / 2;
    if (palm < .035 || top > .36 || distance(0, 8) < palm * .95) continue;
    const crossed = distance(4, 7) < palm * .29 && distance(8, 3) < palm * .38;
    if (distance(4, 8) < palm * .31 || crossed) {
      return Math.max(0, Math.min(1, 1 - (hand[4].x + hand[8].x) / 2));
    }
  }
}
