
import {
  Wallet,
  Clock,
  Activity,
  CircleHelp,
  ShieldCheck,
} from "lucide-react";

const statItems = [
  {
    label: "Unresolved payments",
    key: "total",
    icon: Wallet,
  },
  {
    label: "Awaiting M-Pesa",
    key: "pending",
    icon: Clock,
  },
  {
    label: "Initiating",
    key: "initiating",
    icon: Activity,
  },
  {
    label: "Unknown outcome",
    key: "unknown",
    icon: CircleHelp,
  },
  {
    label: "Awaiting verification",
    key: "verification",
    icon: ShieldCheck,
  },
];

export default function AdminStats({ counts }) {
  return (
    <>
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-9">
        {statItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.key}
              className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-5"
            >
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm text-gray-400">
                  {item.label}
                </span>

                <Icon size={19} className="text-[#C6F36B]" />
              </div>

              <p className="text-3xl font-bold text-white">
                {counts?.[item.key] ?? 0}
              </p>
            </div>
          );
        })}
      </section>

      <section className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-5 mb-9 flex flex-col sm:flex-row sm:justify-between gap-3">
        <div>
          <p className="text-sm text-gray-400">
            Total unresolved payment value
          </p>

          <p className="text-2xl font-bold text-[#C6F36B] mt-1">
            KSh {Number(counts?.amount || 0).toLocaleString("en-KE")}
          </p>
        </div>

        <p className="text-xs text-gray-500 max-w-md self-end">
          This total includes unresolved payment records. It is not
          confirmed revenue and must not be treated as money received.
        </p>
      </section>
    </>
  );
}
