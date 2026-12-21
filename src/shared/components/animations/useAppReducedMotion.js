import { useSyncExternalStore } from 'react';
import { useThemeStore } from '@/core/theme/themeStore';

const query = '(prefers-reduced-motion: reduce)';

function subscribe(callback) {
  const media = window.matchMedia?.(query);
  media?.addEventListener('change', callback);
  return () => media?.removeEventListener('change', callback);
}

function getSnapshot() {
  return window.matchMedia?.(query).matches ?? false;
}

export function useAppReducedMotion() {
  const systemReducedMotion = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const userReducedMotion = useThemeStore((state) => state.reduceMotion);
  return Boolean(systemReducedMotion || userReducedMotion);
}
