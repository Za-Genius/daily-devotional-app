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
            className="text-base font-semibold tracking-tight text-stone-900"
          >
            Daily Devotional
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
          A new devotional every day.
        </div>
      </footer>
    </div>
  );
}
