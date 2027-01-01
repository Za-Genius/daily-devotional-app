import { NavLink, Outlet } from "react-router";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "rounded-full px-3 py-1.5 text-sm font-medium transition",
    isActive
      ? "bg-stone-900 text-white"
      : "text-stone-600 hover:bg-stone-200/70 hover:text-stone-900",
  ].join(" ");

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-4">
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
          <nav aria-label="Main" className="flex gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Today
            </NavLink>
            <NavLink to="/archive" className={navLinkClass}>
              Archive
            </NavLink>
          </nav>
        </div>
      </header>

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
  );
}
