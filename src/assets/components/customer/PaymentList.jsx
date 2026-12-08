
import { Wallet } from "lucide-react";
import StatusBadge from "./StatusBadge";

// --------------------------------------------------
// PAYMENT LIST
// --------------------------------------------------

export default function PaymentList({
  payments = [],
  showReceipt = false,
  displayText,
  formatDate,
  formatMoney,
}) {
  if (!payments.length) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      {payments.map((payment, index) => (
        <div
          key={
            payment.paymentId ||
            payment.id ||
            payment.bookingId ||
            `payment-${index}`
          }
          className="flex flex-col gap-4 border-b border-slate-800 p-5 last:border-0 sm:flex-row sm:items-center"
        >
          {/* PAYMENT ICON */}

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime-400/10 text-lime-400">
            <Wallet size={20} />
          </div>

          {/* PAYMENT INFORMATION */}

          <div className="min-w-0 flex-1">
            <p className="break-all text-sm font-bold text-white">
              {displayText(
                payment.bookingReference ||
                  payment.paymentId ||
                  payment.bookingId,
                "Payment"
              )}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {formatDate(payment.createdAt)}
            </p>

            {/* M-PESA RECEIPT */}

            {showReceipt && (
              <p className="mt-1 break-all text-xs text-slate-500">
                M-Pesa receipt:{" "}
                {displayText(
                  payment.mpesaReceiptNumber ||
                    payment.receiptNumber,
                  "Not available"
                )}
              </p>
            )}
          </div>

          {/* AMOUNT AND STATUS */}

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <p className="font-bold text-white">
              {formatMoney(payment.amount)}
            </p>

            <StatusBadge status={payment.status} />
          </div>
        </div>
      ))}
    </div>
  );
}
