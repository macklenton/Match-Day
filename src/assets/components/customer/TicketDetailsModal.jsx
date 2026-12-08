
import {
  X,
  Ticket,
  CalendarDays,
  MapPin,
  Armchair,
  Download,
  ShieldCheck,
  QrCode,
} from "lucide-react";

import StatusBadge from "./StatusBadge";

export default function TicketDetailsModal({
  ticket,
  qrCodeDataUrl,
  onClose,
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

  const gate =
    ticket.gateNumber ||
    ticket.gate ||
    ticket.seat?.gate ||
    "Check ticket instructions";

  const matchDate =
    ticket.matchDate ||
    ticket.match?.date ||
    ticket.date ||
    ticket.kickoffTime;

  const bookingReference =
    ticket.bookingReference ||
    ticket.reference ||
    ticket.id ||
    ticket.ticketId ||
    "Unavailable";

  const ticketNumber =
    ticket.ticketNumber ||
    ticket.ticketId ||
    ticket.id ||
    "Unavailable";

  const customerName =
    ticket.customerName ||
    ticket.userName ||
    ticket.name ||
    "Ticket Holder";

  const paymentMethod =
    ticket.paymentMethod ||
    ticket.payment?.method ||
    "Unavailable";

  const amount =
    ticket.amountPaid ??
    ticket.amount ??
    ticket.price;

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
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatAmount = (value) => {
    if (value === undefined || value === null || value === "") {
      return "Unavailable";
    }

    const numericAmount = Number(value);

    if (Number.isNaN(numericAmount)) {
      return String(value);
    }

    return `KES ${numericAmount.toLocaleString("en-KE")}`;
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-modal-title"
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >

        {/* MODAL HEADER */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-slate-950/95 px-5 py-4 backdrop-blur-xl sm:px-7">
          <div>
            <h2
              id="ticket-modal-title"
              className="text-lg font-black text-white"
            >
              Your Digital Ticket
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Your official MATCHDAY booking details
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket details"
            className="rounded-xl border border-slate-800 p-2 text-slate-400 transition hover:border-red-500/40 hover:text-red-400"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-7">

          {/* MATCH DETAILS */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-lime-400">
                <Ticket size={20} />

                <span className="text-sm font-bold">
                  MATCHDAY
                </span>
              </div>

              <StatusBadge status={ticket.status} />
            </div>

            <h3 className="text-xl font-black text-white sm:text-2xl">
              {matchName}
            </h3>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div className="flex items-start gap-3">
                <CalendarDays
                  size={19}
                  className="mt-0.5 shrink-0 text-lime-400"
                />

                <div>
                  <p className="text-xs text-slate-500">
                    Match Date & Time
                  </p>

                  <p className="mt-1 text-sm font-semibold text-white">
                    {formatDate(matchDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin
                  size={19}
                  className="mt-0.5 shrink-0 text-lime-400"
                />

                <div>
                  <p className="text-xs text-slate-500">
                    Stadium
                  </p>

                  <p className="mt-1 text-sm font-semibold text-white">
                    {stadium}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Armchair
                  size={19}
                  className="mt-0.5 shrink-0 text-lime-400"
                />

                <div>
                  <p className="text-xs text-slate-500">
                    Seat
                  </p>

                  <p className="mt-1 text-sm font-semibold text-white">
                    {seat}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin
                  size={19}
                  className="mt-0.5 shrink-0 text-lime-400"
                />

                <div>
                  <p className="text-xs text-slate-500">
                    Gate
                  </p>

                  <p className="mt-1 text-sm font-semibold text-white">
                    {gate}
                  </p>
                </div>
              </div>

              {stand && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">
                    Stand
                  </p>

                  <p className="mt-1 text-sm font-semibold text-white">
                    {stand}
                  </p>
                </div>
              )}

            </div>
          </div>

          {/* CUSTOMER AND BOOKING DETAILS */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              Booking Information
            </h3>

            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:grid-cols-2">

              <div>
                <p className="text-xs text-slate-500">
                  Ticket Holder
                </p>

                <p className="mt-1 text-sm font-semibold text-white">
                  {customerName}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Ticket Number
                </p>

                <p className="mt-1 break-all text-sm font-semibold text-white">
                  {ticketNumber}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Booking Reference
                </p>

                <p className="mt-1 break-all text-sm font-semibold text-white">
                  {bookingReference}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Payment Method
                </p>

                <p className="mt-1 text-sm font-semibold text-white">
                  {paymentMethod}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Amount Paid
                </p>

                <p className="mt-1 text-sm font-bold text-lime-400">
                  {formatAmount(amount)}
                </p>
              </div>

            </div>
          </div>

          {/* SECURE QR CODE */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">

            <div className="mb-3 flex items-center justify-center gap-2 text-lime-400">
              <QrCode size={20} />

              <h3 className="text-sm font-bold">
                Your Entry QR Code
              </h3>
            </div>

            {qrCodeDataUrl ? (
              <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-2xl bg-white p-3">
                <img
                  src={qrCodeDataUrl}
                  alt="Secure ticket entry QR code"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="mx-auto flex h-52 w-52 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-950 text-slate-500">
                <QrCode size={38} />

                <p className="mt-3 text-xs">
                  QR code unavailable
                </p>
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-emerald-400">
              <ShieldCheck size={16} />

              Secure ticket verification
            </div>

            <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500">
              Present this QR code at the stadium entrance
              for ticket verification. Do not share it with
              other people.
            </p>
          </div>

          {/* DOWNLOAD ACTION */}
          <button
            type="button"
            onClick={() => onDownload?.(ticket)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 py-4 text-sm font-bold text-slate-950 transition hover:bg-lime-300"
          >
            <Download size={19} />
            Download Digital Ticket PDF
          </button>

        </div>
      </div>
    </div>
  );
}
