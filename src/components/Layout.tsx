import { useLocation, NavLink, Outlet } from "react-router";
import { PARTNER } from "../lib/partner";
import { usePartner } from "../lib/partner-context";
import { PartnerProvider } from "./PartnerProvider";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "rounded-full px-2 py-1.5 text-sm font-medium transition sm:px-3",
    isActive
      ? "bg-stone-900 text-white"
      : "text-stone-600 hover:bg-stone-200/70 hover:text-stone-900",
  ].join(" ");

/**
 * The public header. The Partner button sits at the right, after the
 * nav, and is compact on phones (tighter padding than the nav pills)
 * so it never squeezes the logo — the logo keeps `shrink` and can
 * always give way without anything overflowing or wrapping.
 */
function SiteHeader({ isAdmin }: { isAdmin: boolean }) {
  const { openPartner } = usePartner();

  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-4 sm:gap-4">
        <NavLink
          to="/"
          end
          className="flex min-w-0 shrink items-center"
        >
          {/* Dark artwork for the white header; adding class "dark" to
              the header (or any ancestor) switches to the light
              artwork for a dark background. Both carry the alt text so
              the link is always named; display:none hides the other. */}
          <img
            src="/logo-ifl-dark.svg"
            alt="Insights for Living"
            className="block h-10 w-auto max-w-full object-contain dark:hidden"
          />
          <img
            src="/logo-ifl-light.svg"
            alt="Insights for Living"
            className="hidden h-10 w-auto max-w-full object-contain dark:block"
          />
        </NavLink>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <nav aria-label="Main" className="flex gap-0.5 sm:gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Today
            </NavLink>
            <NavLink to="/archive" className={navLinkClass}>
              Archive
            </NavLink>
          </nav>

          {/* Admin pages never show either partner trigger. */}
          {isAdmin ? null : (
            <button
              type="button"
              onClick={(event) => openPartner(event.currentTarget)}
              aria-haspopup="dialog"
              aria-controls="partner-dialog"
              className="shrink-0 whitespace-nowrap rounded-full bg-[#f2c230] px-2.5 py-1.5 text-sm font-semibold text-[#14243b] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14243b] sm:px-3"
            >
              {PARTNER.headerButton}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  // Everything under /admin is the admin's own space: no Partner button
  // in the header, no Partner block at the end of a devotional, and the
  // modal itself is not rendered either (PartnerProvider).
  const isAdmin = pathname.startsWith("/admin");

  return (
    <PartnerProvider enabled={!isAdmin}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader isAdmin={isAdmin} />

        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
          <Outlet />
        </main>

        <footer className="border-t border-stone-200 bg-white/80">
          <div className="mx-auto w-full max-w-2xl px-4 py-5 text-center text-xs text-stone-500">
            <p>A new devotional every day.</p>
            <p className="mt-2">
              Scripture quotations are taken from the Holy Bible, New
              International Version®, NIV®. Copyright © 1973, 1978, 1984, 2011
              by Biblica, Inc.™ Used by permission. All rights reserved
              worldwide.
            </p>
          </div>
        </footer>
      </div>
    </PartnerProvider>
  );
}
