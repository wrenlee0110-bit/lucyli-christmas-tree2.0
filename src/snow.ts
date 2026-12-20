// One short burst per camera prediction. Existing flakes finish after release.
export function scatterSnow(layer: HTMLElement, x: number) {
  for (let i = 0; i < 8; i++) {
    const flake = document.createElement('i');
    const drift = Math.random() * 110 - 55;
    const size = 1.6 + Math.random() ** 2 * 3.6;
    flake.style.left = (x * 100 + Math.random() * 7 - 3.5) + '%';
    flake.style.width = size + 'px';
    if (i === 0 || (i === 7 && Math.random() < .15)) {
      flake.textContent = '❄︎';
      flake.style.fontSize = size * 2 + 5 + 'px';
    }
    layer.append(flake);
    const fall = flake.animate([
      { transform: 'translate(0,-12px)', opacity: 0 },
      { transform: 'translate(0,4dvh)', opacity: 1, offset: .06 },
      { transform: `translate(${drift}px,35dvh) rotate(65deg)`, opacity: .8 },
      { transform: `translate(${-drift * .45}px,68dvh) rotate(130deg)`, opacity: .6 },
      { transform: `translate(${drift * 1.2}px,102dvh) rotate(200deg)`, opacity: 0 },
    ], 4400 + Math.random() * 3500);
    fall.onfinish = () => flake.remove();
  }
}
