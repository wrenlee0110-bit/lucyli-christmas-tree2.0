export function openingRibbonPoint(u: number, fine = false) {
  // Keep the lower turns opposite, then stagger the two strands near the tip.
  const tip = Math.max(0, (u - .78) / .22);
  const turn = tip * tip * (3 - 2 * tip);
  const angle = (.09 + u * 2.77) * Math.PI * 2 + (fine ? Math.PI + .30 * turn : turn);
  const radius = 350 * (1 - u) ** 1.36;
  const facing = -Math.sin(angle);
  const depth = radius * facing;
  return {
    x: 836 + radius * Math.cos(angle) / (1 - depth / 1750),
    // The base is almost level and more foreshortened than the rising turns.
    y: 163 + 651 * (1 - u ** 1.45) + depth * (.06 + .19 * Math.exp(-((u / .30) ** 4))),
    facing,
  };
}

export function sampleOpeningRibbon(steps: number) {
  const resolution = 4096;
  const lengths = [0];
  let previous = openingRibbonPoint(0);
  let previousFine = openingRibbonPoint(0, true);
  for (let i = 1; i <= resolution; i++) {
    const next = openingRibbonPoint(i / resolution);
    const nextFine = openingRibbonPoint(i / resolution, true);
    lengths.push(lengths[i - 1] + Math.max(
      Math.hypot(next.x - previous.x, next.y - previous.y),
      Math.hypot(nextFine.x - previousFine.x, nextFine.y - previousFine.y),
    ));
    previous = next;
    previousFine = nextFine;
  }
  let index = 1;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const target = lengths[resolution] * (i / steps);
    while (lengths[index] < target && index < resolution) index++;
    const fraction = (target - lengths[index - 1]) / (lengths[index] - lengths[index - 1]);
    const u = (index - 1 + fraction) / resolution;
    return { main: openingRibbonPoint(u), fine: openingRibbonPoint(u, true) };
  });
}
