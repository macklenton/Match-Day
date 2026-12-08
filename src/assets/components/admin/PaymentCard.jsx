
import {
  AlertCircle,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Receipt,
  RefreshCw,
  Ticket,
  User,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";

import PaymentVerification from "./PaymentVerification";

const statusDetails = {
  pending: {
    label: "Awaiting M-Pesa response",
    description:
      "STK request is pending or its result has not been received.",
    color: "text-yellow-400",
    background: "bg-yellow-500/10 border-yellow-500/20",
  },
  initiating: {
    label: "Initiating STK Push",
    description: "The backend is processing the STK Push request.",
    color: "text-blue-400",
    background: "bg-blue-500/10 border-blue-500/20",
  },
  initiation_unknown: {
    label: "Initiation outcome unknown",
    description:
      "The request outcome could not be confirmed. Investigate before retrying.",
    color: "text-orange-400",
    background: "bg-orange-500/10 border-orange-500/20",
  },
  awaiting_verification: {
    label: "Awaiting admin verification",
    description:
      "Payment evidence has been recorded. Administrator approval is still required before ticket issuance.",
    color: "text-green-400",
    background: "bg-green-500/10 border-green-500/20",
  },
  failed: {
    label: "Payment failed",
    description:
      "The payment attempt was unsuccessful. Review its failure details.",
    color: "text-red-400",
    background: "bg-red-500/10 border-red-500/20",
  },
  rejected: {
    label: "Payment rejected",
    description:
      "The administrator rejected this payment after reviewing its evidence.",
    color: "text-red-400",
    background: "bg-red-500/10 border-red-500/20",
  },
  paid: {
    label: "Payment completed",
    description:
      "The backend has recorded this payment as completed.",
    color: "text-green-400",
    background: "bg-green-500/10 border-green-500/20",
  },
  verified: {
    label: "Payment verified",
    description:
      "The backend has recorded this payment as verified.",
    color: "text-green-400",
    background: "bg-green-500/10 border-green-500/20",
  },
};

const customerName = (payment) => {
  const booking = payment.booking || {};

  return (
    booking.customerName ||
    booking.fullName ||
    booking.customerEmail ||
    payment.customerId ||
    "Unknown customer"
  );
};

const matchName = (payment) => {
  const match = payment.booking?.match;

  if (typeof match === "string") return match;

  return (
    match?.name ||
    match?.matchName ||
    [match?.homeTeam, match?.awayTeam].filter(Boolean).join(" vs ") ||
    payment.booking?.matchName ||
    "Match unavailable"
  );
};

const seatNames = (payment) => {
  const booking = payment.booking || {};

  if (Array.isArray(booking.seatIds)) {
    return booking.seatIds.join(", ") || "Not available";
  }

  if (Array.isArray(booking.seats)) {
    return (
      booking.seats
        .map((seat) =>
          typeof seat === "string"
            ? seat
            : seat?.seatId || seat?.id
        )
        .filter(Boolean)
        .join(", ") || "Not available"
    );
  }

  return "Not available";
};

const dateText = (value) => {
  if (!value) return "Not available";

  let date;

  if (value?.toDate) {
    date = value.toDate();
  } else if (typeof value === "object" && value?._seconds) {
    date = new Date(value._seconds * 1000);
  } else if (typeof value === "object" && value?.seconds) {
    date = new Date(value.seconds * 1000);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const money = (amount) => {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return "KSh 0";
  }

  return `KSh ${numericAmount.toLocaleString("en-KE")}`;
};

export default function PaymentCard({
  payment,
  draft,
  updateDraft,
  busy,
  queryResult,
  onQueryStk,
  onMockPayment,
  onReconcile,
  onApprove,
  onReject,
}) {
  const details = statusDetails[payment.status];

  // --------------------------------------------------
  // IDENTIFY PAYMENT VERIFICATION METHOD
  // --------------------------------------------------

  const sandboxMock =
    payment.sandboxMock?.enabled === true ||
    payment.verificationMethod === "sandbox_mock" ||
    payment.safaricomVerification?.method === "sandbox_mock";

  const manualSafaricomVerification =
    !sandboxMock &&
    payment.safaricomVerification?.confirmed === true &&
    (
      payment.safaricomVerification?.method ===
        "manual_safaricom_record_check" ||
      payment.verificationMethod ===
        "manual_safaricom_record_check"
    );

  const reconciled = manualSafaricomVerification;

  const hasSuccessfulCallback =
    payment.callbackResultCode !== undefined &&
    payment.callbackResultCode !== null &&
    Number(payment.callbackResultCode) === 0;

  const hasReceipt = Boolean(payment.mpesaReceiptNumber);

  const hasSuccessfulPaymentEvidence =
    hasSuccessfulCallback ||
    hasReceipt ||
    sandboxMock ||
    manualSafaricomVerification;

  // --------------------------------------------------
  // ACTION AVAILABILITY
  // --------------------------------------------------

  const canQueryStk =
    ["pending", "initiation_unknown"].includes(payment.status) &&
    Boolean(payment.checkoutRequestId);

  const canMockPayment =
    ["pending", "initiation_unknown"].includes(payment.status) &&
    !hasSuccessfulPaymentEvidence &&
    !payment.processedCallbackId &&
    payment.callbackResultCode == null;

  const canShowVerification =
    payment.status === "awaiting_verification";

  const safeQueryResult =
    queryResult && typeof queryResult === "object"
      ? queryResult
      : null;

  return (
    <article className="bg-[#11151D] border border-[#262E3D] rounded-2xl overflow-hidden">

      {/* Payment heading */}
      <div className="p-5 md:p-6 border-b border-[#262E3D] flex flex-col md:flex-row md:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="font-semibold text-white">
              Booking {payment.bookingId || "Unavailable"}
            </span>

            <span
              className={`text-xs rounded-full px-3 py-1 border ${
                details?.background ||
                "bg-gray-500/10 border-gray-500/20"
              } ${details?.color || "text-gray-400"}`}
            >
              {details?.label || payment.status || "Unknown status"}
            </span>

            {sandboxMock && (
              <span className="text-xs rounded-full px-3 py-1 border border-orange-500/20 bg-orange-500/10 text-orange-400">
                Sandbox TEST
              </span>
            )}

            {manualSafaricomVerification && (
              <span className="text-xs rounded-full px-3 py-1 border border-green-500/20 bg-green-500/10 text-green-400">
                <ShieldCheck size={12} className="inline mr-1" />
                Safaricom reconciled
              </span>
            )}
          </div>

          <p className="text-xs text-gray-500 break-all">
            Payment ID: {payment.paymentId || "Unavailable"}
          </p>
        </div>

        <div className="md:text-right">
          <p className="text-xs text-gray-500">Payment amount</p>

          <p className="text-2xl font-bold text-[#C6F36B] mt-1">
            {money(payment.amount)}
          </p>
        </div>
      </div>

      {/* Customer and booking information */}
      <div className="p-5 md:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">

          <div>
            <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
              <User size={14} />
              Customer
            </p>

            <p className="text-sm text-white">
              {customerName(payment)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
              <Phone size={14} />
              M-Pesa phone
            </p>

            <p className="text-sm text-white">
              {payment.transactionPhone ||
                payment.phoneNumber ||
                "Not available"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
              <Ticket size={14} />
              Match
            </p>

            <p className="text-sm text-white">
              {matchName(payment)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
              <MapPin size={14} />
              Seats
            </p>

            <p className="text-sm text-white">
              {seatNames(payment)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
              <Receipt size={14} />
              M-Pesa receipt
            </p>

            <p className="text-sm text-white break-all">
              {payment.mpesaReceiptNumber || "Not received"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
              <Clock size={14} />
              STK request date
            </p>

            <p className="text-sm text-white">
              {dateText(
                payment.stkRequestedAt ||
                  payment.initiationStartedAt
              )}
            </p>
          </div>
        </div>

        {/* Payment status and actions */}
        <div className="rounded-xl border border-[#303846] bg-[#090B10] p-4">
          <h3 className="font-semibold text-white mb-1">
            Payment status details
          </h3>

          <p className="text-sm text-gray-400">
            {details?.description || "Review this payment record."}
          </p>

          {/* SANDBOX TEST EVIDENCE */}
          {sandboxMock && (
            <div className="mt-4 rounded-lg border border-orange-500/20 bg-orange-500/5 p-4">
              <div className="flex items-center gap-2 text-orange-400 font-semibold text-sm">
                <FlaskConical size={17} />
                Sandbox mock payment evidence
              </div>

              <p className="text-sm text-gray-300 mt-2">
                This is a simulated transaction. It is not a real
                Safaricom payment and must not be reported as money
                received from the customer.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-sm">
                <div>
                  <p className="text-xs text-gray-500">
                    Test receipt
                  </p>

                  <p className="text-orange-300 break-all">
                    {payment.sandboxMock?.receiptNumber ||
                      payment.mpesaReceiptNumber ||
                      "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Simulation outcome
                  </p>

                  <p className="text-white capitalize">
                    {payment.sandboxMock?.outcome ||
                      "Not available"}
                  </p>
                </div>
              </div>

              {payment.status === "awaiting_verification" && (
                <p className="text-xs text-orange-300 mt-3">
                  Successful test evidence is recorded. Administrator
                  approval is still required before issuing the test ticket.
                </p>
              )}
            </div>
          )}

          {/* MANUAL SAFARICOM EVIDENCE */}
          {manualSafaricomVerification && (
            <div className="mt-4 rounded-lg border border-green-500/20 bg-green-500/5 p-4">
              <div className="flex items-center gap-2 text-green-400 font-semibold text-sm">
                <ShieldCheck size={17} />
                Manual Safaricom verification
              </div>

              <p className="text-sm text-gray-300 mt-2">
                The administrator has recorded an independent
                Safaricom transaction-record check.
              </p>
            </div>
          )}

          {/* STK QUERY AND SANDBOX ACTIONS */}
          {(payment.status === "pending" ||
            payment.status === "initiation_unknown") && (
            <div className="mt-4 space-y-3">

              {payment.checkoutRequestId ? (
                <>
                  <p className="text-xs text-gray-500 break-all">
                    Checkout Request ID: {payment.checkoutRequestId}
                  </p>

                  <button
                    type="button"
                    onClick={() => onQueryStk(payment)}
                    disabled={busy || !canQueryStk}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-[#202736] border border-[#3B4658] hover:border-[#C6F36B] text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <RefreshCw size={16} />
                    )}

                    Query M-Pesa status
                  </button>
                </>
              ) : (
                <div className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-3 text-sm text-orange-300">
                  <AlertCircle size={17} className="inline mr-2" />

                  No Checkout Request ID is saved. Investigate
                  the initiation history before attempting anything
                  again.
                </div>
              )}

              {/* Sandbox-only mock action */}
              {canMockPayment && (
                <div className="border-t border-[#303846] pt-4">
                  <p className="text-xs text-orange-300 mb-3">
                    Sandbox testing only. This action simulates a
                    payment and does not charge the customer.
                  </p>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onMockPayment(payment, "success")}
                      disabled={busy || !onMockPayment}
                      className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-orange-500/10 border border-orange-500/30 hover:border-orange-400 text-sm font-semibold text-orange-300 disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <FlaskConical size={16} />
                      )}

                      Simulate successful payment
                    </button>

                    <button
                      type="button"
                      onClick={() => onMockPayment(payment, "failed")}
                      disabled={busy || !onMockPayment}
                      className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-red-500/10 border border-red-500/30 hover:border-red-400 text-sm font-semibold text-red-300 disabled:opacity-50"
                    >
                      Simulate failed payment
                    </button>

                    <button
                      type="button"
                      onClick={() => onMockPayment(payment, "cancelled")}
                      disabled={busy || !onMockPayment}
                      className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-[#202736] border border-[#3B4658] hover:border-orange-400 text-sm font-semibold text-gray-300 disabled:opacity-50"
                    >
                      Simulate cancellation
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {payment.status === "initiating" && (
            <p className="text-sm text-blue-300 mt-4">
              The initiation process has not yet reached a
              confirmed outcome. Refresh to check its status.
            </p>
          )}

          {payment.status === "failed" && (
            <p className="text-sm text-red-400 mt-4">
              This payment attempt has been marked as failed.
              Do not issue a ticket for this transaction.
            </p>
          )}

          {payment.status === "rejected" && (
            <p className="text-sm text-red-400 mt-4">
              This payment has been rejected. Review the
              administrator's recorded decision if necessary.
            </p>
          )}

          {(payment.status === "paid" ||
            payment.status === "verified") && (
            <p className="text-sm text-green-400 mt-4">
              The backend reports this payment as completed.
              Check the associated booking and ticket records.
            </p>
          )}

          {/* STK query result */}
          {safeQueryResult && (
            <div className="mt-4 rounded-lg border border-[#303846] p-3">
              <p className="text-xs text-gray-400 mb-2">
                Latest STK Query response
              </p>

              <p className="text-sm text-white">
                Result code:{" "}
                {String(
                  safeQueryResult.ResultCode ?? "Not returned"
                )}
              </p>

              <p className="text-sm text-gray-400 mt-1">
                {safeQueryResult.ResultDesc ||
                  safeQueryResult.ResponseDescription ||
                  "No result description returned."}
              </p>

              <p className="text-xs text-yellow-400 mt-3">
                This response is diagnostic only. It does not
                automatically update payment status or issue a ticket.
              </p>
            </div>
          )}

          {/* Verification component */}
          {canShowVerification && (
            <PaymentVerification
              payment={payment}
              draft={draft}
              updateDraft={updateDraft}
              busy={busy}
              reconciled={reconciled}
              onReconcile={onReconcile}
              onApprove={onApprove}
              onReject={onReject}
            />
          )}

          {hasSuccessfulPaymentEvidence &&
            !reconciled &&
            !sandboxMock &&
            payment.status !== "awaiting_verification" && (
              <p className="text-xs text-yellow-400 mt-4">
                Payment evidence exists, but this record has not
                completed independent Safaricom reconciliation.
                Do not issue a ticket based on this information alone.
              </p>
            )}
        </div>
      </div>
    </article>
  );
}
