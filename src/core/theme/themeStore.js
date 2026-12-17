import { create } from 'zustand';

const MODE_KEY = 'radianthr-color-mode';
const COLOR_KEY = 'radianthr-color-theme';
const CONTRAST_KEY = 'radianthr-increase-contrast';
const MOTION_KEY = 'radianthr-reduce-motion';
const modes = ['light', 'dark', 'system'];
export const colorThemes = [
  { value: 'navy', label: 'Navy' },
  { value: 'bright-blue', label: 'Bright blue' },
  { value: 'teal', label: 'Teal' },
  { value: 'emerald', label: 'Emerald' },
  { value: 'indigo', label: 'Indigo' },
  { value: 'violet', label: 'Violet' },
  { value: 'rose', label: 'Rose' },
  { value: 'sunset', label: 'Sunset' },
];

function systemMode() {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function readPreference(key, validValues, fallback) {
  if (typeof window === 'undefined') return fallback;
  const saved = window.localStorage.getItem(key);
  return validValues.includes(saved) ? saved : fallback;
}

const initialPreference = readPreference(MODE_KEY, modes, 'system');

export const useThemeStore = create((set, get) => ({
  preference: initialPreference,
  mode: initialPreference === 'system' ? systemMode() : initialPreference,
  colorTheme: readPreference(
    COLOR_KEY,
    colorThemes.map((theme) => theme.value),
    'navy',
  ),
  increaseContrast: readPreference(CONTRAST_KEY, ['true', 'false'], 'false') === 'true',
  reduceMotion: readPreference(MOTION_KEY, ['true', 'false'], 'false') === 'true',
  setMode: (preference) => {
    if (!modes.includes(preference))
      throw new RangeError('Theme mode must be light, dark or system.');
    if (typeof window !== 'undefined') window.localStorage.setItem(MODE_KEY, preference);
    set({ preference, mode: preference === 'system' ? systemMode() : preference });
  },
  syncSystemMode: () => {
    if (get().preference === 'system') set({ mode: systemMode() });
  },
  setColorTheme: (colorTheme) => {
    if (!colorThemes.some((theme) => theme.value === colorTheme)) {
      throw new RangeError('Unknown color theme.');
    }
    if (typeof window !== 'undefined') window.localStorage.setItem(COLOR_KEY, colorTheme);
    set({ colorTheme });
  },
  setIncreaseContrast: (increaseContrast) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CONTRAST_KEY, String(increaseContrast));
    }
    set({ increaseContrast });
  },
  setReduceMotion: (reduceMotion) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MOTION_KEY, String(reduceMotion));
    }
    set({ reduceMotion });
  },
  toggleMode: () => get().setMode(get().mode === 'dark' ? 'light' : 'dark'),
}));
