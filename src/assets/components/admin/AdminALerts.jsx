
import { AlertCircle, CheckCircle, XCircle } from "lucide-react";

export default function AdminAlerts({
  error,
  notice,
  onClearError,
  onClearNotice,
}) {
  return (
    <>
      {error && (
        <div className="mb-5 flex gap-3 items-start rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          <AlertCircle size={19} className="shrink-0 mt-0.5" />

          <p className="text-sm flex-1">{error}</p>

          <button
            type="button"
            onClick={onClearError}
            aria-label="Dismiss error"
            className="ml-auto hover:text-white"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}

      {notice && (
        <div className="mb-5 flex gap-3 items-start rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-green-300">
          <CheckCircle size={19} className="shrink-0 mt-0.5" />

          <p className="text-sm flex-1">{notice}</p>

          <button
            type="button"
            onClick={onClearNotice}
            aria-label="Dismiss notification"
            className="ml-auto hover:text-white"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}
    </>
  );
}
