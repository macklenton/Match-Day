
import { Bell, Menu } from "lucide-react";

// --------------------------------------------------
// CUSTOMER HEADER
// --------------------------------------------------

export default function CustomerHeader({
  activeTab,
  navigation,
  profile,
  onOpenMenu,
}) {
  const activePage = navigation.find(
    (item) => item.id === activeTab
  );

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 backdrop-blur-xl sm:px-8">

      {/* LEFT SECTION */}

      <div className="flex items-center gap-4">
        <button
          type="button"
          className="text-slate-300 transition hover:text-lime-400 lg:hidden"
          onClick={onOpenMenu}
          aria-label="Open navigation"
        >
          <Menu size={24} />
        </button>

        <div>
          <p className="text-sm font-bold text-white">
            Customer Portal
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Home / {activePage?.label || "Overview"}
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}

      <div className="flex items-center gap-4">

        {/* NOTIFICATIONS */}

        <button
          type="button"
          className="relative rounded-xl border border-slate-800 p-2.5 text-slate-400 transition hover:text-lime-400"
          aria-label="Notifications"
        >
          <Bell size={19} />
        </button>

        {/* CUSTOMER PROFILE */}

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-400 font-bold text-slate-950">
            {profile?.name?.charAt(0)?.toUpperCase() || "M"}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-bold text-white">
              {profile?.name || "Customer"}
            </p>

            <p className="text-xs text-slate-500">
              MATCHDAY Fan
            </p>
          </div>
        </div>

      </div>
    </header>
  );
}
