
import { RefreshCw, ShieldCheck } from "lucide-react";

export default function AdminHeader({
  refreshing,
  onRefresh,
}) {
  return (
    <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-9">
      <div>
        <div className="flex items-center gap-2 text-[#C6F36B] mb-3">
          <ShieldCheck size={19} />

          <span className="text-xs font-bold uppercase tracking-[0.2em]">
            MATCHDAY Administration
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold text-white">
          Payment Management
        </h1>

        <p className="text-gray-400 mt-2">
          Monitor payment requests and verify successful transactions.
        </p>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#181E29] border border-[#303846] hover:border-[#C6F36B] transition disabled:opacity-50 text-white"
      >
        <RefreshCw
          size={17}
          className={refreshing ? "animate-spin" : ""}
        />

        {refreshing ? "Refreshing..." : "Refresh payments"}
      </button>
    </header>
  );
}
