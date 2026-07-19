import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [isLight, setIsLight] = useState(() => localStorage.getItem('theme') === 'light');
  useEffect(() => {
    const sync = () => setIsLight(localStorage.getItem('theme') === 'light');
    window.addEventListener('themechange', sync);
    return () => window.removeEventListener('themechange', sync);
  }, []);
  const toggle = () => {
    localStorage.setItem('theme', isLight ? 'dark' : 'light');
    window.dispatchEvent(new Event('themechange'));
  };

  return (
    <button type="button" onClick={toggle} className="theme-toggle" aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}>
      {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      <span>{isLight ? 'Dark' : 'Light'}</span>
    </button>
  );
}
