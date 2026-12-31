import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoMark } from "@/components/site/logo";
import { SubmitButton } from "@/components/site/submit-button";
import { getProfile } from "@/lib/auth";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { signInWithGoogle } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  cancelled: "Google sign-in was cancelled. You can try again whenever you are ready.",
  start: "Google sign-in could not be started. Please try again.",
  exchange: "The sign-in link expired or was opened in another browser. Please try again.",
};

/** Asks Supabase whether Google is switched on, so visitors never land on a raw provider error. */
async function isGoogleEnabled() {
  if (!isSupabaseConfigured) return false;
  try {
    const response = await fetch(`${publicEnv.supabaseUrl}/auth/v1/settings`, { headers: { apikey: publicEnv.supabaseKey! }, cache: "no-store", signal: AbortSignal.timeout(4000) });
    return Boolean((await response.json())?.external?.google);
  } catch {
    return false;
  }
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const next = safePath(params.next);
  if (await getProfile()) redirect(next);
  const enabled = await isGoogleEnabled();
  const error = params.error ? ERRORS[params.error] : undefined;
  return (
    <div className="wrap flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-md rounded-lg border bg-card p-7 shadow-card sm:p-10">
        <LogoMark className="h-10" />
        <h1 className="mt-6 text-3xl">Sign in to LifeVerage</h1>
        <p className="mt-3 text-muted-foreground">Save your place in each video, unlock toolkits and find your downloads again.</p>
        {error && <p role="alert" className="mt-5 rounded-md border border-destructive/50 px-4 py-3 text-sm">{error}</p>}
        {enabled ? (
          <form action={signInWithGoogle} className="mt-7">
            <input type="hidden" name="next" value={next} />
            <SubmitButton size="lg" variant="outline" className="w-full bg-white text-[#1f1f1f] hover:bg-[#f2f2f2] hover:text-[#1f1f1f]">
              <GoogleMark /> Continue with Google
            </SubmitButton>
          </form>
        ) : (
          <p role="status" className="mt-7 rounded-md bg-surface px-4 py-3 text-sm">Sign-in is not available yet. You can still use every <Link href="/calculators" className="link">calculator</Link> without an account.</p>
        )}
        <p className="mt-6 text-sm text-muted-foreground">
          We receive your name, email and profile picture, and nothing else. By continuing you accept the <Link href="/terms" className="link">Terms</Link> and <Link href="/privacy" className="link">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" aria-hidden className="size-5">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
