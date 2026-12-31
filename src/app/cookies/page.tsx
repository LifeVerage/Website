import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Cookie Policy", description: "Which cookies LifeVerage uses and how to control them.", alternates: { canonical: "/cookies" } };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" intro="Which cookies and similar storage this site uses, and how to control them.">
      <h2>Needed for the site to work</h2>
      <ul>
        <li><strong>Sign-in cookies.</strong> <code>lv_session</code> keeps you signed in for up to 30 days. <code>lv_signin</code> protects the sign-in while you are at Google and lasts ten minutes.</li>
        <li><strong>YouTube connection cookie</strong> (<code>lv_yt_oauth</code>) protects the optional subscription check while you are at Google. It lasts ten minutes.</li>
        <li><strong>Theme and cookie choice</strong> are remembered in your browser&apos;s local storage.</li>
      </ul>
      <h2>Only if you allow it</h2>
      <p>Google Analytics sets cookies starting with <code>_ga</code> that show us which pages are used. Nothing from Google Analytics loads until you choose to allow it. Use &quot;Cookie settings&quot; in the footer to change your mind.</p>
      <h2>YouTube</h2>
      <p>Videos use YouTube&apos;s privacy-enhanced address and load only when you press play. After that, YouTube may store data in your browser under its own policies.</p>
      <h2>Your browser</h2>
      <p>You can delete or block cookies in your browser settings. Without the sign-in cookies you cannot stay signed in.</p>
    </LegalPage>
  );
}
