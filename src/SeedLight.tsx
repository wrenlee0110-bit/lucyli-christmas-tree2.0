import { useId } from 'react';

export default function SeedLight() {
  const id = useId();
  return <>
    <defs>
      <radialGradient id={`${id}-halo`}>
        <stop stopColor="#fff9ff" />
        <stop offset=".24" stopColor="#fff0f5" />
        <stop offset=".48" stopColor="#ff96cb" stopOpacity=".8" />
        <stop offset="1" stopColor="#f469ac" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-ray`}>
        <stop stopColor="#ff97cb" stopOpacity="0" />
        <stop offset=".5" stopColor="#ffd3e7" stopOpacity=".83" />
        <stop offset="1" stopColor="#ff97cb" stopOpacity="0" />
      </linearGradient>
    </defs>
    <ellipse rx="54" ry="1.45" fill={`url(#${id}-ray)`} opacity=".68" />
    <circle r="22" fill={`url(#${id}-halo)`} />
    <circle r="3.5" fill="#fffafb" />
  </>;
}
