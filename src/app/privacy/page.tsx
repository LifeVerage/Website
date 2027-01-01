import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Privacy Policy", description: "What LifeVerage collects, why, and how to have it deleted.", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" intro="What this site collects, why it is needed, and how you can have it removed.">
      <h2>What we collect</h2>
      <ul>
        <li><strong>Toolkit unlock details.</strong> When you unlock a free toolkit, we collect your name, email address and phone number so we can unlock your files and share toolkit updates.</li>
        <li><strong>Account details (optional).</strong> If you sign in with Google we receive your name, email address and profile picture. We never see your Google password.</li>
        <li><strong>Learning activity.</strong> For signed-in visitors we save which parts of a video were played, quiz scores, unlocked toolkits and downloads.</li>
        <li><strong>Security data.</strong> To limit abuse, we keep a scrambled (hashed) form of your IP address for a short time. The address itself is not stored in our database.</li>
        <li><strong>Page views.</strong> We count how many times each toolkit page is opened each day. This count is not linked to you.</li>
      </ul>
      <p>Numbers you type into the calculators stay in your browser. They are not sent to us.</p>
      <h2>How we use it</h2>
      <p>To sign you in, save your place, open the toolkits you have unlocked, keep the service secure, and understand which resources are useful. If you turn on email updates in your settings, we may write to you about new toolkits. We do not sell personal data.</p>
      <h2>YouTube and Google</h2>
      <p>Videos play through YouTube&apos;s embedded player, and this site uses YouTube API Services. By playing a video you agree to the <a href="https://www.youtube.com/t/terms" rel="noopener noreferrer" target="_blank">YouTube Terms of Service</a>, and Google may process data as described in the <a href="https://policies.google.com/privacy" rel="noopener noreferrer" target="_blank">Google Privacy Policy</a>.</p>
      <p>If you choose to check your subscription, we ask Google for read-only access to your YouTube account and use it only to see whether your subscriptions include the LifeVerage channel. We do not store your list of subscriptions. The access token is stored encrypted until you disconnect. You can disconnect in your settings, or at any time from <a href="https://myaccount.google.com/permissions" rel="noopener noreferrer" target="_blank">your Google Account permissions</a>.</p>
      <h2>Service providers</h2>
      <p>Hostinger hosts the site, its database and its files. Google provides sign-in and video. Google Analytics is used only if you allow it; see the <Link href="/cookies">Cookie Policy</Link>.</p>
      <h2>Keeping and deleting data</h2>
      <p>We keep account data while your account exists. To get a copy of your data, correct it or delete your account, use the details on the <Link href="/contact">contact page</Link>. Deleting an account removes its progress, quiz attempts, downloads and connected tokens.</p>
      <h2>Children</h2>
      <p>Accounts are intended for people aged 18 or over, or younger people using the site with a parent or guardian.</p>
    </LegalPage>
  );
}
