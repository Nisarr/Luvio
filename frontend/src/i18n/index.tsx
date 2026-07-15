import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager, Platform } from 'react-native';
import * as Localization from 'expo-localization';
import { en } from './locales/en';
import { es, fr, de, pt, it, ar, zh, hi, tr, ru, ja, bn } from './locales/others';
import * as SecureStore from 'expo-secure-store';

export type LangCode =
  | 'en' | 'es' | 'fr' | 'de' | 'pt' | 'it'
  | 'ar' | 'zh' | 'hi' | 'tr' | 'ru' | 'ja' | 'bn';

export const LANGUAGES: { code: LangCode; label: string; native: string; flag: string; rtl?: boolean }[] = [
  { code: 'en', label: 'English', native: 'English', flag: '🇬🇧' },
  { code: 'it', label: 'Italian', native: 'Italiano', flag: '🇮🇹' },
  { code: 'bn', label: 'Bangla', native: 'বাংলা', flag: '🇧🇩' },
  { code: 'es', label: 'Spanish', native: 'Español', flag: '🇪🇸' },
  { code: 'fr', label: 'French', native: 'Français', flag: '🇫🇷' },
  { code: 'de', label: 'German', native: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', label: 'Portuguese', native: 'Português', flag: '🇵🇹' },
  { code: 'ru', label: 'Russian', native: 'Русский', flag: '🇷🇺' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe', flag: '🇹🇷' },
  { code: 'ar', label: 'Arabic', native: 'العربية', flag: '🇸🇦', rtl: true },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'zh', label: 'Chinese', native: '中文', flag: '🇨🇳' },
  { code: 'ja', label: 'Japanese', native: '日本語', flag: '🇯🇵' },
];

const TRANSLATIONS: Record<LangCode, any> = { en, es, fr, de, pt, it, ar, zh, hi, tr, ru, ja, bn };
const STORAGE_KEY = 'luvio_lang';

async function getStoredLang(): Promise<LangCode | null> {
  try {
    if (Platform.OS === 'web') return (localStorage.getItem(STORAGE_KEY) as LangCode) || null;
    return (await SecureStore.getItemAsync(STORAGE_KEY)) as LangCode | null;
  } catch { return null; }
}
async function setStoredLang(code: LangCode) {
  try {
    if (Platform.OS === 'web') { localStorage.setItem(STORAGE_KEY, code); return; }
    await SecureStore.setItemAsync(STORAGE_KEY, code);
  } catch {}
}

function detectDefault(): LangCode {
  try {
    const primary = (Localization.getLocales?.()[0]?.languageCode || 'en').toLowerCase();
    const supported = LANGUAGES.map(l => l.code);
    return (supported.includes(primary as LangCode) ? primary : 'en') as LangCode;
  } catch { return 'en'; }
}

function getFromDict(dict: any, path: string): string | undefined {
  const parts = path.split('.');
  let cur: any = dict;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in cur) cur = cur[p]; else return undefined;
  }
  return typeof cur === 'string' ? cur : undefined;
}

function format(str: string, vars?: Record<string, any>): string {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

type I18nCtx = {
  lang: LangCode;
  setLang: (code: LangCode) => Promise<void>;
  t: (key: string, vars?: Record<string, any>) => string;
  isRTL: boolean;
};

const Ctx = createContext<I18nCtx | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await getStoredLang();
      const initial = stored || detectDefault();
      setLangState(initial);
      const rtl = LANGUAGES.find(l => l.code === initial)?.rtl || false;
      try { I18nManager.allowRTL(true); I18nManager.forceRTL(rtl); } catch {}
      setReady(true);
    })();
  }, []);

  const setLang = useCallback(async (code: LangCode) => {
    setLangState(code);
    await setStoredLang(code);
    const rtl = LANGUAGES.find(l => l.code === code)?.rtl || false;
    try { I18nManager.allowRTL(true); I18nManager.forceRTL(rtl); } catch {}
  }, []);

  const t = useCallback((key: string, vars?: Record<string, any>) => {
    const primary = getFromDict(TRANSLATIONS[lang], key);
    const fallback = primary || getFromDict(TRANSLATIONS.en, key);
    return format(fallback || key, vars);
  }, [lang]);

  const isRTL = useMemo(() => !!LANGUAGES.find(l => l.code === lang)?.rtl, [lang]);

  const value = useMemo(() => ({ lang, setLang, t, isRTL }), [lang, setLang, t, isRTL]);

  if (!ready) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
