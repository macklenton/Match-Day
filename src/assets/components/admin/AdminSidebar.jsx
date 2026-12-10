
import { useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Bot,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";

const navigationItems = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "matches",
    label: "Match Management",
    icon: CalendarDays,
  },
  {
    id: "payments",
    label: "Payment Management",
    icon: CreditCard,
  },
  {
    id: "ai-assistant",
    label: "AI Assistant",
    icon: Bot,
  },
];

export default function AdminSidebar({
  activeSection,
  onSectionChange,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavigation = (section) => {
    onSectionChange(section);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-5 left-4 z-50 md:hidden bg-[#11151D] border border-[#262E3D] text-white p-3 rounded-xl"
        aria-label="Toggle admin navigation"
      >
        {mobileOpen ? <X size={21} /> : <Menu size={21} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-40 h-screen w-64
          bg-[#0D1119] border-r border-[#262E3D]
          flex flex-col transition-transform duration-300
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="h-20 px-6 flex items-center gap-3 border-b border-[#262E3D]">
          <div className="w-10 h-10 rounded-xl bg-[#C6F36B] flex items-center justify-center">
            <ShieldCheck size={22} className="text-[#090B10]" />
          </div>

          <div>
            <h1 className="text-white font-black tracking-wide text-lg">
              MATCHDAY
            </h1>
            <p className="text-gray-500 text-xs">
              Administration
            </p>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-4 py-7 flex-1">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-gray-500 px-3 mb-4">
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
                  className={`
                    w-full flex items-center gap-3 px-4 py-3.5
                    rounded-xl text-sm font-medium transition-all
                    ${
                      isActive
                        ? "bg-[#C6F36B]/10 text-[#C6F36B] border border-[#C6F36B]/20"
                        : "text-gray-400 hover:text-white hover:bg-[#171D28]"
                    }
                  `}
                >
                  <Icon size={19} />

                  <span>{item.label}</span>

                  {isActive && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#C6F36B]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[#262E3D]">
          <p className="text-xs text-gray-500">
            MATCHDAY Admin Panel
          </p>
          <p className="text-[10px] text-gray-600 mt-1">
            Administration workspace
          </p>
        </div>
      </aside>
    </>
  );
}
