import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GENERATION_LABELS } from '../data/mahabharata';
import { MESSAGES, type MessageKey } from './messages';
import type { CharacterNode, StoryChapter } from '../types/genealogy';

interface ContentPack {
  c: Record<string, string[]>;
  g: Record<string, string[]>;
  s: Record<string, string[]>;
  n: Record<string, string>;
}

const PACK_LOADERS = import.meta.glob<{ default: ContentPack }>('./data/*.json');

export type Lang = keyof typeof MESSAGES;

export const LANGUAGES: Array<{ code: Lang; label: string; rtl?: boolean }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'mr', label: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
];

const STORAGE_KEY = 'mahabharat-lang';

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved in MESSAGES) return saved as Lang;
  } catch {
    /* storage unavailable */
  }
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = l.toLowerCase().split('-')[0];
    if (base in MESSAGES) return base as Lang;
  }
  return 'en';
}

type Params = Record<string, string | number>;

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, params?: Params) => string;
  person: (c: CharacterNode) => { name: string; epithet: string; summary: string; asset?: string };
  generation: (gen: number) => { title: string; era: string };
  chapter: (c: StoryChapter) => { title: string; summary: string };
  note: (text: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);
  const [pack, setPack] = useState<ContentPack | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = PACK_LOADERS[`./data/${lang}.json`];
    if (!load) {
      setPack(null);
      return;
    }
    load().then((m) => {
      if (!cancelled) setPack(m.default);
    });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta?.rtl ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang,
      t: (key, params) => {
        let s: string = MESSAGES[lang][key] ?? MESSAGES.en[key];
        if (params) {
          for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
        }
        return s;
      },
      person: (c) => {
        const v = pack?.c[c.id];
        return {
          name: v?.[0] || c.name,
          epithet: v?.[1] || c.epithet,
          summary: v?.[2] || c.summary,
          asset: v?.[3] || c.notableAsset,
        };
      },
      generation: (gen) => {
        const base = GENERATION_LABELS[gen];
        const v = pack?.g[String(gen)];
        return { title: v?.[0] || base?.title || '', era: v?.[1] || base?.era || '' };
      },
      chapter: (c) => {
        const v = pack?.s[c.id];
        return { title: v?.[0] || c.title, summary: v?.[1] || c.summary };
      },
      note: (text) => pack?.n[text] || text,
    }),
    [lang, setLang, pack]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
