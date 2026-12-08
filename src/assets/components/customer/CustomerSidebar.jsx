
import {
  LayoutDashboard,
  Ticket,
  Wallet,
  UserRound,
  LogOut,
  X,
  ShieldCheck,
} from "lucide-react";

// --------------------------------------------------
// CUSTOMER NAVIGATION
// --------------------------------------------------

export const navigation = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "tickets",
    label: "My Tickets",
    icon: Ticket,
  },
  {
    id: "payments",
    label: "Payment History",
    icon: Wallet,
  },
  {
    id: "profile",
    label: "My Profile",
    icon: UserRound,
  },
];

// --------------------------------------------------
// CUSTOMER SIDEBAR
// --------------------------------------------------

export default function CustomerSidebar({
  activeTab,
  onTabChange,
  mobileMenuOpen,
  onClose,
  onSignOut,
}) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-300 ${
        mobileMenuOpen
          ? "translate-x-0"
          : "-translate-x-full"
      } lg:translate-x-0`}
    >
      {/* LOGO */}

      <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
        <div className="flex items-center gap-3">
          

          <strong className="text-lg font-black tracking-wider text-white">
            MATCHDAY
          </strong>
        </div>

        <button
          type="button"
          className="text-slate-400 transition hover:text-white lg:hidden"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X size={22} />
        </button>
      </div>

      {/* NAVIGATION LABEL */}

      <div className="px-6 pb-3 pt-8 text-[10px] font-bold tracking-[0.2em] text-slate-500">
        MENU
      </div>

      {/* NAVIGATION LINKS */}

      <nav className="space-y-2 px-4">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;

          return (
            <button
              type="button"
              key={item.id}
              onClick={() => {
                onTabChange(item.id);
                onClose();
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "bg-lime-400 text-slate-950 shadow-lg shadow-lime-400/10"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* BOTTOM SECTION */}

      <div className="mt-auto space-y-5 p-5">
        <div className="rounded-2xl border border-lime-400/10 bg-lime-400/5 p-4">
          <ShieldCheck
            size={25}
            className="text-lime-400"
          />

          <h3 className="mt-3 text-sm font-bold text-white">
            Your tickets, protected.
          </h3>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            Your digital tickets are linked to your account.
          </p>
        </div>

        {/* SIGN OUT */}

        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-red-400/10 hover:text-red-400"
          onClick={onSignOut}
        >
          <LogOut size={18} />
          Log out
        </button>
      </div>
    </aside>
  );
}
