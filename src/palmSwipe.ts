export function trackPalmSwipe() {
  let start: { x: number; time: number } | undefined;
  let lastSeen = -Infinity;
  return (x: number | undefined, now: number) => {
    if (now - lastSeen > 150) start = undefined;
    if (x === undefined) return false;
    lastSeen = now;
    if (!start || now - start.time > 620 || x < start.x) start = { x, time: now };
    if (now - start.time < 65 || x - start.x < .14) return false;
    start = { x, time: now };
    return true;
  };
}
