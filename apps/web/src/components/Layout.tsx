import { Link, NavLink } from "react-router-dom";
import clsx from "clsx";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-grid-fade bg-ink-950">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to="/" className="group flex items-center gap-3">
            <img src="/howard-mark.svg" alt="" className="h-9 w-9 transition group-hover:scale-105" />
            <div>
              <p className="font-display text-sm font-semibold text-white">Howard</p>
              <p className="text-xs text-zinc-500">Maintenance coordinator</p>
            </div>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/tenant"
              className={({ isActive }) =>
                clsx(
                  "rounded-lg px-3 py-2 transition",
                  isActive ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200",
                )
              }
            >
              Tenant intake
            </NavLink>
            <NavLink
              to="/staff"
              className={({ isActive }) =>
                clsx(
                  "rounded-lg px-3 py-2 transition",
                  isActive ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200",
                )
              }
            >
              Staff workspace
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</main>
      <footer className="border-t border-white/5 py-8 text-center text-xs text-zinc-600">
        Howard supports intake &amp; routing prep — final decisions stay with your property team.
      </footer>
    </div>
  );
}
