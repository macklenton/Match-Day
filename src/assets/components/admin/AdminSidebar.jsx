
import { useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Bot,
  Menu,
  X,
  ShieldCheck,
  MessageSquare,
  ChartNoAxesCombined,
} from "lucide-react";

const navigationItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "matches", label: "Match Management", icon: CalendarDays },
  { id: "payments", label: "Payment Management", icon: CreditCard },
  { id: "customer-issues", label: "Customer Issues", icon: MessageSquare },
  { id: "issue-analytics", label: "Issue Analytics", icon: ChartNoAxesCombined },
  { id: "ai-assistant", label: "AI Assistant", icon: Bot },
];

export default function AdminSidebar({ activeSection, onSectionChange }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavigation = (section) => {
    onSectionChange(section);
    setMobileOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed left-4 top-5 z-50 rounded-xl border border-[#262E3D] bg-[#11151D] p-3 text-white md:hidden"
        aria-label="Toggle admin navigation"
      >
        {mobileOpen ? <X size={21} /> : <Menu size={21} />}
      </button>

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-[#262E3D] bg-[#0D1119] transition-transform duration-300 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-[#262E3D] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C6F36B]">
            <ShieldCheck size={22} className="text-[#090B10]" />
          </div>

          <div>
            <h1 className="text-lg font-black tracking-wide text-white">
              MATCHDAY
            </h1>
            <p className="text-xs text-gray-500">Administration</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">
            Dashboard Menu
          </p>

          <nav className="space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigation(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all ${
                    isActive
                      ? "border-[#C6F36B]/20 bg-[#C6F36B]/10 text-[#C6F36B]"
                      : "border-transparent text-gray-400 hover:bg-[#171D28] hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>

                  {isActive && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C6F36B]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#262E3D] p-5">
          <p className="text-xs text-gray-500">MATCHDAY Admin Panel</p>
          <p className="mt-1 text-[10px] text-gray-600">
            Administration workspace
          </p>
        </div>
      </aside>
    </>
  );
}
