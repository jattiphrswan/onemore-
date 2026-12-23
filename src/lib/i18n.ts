// App language. Main labels are translated; AI answers come back in this language.
import LANG from '../data/lang.json';

export type Key = keyof typeof LANG.en.t;
type Code = keyof typeof LANG;
export const LANGS = Object.entries(LANG).map(([code, l]) => ({ code, name: l.name }));

const saved = localStorage.getItem('lang') as Code | null;
export const lang: Code = saved && saved in LANG ? saved : 'en';
const dict: Partial<Record<Key, string>> = LANG[lang].t;

/** Text for this key in the chosen language (English if missing). */
export const t = (k: Key) => dict[k] ?? LANG.en.t[k];
/** The language name sent to the AI, e.g. "Hindi". */
export const aiLang = LANG[lang].ai;

export function setLang(code: string) {
  localStorage.setItem('lang', code);
  location.reload(); // simplest way to redraw every screen in the new language
}

document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
