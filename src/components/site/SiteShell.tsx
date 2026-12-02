import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

/** Shared container width and gutters for all content pages, so they line up edge to edge. */
export const SITE_CONTAINER = "mx-auto w-full max-w-[1240px] px-5 sm:px-8";

const navLink = "transition-colors hover:text-fg";

/**
 * Page frame for content pages (home, how to play): backdrop, header with the logo and
 * a page-specific action, the page's <main>, and a common footer.
 */
export function SiteShell({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="backdrop" aria-hidden />
      <div className={`${SITE_CONTAINER} flex min-h-dvh flex-col`}>
        <header className="flex h-20 shrink-0 items-center justify-between">
          <Logo />
          {action}
        </header>

        <main className="flex-1">{children}</main>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-line py-8 text-xs text-faint sm:flex-row">
          <span>Edgefall · built for quick, thoughtful matches.</span>
          <nav aria-label="Footer" className="flex gap-5">
            <Link href="/" className={navLink}>
              Play
            </Link>
            <Link href="/learn" className={navLink}>
              Rules &amp; strategy
            </Link>
          </nav>
        </footer>
      </div>
    </>
  );
}
