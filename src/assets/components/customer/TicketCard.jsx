
import {
  Ticket,
  CalendarDays,
  MapPin,
  Armchair,
  ArrowRight,
  Download,
} from "lucide-react";

import StatusBadge from "./StatusBadge";

export default function TicketCard({
  ticket,
  onViewDetails,
  onDownload,
}) {
  if (!ticket) return null;

  const matchName =
    ticket.matchName ||
    ticket.match?.name ||
    ticket.fixture ||
    "Football Match";

  const stadium =
    ticket.stadiumName ||
    ticket.stadium?.name ||
    ticket.stadium ||
    "Stadium unavailable";

  const seat =
    typeof ticket.seat === "object"
      ? ticket.seat?.name ||
        ticket.seat?.label ||
        ticket.seat?.number ||
        "Not assigned"
      : ticket.seat ||
        ticket.seatNumber ||
        "Not assigned";

  const stand =
    typeof ticket.stand === "object"
      ? ticket.stand?.name || ticket.stand?.label
      : ticket.stand;

  const matchDate =
    ticket.matchDate ||
    ticket.match?.date ||
    ticket.date ||
    ticket.kickoffTime;

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate =
      typeof date?.toDate === "function"
        ? date.toDate()
        : new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const bookingReference =
    ticket.bookingReference ||
    ticket.reference ||
    ticket.id ||
    ticket.ticketId ||
    "Unavailable";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 transition duration-300 hover:border-lime-400/40">

      {/* TICKET HEADER */}
      <div className="flex items-center justify-between border-b border-slate-800 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-400/10 text-lime-400">
            <Ticket size={22} />
          </div>

          <div>
            <h3 className="font-bold text-white">
              MATCHDAY Ticket
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Ref: {bookingReference}
            </p>
          </div>
        </div>

        <StatusBadge status={ticket.status} />
      </div>

      {/* MATCH INFORMATION */}
      <div className="space-y-5 p-5">

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Match
          </p>

          <h2 className="mt-2 text-lg font-black text-white">
            {matchName}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <div className="flex items-start gap-3">
            <CalendarDays
              size={18}
              className="mt-0.5 shrink-0 text-lime-400"
            />

            <div>
              <p className="text-xs text-slate-500">
                Match Date
              </p>

              <p className="mt-1 text-sm font-medium text-slate-200">
                {formatDate(matchDate)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin
              size={18}
              className="mt-0.5 shrink-0 text-lime-400"
            />

            <div>
              <p className="text-xs text-slate-500">
                Stadium
              </p>

              <p className="mt-1 text-sm font-medium text-slate-200">
                {stadium}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Armchair
              size={18}
              className="mt-0.5 shrink-0 text-lime-400"
            />

            <div>
              <p className="text-xs text-slate-500">
                Seat
              </p>

              <p className="mt-1 text-sm font-medium text-slate-200">
                {seat}
              </p>
            </div>
          </div>

          {stand && (
            <div className="flex items-start gap-3">
              <Ticket
                size={18}
                className="mt-0.5 shrink-0 text-lime-400"
              />

              <div>
                <p className="text-xs text-slate-500">
                  Stand
                </p>

                <p className="mt-1 text-sm font-medium text-slate-200">
                  {stand}
                </p>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* TICKET ACTIONS */}
      <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-950/40 p-5 sm:flex-row">

        <button
          type="button"
          onClick={() => onViewDetails?.(ticket)}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-lime-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-lime-300"
        >
          View Ticket
          <ArrowRight size={17} />
        </button>

        <button
          type="button"
          onClick={() => onDownload?.(ticket)}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-lime-400 hover:text-lime-400"
        >
          <Download size={17} />
          Download PDF
        </button>

      </div>
    </div>
  );
}
