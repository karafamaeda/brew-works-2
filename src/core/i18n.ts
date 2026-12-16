import { STRINGS, type StringKey } from '../data/strings.ts';

export type Lang = 'ja' | 'en';

// はじめは端末の言語で決める（日本語の端末なら日本語、それ以外は英語）。
export function detectLang(langs: readonly string[] | undefined): Lang {
  return (langs ?? []).some((l) => l.toLowerCase().startsWith('ja')) ? 'ja' : 'en';
}

let current: Lang = 'ja';
export const getLang = (): Lang => current;
export const setLang = (l: Lang): void => {
  current = l;
};

export function t(key: StringKey, vars?: Record<string, string | number>, lang: Lang = current): string {
  const e = STRINGS[key] as { ja: string; en: string } | undefined;
  if (!e) return key;
  let s = e[lang] || (lang === 'en' ? '' : e.ja);
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
  return s;
}
