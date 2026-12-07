import { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Loader2, ShieldCheck } from "lucide-react";

import { auth } from "../firebase/firebase";

import AdminHeader from "./admin/AdminHeader";
import AdminAlerts from "./admin/AdminALerts";;
import AdminStats from "./admin/AdminStats";
import PaymentFilters from "./admin/PaymentFilters";
import PaymentQueue from "./admin/PaymentQueue";

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// --------------------------------------------------
// MAIN ADMIN DASHBOARD
// --------------------------------------------------

export default function AdminDashboard() {
  // Authentication
  const [admin, setAdmin] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Payment data
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Notifications
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Payment actions
  const [busyPayment, setBusyPayment] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [queryResults, setQueryResults] = useState({});

  // --------------------------------------------------
  // FIREBASE AUTHENTICATION
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAdmin(user || null);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // --------------------------------------------------
  // API REQUEST HELPER
  // --------------------------------------------------

  const apiRequest = useCallback(
    async (endpoint, options = {}) => {
      if (!admin) {
        throw new Error("You must be signed in to perform this action.");
      }

      const token = await admin.getIdToken();

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      const responseText = await response.text();

      let data = {};

      if (responseText) {
        try {
          data = JSON.parse(responseText);
        } catch {
          throw new Error("The server returned an invalid response.");
        }
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            `Request failed with status ${response.status}.`
        );
      }

      return data;
    },
    [admin]
  );

  // --------------------------------------------------
  // LOAD UNRESOLVED PAYMENTS
  // --------------------------------------------------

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

        const paymentList = Array.isArray(data)
          ? data
          : data.payments || [];

        setPayments(paymentList);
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
    if (admin) {
      loadPayments();
    }
  }, [admin, loadPayments]);

  // --------------------------------------------------
  // PAYMENT DRAFTS
  // --------------------------------------------------

  const getDraft = useCallback(
    (payment) => {
      const existingDraft = drafts[payment.paymentId];

      if (existingDraft) {
        return existingDraft;
      }

      return {
        receiptNumber: payment.mpesaReceiptNumber || "",
        amount:
          payment.transactionAmount ??
          payment.amount ??
          "",
        note: "",
      };
    },
    [drafts]
  );

  const updateDraft = useCallback(
    (paymentId, field, value) => {
      setDrafts((previous) => {
        const payment = payments.find(
          (item) => item.paymentId === paymentId
        );

        const currentDraft = previous[paymentId] || {
          receiptNumber: payment?.mpesaReceiptNumber || "",
          amount:
            payment?.transactionAmount ??
            payment?.amount ??
            "",
          note: "",
        };

        return {
          ...previous,
          [paymentId]: {
            ...currentDraft,
            [field]: value,
          },
        };
      });
    },
    [payments]
  );

  // --------------------------------------------------
  // QUERY STK STATUS
  // --------------------------------------------------

  const queryStk = async (payment) => {
    if (!payment?.paymentId) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest(
        `/api/admin/payments/${payment.paymentId}/query`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      setQueryResults((previous) => ({
        ...previous,
        [payment.paymentId]: data,
      }));

      setNotice(
        "STK query completed. This result is diagnostic information, not proof of payment."
      );
    } catch (err) {
      setError(err.message || "Unable to query the STK transaction.");
    } finally {
      setBusyPayment(null);
    }
  };

  // --------------------------------------------------
  // RECORD SAFARICOM RECONCILIATION
  // --------------------------------------------------

  const reconcilePayment = async (payment) => {
    if (!payment?.paymentId) return;

    const draft = getDraft(payment);

    const receiptNumber = String(draft.receiptNumber || "").trim();
    const amount = Number(draft.amount);
    const verificationNote = String(draft.note || "").trim();

    if (!receiptNumber) {
      setError("Enter the receipt number confirmed in Safaricom records.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid confirmed payment amount.");
      return;
    }

    if (!verificationNote) {
      setError("Add a note describing the Safaricom verification you performed.");
      return;
    }

    const confirmed = window.confirm(
      "Have you independently checked this receipt and amount against Safaricom transaction records?"
    );

    if (!confirmed) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${payment.paymentId}/reconcile`,
        {
          method: "POST",
          body: JSON.stringify({
            confirmedInSafaricom: true,
            receiptNumber,
            amount,
            verificationNote,
          }),
        }
      );

      // Update the local display only after the backend confirms success.
      setPayments((previous) =>
        previous.map((item) =>
          item.paymentId === payment.paymentId
            ? {
                ...item,
                safaricomVerification: {
                  ...item.safaricomVerification,
                  confirmed: true,
                  receiptNumber,
                  amount,
                  verificationNote,
                },
              }
            : item
        )
      );

      setNotice(
        "Safaricom verification recorded. Review the payment before approving it."
      );
    } catch (err) {
      setError(err.message || "Unable to record Safaricom verification.");
    } finally {
      setBusyPayment(null);
    }
  };

  // --------------------------------------------------
  // APPROVE PAYMENT
  // --------------------------------------------------

  const approvePayment = async (payment) => {
    if (!payment?.paymentId) return;

    if (payment.status !== "awaiting_verification") {
      setError("Only payments awaiting verification can be approved.");
      return;
    }

    if (!payment.safaricomVerification?.confirmed) {
      setError(
        "Record independent Safaricom verification before approving this payment."
      );
      return;
    }

    const draft = getDraft(payment);
    const verificationNote = String(draft.note || "").trim();

    const confirmed = window.confirm(
      "Approve this verified payment and allow the backend to issue the ticket?"
    );

    if (!confirmed) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${payment.paymentId}/verify`,
        {
          method: "POST",
          body: JSON.stringify({
            decision: "approve",
            verificationNote,
          }),
        }
      );

      setNotice(
        "Payment approved successfully. The backend has processed the approval."
      );

      await loadPayments();
    } catch (err) {
      setError(err.message || "Unable to approve this payment.");
    } finally {
      setBusyPayment(null);
    }
  };

  // --------------------------------------------------
  // REJECT PAYMENT
  // --------------------------------------------------

  const rejectPayment = async (payment) => {
    if (!payment?.paymentId) return;

    if (payment.status !== "awaiting_verification") {
      setError("Only payments awaiting verification can be rejected.");
      return;
    }

    const draft = getDraft(payment);
    const verificationNote = String(draft.note || "").trim();

    if (!verificationNote) {
      setError("Enter an administrator note explaining the rejection.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to reject this payment?"
    );

    if (!confirmed) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${payment.paymentId}/verify`,
        {
          method: "POST",
          body: JSON.stringify({
            decision: "reject",
            verificationNote,
          }),
        }
      );

      setNotice("Payment rejected successfully.");

      await loadPayments();
    } catch (err) {
      setError(err.message || "Unable to reject this payment.");
    } finally {
      setBusyPayment(null);
    }
  };

  // --------------------------------------------------
  // DASHBOARD STATISTICS
  // --------------------------------------------------

  const counts = useMemo(() => {
    const totalAmount = payments.reduce((total, payment) => {
      const amount = Number(
        payment.transactionAmount ?? payment.amount ?? 0
      );

      return total + (Number.isFinite(amount) ? amount : 0);
    }, 0);

    return {
      total: payments.length,

      pending: payments.filter(
        (payment) => payment.status === "pending"
      ).length,

      initiating: payments.filter(
        (payment) => payment.status === "initiating"
      ).length,

      unknown: payments.filter(
        (payment) => payment.status === "initiation_unknown"
      ).length,

      verification: payments.filter(
        (payment) => payment.status === "awaiting_verification"
      ).length,

      amount: totalAmount,
    };
  }, [payments]);

  // --------------------------------------------------
  // SEARCH AND STATUS FILTERING
  // --------------------------------------------------

  const filteredPayments = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesStatus =
        statusFilter === "all" ||
        payment.status === statusFilter;

      const searchableText = [
        payment.paymentId,
        payment.bookingId,
        payment.customerId,
        payment.phoneNumber,
        payment.phone,
        payment.mpesaReceiptNumber,
        payment.customerName,
        payment.matchName,
        payment.status,
        JSON.stringify(payment),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchTerm || searchableText.includes(searchTerm);

      return matchesStatus && matchesSearch;
    });
  }, [payments, search, statusFilter]);

  // --------------------------------------------------
  // AUTHENTICATION LOADING SCREEN
  // --------------------------------------------------

  if (!authReady || loading) {
    return (
      <div className="min-h-screen bg-[#090B10] flex flex-col items-center justify-center text-white">
        <Loader2
          size={38}
          className="animate-spin text-[#C6F36B] mb-4"
        />

        <p className="text-gray-400 text-sm">
          Loading MATCHDAY administration...
        </p>
      </div>
    );
  }

  // --------------------------------------------------
  // SIGN-IN REQUIRED
  // --------------------------------------------------

  if (!admin) {
    return (
      <div className="min-h-screen bg-[#090B10] flex items-center justify-center px-5">
        <div className="max-w-md w-full text-center bg-[#11151D] border border-[#262E3D] rounded-2xl p-8">
          <ShieldCheck
            size={42}
            className="text-[#C6F36B] mx-auto mb-5"
          />

          <h1 className="text-2xl font-bold text-white">
            Administrator sign-in required
          </h1>

          <p className="text-gray-400 text-sm mt-3">
            Sign in with your administrator account to access payment
            management.
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // ADMIN DASHBOARD INTERFACE
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-[#090B10] px-4 py-8 md:px-8">
      <div className="max-w-7xl mx-auto">
        <AdminHeader
          refreshing={refreshing}
          onRefresh={() => loadPayments(true)}
        />

        <AdminAlerts
          error={error}
          notice={notice}
          onClearError={() => setError("")}
          onClearNotice={() => setNotice("")}
        />

        <AdminStats counts={counts} />

        <PaymentFilters
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
        />

        <PaymentQueue
          payments={filteredPayments}
          drafts={drafts}
          busyPayment={busyPayment}
          queryResults={queryResults}
          updateDraft={updateDraft}
          getDraft={getDraft}
          onQueryStk={queryStk}
          onReconcile={reconcilePayment}
          onApprove={approvePayment}
          onReject={rejectPayment}
        />

        <footer className="border-t border-[#262E3D] mt-10 pt-6 pb-4">
          <p className="text-xs text-gray-500 text-center">
            MATCHDAY Payment Administration · Unresolved payment value is
            not confirmed revenue.
          </p>
        </footer>
      </div>
    </main>
  );
}