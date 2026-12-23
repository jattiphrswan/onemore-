// Light / dark / system theme. The choice is saved on the phone.
import { StatusBar, Style } from '@capacitor/status-bar';

export type Theme = 'system' | 'light' | 'dark';
const dark = matchMedia('(prefers-color-scheme: dark)');

export const getTheme = (): Theme => (localStorage.getItem('theme') as Theme) ?? 'system';

export function applyTheme() {
  const t = getTheme();
  const mode = t === 'system' ? (dark.matches ? 'dark' : 'light') : t;
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#0A0A0A' : '#F5F3EC');
  // Style.Dark = light icons for a dark background. Not available in a desktop browser.
  StatusBar.setStyle({ style: mode === 'dark' ? Style.Dark : Style.Light }).catch(() => {});
}

export function setTheme(t: Theme) {
  localStorage.setItem('theme', t);
  applyTheme();
}

dark.addEventListener('change', applyTheme);
