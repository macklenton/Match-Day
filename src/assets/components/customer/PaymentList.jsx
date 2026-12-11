import {
  Wallet,
  CalendarDays,
  Receipt,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";

import StatusBadge from "./StatusBadge";

// --------------------------------------------------
// PAYMENT HELPERS
// --------------------------------------------------

function getPaymentReference(payment) {
  return (
    payment.mpesaReceiptNumber ||
    payment.receiptNumber ||
    payment.reference ||
    payment.bookingReference ||
    payment.checkoutRequestId ||
    payment.paymentId ||
    payment.id ||
    "Reference unavailable"
  );
}

function getPaymentMethod(payment) {
  return (
    payment.method ||
    payment.paymentMethod ||
    "M-Pesa"
  );
}

function getPaymentDescription(payment, displayText) {
  return displayText(
    payment.matchName ||
      payment.match?.name ||
      payment.description ||
      payment.bookingReference,
    "Football Ticket Payment"
  );
}

function getStatusIcon(status) {
  const normalized = String(status || "").toLowerCase();

  if (
    ["verified", "paid", "completed", "successful", "success"].includes(
      normalized
    )
  ) {
    return CheckCircle2;
  }

  if (
    ["pending", "processing", "awaiting_verification"].includes(
      normalized
    )
  ) {
    return Clock;
  }

  if (
    ["failed", "cancelled", "expired", "rejected"].includes(
      normalized
    )
  ) {
    return AlertCircle;
  }

  return Receipt;
}

// --------------------------------------------------
// PAYMENT LIST
// --------------------------------------------------

export default function PaymentList({
  payments = [],
  showReceipt = false,
  displayText = (value, fallback = "N/A") =>
    value ? String(value) : fallback,
  formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date =
      typeof value?.toDate === "function"
        ? value.toDate()
        : value?.seconds
          ? new Date(value.seconds * 1000)
          : new Date(value);

    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleDateString("en-KE");
  },
  formatMoney = (amount) =>
    `KES ${Number(amount || 0).toLocaleString("en-KE")}`,
}) {
  // Sort newest transactions first.
  const sortedPayments = [...payments].sort((a, b) => {
    const getTime = (payment) => {
      const value =
        payment.createdAt ||
        payment.updatedAt ||
        payment.paymentDate;

      if (!value) return 0;

      if (typeof value.toDate === "function") {
        return value.toDate().getTime();
      }

      if (value.seconds) {
        return value.seconds * 1000;
      }

      if (value._seconds) {
        return value._seconds * 1000;
      }

      const date = new Date(value).getTime();

      return Number.isNaN(date) ? 0 : date;
    };

    return getTime(b) - getTime(a);
  });

  const successfulPayments = payments.filter((payment) =>
    [
      "verified",
      "paid",
      "completed",
      "successful",
      "success",
    ].includes(String(payment.status || "").toLowerCase())
  );

  const totalPaid = successfulPayments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  );

  // ------------------------------------------------
  // EMPTY STATE
  // ------------------------------------------------

  if (!sortedPayments.length) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 px-5 py-14 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-500">
          <Wallet size={28} />
        </div>

        <h3 className="mt-5 text-lg font-bold text-white">
          No Payments Yet
        </h3>

        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          Your MATCHDAY ticket payment transactions will appear
          here once you make a booking.
        </p>
      </div>
    );
  }

  // ------------------------------------------------
  // MAIN CONTENT
  // ------------------------------------------------

  return (
    <div className="space-y-5">

      {/* PAYMENT SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-400">
              Total Transactions
            </p>

            <Receipt
              size={20}
              className="text-lime-400"
            />
          </div>

          <h3 className="mt-4 text-2xl font-black text-white">
            {payments.length}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-400">
              Total Successfully Paid
            </p>

            <CheckCircle2
              size={20}
              className="text-emerald-400"
            />
          </div>

          <h3 className="mt-4 text-2xl font-black text-lime-400">
            {formatMoney(totalPaid)}
          </h3>
        </div>
      </div>

      {/* TRANSACTION LIST */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-5">
          <div>
            <h3 className="font-bold text-white">
              {showReceipt
                ? "All Transactions"
                : "Recent Transactions"}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Your latest payment records appear first.
            </p>
          </div>

          <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
            {payments.length} records
          </span>
        </div>

        <div className="divide-y divide-slate-800">
          {sortedPayments.map((payment, index) => {
            const paymentId =
              payment.id ||
              payment.paymentId ||
              payment.checkoutRequestId ||
              `payment-${index}`;

            const paymentDate =
              payment.createdAt ||
              payment.updatedAt ||
              payment.paymentDate;

            const reference = getPaymentReference(payment);

            const StatusIcon = getStatusIcon(payment.status);

            return (
              <article
                key={paymentId}
                className="p-5 transition hover:bg-slate-800/30"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                  {/* PAYMENT INFORMATION */}
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-lime-400">
                      <CreditCard size={22} />
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-bold text-white">
                        {getPaymentDescription(
                          payment,
                          displayText
                        )}
                      </h4>

                      <p className="mt-1 break-all text-xs text-slate-500">
                        {reference}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {formatDate(paymentDate)}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Wallet size={14} />
                          {getPaymentMethod(payment)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* AMOUNT AND STATUS */}
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <p className="text-lg font-black text-white">
                      {formatMoney(payment.amount)}
                    </p>

                    <StatusBadge status={payment.status} />
                  </div>
                </div>

                {/* RECEIPT DETAILS */}
                {showReceipt && (
                  <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:grid-cols-2">

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Transaction Reference
                      </p>

                      <p className="mt-1 break-all text-sm font-medium text-slate-300">
                        {reference}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Payment Status
                      </p>

                      <div className="mt-2 flex items-center gap-2 text-sm text-slate-300">
                        <StatusIcon size={15} />
                        {displayText(
                          payment.status,
                          "Unknown"
                        )}
                      </div>
                    </div>

                    {payment.phoneNumber && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Phone Number
                        </p>

                        <p className="mt-1 text-sm text-slate-300">
                          {payment.phoneNumber}
                        </p>
                      </div>
                    )}

                    {payment.bookingReference && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Booking Reference
                        </p>

                        <p className="mt-1 break-all text-sm text-slate-300">
                          {payment.bookingReference}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}