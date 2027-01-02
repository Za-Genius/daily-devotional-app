import { useEffect, useRef, useState } from "react";
import { useLocation, NavLink, Outlet } from "react-router";
import { PARTNER } from "../lib/partner";
import { usePartner } from "../lib/partner-context";
import { PartnerProvider } from "./PartnerProvider";

/** Admin keeps the light header it has always had: the dark logo, the
 *  stone pills, Today and Archive only — no About link, no menu
 *  button, no Partner button. */
const adminNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "rounded-full px-2 py-1.5 text-sm font-medium transition sm:px-3",
    isActive
      ? "bg-stone-900 text-white"
      : "text-stone-600 hover:bg-stone-200/70 hover:text-stone-900",
  ].join(" ");

/**
 * The public header's inline links (640px and up): white on navy,
 * with the current page marked by a short yellow underline below the
 * text — plus the aria-current="page" that NavLink sets for us.
 */
const publicNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "relative px-1 py-1.5 text-base transition",
    isActive
      ? "text-white after:absolute after:inset-x-0 after:bottom-1.5 after:h-[3px] after:bg-[#f2c230]"
      : "text-white hover:text-white/75",
  ].join(" ");

/** A row of the phone menu: full width, a hairline divider under it,
 *  and the current page marked by a yellow bar flush with the left
 *  edge of the screen. */
const menuRowClass = ({ isActive }: { isActive: boolean }) =>
  [
    "relative block border-b border-[#33425a] px-5 py-3 text-base text-white transition hover:bg-white/5",
    isActive
      ? "before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-[#f2c230]"
      : "",
  ].join(" ");

/** The menu button's icon: three bars while closed, an X while open. */
function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/**
 * The public header: full-width navy bar with the light logo at the
 * left, and at the right the inline nav (640px up), the Partner
 * button and — below 640px — the menu button whose dropdown panel
 * holds Today, Archive and About. The menu is closed by default and
 * closes when a link is chosen, on Escape, or on a tap outside the
 * header.
 */
function PublicHeader() {
  const { openPartner } = usePartner();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Any navigation — a row in the menu, the logo, or the back
  // button, which no click handler sees — leaves the menu closed
  // behind it. (State adjusted during render, as React recommends
  // for derived state: no effect, no extra commit.)
  const [menuForPath, setMenuForPath] = useState(pathname);
  if (menuForPath !== pathname) {
    setMenuForPath(pathname);
    setMenuOpen(false);
  }

  // While open: Escape closes and hands focus back to the button,
  // and a tap anywhere outside the header closes it too.
  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    function onDocumentClick(event: MouseEvent) {
      // Opening the menu swaps the icon the click landed on out of the
      // DOM, so by the time the click reaches the document its target
      // is no longer inside the header. The event's path, fixed when
      // dispatch started, still names the header — trust that first,
      // and fall back to containment for targets that survived.
      const header = headerRef.current;
      const startedInside =
        header !== null &&
        (event.composedPath().includes(header) ||
          header.contains(event.target as Node));
      if (!startedInside) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onDocumentClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onDocumentClick);
    };
  }, [menuOpen]);

  return (
    <header ref={headerRef} className="dark bg-[#14243b]">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <NavLink
          to="/"
          end
          className="flex min-w-0 shrink items-center"
          onClick={() => setMenuOpen(false)}
        >
          {/* The "dark" class on this header switches both artworks:
              navy background → the light logo; admin's white header →
              the dark one. Both carry the alt text so the link is always
              named; display:none hides the other. The logo keeps its
              aspect ratio and shrinks on very narrow screens instead of
              squeezing the Partner and menu buttons. */}
          <img
            src="/logo-ifl-dark.svg"
            alt="Insights for Living"
            className="block h-6 w-auto max-w-full object-contain dark:hidden"
          />
          <img
            src="/logo-ifl-light.svg"
            alt="Insights for Living"
            className="hidden h-6 w-auto max-w-full object-contain dark:block"
          />
        </NavLink>

        <div className="flex shrink-0 items-center gap-2 sm:gap-7">
          <nav aria-label="Main" className="hidden gap-7 sm:flex">
            <NavLink to="/" end className={publicNavLinkClass}>
              Today
            </NavLink>
            <NavLink to="/archive" className={publicNavLinkClass}>
              Archive
            </NavLink>
            <NavLink to="/about" className={publicNavLinkClass}>
              About
            </NavLink>
          </nav>

          {/* Admin pages never show the Partner button. */}
          <button
            type="button"
            onClick={(event) => openPartner(event.currentTarget)}
            aria-haspopup="dialog"
            aria-controls="partner-dialog"
            className="shrink-0 whitespace-nowrap rounded-lg bg-[#f2c230] px-3 py-1.5 text-base font-semibold text-[#14243b] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {PARTNER.headerButton}
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:hidden"
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* The dropdown panel under the header. `hidden` keeps it out of
          the way while closed (and gives aria-controls a real target);
          sm:hidden keeps it off screens where the inline nav shows. */}
      <nav
        id="site-menu"
        aria-label="Main"
        hidden={!menuOpen}
        className="border-t border-[#33425a] sm:hidden"
      >
        <NavLink
          to="/"
          end
          className={menuRowClass}
          onClick={() => setMenuOpen(false)}
        >
          Today
        </NavLink>
        <NavLink
          to="/archive"
          className={menuRowClass}
          onClick={() => setMenuOpen(false)}
        >
          Archive
        </NavLink>
        <NavLink
          to="/about"
          className={menuRowClass}
          onClick={() => setMenuOpen(false)}
        >
          About
        </NavLink>
      </nav>
    </header>
  );
}

/** The admin header — unchanged from before the public redesign. */
function AdminHeader() {
  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-4 sm:gap-4">
        <NavLink to="/" end className="flex min-w-0 shrink items-center">
          <img
            src="/logo-ifl-dark.svg"
            alt="Insights for Living"
            className="block h-10 w-auto max-w-full object-contain"
          />
        </NavLink>

        <nav aria-label="Main" className="flex gap-0.5 sm:gap-1">
          <NavLink to="/" end className={adminNavLinkClass}>
            Today
          </NavLink>
          <NavLink to="/archive" className={adminNavLinkClass}>
            Archive
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  // Everything under /admin is the admin's own space: its own light
  // header (no About, no menu), no Partner button in the header, no
  // Partner block at the end of a devotional, and the modal itself is
  // not rendered either (PartnerProvider).
  const isAdmin = pathname.startsWith("/admin");

  return (
    <PartnerProvider enabled={!isAdmin}>
      <div className="flex min-h-screen flex-col">
        {isAdmin ? <AdminHeader /> : <PublicHeader />}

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
