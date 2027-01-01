import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { isGoogleConfigured } from "@/lib/env.server";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileNav, NavLinks } from "./nav";
import { ThemeToggle } from "./theme";
import { UserMenu } from "./user-menu";

export async function Header() {
  const profile = await getProfile();
  const isAdmin = profile?.role === "admin";
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="wrap flex h-16 items-center gap-6">
        <Link href="/" aria-label="LifeVerage home" className="rounded-md">
          <Logo />
        </Link>
        <NavLinks className="ml-4 hidden md:flex" />
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          {profile ? (
            <UserMenu name={profile.full_name ?? profile.email} email={profile.email} avatar={profile.avatar_url} isAdmin={isAdmin} />
          ) : isGoogleConfigured ? (
            <Button asChild className="hidden md:inline-flex">
              <Link href="/sign-in">Sign In</Link>
            </Button>
          ) : (
            <Button asChild className="hidden md:inline-flex">
              <Link href="/toolkit/2027-money-reset">Free Toolkit</Link>
            </Button>
          )}
          <MobileNav signedIn={Boolean(profile)} isAdmin={isAdmin} />
        </div>
      </div>
    </header>
  );
}
