import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { interfaceMessages } from "./interface";
import { evidenceMessages } from "./evidence";
import { researchMessages } from "./research";
import { comparisonMessages } from "./comparison";
import { runtimeMessages } from "./runtime";

export type Locale = "zh" | "en";
const messages = {
  ...interfaceMessages,
  ...evidenceMessages,
  ...researchMessages,
  ...comparisonMessages,
  ...runtimeMessages,
};
export function translate(message: string, locale: Locale) {
  return locale === "en" ? (messages[message] ?? message) : message;
}
function initialLocale(): Locale {
  const query = new URLSearchParams(window.location.search).get("lang");
  if (query === "en" || query === "zh") return query;
  try {
    return localStorage.getItem("poolscope:locale") === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}
const Context = createContext({
  locale: "zh" as Locale,
  t: (s: string) => s,
  setLocale: (_value: Locale) => {},
});
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title =
      locale === "en"
        ? "PoolScope · Solana liquidity research"
        : "PoolScope · Solana 流动性观察台";
    // Preferences are optional. Blocked storage must not prevent querying or
    // changing language, and the shareable URL preserves unrelated parameters.
    try {
      localStorage.setItem("poolscope:locale", locale);
    } catch {
      /* Optional preference storage. */
    }
    const url = new URL(window.location.href);
    url.searchParams.set("lang", locale);
    try {
      window.history.replaceState(null, "", url);
    } catch {
      /* Sandboxed previews may restrict history. */
    }
  }, [locale]);
  return (
    <Context.Provider
      value={{ locale, setLocale, t: (s) => translate(s, locale) }}
    >
      {children}
    </Context.Provider>
  );
}
export function useI18n() {
  return useContext(Context);
}
export function LanguageSwitch() {
  const { locale, setLocale } = useI18n();
  return (
    <div className="language-switch" role="group" aria-label="Language / 语言">
      <button
        type="button"
        lang="zh-CN"
        aria-pressed={locale === "zh"}
        onClick={() => setLocale("zh")}
      >
        中文
      </button>
      <button
        type="button"
        lang="en"
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        English
      </button>
    </div>
  );
}
