import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Terms and Conditions", description: "The rules for using LifeVerage.", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms and Conditions" intro="The rules for using this site and its files. By using the site you agree to them.">
      <h2>Educational use</h2>
      <p>Everything here is for general education. It is not personal financial, investment, tax or legal advice. See the <Link href="/disclaimer">financial disclaimer</Link>.</p>
      <h2>Your account</h2>
      <p>You sign in with your own Google account and are responsible for what happens under it. We may suspend accounts that attack the service, automate progress or downloads, or break these terms.</p>
      <h2>Files you download</h2>
      <p>You may use and edit the files for yourself and your household. Please do not resell them, republish them or present them as your own. Check formulas against your own situation before relying on them.</p>
      <h2>Learning progress</h2>
      <p>Toolkits open when you sign in, unless a toolkit page says otherwise. We also show a learning milestone at the halfway point of each video. Milestones are an educational feature with no cash value. They are never payment for watching, subscribing or any other activity on YouTube, and subscribing is never required.</p>
      <h2>YouTube</h2>
      <p>Videos are provided through YouTube API Services and are subject to the <a href="https://www.youtube.com/t/terms" rel="noopener noreferrer" target="_blank">YouTube Terms of Service</a>.</p>
      <h2>Availability and liability</h2>
      <p>The site and files are provided as they are. We try to keep them accurate and available but cannot promise that they are free of errors or interruptions. To the extent the law allows, LifeVerage is not liable for losses that come from relying on them.</p>
      <h2>Changes</h2>
      <p>We may update these terms. The date at the top shows the latest version. Questions are welcome through the <Link href="/contact">contact page</Link>.</p>
    </LegalPage>
  );
}
