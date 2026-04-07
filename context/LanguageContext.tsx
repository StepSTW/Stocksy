"use client"

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react"
import { translations, type Lang, type Currency, type Translations } from "@/lib/translations"

// Tasas de cambio (base: CRC)
// 1 USD = 520 CRC  →  1 CRC = 1/520 USD
// 1 EUR = 520/0.92 CRC ≈ 565.2 CRC  →  1 CRC = 0.92/520 EUR
const RATES: Record<Currency, number> = {
  CRC: 1,
  USD: 1 / 520,
  EUR: 0.92 / 520,
}

const SYMBOLS: Record<Currency, string> = {
  CRC: "₡",
  USD: "$",
  EUR: "€",
}

interface LanguageContextType {
  lang: Lang
  currency: Currency
  setLang: (lang: Lang) => void
  setCurrency: (currency: Currency) => void
  t: Translations
  formatCurrency: (value: number) => string
}

const LanguageContext = createContext<LanguageContextType | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es")
  const [currency, setCurrencyState] = useState<Currency>("CRC")

  useEffect(() => {
    const savedLang = localStorage.getItem("app_lang") as Lang | null
    const savedCurrency = localStorage.getItem("app_currency") as Currency | null
    if (savedLang && (savedLang === "es" || savedLang === "en")) {
      setLangState(savedLang)
    }
    if (savedCurrency && (savedCurrency === "CRC" || savedCurrency === "USD" || savedCurrency === "EUR")) {
      setCurrencyState(savedCurrency)
    }
  }, [])

  function setLang(newLang: Lang) {
    setLangState(newLang)
    localStorage.setItem("app_lang", newLang)
  }

  function setCurrency(newCurrency: Currency) {
    setCurrencyState(newCurrency)
    localStorage.setItem("app_currency", newCurrency)
  }

  function formatCurrency(value: number): string {
    const n = Number(value || 0)
    const converted = n * RATES[currency]
    const symbol = SYMBOLS[currency]
    if (currency === "CRC") {
      return `${symbol}${Math.round(converted).toLocaleString()}`
    }
    return `${symbol}${converted.toFixed(2)}`
  }

  return (
    <LanguageContext.Provider
      value={{
        lang,
        currency,
        setLang,
        setCurrency,
        t: translations[lang],
        formatCurrency,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage(): LanguageContextType {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error("useLanguage must be used inside <LanguageProvider>")
  return ctx
}
