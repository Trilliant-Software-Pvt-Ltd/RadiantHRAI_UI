import { useThemeStore } from '@/core/theme/themeStore';
import './theme-toggle.css';

export function ThemeToggle({ className = '' }) {
  const mode = useThemeStore((store) => store.mode);
  const toggleMode = useThemeStore((store) => store.toggleMode);
  const nextMode = mode === 'dark' ? 'light' : 'dark';

  return (
    <button
      className={`theme-toggle ${className}`.trim()}
      type="button"
      aria-label={`Switch to ${nextMode} mode`}
      aria-pressed={mode === 'dark'}
      onClick={toggleMode}
    >
      <span aria-hidden="true">{mode === 'dark' ? '☀' : '☾'}</span>
      <span className="theme-toggle__label">{mode === 'dark' ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}
