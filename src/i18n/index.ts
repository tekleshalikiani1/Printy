import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import { ka } from './ka'
import { en } from './en'
import type { L10n, Lang } from '@/data/catalog'

const LANG_KEY = 'printy-lang'
// Georgian is the default; browser language is deliberately ignored (ARCHITECTURE.md §8).
const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null
const lng: Lang = stored === 'en' ? 'en' : 'ka'

i18n.use(initReactI18next).init({
  resources: { ka: { translation: ka }, en: { translation: en } },
  lng,
  fallbackLng: 'ka',
  interpolation: { escapeValue: false },
})
document.documentElement.lang = lng

export function setLang(next: Lang) {
  i18n.changeLanguage(next)
  localStorage.setItem(LANG_KEY, next)
  document.documentElement.lang = next
}

/** t() plus helpers for bilingual data and GEL formatting. */
export function useT() {
  const { t, i18n: inst } = useTranslation()
  const lang = (inst.language === 'en' ? 'en' : 'ka') as Lang
  const locale = lang === 'en' ? 'en-GB' : 'ka-GE'
  const pick = (v: L10n) => v[lang]
  const money = (tetri: number) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'GEL', currencyDisplay: 'narrowSymbol', minimumFractionDigits: tetri % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(tetri / 100)
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tbilisi' }).format(new Date(iso))
  return { t, lang, pick, money, date }
}

export default i18n
