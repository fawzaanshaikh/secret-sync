import { useTheme } from '../context/ThemeContext.jsx';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle color theme"
      onClick={toggleTheme}
    >
      <span className={`theme-toggle-thumb${isDark ? ' dark' : ''}`} aria-hidden="true" />
      <span className={`theme-toggle-option${isDark ? '' : ' active'}`}>☀ Light</span>
      <span className={`theme-toggle-option${isDark ? ' active' : ''}`}>☾ Dark</span>
    </button>
  );
}
