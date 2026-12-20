type Point = { x: number; y: number };

// Keep a short arc through momentary tracking gaps, while ignoring stationary jitter.
export function trackFingerTurn() {
  let anchor: Point | undefined;
  let direction: Point | undefined;
  let lastSeen = -Infinity;
  let lastMotion = -Infinity;
  let distance = 0;
  let angle = 0;

  return (tip: Point | undefined, now: number) => {
    if (now - lastSeen > 340 || now - lastMotion > 900) {
      anchor = direction = undefined;
      distance = angle = 0;
      lastMotion = now;
    }
    if (!tip) return false;
    lastSeen = now;
    if (!anchor) {
      anchor = tip;
      return false;
    }
    const step = { x: tip.x - anchor.x, y: tip.y - anchor.y };
    const length = Math.hypot(step.x, step.y);
    if (length < .005) return false;
    anchor = tip;
    lastMotion = now;
    if (direction) {
      const turn = Math.atan2(direction.x * step.y - direction.y * step.x, direction.x * step.x + direction.y * step.y);
      angle = Math.abs(turn) < 2.4 ? angle * .98 + turn : angle * .65;
    }
    direction = step;
    distance += length;
    if (distance < .045 || Math.abs(angle) < 1.55) return false;
    direction = undefined;
    distance = angle = 0;
    return true;
  };
}
