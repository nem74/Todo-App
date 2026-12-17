import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Home, ListChecks, LogOut, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext.tsx";

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-sun text-teal-deep">
        <ListChecks size={20} />
      </span>
      <span className={`text-xl font-semibold ${dark ? "text-teal-deep" : "text-white"}`}>Taskly</span>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initial = user?.email.charAt(0).toUpperCase() ?? "?";
  const newList = () => navigate("/?new=1");

  return (
    <div className="min-h-screen">
      {/* Desktop: floating sidebar */}
      <aside className="fixed bottom-4 left-4 top-4 z-30 hidden w-60 flex-col overflow-hidden rounded-[2rem] bg-teal-deep p-6 text-white md:flex">
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full border-[22px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-sun/10" />

        <div className="relative">
          <Logo />
        </div>

        <nav className="relative mt-10 flex-1 space-y-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                isActive ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10"
              }`
            }
          >
            <Home size={18} />
            My lists
          </NavLink>
          <button
            onClick={newList}
            className="flex w-full items-center gap-3 rounded-2xl bg-sun px-4 py-3 text-sm font-semibold text-teal-deep transition hover:brightness-95"
          >
            <Plus size={18} />
            New list
          </button>
        </nav>

        <div className="relative space-y-2">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sun font-semibold text-teal-deep">
              {initial}
            </span>
            <p className="truncate text-sm text-white/80">{user?.email}</p>
          </div>
          <button
            onClick={() => logout()}
            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm text-white/70 transition hover:bg-white/10"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>

      {/* Mobile: top bar */}
      <header className="flex items-center justify-between px-4 pt-4 md:hidden">
        <Logo dark />
        <span className="grid h-9 w-9 place-items-center rounded-full bg-teal-deep text-sm font-semibold text-white">
          {initial}
        </span>
      </header>

      <div className="md:pl-64">
        <main className="mx-auto max-w-5xl px-4 pb-32 pt-6 md:px-8 md:pb-10 md:pt-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile: bottom nav with raised orange + */}
      <nav className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between rounded-full bg-white px-8 py-3 shadow-xl md:hidden">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] font-medium ${isActive ? "text-teal-deep" : "text-ink/40"}`
          }
        >
          <Home size={20} />
          Lists
        </NavLink>

        <button
          onClick={newList}
          aria-label="New list"
          className="-mt-10 grid h-14 w-14 place-items-center rounded-full bg-sun text-teal-deep shadow-lg ring-4 ring-page transition hover:brightness-95"
        >
          <Plus size={26} />
        </button>

        <button
          onClick={() => logout()}
          className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-ink/40"
        >
          <LogOut size={20} />
          Log out
        </button>
      </nav>
    </div>
  );
}