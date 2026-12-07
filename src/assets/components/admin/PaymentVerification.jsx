
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  Loader2,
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

  return (
    <div className="mt-5 border-t border-[#303846] pt-5">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck size={18} className="text-[#C6F36B]" />

        <h4 className="font-semibold text-white">
          Safaricom reconciliation
        </h4>
      </div>

      <p className="text-xs text-gray-400 mb-4">
        Compare the callback receipt and amount with independent
        Safaricom transaction records before approving this payment.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-2">
            Confirmed receipt number
          </label>

          <input
            type="text"
            value={draft.receiptNumber}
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
            value={draft.amount}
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
      </div>

      <div className="mt-4">
        <label className="block text-xs text-gray-400 mb-2">
          Administrator note
        </label>

        <textarea
          rows={2}
          value={draft.note}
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
            disabled={busy}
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
      </div>

      {!reconciled && (
        <p className="text-xs text-yellow-400 mt-4">
          An STK acceptance response or customer-provided receipt
          is not independent proof of payment.
        </p>
      )}

      {reconciled && (
        <p className="text-xs text-green-400 mt-4">
          Safaricom reconciliation has been recorded. The payment
          is ready for administrator approval.
        </p>
      )}
    </div>
  );
}
