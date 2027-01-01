import Link from "next/link";
import { publicEnv } from "@/lib/env";
import { CookieSettingsButton } from "./consent";
import { Logo } from "./logo";

export function Footer() {
  const social = [
    ["YouTube", publicEnv.channelUrl],
    ["Instagram", publicEnv.instagramUrl],
    ["Facebook", publicEnv.facebookUrl],
    ["X", publicEnv.xUrl],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  return (
    <footer className="mt-auto border-t bg-surface">
      <div className="wrap grid gap-10 py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 text-sm font-medium text-foreground">
            Understand money. Master your decisions. Build your wealth.
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Educational content only. Nothing here is financial, tax or investment advice, and calculator results are estimates.
          </p>
        </div>
        <FooterColumn
          title="Explore"
          links={[
            ["Toolkits", "/toolkits"],
            ["Calculators", "/calculators"],
            ["USA Planning", "/usa"],
            ["Canada Planning", "/canada"],
            ["About Marcus", "/about"],
            ["Contact", "/contact"],
          ]}
        />
        <FooterColumn
          title="Legal"
          links={[["Privacy Policy", "/privacy"], ["Terms of Use", "/terms"], ["Disclaimer", "/disclaimer"], ["Cookie Policy", "/cookies"]]}
        />
        {social.length > 0 && <FooterColumn title="Follow" links={social} external />}
      </div>
      <div className="wrap text-sm text-muted-foreground"><div className="flex flex-wrap items-center justify-between gap-3 border-t py-5">
        <p>© {new Date().getFullYear()} LifeVerage</p>
        <CookieSettingsButton />
      </div></div>
    </footer>
  );
}

function FooterColumn({ title, links, external }: { title: string; links: [string, string][]; external?: boolean }) {
  return (
    <div>
      <h2 className="text-sm">{title}</h2>
      <ul className="mt-3 text-sm text-muted-foreground">
        {links.map(([label, href]) => (
          <li key={href}>
            {external ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block py-1.5 hover:text-foreground">{label}</a>
            ) : (
              <Link href={href} className="inline-block py-1.5 hover:text-foreground">{label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
