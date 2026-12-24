import { usePalette } from './theme';
import type { CSSProperties } from 'react';
import SeedLight from './SeedLight';

const artwork = `${import.meta.env.BASE_URL}memories/gift.png`;
const lidOutline = '719,526 760,519 771,510 753,490 755,476 776,465 798,466 834,503 870,467 894,460 912,466 920,481 914,500 901,516 952,524 952,569 845,596 718,572';
const boxOutline = lidOutline.replace('845,596 718,572', '942,573 942,665 844,703 729,669 729,574 718,572');
const backgroundStars = Array.from({ length: 236 }, (_, index) => ({
  x: (index * 367.73 + 93) % 1672,
  y: (index * 159.19 + 17) % 941,
  radius: index % 19 === 0 ? 1.24 : 0.3 + (index % 7) * 0.1,
  opacity: 0.18 + (index % 9) * 0.055,
}));
const driftingDust = Array.from({ length: 32 }, (_, index) => {
  const angle = index * 2.39996;
  const distance = 55 + (index * 37) % 126;
  return {
    x: 837 + Math.cos(angle) * distance,
    y: 590 + Math.sin(angle) * distance * 0.66,
    radius: 0.75 + (index % 4) * 0.29,
    delay: -index * 0.197,
    duration: 2 * (2.7 + (index % 7) * 0.28),
  };
});

const groundDust = Array.from({ length: 520 }, (_, index) => {
  const distance = Math.sqrt(-2 * Math.log(1 - ((index * 197) % 521 + 0.5) / 521));
  const outer = index % 5 === 0;
  const angle = outer ? index * 2.39996 : (index % 3) * Math.PI * 2 / 3 + distance * 1.2
    + Math.sin(index * 2.39996) * 0.65;
  const x = Math.cos(angle) * distance * (outer ? 235 : 152);
  const y = Math.sin(angle) * distance * (outer ? 47 : 29) - x * 0.074;
  return {
    x: 838 + x,
    y: 751 + y,
    radius: index % 13 === 0 ? 1.42 : 0.48 + (index % 5) * 0.14,
    opacity: Math.exp(-distance * 0.38) * (outer ? 0.68 : 0.94),
    driftX: x * 0.56,
    driftY: y * 0.56,
    duration: 2 * (2.1 + (index % 11) * 0.23),
  };
});

export default function GiftOpening({ phase, onOpen, size, openLabel }: { openLabel: string; phase: 'gift' | 'seed' | 'tracing'; onOpen: () => void; size: number }) {
  const { green, silver, lavender, pastel } = usePalette();
  const lidRibbon = pastel && <>
    <use href="#satin" clipPath="url(#lid-ribbon)" />
    <use href="#satin" clipPath="url(#lid-bow)" filter={silver ? 'url(#blush-bow)' : undefined} />
    <image href={artwork} width="1672" height="941" style={{ filter: 'none' }} mask="url(#bow-highlight)" />
  </>;
  const opened = phase !== 'gift';
  const box = (
    <>
      {!opened ? <><image href={artwork} width="1672" height="941" clipPath="url(#gift-box-outline)" />{lidRibbon}</> : <>
        <image href={artwork} width="1672" height="941" clipPath="url(#gift-base-outline)" />
        <g className="gift-interior">
          <path className="gift-depth" d="M729 552L826 526L941 550L843 589Z" fill="url(#gift-interior)" stroke="#ffcee5" strokeWidth="2" />
          <ellipse cx="837" cy="557" rx="167" ry="144" fill="url(#gift-aura)" />
          <circle transform="translate(837 557) scale(1 .26)" r="59" fill="url(#gift-core)" />
          {driftingDust.slice(0, 20).map(({ radius, duration, delay }, i) => (
            <circle className="gift-mote" key={i} cx={837 + Math.sin(i * 19.7) * (18 + i * 2.4)} cy={555 + i % 8}
              r={radius} fill="#fffafa" style={{ animationDelay: `${delay}s`, animationDuration: `${duration * .5}s` }} />
          ))}
        </g>
        <g className="gift-lid-motion">
          <image href={artwork} width="1672" height="941" clipPath="url(#gift-lid-outline)" />
          {lidRibbon}
        </g>
      </>}
      {pastel && <use href="#satin" clipPath="url(#base-ribbon)" />}
    </>
  );
  const giftScale = (pivotY: number) => `translate(837 ${pivotY}) scale(${size}) translate(-837 ${-pivotY})`;
  return (
    <div className="gift-opening" data-phase={phase} style={{ '--gift-size': size, '--seed-start': `${155 * (1 - size)}px` } as CSSProperties}>
      <svg className="gift-art" viewBox="0 0 1672 941" aria-hidden="true">
        <defs>
          {pastel && <>
            <radialGradient id="bow-fade">
              <stop offset=".54" stopColor="white" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id="bow-highlight" maskUnits="userSpaceOnUse" x="797" y="500" width="80" height="46">
              <ellipse cx="837" cy="523" rx="40" ry="23" fill="url(#bow-fade)" />
            </mask>
            {silver && <filter id="rose-satin" colorInterpolationFilters="sRGB">
              <feColorMatrix values=" .55 .50 .10 0 0  .32 .54 .11 0 0  .34 .53 .17 0 0  0 0 0 1 0" />
            </filter>}
            {silver && <filter id="blush-bow" colorInterpolationFilters="sRGB">
              <feColorMatrix values="1.04 0 0 0 0  0 .99 0 0 0  0 0 1.02 0 0  0 0 0 1 0" />
            </filter>}
            {lavender && <filter id="pearl-satin" colorInterpolationFilters="sRGB">
              <feColorMatrix values=".21 .56 .06 0 .19
                                     .22 .59 .06 0 .14
                                     .17 .46 .05 0 .39
                                     0 0 0 1 0" />
            </filter>}
            <filter id="ice-satin" colorInterpolationFilters="sRGB">
              <feColorMatrix values=".21 .59 .06 0 .11
                                     .20 .56 .06 0 .19
                                     .18 .51 .05 0 .32
                                     0 0 0 1 0" />
            </filter>
            <filter id="gold-satin" colorInterpolationFilters="sRGB">
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncR type="table" tableValues=".30 .52 .76 .97 1" />
                <feFuncG type="table" tableValues=".20 .38 .58 .80 .94" />
                <feFuncB type="table" tableValues=".10 .19 .31 .49 .75" />
              </feComponentTransfer>
            </filter>
            <image id="satin" href={artwork} width="1672" height="941" style={{ filter: green ? 'url(#gold-satin)' : lavender ? 'url(#pearl-satin)' : silver ? 'url(#rose-satin)' : 'url(#ice-satin)' }} />
            <clipPath id="base-ribbon">
              <path d="M780 582L800 586V685L780 680Z M887 584L905 580V678L887 684Z" />
            </clipPath>
            <clipPath id="lid-ribbon">
              <path d="M774 543L877 515L892 518L796 546V586L774 581Z M772 520L787 516L906 540V580L887 585L893 543Z" />
            </clipPath>
            <clipPath id="lid-bow">
              <path fillRule="evenodd" clipRule="evenodd" d="M835 518C788 425 733 500 778 516Q796 524 835 528Q907 514 914 490C918 455 869 450 844 513Z
                M824 518Q779 507 777 486Q786 468 824 518Z M850 516Q885 464 899 477Q907 496 850 516Z" />
              <ellipse cx="837" cy="521" rx="15" ry="12" />
            </clipPath>
          </>}
          <clipPath id="gift-lid-outline"><polygon points={lidOutline} /></clipPath>
          <clipPath id="gift-box-outline"><polygon points={boxOutline} /></clipPath>
          <clipPath id="gift-base-outline">
            <polygon points="729,552 825,535 942,550 942,665 844,703 729,669" />
          </clipPath>
          <filter id="gift-ray-softness" x="-3%" y="-150%" width="106%" height="400%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
          <filter id="reflection-softness" filterUnits="userSpaceOnUse" x="685" y="730" width="305" height="200" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".014 .29" numOctaves="2" result="ripples" />
            <feDisplacementMap in="SourceGraphic" in2="ripples" scale="28" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="7 2.4" />
          </filter>
          <radialGradient id="gift-reflection-fade" fy=".36">
            <stop stopColor="white" />
            <stop offset=".5" stopColor="#bbb" />
            <stop offset="1" stopColor="black" />
          </radialGradient>
          <mask id="gift-floor-reflection" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
            <ellipse cx="837" cy="820" rx="144" ry="83" fill="url(#gift-reflection-fade)" />
          </mask>
          <radialGradient id="gift-ambient-light">
            <stop stopColor="#ff83bc" stopOpacity=".6" />
            <stop offset=".45" stopColor="#af4777" stopOpacity=".31" />
            <stop offset="1" stopColor="#3e1a36" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gift-nebula-violet">
            <stop stopColor="#a498ed" stopOpacity=".29" />
            <stop offset=".56" stopColor="#6f60ad" stopOpacity=".15" />
            <stop offset="1" stopColor="#49396c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gift-interior" cy=".62" r=".63">
            <stop stopColor="#fffafa" />
            <stop offset=".32" stopColor="#ff9ace" />
            <stop offset=".75" stopColor="#773355" />
            <stop offset="1" stopColor="#381229" />
          </radialGradient>
          <radialGradient id="gift-core">
            <stop offset=".09" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gift-aura">
            <stop stopColor="white" />
            <stop offset=".13" stopColor="#fff2fa" stopOpacity=".9" />
            <stop offset=".32" stopColor="#ffafd4" stopOpacity=".48" />
            <stop offset=".5" stopColor="#ff95c8" stopOpacity=".16" />
            <stop offset=".68" stopColor="#ff87be" stopOpacity=".04" />
            <stop offset=".84" stopColor="#ff87be" stopOpacity=".008" />
            <stop offset="1" stopColor="#ff87be" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gift-bloom">
            <stop stopColor="white" />
            <stop offset=".21" stopColor="#fff2fa" stopOpacity=".93" />
            <stop offset=".52" stopColor="#ff91c6" stopOpacity=".46" />
            <stop offset="1" stopColor="#ff68ac" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gift-seed-glow">
            <stop stopColor="#fff9ff" />
            <stop offset=".19" stopColor="#fff0f5" />
            <stop offset=".39" stopColor="#ff96cb" stopOpacity=".9" />
            <stop offset=".68" stopColor="#ff68ac" stopOpacity=".23" />
            <stop offset="1" stopColor="#f469ac" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="gift-seed-streak">
            <stop stopColor="#ff97cb" stopOpacity="0" />
            <stop offset=".5" stopColor="#ffd3e7" stopOpacity=".83" />
            <stop offset="1" stopColor="#ff97cb" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1672" height="941" fill="#03040a" />
        <g fill="#e3d7f5">
          {backgroundStars.map(({ x, y, radius, opacity }, index) => (
            <circle key={index} cx={x} cy={y} r={radius} opacity={opacity} />
          ))}
        </g>
        <g className="gift-ground-pulse">
          <ellipse cx="691" cy="771" rx="364" ry="67" transform="rotate(-10 691 771)" fill="url(#gift-nebula-violet)" />
          <ellipse cx="1002" cy="731" rx="330" ry="52" transform="rotate(-6 1002 731)" fill="url(#gift-nebula-violet)" />
          <ellipse cx="838" cy="745" rx="310" ry="48" transform="rotate(-9 838 745)" fill="url(#gift-ambient-light)" opacity=".63" />
        </g>
        <g className="gift-reflection">
          <g transform={giftScale(813)}>
            <g mask="url(#gift-floor-reflection)" opacity=".74" filter="url(#reflection-softness)">
              <g transform="translate(0 1256) scale(1 -.69)">{box}</g>
            </g>
            <ellipse cx="837" cy="807" rx="158" ry="71" fill="url(#gift-bloom)" opacity=".22" />
          </g>
        </g>
        <g className="gift-ground-dust">
          {groundDust.map(({ x, y, radius, opacity, driftX, driftY, duration }, index) => (
            <g key={index} transform={`translate(${x} ${y})`} opacity={opacity}>
              <g className="gift-ground-speck" style={{
                '--drift-x': `${driftX}px`, '--drift-y': `${driftY}px`,
                animationDelay: `${-index * 0.17}s`, animationDuration: `${duration}s`,
              } as CSSProperties}>
                {index % 13 === 0 && <circle r={radius * 2.7} fill="url(#gift-seed-glow)" opacity=".45" />}
                <circle r={radius} fill={index % 3 === 0 ? '#fff1f9' : index % 3 === 1 ? '#f9a9d5' : '#cbc4ff'} />
              </g>
            </g>
          ))}
        </g>
        <g className="gift-dust" fill="#ffd6e8" transform={giftScale(701)}>
          {driftingDust.map(({ x, y, radius, delay, duration }, index) => (
            <circle key={index} cx={x} cy={y} r={radius}
              style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }} />
          ))}
        </g>
        <g className="gift-float">
          <g transform={giftScale(701)}>
            <ellipse cx="838" cy="585" rx="345" ry="180" fill="url(#gift-ambient-light)" opacity=".68" />
            <ellipse cx="838" cy="577" rx="285" ry="3.4" fill="url(#gift-seed-streak)" opacity=".39" filter="url(#gift-ray-softness)" />
            {box}
          </g>
          {opened && <g className="gift-released-light">
            <g transform="translate(839 546)"><SeedLight /></g>
          </g>}
        </g>
      </svg>
      {!opened && <button className="gift-open-target" type="button" aria-label={openLabel} onClick={onOpen} />}
    </div>
  );
}
