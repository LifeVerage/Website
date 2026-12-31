"use client";

import { useSyncExternalStore } from "react";
import Script from "next/script";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { publicEnv } from "@/lib/env";

const KEY = "lv-analytics-consent";
const EVENT = "lv-consent";
type Consent = "granted" | "denied" | "unset";

const read = (): Consent => {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : "unset";
  } catch {
    return "denied";
  }
};
const write = (value: Consent) => {
  try {
    if (value === "unset") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};
const subscribe = (callback: () => void) => {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
};

/** Google Analytics loads only after the visitor says yes. */
export function Analytics({ nonce }: { nonce?: string }) {
  const consent = useSyncExternalStore<Consent | "server">(subscribe, read, () => "server");
  const id = publicEnv.gaId;
  if (!id || consent === "server" || consent === "denied") return null;

  if (consent === "granted") {
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} strategy="afterInteractive" nonce={nonce} />
        <Script id="ga4" strategy="afterInteractive" nonce={nonce}>
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`}
        </Script>
      </>
    );
  }
  return (
    <div role="region" aria-label="Cookie choice" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-lg border bg-card p-4 shadow-card sm:p-5">
      <p className="text-sm">
        We would like to use Google Analytics to see which pages help people. It stays off unless you allow it. <Link href="/cookies" className="link">Cookie Policy</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="outline" onClick={() => write("denied")}>No thanks</Button>
        <Button size="sm" variant="outline" onClick={() => write("granted")}>Allow analytics</Button>
      </div>
    </div>
  );
}

export function CookieSettingsButton() {
  if (!publicEnv.gaId) return null;
  return <button className="hover:text-foreground" onClick={() => write("unset")}>Cookie settings</button>;
}
