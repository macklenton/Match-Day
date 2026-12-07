
import { Search } from "lucide-react";

export default function PaymentFilters({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
}) {
  return (
    <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
      <div>
        <h2 className="text-xl font-bold text-white">
          Payment queue
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          Review the status and available action for each payment.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search payments..."
            aria-label="Search payments"
            className="w-full sm:w-64 bg-[#11151D] border border-[#303846] rounded-xl py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-[#C6F36B]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter payments by status"
          className="bg-[#11151D] border border-[#303846] rounded-xl px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B]"
        >
          <option value="all">All unresolved</option>
          <option value="pending">Awaiting M-Pesa</option>
          <option value="initiating">Initiating</option>
          <option value="initiation_unknown">Unknown outcome</option>
          <option value="awaiting_verification">
            Awaiting verification
          </option>
        </select>
      </div>
    </section>
  );
}
