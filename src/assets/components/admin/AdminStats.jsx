
import {
  Wallet,
  Clock,
  Activity,
  CircleHelp,
  ShieldCheck,
  Banknote,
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

const formatKES = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

export default function AdminStats({ counts = {} }) {
  const verifiedRevenue = Number(counts.verifiedRevenue || 0);
  const unresolvedAmount = Number(counts.amount || 0);

  return (
    <>
      {/* Verified revenue */}
      <section className="mb-6 rounded-2xl border border-[#C6F36B]/20 bg-[#11151D] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C6F36B]/10">
                <Banknote size={21} className="text-[#C6F36B]" />
              </div>

              <p className="text-sm font-medium text-gray-400">
                Confirmed ticket revenue
              </p>
            </div>

            <p className="text-3xl font-bold text-[#C6F36B]">
              {formatKES(verifiedRevenue)}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Revenue from admin-verified payments only.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-[#C6F36B]/20 bg-[#C6F36B]/10 px-3 py-2 text-xs font-semibold text-[#C6F36B]">
            <ShieldCheck size={15} />
            Verified payments
          </div>
        </div>
      </section>

      {/* Payment status statistics */}
      <section className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.key}
              className="rounded-2xl border border-[#262E3D] bg-[#11151D] p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  {item.label}
                </span>

                <Icon size={19} className="text-[#C6F36B]" />
              </div>

              <p className="text-3xl font-bold text-white">
                {Number(counts[item.key] || 0).toLocaleString("en-KE")}
              </p>
            </div>
          );
        })}
      </section>

      {/* Unresolved payment value */}
      <section className="mb-9 flex flex-col gap-3 rounded-2xl border border-[#262E3D] bg-[#11151D] p-5 sm:flex-row sm:justify-between">
        <div>
          <p className="text-sm text-gray-400">
            Total unresolved payment value
          </p>

          <p className="mt-1 text-2xl font-bold text-white">
            {formatKES(unresolvedAmount)}
          </p>
        </div>

        <p className="max-w-md self-end text-xs leading-5 text-gray-500">
          This amount represents unresolved payment records. It is
          separate from confirmed revenue and must not be treated as
          money received.
        </p>
      </section>
    </>
  );
}
