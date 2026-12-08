
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  Loader2,
  FlaskConical,
} from "lucide-react";

export default function PaymentVerification({
  payment,
  draft,
  updateDraft,
  busy,
  reconciled,
  onReconcile,
  onApprove,
  onReject,
}) {
  if (payment.status !== "awaiting_verification") {
    return null;
  }

  // --------------------------------------------------
  // IDENTIFY VERIFICATION METHOD
  // --------------------------------------------------

  const sandboxMock =
    payment.sandboxMock?.enabled === true ||
    payment.verificationMethod === "sandbox_mock" ||
    payment.safaricomVerification?.method === "sandbox_mock";

  const manualSafaricom =
    !sandboxMock &&
    reconciled === true &&
    (
      payment.safaricomVerification?.method ===
        "manual_safaricom_record_check" ||
      payment.verificationMethod ===
        "manual_safaricom_record_check"
    );

  const callbackSucceeded =
    payment.callbackResultCode !== undefined &&
    payment.callbackResultCode !== null &&
    Number(payment.callbackResultCode) === 0;

  const hasReceipt = Boolean(payment.mpesaReceiptNumber);

  const hasSuccessfulPaymentEvidence =
    callbackSucceeded ||
    hasReceipt ||
    sandboxMock ||
    manualSafaricom;

  const mockSuccessful =
    sandboxMock &&
    payment.sandboxMock?.environment === "sandbox" &&
    payment.sandboxMock?.outcome === "success" &&
    Boolean(payment.sandboxMock?.receiptNumber);

  const canApproveMock = mockSuccessful;

  const canApproveManual = manualSafaricom;

  const canReject =
    !hasSuccessfulPaymentEvidence &&
    payment.status === "awaiting_verification";

  // --------------------------------------------------
  // SHARED ADMINISTRATOR NOTE
  // --------------------------------------------------

  const note = String(draft?.note || "");

  return (
    <div className="mt-5 border-t border-[#303846] pt-5">

      {/* ================================================
          SANDBOX MOCK VERIFICATION
      ================================================= */}

      {sandboxMock && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <FlaskConical
              size={18}
              className="text-orange-400"
            />

            <h4 className="font-semibold text-orange-400">
              Sandbox TEST verification
            </h4>
          </div>

          <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4">
            <p className="text-sm text-gray-300">
              This payment was simulated in the Daraja sandbox.
              It is not a real Safaricom transaction and no real
              customer money was received.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Test receipt number
                </p>

                <p className="text-sm text-orange-300 break-all">
                  {payment.sandboxMock?.receiptNumber ||
                    "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Simulation outcome
                </p>

                <p className="text-sm text-white capitalize">
                  {payment.sandboxMock?.outcome ||
                    "Unknown"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Simulation environment
                </p>

                <p className="text-sm text-white">
                  {payment.sandboxMock?.environment ||
                    "Unknown"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">
                  Payment amount
                </p>

                <p className="text-sm text-white">
                  KSh {Number(payment.amount || 0).toLocaleString("en-KE")}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs text-gray-400 mb-2">
              Administrator note
            </label>

            <textarea
              rows={2}
              value={note}
              onChange={(event) =>
                updateDraft(
                  payment.paymentId,
                  "note",
                  event.target.value
                )
              }
              disabled={busy}
              placeholder="Record why you are approving this sandbox test payment..."
              className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B] resize-y disabled:opacity-60"
            />
          </div>

          <div className="flex flex-wrap gap-3 mt-4">
            <button
              type="button"
              onClick={() => onApprove(payment)}
              disabled={busy || !canApproveMock}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-green-500 text-white font-bold disabled:opacity-50"
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CheckCircle size={16} />
              )}

              Approve TEST payment and issue ticket
            </button>
          </div>

          {!canApproveMock && (
            <p className="text-xs text-red-400 mt-4">
              This mock payment does not have valid successful
              sandbox evidence. Approval is disabled.
            </p>
          )}

          {canApproveMock && (
            <p className="text-xs text-orange-300 mt-4">
              Successful sandbox evidence is recorded. Administrator
              approval is still required before issuing a test ticket.
            </p>
          )}
        </div>
      )}

      {/* ================================================
          MANUAL SAFARICOM RECONCILIATION
      ================================================= */}

      {!sandboxMock && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck
              size={18}
              className="text-[#C6F36B]"
            />

            <h4 className="font-semibold text-white">
              Safaricom reconciliation
            </h4>
          </div>

          <p className="text-xs text-gray-400 mb-4">
            Compare the payment details with independent Safaricom
            transaction records before approving this payment.
            If the callback was not received, use the original
            Safaricom transaction records to verify the payment.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-2">
                Confirmed receipt number
              </label>

              <input
                type="text"
                value={draft?.receiptNumber || ""}
                onChange={(event) =>
                  updateDraft(
                    payment.paymentId,
                    "receiptNumber",
                    event.target.value
                  )
                }
                disabled={reconciled || busy}
                placeholder="M-Pesa receipt"
                className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B] disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-2">
                Confirmed amount (KES)
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={draft?.amount ?? ""}
                onChange={(event) =>
                  updateDraft(
                    payment.paymentId,
                    "amount",
                    event.target.value
                  )
                }
                disabled={reconciled || busy}
                placeholder="Enter confirmed amount"
                className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B] disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-2">
                Transaction date
              </label>

              <input
                type="datetime-local"
                value={draft?.transactionDate || ""}
                onChange={(event) =>
                  updateDraft(
                    payment.paymentId,
                    "transactionDate",
                    event.target.value
                  )
                }
                disabled={reconciled || busy}
                className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B] disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-2">
                Independent verification source
              </label>

              <select
                value={
                  draft?.verificationSource ||
                  "safaricom_statement"
                }
                onChange={(event) =>
                  updateDraft(
                    payment.paymentId,
                    "verificationSource",
                    event.target.value
                  )
                }
                disabled={reconciled || busy}
                className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B] disabled:opacity-60"
              >
                <option value="safaricom_statement">
                  Safaricom transaction statement
                </option>

                <option value="safaricom_portal">
                  Safaricom transaction portal
                </option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs text-gray-400 mb-2">
              Administrator note
            </label>

            <textarea
              rows={2}
              value={note}
              onChange={(event) =>
                updateDraft(
                  payment.paymentId,
                  "note",
                  event.target.value
                )
              }
              disabled={busy}
              placeholder="Record what you checked and any relevant details..."
              className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B] resize-y"
            />
          </div>

          <div className="flex flex-wrap gap-3 mt-4">
            {!reconciled ? (
              <button
                type="button"
                onClick={() => onReconcile(payment)}
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C6F36B] text-[#090B10] font-bold disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <ShieldCheck size={16} />
                )}

                Record Safaricom verification
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onApprove(payment)}
                disabled={busy || !canApproveManual}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-green-500 text-white font-bold disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CheckCircle size={16} />
                )}

                Approve payment and issue ticket
              </button>
            )}

            {canReject && (
              <button
                type="button"
                onClick={() => onReject(payment)}
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 font-semibold disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <XCircle size={16} />
                )}

                Reject payment
              </button>
            )}
          </div>

          {!reconciled && (
            <p className="text-xs text-yellow-400 mt-4">
              An STK acceptance response or customer-provided receipt
              is not independent proof of payment.
            </p>
          )}

          {reconciled && (
            <p className="text-xs text-green-400 mt-4">
              Manual Safaricom reconciliation has been recorded.
              The payment is ready for administrator approval.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
