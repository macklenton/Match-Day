
import { Menu } from "lucide-react";

// --------------------------------------------------
// CUSTOMER DASHBOARD HEADER
// This is a compact dashboard toolbar.
// The main MATCHDAY navbar is provided by App.jsx.
// --------------------------------------------------

export default function CustomerHeader({
  activeTab,
  navigation = [],
  profile,
  onOpenMenu,
}) {
  const activePage = navigation.find(
    (item) => item.id === activeTab
  );

  const pageTitle =
    activePage?.label ||
    activePage?.title ||
    "Customer Dashboard";

  const customerName = profile?.name || "Customer";

  return (
    <header className="flex min-h-16 items-center justify-between border-b border-slate-800/80 px-4 py-3 sm:px-6 lg:px-8">
      {/* LEFT SECTION */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-lime-400/40 hover:text-lime-400 lg:hidden"
          aria-label="Open dashboard navigation"
        >
          <Menu size={21} />
        </button>

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white sm:text-base">
            {pageTitle}
          </p>

          
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-lime-400 text-sm font-black text-slate-950">
          {customerName.charAt(0).toUpperCase()}
        </div>

        <div className="hidden sm:block">
          <p className="text-sm font-bold text-white">
            {customerName}
          </p>

         
        </div>
      </div>
    </header>
  );
}
