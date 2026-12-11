
import { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Loader2, ShieldCheck } from "lucide-react";

import { auth } from "../firebase/firebase";
import API_BASE_URL from "../../config/api";

import AdminSidebar from "./admin/AdminSidebar";
import AdminHeader from "./admin/AdminHeader";
import AdminAlerts from "./admin/AdminALerts";
import AdminStats from "./admin/AdminStats";
import PaymentFilters from "./admin/PaymentFilters";
import PaymentQueue from "./admin/PaymentQueue";
import MatchManagement from "./admin/MatchManagement";
import AIChatAssistant from "./admin/AIChatAssistant";
import CustomerIssues from "./admin/CustomerIssues";
import IssueAnalytics from "./admin/IssueAnalytics";

// --------------------------------------------------
// PAYMENT EVIDENCE HELPERS
// --------------------------------------------------

function isSandboxMock(payment) {
  return (
    payment?.sandboxMock?.enabled === true ||
    payment?.verificationMethod === "sandbox_mock" ||
    payment?.safaricomVerification?.method === "sandbox_mock"
  );
}

function isManualSafaricomVerification(payment) {
  return (
    payment?.safaricomVerification?.confirmed === true &&
    (payment?.safaricomVerification?.method ===
      "manual_safaricom_record_check" ||
      payment?.verificationMethod === "manual_safaricom_record_check")
  );
}

// --------------------------------------------------
// MAIN ADMIN DASHBOARD
// --------------------------------------------------

export default function AdminDashboard() {
  // Authentication
  const [admin, setAdmin] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  // Unresolved payment data
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Verified revenue data
  const [revenueSummary, setRevenueSummary] = useState({
    revenueKES: 0,
    verifiedPaymentCount: 0,
    sandboxPaymentCount: 0,
    currency: "KES",
  });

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

      if (!user) {
        setPayments([]);
        setRevenueSummary({
          revenueKES: 0,
          verifiedPaymentCount: 0,
          sandboxPaymentCount: 0,
          currency: "KES",
        });
        setDrafts({});
        setQueryResults({});
        setLoading(false);
        setRefreshing(false);
      } else {
        setLoading(true);
      }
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
            `Request failed with status ${response.status}.`,
        );
      }

      return data;
    },
    [admin],
  );

  // --------------------------------------------------
  // LOAD PAYMENT QUEUE AND VERIFIED REVENUE
  // --------------------------------------------------

  const fetchPayments = useCallback(async () => {
    if (!admin) return;

    const errors = [];

    try {
      const [paymentsResult, revenueResult] = await Promise.allSettled([
        apiRequest("/api/admin/payments/pending"),
        apiRequest("/api/admin/payments/revenue"),
      ]);

      // Unresolved payment queue
      if (paymentsResult.status === "fulfilled") {
        const data = paymentsResult.value;

        const paymentList = Array.isArray(data)
          ? data
          : Array.isArray(data.payments)
            ? data.payments
            : [];

        setPayments(paymentList);
      } else {
        errors.push(
          `Payment queue: ${
            paymentsResult.reason?.message || "Unable to load payments."
          }`,
        );
      }

      // Independently verified revenue
      if (revenueResult.status === "fulfilled") {
        const data = revenueResult.value;

        setRevenueSummary({
          revenueKES: Number.isFinite(Number(data.revenueKES))
            ? Number(data.revenueKES)
            : 0,

          verifiedPaymentCount: Number.isFinite(
            Number(data.verifiedPaymentCount),
          )
            ? Number(data.verifiedPaymentCount)
            : 0,

          sandboxPaymentCount: Number.isFinite(
            Number(data.sandboxPaymentCount),
          )
            ? Number(data.sandboxPaymentCount)
            : 0,

          currency: data.currency || "KES",
        });
      } else {
        errors.push(
          `Verified revenue: ${
            revenueResult.reason?.message ||
            "Unable to load verified revenue."
          }`,
        );
      }
    } catch (err) {
      errors.push(err.message || "Unable to load dashboard data.");
    } finally {
      setError(errors.join(" "));
      setLoading(false);
      setRefreshing(false);
    }
  }, [admin, apiRequest]);

  const loadPayments = useCallback(
    async (isRefresh = false) => {
      if (!admin) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      await fetchPayments();
    },
    [admin, fetchPayments],
  );

  useEffect(() => {
    if (admin) {
      fetchPayments();
    } else if (authReady) {
      setLoading(false);
    }
  }, [admin, authReady, fetchPayments]);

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
        amount: payment.transactionAmount ?? payment.amount ?? "",
        transactionDate: payment.transactionDate || "",
        verificationSource: "safaricom_statement",
        note: "",
      };
    },
    [drafts],
  );

  const updateDraft = useCallback(
    (paymentId, field, value) => {
      setDrafts((previous) => {
        const payment = payments.find(
          (item) => item.paymentId === paymentId,
        );

        const currentDraft = previous[paymentId] || {
          receiptNumber: payment?.mpesaReceiptNumber || "",
          amount: payment?.transactionAmount ?? payment?.amount ?? "",
          transactionDate: payment?.transactionDate || "",
          verificationSource: "safaricom_statement",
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
    [payments],
  );

  // --------------------------------------------------
  // QUERY STK STATUS
  // --------------------------------------------------

  const queryStk = async (payment) => {
    if (!payment?.paymentId) return;

    if (!payment.checkoutRequestId) {
      setError(
        "This payment has no saved Checkout Request ID. STK Query cannot be performed.",
      );
      return;
    }

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest(
        `/api/admin/payments/${encodeURIComponent(payment.paymentId)}/query`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );

      setQueryResults((previous) => ({
        ...previous,
        [payment.paymentId]: data,
      }));

      setNotice(
        "STK query completed. Its response is diagnostic information, not independent proof of payment.",
      );
    } catch (err) {
      setError(err.message || "Unable to query the STK transaction.");
    } finally {
      setBusyPayment(null);
    }
  };

  // --------------------------------------------------
  // SANDBOX MOCK PAYMENT
  // --------------------------------------------------

  const mockPayment = async (payment, outcome = "success") => {
    if (!payment?.paymentId) return;

    if (!["pending", "initiation_unknown"].includes(payment.status)) {
      setError(
        "Only pending or uncertain payment attempts can be simulated.",
      );
      return;
    }

    if (
      payment.mpesaReceiptNumber ||
      payment.processedCallbackId ||
      (payment.callbackResultCode !== undefined &&
        payment.callbackResultCode !== null) ||
      payment.sandboxMock?.enabled === true ||
      payment.safaricomVerification?.confirmed === true
    ) {
      setError(
        "This payment already has payment evidence. Do not create another mock transaction.",
      );
      return;
    }

    if (!["success", "failed", "cancelled"].includes(outcome)) {
      setError("Invalid sandbox simulation outcome.");
      return;
    }

    const confirmed = window.confirm(
      outcome === "success"
        ? "Simulate a SUCCESSFUL sandbox payment? This does not charge the customer or prove that real money was received. The payment will still require administrator approval before a ticket is issued."
        : `Simulate a ${outcome.toUpperCase()} sandbox payment? A failed or cancelled simulation may release the reserved seats.`,
    );

    if (!confirmed) return;

    setBusyPayment(payment.paymentId);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/payments/${encodeURIComponent(payment.paymentId)}/mock`,
        {
          method: "POST",
          body: JSON.stringify({ outcome }),
        },
      );

      await loadPayments(true);

      setNotice(
        outcome === "success"
          ? "Sandbox payment simulation completed. TEST evidence has been recorded. The payment still requires administrator approval before ticket issuance."
          : `Sandbox ${outcome} simulation completed. The payment record has been updated.`,
      );
    } catch (err) {
      setError(err.message || "Unable to simulate the sandbox payment.");
    } finally {
      setBusyPayment(null);
    }
  };

  // --------------------------------------------------
  // RECORD MANUAL SAFARICOM RECONCILIATION
  // --------------------------------------------------

  const reconcilePayment = async (payment) => {
    if (!payment?.paymentId) return;

    if (isSandboxMock(payment)) {
      setError(
        "Sandbox mock evidence cannot be reconciled against Safaricom records.",
      );
      return;
    }

    const draft = getDraft(payment);

    const receiptNumber = String(draft.receiptNumber || "").trim();
    const amount = Number(draft.amount);
    const transactionDate = String(draft.transactionDate || "").trim();
    const verificationSource = String(
      draft.verificationSource || "",
    ).trim();
    const verificationNote = String(draft.note || "").trim();

    if (!receiptNumber) {
      setError("Enter the receipt number confirmed in Safaricom records.");
      return;
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Enter a valid whole-number payment amount in KES.");
      return;
    }

    if (!transactionDate || Number.isNaN(Date.parse(transactionDate))) {
      setError("Enter the transaction date shown in Safaricom records.");
      return;
    }

    if (
      !["safaricom_statement", "safaricom_portal"].includes(
        verificationSource,
      )
    ) {
      setError("Select a valid independent Safaricom verification source.");
      return;
    }

    if (verificationNote.length < 5) {
      setError(
        "Add a meaningful note describing the Safaricom verification you performed.",
      );
      return;
    }

    const confirmed = window.confirm(
      "Have you independently checked the receipt, amount, phone number and transaction date against actual Safaricom records?",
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
            receiptNumber,
            amount,
            transactionDate,
            verificationSource,
            verificationNote,
          }),
        },
      );

      await loadPayments(true);

      setNotice(
        "Manual Safaricom verification recorded. Review the updated payment record before approving it.",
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

    const sandboxMock = isSandboxMock(payment);
    const manualSafaricom = isManualSafaricomVerification(payment);

    if (sandboxMock) {
      if (
        payment.sandboxMock?.enabled !== true ||
        payment.sandboxMock?.environment !== "sandbox" ||
        payment.sandboxMock?.outcome !== "success" ||
        !payment.sandboxMock?.receiptNumber
      ) {
        setError(
          "This sandbox mock payment does not contain valid successful test evidence.",
        );
        return;
      }
    } else if (!manualSafaricom) {
      setError(
        "This payment has no recognized verification method. Record manual Safaricom verification or create a permitted sandbox simulation first.",
      );
      return;
    }

    const draft = getDraft(payment);
    const verificationNote = String(draft.note || "").trim();

    if (verificationNote.length < 5) {
      setError(
        "Enter a meaningful administrator note before approving this payment.",
      );
      return;
    }

    const confirmed = window.confirm(
      sandboxMock
        ? "Approve this SANDBOX TEST payment? No real money was received. The backend will issue a test ticket if all checks pass."
        : "Approve this independently verified Safaricom payment and allow the backend to issue the ticket?",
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
            verificationNote,
          }),
        },
      );

      await loadPayments(true);

      setNotice(
        sandboxMock
          ? "Sandbox test payment approved. Check the booking and ticket records to confirm test ticket issuance."
          : "Safaricom-verified payment approved. Check the booking and ticket records to confirm ticket issuance.",
      );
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
      setError(
        "Only payments awaiting verification can be reviewed for rejection.",
      );
      return;
    }

    const callbackSucceeded =
      payment.callbackResultCode !== undefined &&
      payment.callbackResultCode !== null &&
      Number(payment.callbackResultCode) === 0;

    const hasReceipt = Boolean(payment.mpesaReceiptNumber);
    const sandboxMock = isSandboxMock(payment);
    const manualSafaricom = isManualSafaricomVerification(payment);

    if (callbackSucceeded || hasReceipt || sandboxMock || manualSafaricom) {
      setError(
        "This payment already has successful payment evidence. Do not reject it through the payment workflow. Investigate discrepancies separately.",
      );
      return;
    }

    const draft = getDraft(payment);
    const verificationNote = String(draft.note || "").trim();

    if (verificationNote.length < 5) {
      setError(
        "Enter a meaningful administrator note explaining why this payment should be rejected.",
      );
      return;
    }

    const confirmed = window.confirm(
      "Have you confirmed that this transaction was not successfully paid? Rejecting it may release the reserved seats.",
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
            decision: "reject",
            verificationNote,
          }),
        },
      );

      await loadPayments(true);

      setNotice("Payment rejection was accepted by the backend.");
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
    const unresolvedAmount = payments.reduce((total, payment) => {
      const amount = Number(
        payment.transactionAmount ?? payment.amount ?? 0,
      );

      return total + (
        Number.isFinite(amount) && amount > 0 ? amount : 0
      );
    }, 0);

    return {
      total: payments.length,

      pending: payments.filter(
        (payment) => payment.status === "pending",
      ).length,

      initiating: payments.filter(
        (payment) => payment.status === "initiating",
      ).length,

      unknown: payments.filter(
        (payment) => payment.status === "initiation_unknown",
      ).length,

      verification: payments.filter(
        (payment) => payment.status === "awaiting_verification",
      ).length,

      // Unresolved value is NOT confirmed revenue.
      amount: unresolvedAmount,

      // Only backend-verified real Safaricom revenue.
      verifiedRevenue: revenueSummary.revenueKES,
      verifiedPaymentCount: revenueSummary.verifiedPaymentCount,
      sandboxPaymentCount: revenueSummary.sandboxPaymentCount,
    };
  }, [payments, revenueSummary]);

  // --------------------------------------------------
  // SEARCH AND STATUS FILTERING
  // --------------------------------------------------

  const filteredPayments = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesStatus =
        statusFilter === "all" || payment.status === statusFilter;

      const searchableText = [
        payment.paymentId,
        payment.bookingId,
        payment.customerId,
        payment.phoneNumber,
        payment.transactionPhone,
        payment.mpesaReceiptNumber,
        payment.customerName,
        payment.matchName,
        payment.checkoutRequestId,
        payment.status,
        payment.verificationMethod,
        payment.sandboxMock?.receiptNumber,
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

  if (!authReady || (admin && loading)) {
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
    <main className="min-h-screen bg-[#090B10]">
      <AdminSidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      <div className="min-h-screen md:ml-64 px-4 py-8 md:px-8">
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

          {/* OVERVIEW */}
          {activeSection === "overview" && (
            <section>
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-white">
                  Dashboard Overview
                </h2>

                <p className="text-sm text-gray-400 mt-2">
                  Monitor your MATCHDAY administration activity.
                </p>
              </div>

              <AdminStats counts={counts} />
            </section>
          )}

          {/* MATCH MANAGEMENT */}
          {activeSection === "matches" && (
            <section>
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-white">
                  Match Management
                </h2>

                <p className="text-sm text-gray-400 mt-2">
                  Create, manage and update football matches.
                </p>
              </div>

              <MatchManagement />
            </section>
          )}

          {/* PAYMENT MANAGEMENT */}
          {activeSection === "payments" && (
            <section>
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-white">
                  Payment Management
                </h2>

                <p className="text-sm text-gray-400 mt-2">
                  Review unresolved payments and manage verification.
                </p>
              </div>

              <AdminStats counts={counts} />

              <PaymentFilters
                search={search}
                setSearch={setSearch}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
              />

              <PaymentQueue
                payments={filteredPayments}
                busyPayment={busyPayment}
                queryResults={queryResults}
                updateDraft={updateDraft}
                getDraft={getDraft}
                onQueryStk={queryStk}
                onMockPayment={mockPayment}
                onReconcile={reconcilePayment}
                onApprove={approvePayment}
                onReject={rejectPayment}
              />
            </section>
          )}

          {/* CUSTOMER ISSUES */}
          {activeSection === "customer-issues" && (
            <section>
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-white">
                  Customer Issues
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Review customer complaints, prioritise urgent enquiries
                  and track resolutions.
                </p>
              </div>

              <CustomerIssues />
            </section>
          )}

          {/* ISSUE ANALYTICS */}
          {activeSection === "issue-analytics" && (
            <section>
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-white">
                  Customer Issue Analytics
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Analyse recurring complaints, issue priorities and
                  resolution trends.
                </p>
              </div>

              <IssueAnalytics />
            </section>
          )}

          {/* AI ASSISTANT */}
          {activeSection === "ai-assistant" && (
            <section>
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-white">
                  MATCHDAY AI Assistant
                </h2>

                <p className="text-sm text-gray-400 mt-2">
                  Ask questions about ticket sales, bookings and payments.
                </p>
              </div>

              <AIChatAssistant />
            </section>
          )}

          <footer className="border-t border-[#262E3D] mt-10 pt-6 pb-4">
            <p className="text-xs text-gray-500 text-center">
              MATCHDAY Administration · Revenue includes only independently
              verified Safaricom payments. Sandbox transactions are excluded.
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}
