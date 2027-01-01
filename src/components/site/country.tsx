"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { COUNTRIES, COUNTRY_COOKIE, type CountryCode, type CountryMeta } from "@/lib/country";
import { cn } from "@/lib/utils";

type CountryContextValue = {
  country: CountryCode;
  meta: CountryMeta;
  setCountry: (next: CountryCode) => void;
};

const CountryContext = createContext<CountryContextValue>({
  country: "US",
  meta: COUNTRIES.US,
  setCountry: () => {},
});

export function CountryProvider({ initialCountry, children }: { initialCountry: CountryCode; children: React.ReactNode }) {
  const router = useRouter();
  const [country, setCountryState] = useState<CountryCode>(initialCountry);

  const setCountry = useCallback(
    (next: CountryCode) => {
      if (next === country) return;
      setCountryState(next);
      document.cookie = `${COUNTRY_COOKIE}=${next}; path=/; max-age=${365 * 86400}; samesite=lax`;
      try {
        window.localStorage.setItem(COUNTRY_COOKIE, next);
      } catch {}
      router.refresh();
    },
    [country, router],
  );

  return <CountryContext.Provider value={{ country, meta: COUNTRIES[country], setCountry }}>{children}</CountryContext.Provider>;
}

export function useCountry() {
  return useContext(CountryContext);
}

export function CountrySelector({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { country, setCountry } = useCountry();
  return (
    <div
      role="group"
      aria-label="Select country experience"
      className={cn("inline-flex items-center rounded-md border bg-surface p-0.5 text-xs font-medium", className)}
    >
      {!compact && <Globe aria-hidden className="mx-2 size-3.5 text-muted-foreground" />}
      {(["US", "CA"] as const).map((code) => {
        const active = country === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setCountry(code)}
            aria-pressed={active}
            className={cn(
              "rounded-[4px] px-2.5 py-1 transition-colors",
              active ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {compact ? (code === "US" ? "US · USD" : "CA · CAD") : code === "US" ? "United States (USD)" : "Canada (CAD)"}
          </button>
        );
      })}
    </div>
  );
}
