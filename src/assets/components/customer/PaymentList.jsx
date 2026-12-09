
const statusStyles = {
  paid: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  confirmed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  successful: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",

  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  awaiting_verification: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  processing: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  reserved: "bg-amber-500/10 text-amber-400 border-amber-500/20",

  failed: "bg-red-500/10 text-red-400 border-red-500/20",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
  expired: "bg-red-500/10 text-red-400 border-red-500/20",

  used: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  refunded: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  in_transit: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

export default function StatusBadge({ status }) {
  const normalizedStatus = String(status || "unknown")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  const styles =
    statusStyles[normalizedStatus] ||
    "bg-slate-500/10 text-slate-400 border-slate-500/20";

  // Show a customer-friendly label for payments awaiting admin verification.
  const label =
    normalizedStatus === "awaiting_verification"
      ? "Pending"
      : normalizedStatus
          .replace(/_/g, " ")
          .replace(/\b\w/g, (character) => character.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}
    >
      {label}
    </span>
  );
}
