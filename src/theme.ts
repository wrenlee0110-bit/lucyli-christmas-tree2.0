import { createContext, useContext } from 'react';

export const params = new URLSearchParams(location.search);
export const themes = [
  { id: 'pink', label: 'Pink', color: '#ffaacb' },
  { id: 'babyblue', label: 'Baby Blue', color: '#96d4ff' },
  { id: 'lavender', label: 'Lavender', color: '#cbaaff' },
  { id: 'silver', label: 'Silver', color: '#edf4ff' },
  { id: 'green', label: 'Green', color: '#41c886' },
] as const;
export type Theme = typeof themes[number]['id'];
export const initialTheme = themes.find(t => t.id === params.get('theme'))?.id ?? 'pink';
export const ThemeContext = createContext<Theme>(initialTheme);

export function palette(theme: Theme) {
  const green = theme === 'green';
  const silver = theme === 'silver';
  const lavender = theme === 'lavender';
  const tone = (pink: string, blue: string, purple: string, white: string, evergreen: string) =>
    green ? evergreen :
    silver ? white : lavender ? purple : theme === 'babyblue' ? blue : pink;
  const ribbon = tone('#ffdeb8', '#f5f8ff', '#fff0f8', '#ffdee2', '#f5d697');
  return { theme, ribbon, green, silver, lavender, pastel: theme !== 'pink', dense: green || lavender || silver, tone };
}

export function usePalette() {
  return palette(useContext(ThemeContext));
}
