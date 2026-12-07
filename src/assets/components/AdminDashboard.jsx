
import { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  User,
  Wallet,
  XCircle,
  Activity,
  CircleHelp,
} from "lucide-react";

import { auth } from "../firebase/firebase";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const money = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const dateText = (value) => {
  if (!value) return "Not available";

  let date;

  if (value?.toDate) {
    date = value.toDate();
  } else if (value?._seconds) {
    date = new Date(value._seconds * 1000);
  } else if (value?.seconds) {
    date = new Date(value.seconds * 1000);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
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
    return booking.seats
      .map((seat) => typeof seat === "string" ? seat : seat.seatId)
      .filter(Boolean)
      .join(", ") || "Not available";
  }

  return "Not available";
};

const statusDetails = {
  pending: {
    label: "Awaiting M-Pesa response",
    description: "STK request is pending or its result has not been received.",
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
    description: "The request outcome could not be confirmed. Investigate before retrying.",
    color: "text-orange-400",
    background: "bg-orange-500/10 border-orange-500/20",
  },
  awaiting_verification: {
    label: "Awaiting admin verification",
    description: "A successful callback was received. Independent reconciliation is required.",
    color: "text-green-400",
    background: "bg-green-500/10 border-green-500/20",
  },
};

export default function AdminDashboard() {
  const [admin, setAdmin] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyPayment, setBusyPayment] = useState(null);

  const [drafts, setDrafts] = useState({});
  const [queryResults, setQueryResults] = useState({});

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAdmin(user);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const apiRequest = useCallback(
    async (endpoint, options = {}) => {
      if (!admin) {
        throw new Error("Administrator sign-in is required.");
      }

      const token = await admin.getIdToken();

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || `Request failed (${response.status}).`
        );
      }

      return data;
    },
    [admin]
  );

  const loadPayments = useCallback(
    async (isRefresh = false) => {
      if (!admin) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const data = await apiRequest("/api/admin/payments/pending");

        setPayments(Array.isArray(data.payments) ? data.payments : []);
      } catch (err) {
        setError(err.message || "Unable to load payments.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [admin, apiRequest]
  );

  useEffect(() => {
    if (authReady && admin) {
      loadPayments();
    } else if (authReady && !admin) {
      setLoading(false);
    }
  }, [authReady, admin, loadPayments]);

  const updateDraft = (paymentId, field, value) => {
    setDrafts((previous) => ({
      ...previous,
      [paymentId]: {
        ...previous[paymentId],
        [field]: value,
      },
    }));
  };

  const getDraft = (payment) => {
    const draft = drafts[payment.paymentId] || {};

    return {
      receiptNumber:
        draft.receiptNumber ?? payment.mpesaReceiptNumber ?? "",
      amount:
        draft.amount ??
        payment.transactionAmount ??
        payment.amount ??
        "",
      note: draft.note ?? "",
    };
  };

  const queryStk = async (payment) => {
    if (!payment.checkoutRequestId) {
      setError("This payment has no Checkout Request ID and cannot be queried.");
      return;
    }

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest(
        `/api/admin/payments/${encodeURIComponent(payment.paymentId)}/query`,
        { method: "POST" }
      );

      setQueryResults((previous) => ({
        ...previous,
        [payment.paymentId]: data.queryResult || {},
      }));

      setNotice(
        "STK Query completed. Review the result below. This does not automatically verify or approve the payment."
      );
    } catch (err) {
      setError(err.message || "Unable to query this STK request.");
    } finally {
      setBusyPayment(null);
    }
  };

  const reconcilePayment = async (payment) => {
    const draft = getDraft(payment);
    const amount = Number(draft.amount);

    if (!draft.receiptNumber.trim()) {
      setError("Enter the M-Pesa receipt confirmed in Safaricom records.");
      return;
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Enter a valid confirmed payment amount.");
      return;
    }

    if (draft.note.trim().length < 5) {
      setError("Enter a verification note of at least 5 characters.");
      return;
    }

    const confirmed = window.confirm(
      "Have you independently checked the receipt and amount in Safaricom records?"
    );

    if (!confirmed) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${encodeURIComponent(payment.paymentId)}/reconcile`,
        {
          method: "POST",
          body: JSON.stringify({
            confirmedInSafaricom: true,
            receiptNumber: draft.receiptNumber.trim(),
            amount,
            verificationNote: draft.note.trim(),
          }),
        }
      );

      setPayments((previous) =>
        previous.map((item) =>
          item.paymentId === payment.paymentId
            ? {
                ...item,
                safaricomVerification: {
                  confirmed: true,
                  receiptNumber: draft.receiptNumber.trim(),
                  amount,
                },
              }
            : item
        )
      );

      setNotice("Safaricom reconciliation recorded. You can now review the approval action.");
    } catch (err) {
      setError(err.message || "Reconciliation failed.");
    } finally {
      setBusyPayment(null);
    }
  };

  const approvePayment = async (payment) => {
    if (payment.status !== "awaiting_verification") {
      setError("Only payments awaiting verification can be approved.");
      return;
    }

    if (payment.safaricomVerification?.confirmed !== true) {
      setError("Reconcile this payment before approving it.");
      return;
    }

    const note = getDraft(payment).note.trim();

    if (note.length < 5) {
      setError("Enter an administrator verification note.");
      return;
    }

    const confirmed = window.confirm(
      "Approve this payment? The backend will confirm the booking, mark seats sold and issue the ticket."
    );

    if (!confirmed) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${encodeURIComponent(payment.paymentId)}/verify`,
        {
          method: "POST",
          body: JSON.stringify({
            decision: "approve",
            verificationNote: note,
          }),
        }
      );

      setNotice("Payment approved and ticket issued successfully.");
      await loadPayments(true);
    } catch (err) {
      setError(err.message || "Payment approval failed.");
    } finally {
      setBusyPayment(null);
    }
  };

  const rejectPayment = async (payment) => {
    if (payment.status !== "awaiting_verification") {
      setError("Only payments awaiting verification can be rejected here.");
      return;
    }

    const note = getDraft(payment).note.trim();

    if (note.length < 5) {
      setError("Enter a rejection reason of at least 5 characters.");
      return;
    }

    if (!window.confirm("Reject this payment? This action cannot be undone.")) {
      return;
    }

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${encodeURIComponent(payment.paymentId)}/verify`,
        {
          method: "POST",
          body: JSON.stringify({
            decision: "reject",
            verificationNote: note,
          }),
        }
      );

      setNotice("Payment rejected.");
      await loadPayments(true);
    } catch (err) {
      setError(err.message || "Payment rejection failed.");
    } finally {
      setBusyPayment(null);
    }
  };

  const counts = useMemo(() => {
    return {
      total: payments.length,
      pending: payments.filter((p) => p.status === "pending").length,
      initiating: payments.filter((p) => p.status === "initiating").length,
      unknown: payments.filter((p) => p.status === "initiation_unknown").length,
      verification: payments.filter(
        (p) => p.status === "awaiting_verification"
      ).length,
      amount: payments.reduce(
        (total, p) => total + Number(p.amount || 0),
        0
      ),
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesStatus =
        statusFilter === "all" || payment.status === statusFilter;

      const searchable = [
        payment.paymentId,
        payment.bookingId,
        payment.customerId,
        payment.phoneNumber,
        payment.mpesaReceiptNumber,
        customerName(payment),
        matchName(payment),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [payments, search, statusFilter]);

  if (!authReady || loading) {
    return (
      <div className="min-h-screen bg-[#090B10] flex items-center justify-center text-white">
        <div className="text-center">
          <Loader2 className="w-9 h-9 animate-spin text-[#C6F36B] mx-auto mb-4" />
          <p className="text-gray-400">Loading MATCHDAY payments...</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-[#090B10] flex items-center justify-center px-5">
        <div className="max-w-md w-full bg-[#11151D] border border-[#262E3D] rounded-2xl p-8 text-center">
          <ShieldCheck className="w-12 h-12 text-[#C6F36B] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">
            Administrator sign-in required
          </h1>
          <p className="text-gray-400">
            Sign in to your MATCHDAY administrator account to manage payments.
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#090B10] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">

        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-9">
          <div>
            <div className="flex items-center gap-2 text-[#C6F36B] mb-3">
              <ShieldCheck size={19} />
              <span className="text-xs font-bold uppercase tracking-[0.2em]">
                MATCHDAY Administration
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">
              Payment Management
            </h1>
            <p className="text-gray-400 mt-2">
              Monitor payment requests and verify successful transactions.
            </p>
          </div>

          <button
            onClick={() => loadPayments(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#181E29] border border-[#303846] hover:border-[#C6F36B] transition disabled:opacity-50"
          >
            <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
            Refresh payments
          </button>
        </header>

        {error && (
          <div className="mb-5 flex gap-3 items-start rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <AlertCircle size={19} className="shrink-0 mt-0.5" />
            <p className="text-sm">{error}</p>
            <button onClick={() => setError("")} className="ml-auto">
              <XCircle size={18} />
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-5 flex gap-3 items-start rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-green-300">
            <CheckCircle size={19} className="shrink-0 mt-0.5" />
            <p className="text-sm">{notice}</p>
            <button onClick={() => setNotice("")} className="ml-auto">
              <XCircle size={18} />
            </button>
          </div>
        )}

        {/* Summary */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-9">
          {[
            { label: "Unresolved payments", value: counts.total, icon: Wallet },
            { label: "Awaiting M-Pesa", value: counts.pending, icon: Clock },
            { label: "Initiating", value: counts.initiating, icon: Activity },
            { label: "Unknown outcome", value: counts.unknown, icon: CircleHelp },
            { label: "Awaiting verification", value: counts.verification, icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-5"
              >
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm text-gray-400">{item.label}</span>
                  <Icon size={19} className="text-[#C6F36B]" />
                </div>
                <p className="text-3xl font-bold">{item.value}</p>
              </div>
            );
          })}
        </section>

        <div className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-5 mb-8 flex flex-col sm:flex-row sm:justify-between gap-3">
          <div>
            <p className="text-sm text-gray-400">Total unresolved payment value</p>
            <p className="text-2xl font-bold text-[#C6F36B] mt-1">
              {money(counts.amount)}
            </p>
          </div>
          <p className="text-xs text-gray-500 max-w-md self-end">
            This total includes unresolved payment records. It is not confirmed
            revenue and must not be treated as money received.
          </p>
        </div>

        {/* Search and filters */}
        <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold">Payment queue</h2>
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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search payments..."
                className="w-full sm:w-64 bg-[#11151D] border border-[#303846] rounded-xl py-3 pl-10 pr-3 text-sm outline-none focus:border-[#C6F36B]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#11151D] border border-[#303846] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#C6F36B]"
            >
              <option value="all">All unresolved</option>
              <option value="pending">Awaiting M-Pesa</option>
              <option value="initiating">Initiating</option>
              <option value="initiation_unknown">Unknown outcome</option>
              <option value="awaiting_verification">Awaiting verification</option>
            </select>
          </div>
        </section>

        {/* Payment cards */}
        {filteredPayments.length === 0 ? (
          <div className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-12 text-center">
            <Receipt size={40} className="text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold">No matching payments</h3>
            <p className="text-sm text-gray-500 mt-2">
              Try another search or status filter.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredPayments.map((payment) => {
              const details = statusDetails[payment.status];
              const draft = getDraft(payment);
              const busy = busyPayment === payment.paymentId;
              const reconciled =
                payment.safaricomVerification?.confirmed === true;
              const queryResult = queryResults[payment.paymentId];

              return (
                <article
                  key={payment.paymentId}
                  className="bg-[#11151D] border border-[#262E3D] rounded-2xl overflow-hidden"
                >
                  <div className="p-5 md:p-6 border-b border-[#262E3D] flex flex-col md:flex-row md:justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="font-semibold">
                          Booking {payment.bookingId || "Unavailable"}
                        </span>
                        <span className={`text-xs rounded-full px-3 py-1 border ${details?.background || "bg-gray-500/10 border-gray-500/20"} ${details?.color || "text-gray-400"}`}>
                          {details?.label || payment.status}
                        </span>
                        {reconciled && (
                          <span className="text-xs rounded-full px-3 py-1 border border-green-500/20 bg-green-500/10 text-green-400">
                            Reconciled
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 break-all">
                        Payment ID: {payment.paymentId}
                      </p>
                    </div>

                    <div className="md:text-right">
                      <p className="text-xs text-gray-500">Payment amount</p>
                      <p className="text-2xl font-bold text-[#C6F36B] mt-1">
                        {money(payment.amount)}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 md:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
                      <div>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
                          <User size={14} /> Customer
                        </p>
                        <p className="text-sm">{customerName(payment)}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
                          <Phone size={14} /> M-Pesa phone
                        </p>
                        <p className="text-sm">
                          {payment.transactionPhone ||
                            payment.phoneNumber ||
                            "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
                          <Ticket size={14} /> Match
                        </p>
                        <p className="text-sm">{matchName(payment)}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
                          <MapPin size={14} /> Seats
                        </p>
                        <p className="text-sm">{seatNames(payment)}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
                          <Receipt size={14} /> M-Pesa receipt
                        </p>
                        <p className="text-sm break-all">
                          {payment.mpesaReceiptNumber || "Not received"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mb-2">
                          <Clock size={14} /> STK request date
                        </p>
                        <p className="text-sm">
                          {dateText(payment.stkRequestedAt || payment.initiationStartedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#303846] bg-[#090B10] p-4">
                      <h3 className="font-semibold mb-1">Payment status details</h3>
                      <p className="text-sm text-gray-400">
                        {details?.description}
                      </p>

                      {payment.status === "pending" && (
                        <div className="mt-4">
                          {payment.checkoutRequestId ? (
                            <>
                              <p className="text-xs text-gray-500 break-all mb-3">
                                Checkout Request ID: {payment.checkoutRequestId}
                              </p>
                              <button
                                onClick={() => queryStk(payment)}
                                disabled={busy}
                                className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-[#202736] border border-[#3B4658] hover:border-[#C6F36B] text-sm font-semibold disabled:opacity-50"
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
                              No Checkout Request ID is saved. This payment
                              cannot be queried through STK Query. Investigate
                              the initiation history before attempting anything
                              again.
                            </div>
                          )}
                        </div>
                      )}

                      {payment.status === "initiation_unknown" && (
                        <div className="mt-4">
                          {payment.checkoutRequestId ? (
                            <button
                              onClick={() => queryStk(payment)}
                              disabled={busy}
                              className="inline-flex items-center gap-2 rounded-xl px-4 py-3 bg-[#202736] border border-[#3B4658] hover:border-[#C6F36B] text-sm font-semibold disabled:opacity-50"
                            >
                              {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                              Query M-Pesa status
                            </button>
                          ) : (
                            <p className="text-sm text-orange-300">
                              No Checkout Request ID is available. Investigate
                              before retrying; the original request may have
                              reached Safaricom.
                            </p>
                          )}
                        </div>
                      )}

                      {payment.status === "initiating" && (
                        <p className="text-sm text-blue-300 mt-4">
                          The initiation process has not yet reached a
                          confirmed outcome. Refresh to check its status.
                        </p>
                      )}

                      {queryResult && (
                        <div className="mt-4 rounded-lg border border-[#303846] p-3">
                          <p className="text-xs text-gray-400 mb-2">
                            Latest STK Query response
                          </p>
                          <p className="text-sm">
                            Result code: {String(queryResult.ResultCode ?? "Not returned")}
                          </p>
                          <p className="text-sm text-gray-400 mt-1">
                            {queryResult.ResultDesc ||
                              queryResult.ResponseDescription ||
                              "No result description returned."}
                          </p>
                          <p className="text-xs text-yellow-400 mt-3">
                            This response is diagnostic only. It does not
                            automatically update payment status or issue a ticket.
                          </p>
                        </div>
                      )}

                      {payment.status === "awaiting_verification" && (
                        <div className="mt-5 border-t border-[#303846] pt-5">
                          <div className="flex items-center gap-2 mb-4">
                            <ShieldCheck size={18} className="text-[#C6F36B]" />
                            <h4 className="font-semibold">
                              Safaricom reconciliation
                            </h4>
                          </div>

                          <p className="text-xs text-gray-400 mb-4">
                            Compare the callback receipt and amount with
                            independent Safaricom transaction records.
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs text-gray-400 mb-2">
                                Confirmed receipt number
                              </label>
                              <input
                                value={draft.receiptNumber}
                                onChange={(e) =>
                                  updateDraft(payment.paymentId, "receiptNumber", e.target.value)
                                }
                                disabled={reconciled || busy}
                                className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#C6F36B] disabled:opacity-60"
                                placeholder="M-Pesa receipt"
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
                                onChange={(e) =>
                                  updateDraft(payment.paymentId, "amount", e.target.value)
                                }
                                disabled={reconciled || busy}
                                className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#C6F36B] disabled:opacity-60"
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
                              onChange={(e) =>
                                updateDraft(payment.paymentId, "note", e.target.value)
                              }
                              disabled={busy}
                              placeholder="Record what you checked and any relevant details..."
                              className="w-full bg-[#181E29] border border-[#303846] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#C6F36B] resize-y"
                            />
                          </div>

                          <div className="flex flex-wrap gap-3 mt-4">
                            {!reconciled ? (
                              <button
                                onClick={() => reconcilePayment(payment)}
                                disabled={busy}
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C6F36B] text-[#090B10] font-bold disabled:opacity-50"
                              >
                                {busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                                Record Safaricom verification
                              </button>
                            ) : (
                              <button
                                onClick={() => approvePayment(payment)}
                                disabled={busy}
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-green-500 text-white font-bold disabled:opacity-50"
                              >
                                {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                                Approve payment and issue ticket
                              </button>
                            )}

                            <button
                              onClick={() => rejectPayment(payment)}
                              disabled={busy}
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 font-semibold disabled:opacity-50"
                            >
                              <XCircle size={16} />
                              Reject payment
                            </button>
                          </div>

                          {!reconciled && (
                            <p className="text-xs text-yellow-400 mt-4">
                              An STK acceptance response or customer-provided
                              receipt is not independent proof of payment.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <footer className="mt-10 border-t border-[#262E3D] pt-5 text-xs text-gray-500 flex flex-col sm:flex-row sm:justify-between gap-2">
          <span>MATCHDAY Admin Payment Management</span>
          <span>
            Unresolved value is not confirmed revenue. Verify payments before
            issuing tickets.
          </span>
        </footer>
      </div>
    </main>
  );
}
