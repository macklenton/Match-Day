
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import { auth } from "../assets/firebase/firebase";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle,
  Clock,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Ticket,
  Smartphone,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

// Must match the backend URL used in SeatSelection.jsx.
const API_BASE_URL = "http://localhost:5000";

// --------------------------------------------------
// SAFELY READ BACKEND RESPONSES
// --------------------------------------------------

async function readApiResponse(response, fallbackMessage) {
  const responseText = await response.text();

  let result;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(
      `The server returned an invalid response (HTTP ${response.status}). ` +
        "Please check that the MATCHDAY backend is running and the requested API route exists.",
    );
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message ||
        result.error ||
        `${fallbackMessage} (HTTP ${response.status}).`,
    );
  }

  return result;
}

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();

  // Booking information from SeatSelection.jsx
  const checkoutData = location.state || {};

  const {
    match,
    stadium,
    seats = [],
    bookingId,
    paymentId,
    amount,
  } = checkoutData;

  // Use the amount calculated by the backend.
  const serverAmount = Number(amount);

  // Authentication
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Payment
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentStage, setPaymentStage] = useState("details");
  const [submitting, setSubmitting] = useState(false);

  // Payment status information
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [tickets, setTickets] = useState([]);

  // Prevent overlapping automatic and manual status checks.
  const statusCheckInProgress = useRef(false);

  // Prevent duplicate payment submissions.
  const paymentRequestStarted = useRef(false);

  // --------------------------------------------------
  // FIREBASE AUTHENTICATION
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthenticated(Boolean(user));
      setAuthChecking(false);

      if (!user) {
        navigate("/login", {
          replace: true,
          state: {
            from: "/checkout",
            checkoutData,
          },
        });
      }
    });

    return () => unsubscribe();
  }, [navigate, checkoutData]);

  // --------------------------------------------------
  // VALIDATE CHECKOUT DATA
  // --------------------------------------------------

  const validCheckout =
    match &&
    stadium &&
    Array.isArray(seats) &&
    seats.length > 0 &&
    typeof bookingId === "string" &&
    bookingId.length > 0 &&
    typeof paymentId === "string" &&
    paymentId.length > 0 &&
    Number.isSafeInteger(serverAmount) &&
    serverAmount > 0;

  useEffect(() => {
    if (authChecking || !authenticated) return;

    if (!validCheckout) {
      navigate("/explore-matches", {
        replace: true,
      });
    }
  }, [authChecking, authenticated, validCheckout, navigate]);

  // --------------------------------------------------
  // FORMAT PRICE
  // --------------------------------------------------

  const formatPrice = (value) =>
    `KSh ${Number(value).toLocaleString("en-KE")}`;

  // --------------------------------------------------
  // FORMAT MATCH DATE
  // --------------------------------------------------

  const formatMatchDate = (date) => {
    if (!date) return "Date TBC";

    const parsedDate = new Date(`${date}T12:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date TBC";
    }

    return parsedDate.toLocaleDateString("en-KE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // --------------------------------------------------
  // PHONE NUMBER VALIDATION
  // --------------------------------------------------

  const validatePhoneNumber = (value) => {
    const cleanedNumber = value.replace(/[\s-]/g, "");

    return /^(?:\+254|254|0)?[17]\d{8}$/.test(cleanedNumber);
  };

  // --------------------------------------------------
  // CHECK BOOKING AND PAYMENT STATUS
  // --------------------------------------------------

  const checkBookingStatus = useCallback(async () => {
    if (!bookingId || !auth.currentUser) return;

    // Do not run another check while one is already running.
    if (statusCheckInProgress.current) return;

    statusCheckInProgress.current = true;

    try {
      const token = await auth.currentUser.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/bookings/${encodeURIComponent(bookingId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await readApiResponse(
        response,
        "Unable to retrieve payment status.",
      );

      const payment = result.payment;
      const booking = result.booking;

      if (!payment) {
        throw new Error("Payment record could not be found.");
      }

      const status = String(payment.status || "")
        .trim()
        .toLowerCase();

      setPaymentStatus(status);

      // --------------------------------------------------
      // ADMIN HAS VERIFIED THE PAYMENT
      // --------------------------------------------------

      // This must come before other successful-payment statuses.
      if (status === "verified" && booking?.status === "confirmed") {
        setPaymentStage("verified");

        setTickets(
          Array.isArray(result.tickets) ? result.tickets : [],
        );

        setPaymentMessage(
          "Your payment has been verified. Your tickets are ready.",
        );

        setPaymentError("");

        return;
      }

      // --------------------------------------------------
      // PAYMENT SUCCESSFUL, AWAITING ADMIN VERIFICATION
      // --------------------------------------------------

      const successfulPaymentStatuses = [
        "awaiting_verification",
        "awaiting_admin_verification",
        "paid",
        "success",
        "successful",
        "completed",
      ];

      if (successfulPaymentStatuses.includes(status)) {
        setPaymentStage("awaiting_verification");

        setTickets([]);

        setPaymentMessage(
          "Your M-Pesa payment was successful! Your payment is now awaiting verification by the MATCHDAY administration team.",
        );

        setPaymentError("");

        return;
      }

      // --------------------------------------------------
      // PAYMENT FAILED OR REJECTED
      // --------------------------------------------------

      if (
        status === "failed" ||
        status === "rejected" ||
        booking?.status === "payment_failed" ||
        booking?.status === "rejected"
      ) {
        setPaymentStage("failed");

        setPaymentMessage(
          status === "rejected"
            ? "Your payment was rejected after administrator review."
            : "The payment was unsuccessful. Please contact MATCHDAY support if money was deducted.",
        );

        setPaymentError("");

        return;
      }

      // --------------------------------------------------
      // PAYMENT REQUEST OUTCOME IS UNCERTAIN
      // --------------------------------------------------

      if (status === "initiation_unknown") {
        setPaymentStage("unknown");

        setPaymentMessage(
          "The payment request is being reconciled. Do not submit another payment request.",
        );

        setPaymentError("");

        return;
      }

      // --------------------------------------------------
      // PAYMENT IS STILL PROCESSING
      // --------------------------------------------------

      if (
        status === "pending" ||
        status === "initiating" ||
        status === "processing"
      ) {
        setPaymentStage((current) =>
          current === "unknown" ? "unknown" : "submitted",
        );

        setPaymentMessage(
          "Your M-Pesa request is being processed. Please wait while we confirm your payment.",
        );

        setPaymentError("");

        return;
      }

      console.warn("Unrecognized payment status:", status);
    } catch (error) {
      console.error("Payment status error:", error.message);
      setPaymentError(error.message);
    } finally {
      statusCheckInProgress.current = false;
    }
  }, [bookingId]);

  // --------------------------------------------------
  // AUTOMATIC PAYMENT STATUS CHECK
  // --------------------------------------------------

  useEffect(() => {
    if (
      !["submitted", "awaiting_verification", "unknown"].includes(
        paymentStage,
      )
    ) {
      return;
    }

    checkBookingStatus();

    const interval = setInterval(() => {
      checkBookingStatus();
    }, 5000);

    return () => clearInterval(interval);
  }, [paymentStage, checkBookingStatus]);

  // --------------------------------------------------
  // INITIATE REAL M-PESA STK PUSH
  // --------------------------------------------------

  const handleStartPayment = async (e) => {
    e.preventDefault();

    setPhoneError("");
    setPaymentError("");
    setPaymentMessage("");

    if (submitting || paymentRequestStarted.current) return;

    if (!auth.currentUser) {
      navigate("/login", {
        replace: true,
        state: {
          from: "/checkout",
          checkoutData,
        },
      });

      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      setPhoneError(
        "Enter a valid Kenyan phone number, e.g. 0712345678.",
      );

      return;
    }

    if (!bookingId || !paymentId || !validCheckout) {
      setPaymentError(
        "Your booking information is incomplete. Please select your seats again.",
      );

      return;
    }

    setSubmitting(true);
    setPaymentStage("submitting");

    // Lock payment submission before making the network request.
    paymentRequestStarted.current = true;

    let requestDispatched = false;

    try {
      const token = await auth.currentUser.getIdToken();

      requestDispatched = true;

      const response = await fetch(`${API_BASE_URL}/api/mpesa/stkpush`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId,
          phoneNumber,
        }),
      });

      const result = await readApiResponse(
        response,
        "Unable to initiate M-Pesa payment.",
      );

      console.log("MATCHDAY STK PUSH RESPONSE", {
        bookingId: result.bookingId,
        paymentId: result.paymentId,
        checkoutRequestId: result.checkoutRequestId,
      });

      setPaymentStatus(
        result.payment?.status || result.paymentStatus || "initiating",
      );

      setPaymentStage("submitted");

      setPaymentMessage(
        "Safaricom accepted the STK request. Check your phone for the M-Pesa prompt.",
      );

      setPaymentError("");
    } catch (error) {
      console.error("STK Push error:", error.message);

      setPaymentError(error.message);

      const errorMessage = String(error.message || "").toLowerCase();

      const uncertainOutcome =
        errorMessage.includes("reconciliation") ||
        errorMessage.includes("uncertain") ||
        errorMessage.includes("timed out") ||
        errorMessage.includes("timeout") ||
        errorMessage.includes("network") ||
        errorMessage.includes("failed to fetch");

      // If the request reached the network but the response
      // could not be confirmed, do not allow another STK request.
      if (requestDispatched && uncertainOutcome) {
        setPaymentStage("unknown");

        setPaymentMessage(
          "The request outcome is uncertain. Do not retry until the payment has been checked.",
        );
      } else if (requestDispatched && error.message.includes("HTTP 5")) {
        // A server error does not always prove that Safaricom
        // rejected the request.
        setPaymentStage("unknown");

        setPaymentMessage(
          "The server could not confirm the payment request. Do not submit another payment until the request has been reconciled.",
        );
      } else {
        setPaymentStage("details");

        // Allow another attempt only when the backend has
        // returned a definite rejection or validation error.
        paymentRequestStarted.current = false;
      }
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // MANUAL STATUS CHECK
  // --------------------------------------------------

  const handleManualStatusCheck = async () => {
    setPaymentError("");
    await checkBookingStatus();
  };

  // --------------------------------------------------
  // RETURN TO SEAT SELECTION
  // --------------------------------------------------

  const handleBack = () => {
    navigate(-1);
  };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (authChecking || !authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090B10] px-5 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#C6F36B]/20 border-t-[#C6F36B]" />

          <p className="text-sm text-gray-400">
            Verifying your account...
          </p>
        </div>
      </main>
    );
  }

  if (!validCheckout) return null;

  // --------------------------------------------------
  // MAIN CHECKOUT PAGE
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-[#090B10] px-4 py-10 text-white sm:px-8 lg:px-16">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-10">
          <button
            type="button"
            onClick={handleBack}
            className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-gray-400 transition hover:text-[#C6F36B]"
          >
            <ArrowLeft size={17} />
            Back to Seat Selection
          </button>

          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="mb-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
                MATCHDAY CHECKOUT
              </p>

              <h1 className="text-3xl font-black uppercase sm:text-4xl">
                Complete Your{" "}
                <span className="text-[#C6F36B]">Booking.</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-400">
                Review your match details and complete your payment securely
                using M-Pesa.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-[#22C55E]/20 bg-[#22C55E]/10 px-4 py-2 text-xs font-bold text-[#22C55E]">
              <Lock size={14} />
              Secure Checkout
            </div>
          </div>
        </div>

        {/* BOOKING REFERENCE */}

        <div className="mb-8 rounded-xl border border-white/10 bg-[#11151D] p-4">
          <p className="text-xs text-gray-500">Booking reference</p>

          <p className="mt-1 break-all font-mono text-sm font-bold text-[#C6F36B]">
            {bookingId}
          </p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_390px]">

          {/* LEFT: PAYMENT */}

          <section className="min-w-0 space-y-7">

            {/* PAYMENT METHOD */}

            <div className="rounded-2xl border border-white/10 bg-[#11151D] p-5 sm:p-7">
              <div className="mb-6">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
                  STEP 01
                </p>

                <h2 className="mt-2 text-xl font-black">
                  Payment Method
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Your selected payment method.
                </p>
              </div>

              <div className="rounded-xl border-2 border-[#C6F36B] bg-[#C6F36B]/5 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
                      <Smartphone size={25} />
                    </div>

                    <div>
                      <h3 className="font-bold text-white">M-Pesa</h3>

                      <p className="mt-1 text-xs text-gray-400">
                        Safaricom M-Pesa Express
                      </p>
                    </div>
                  </div>

                  <CheckCircle
                    size={23}
                    className="text-[#C6F36B]"
                  />
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-md bg-[#C6F36B]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C6F36B]">
                    STK Push
                  </span>

                  <span className="rounded-md bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Daraja API
                  </span>
                </div>
              </div>
            </div>

            {/* PAYMENT DETAILS */}

            <div className="rounded-2xl border border-white/10 bg-[#11151D] p-5 sm:p-7">
              <div className="mb-6">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
                  STEP 02
                </p>

                <h2 className="mt-2 text-xl font-black">
                  M-Pesa Details
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Enter the phone number that should receive the payment prompt.
                </p>
              </div>

              {/* PHONE FORM */}

              {paymentStage === "details" && (
                <form onSubmit={handleStartPayment} className="space-y-5">
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-2 block text-sm font-semibold text-gray-200"
                    >
                      M-Pesa Phone Number
                    </label>

                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500">
                        <Phone size={18} />
                      </div>

                      <input
                        id="checkout-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="0712 345 678"
                        value={phoneNumber}
                        onChange={(e) => {
                          setPhoneNumber(e.target.value);
                          setPhoneError("");
                          setPaymentError("");
                        }}
                        className={`w-full rounded-xl border bg-[#151C27] py-4 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F36B] focus:ring-2 focus:ring-[#C6F36B]/20 ${
                          phoneError
                            ? "border-red-500"
                            : "border-[#364156]"
                        }`}
                      />
                    </div>

                    {phoneError && (
                      <p className="mt-2 text-xs text-red-400">
                        {phoneError}
                      </p>
                    )}

                    <p className="mt-3 text-xs leading-5 text-gray-500">
                      Example: 0712345678 or 254712345678. Enter the number
                      registered with M-Pesa.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || paymentRequestStarted.current}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-5 py-4 text-sm font-black uppercase tracking-wider text-[#090B10] transition hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw
                          size={18}
                          className="animate-spin"
                        />
                        Submitting Request...
                      </>
                    ) : (
                      <>
                        <Smartphone size={18} />
                        Pay with M-Pesa
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* SUBMITTING */}

              {paymentStage === "submitting" && (
                <div className="rounded-xl border border-[#C6F36B]/20 bg-[#C6F36B]/5 p-6 text-center">
                  <RefreshCw
                    size={35}
                    className="mx-auto animate-spin text-[#C6F36B]"
                  />

                  <h3 className="mt-4 font-bold">
                    Contacting Safaricom
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    Please wait while MATCHDAY submits your payment request.
                  </p>
                </div>
              )}

              {/* STK REQUEST ACCEPTED */}

              {paymentStage === "submitted" && (
                <div className="rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/5 p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <Smartphone
                      size={25}
                      className="text-[#F5A623]"
                    />

                    <div>
                      <h3 className="font-bold text-white">
                        M-Pesa Request Submitted
                      </h3>

                      <p className="mt-1 text-xs text-gray-400">
                        Waiting for payment confirmation
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-gray-300">
                    {paymentMessage}
                  </p>

                  <div className="mt-5 rounded-lg bg-[#090B10] p-4">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-400">Phone</span>

                      <span className="font-mono font-bold text-white">
                        {phoneNumber}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between gap-3 text-sm">
                      <span className="text-gray-400">Amount</span>

                      <span className="font-bold text-[#C6F36B]">
                        {formatPrice(serverAmount)}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between gap-3 text-sm">
                      <span className="text-gray-400">Status</span>

                      <span className="font-bold text-[#F5A623]">
                        {paymentStatus || "Pending"}
                      </span>
                    </div>
                  </div>

                  <p className="mt-5 text-xs leading-6 text-gray-400">
                    Check your phone and enter your M-Pesa PIN only on the
                    official Safaricom prompt. Do not submit another payment
                    request while this one is processing.
                  </p>

                  <button
                    type="button"
                    onClick={handleManualStatusCheck}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:border-[#C6F36B] hover:text-[#C6F36B]"
                  >
                    <RefreshCw size={17} />
                    Check Payment Status
                  </button>
                </div>
              )}

              {/* PAYMENT AWAITING ADMIN VERIFICATION */}

              {paymentStage === "awaiting_verification" && (
                <div className="rounded-2xl border border-[#F5A623]/30 bg-[#F5A623]/5 p-6">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#F5A623]/20 bg-[#F5A623]/10">
                    <Clock
                      size={38}
                      className="text-[#F5A623]"
                    />
                  </div>

                  <h3 className="mt-6 text-center text-xl font-black">
                    PAYMENT RECEIVED!
                  </h3>

                  <p className="mt-3 text-center text-sm leading-7 text-gray-400">
                    Your M-Pesa payment was successful! Thank you for booking
                    with MATCHDAY. Your payment is now awaiting verification by
                    our team.
                  </p>

                  {/* PAYMENT SUMMARY */}

                  <div className="mt-6 rounded-xl border border-white/5 bg-[#090B10] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-400">
                        Booking reference
                      </span>

                      <span className="max-w-[60%] break-all text-right font-mono text-xs font-bold text-white">
                        {bookingId}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-400">
                        Amount paid
                      </span>

                      <span className="font-mono font-bold text-[#C6F36B]">
                        {formatPrice(serverAmount)}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-400">
                        Payment status
                      </span>

                      <span className="rounded-full bg-[#F5A623]/10 px-3 py-1 text-xs font-bold text-[#F5A623]">
                        Pending Verification
                      </span>
                    </div>
                  </div>

                  {/* IMPORTANT INFORMATION */}

                  <div className="mt-5 rounded-xl border border-[#F5A623]/20 bg-[#F5A623]/5 p-4">
                    <p className="text-sm font-bold text-[#F5A623]">
                      What happens next?
                    </p>

                    <p className="mt-2 text-xs leading-6 text-gray-400">
                      Our administrator will review your payment request. Your
                      tickets will become available in your customer dashboard
                      once the payment has been verified. Please do not make
                      another payment.
                    </p>
                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => navigate("/explore-matches")}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-4 py-4 text-sm font-black text-[#090B10] transition hover:bg-white"
                    >
                      <Ticket size={18} />
                      Explore More Games
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate("/customer-dashboard")}
                      className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-4 text-sm font-bold text-white transition hover:border-[#C6F36B] hover:text-[#C6F36B]"
                    >
                      <ArrowLeft size={18} />
                      Back to Dashboard
                    </button>
                  </div>

                  {/* MANUAL STATUS CHECK */}

                  <button
                    type="button"
                    onClick={handleManualStatusCheck}
                    className="mt-5 flex w-full items-center justify-center gap-2 text-xs font-semibold text-gray-500 transition hover:text-[#C6F36B]"
                  >
                    <RefreshCw size={15} />
                    Refresh Payment Status
                  </button>
                </div>
              )}

              {/* UNCERTAIN REQUEST */}

              {paymentStage === "unknown" && (
                <div className="rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/5 p-6">
                  <AlertCircle
                    size={34}
                    className="mx-auto text-[#F5A623]"
                  />

                  <h3 className="mt-4 text-center text-lg font-black">
                    Payment Being Reconciled
                  </h3>

                  <p className="mt-3 text-center text-sm leading-6 text-gray-400">
                    {paymentMessage}
                  </p>

                  <p className="mt-4 text-center text-xs leading-6 text-gray-500">
                    Do not submit another payment request. Check your M-Pesa
                    messages and contact support if necessary.
                  </p>

                  <button
                    type="button"
                    onClick={handleManualStatusCheck}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:border-[#C6F36B] hover:text-[#C6F36B]"
                  >
                    <RefreshCw size={17} />
                    Check Payment Status
                  </button>
                </div>
              )}

              {/* FAILED OR REJECTED */}

              {paymentStage === "failed" && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 text-center">
                  <AlertCircle
                    size={35}
                    className="mx-auto text-red-400"
                  />

                  <h3 className="mt-4 text-xl font-black">
                    Payment Not Completed
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-gray-400">
                    {paymentMessage}
                  </p>

                  <p className="mt-4 text-xs leading-6 text-gray-500">
                    If your M-Pesa account was debited, contact MATCHDAY support
                    before attempting another payment.
                  </p>
                </div>
              )}

              {/* VERIFIED AND TICKETS ISSUED */}

              {paymentStage === "verified" && (
                <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/5 p-6">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E]/10">
                    <CheckCircle
                      size={35}
                      className="text-[#22C55E]"
                    />
                  </div>

                  <h3 className="mt-5 text-center text-xl font-black">
                    YOUR TICKET IS CONFIRMED!
                  </h3>

                  <p className="mt-3 text-center text-sm leading-6 text-gray-400">
                    Your matchday experience starts here. Your payment has been
                    verified and your tickets have been issued.
                  </p>

                  <div className="mt-6 space-y-3">
                    {tickets.map((ticket, index) => (
                      <div
                        key={ticket.ticketId || ticket.id || index}
                        className="rounded-xl border border-white/10 bg-[#090B10] p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-gray-400">
                            Ticket number
                          </span>

                          <span className="break-all font-mono text-xs font-bold text-[#C6F36B]">
                            {ticket.ticketId || ticket.id || "Pending"}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span className="text-xs text-gray-400">
                            Seat
                          </span>

                          <span className="text-sm font-bold">
                            {ticket.seatId || "Not available"}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span className="text-xs text-gray-400">
                            Stadium
                          </span>

                          <span className="text-sm font-bold">
                            {ticket.stadium?.name || stadium.name}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span className="text-xs text-gray-400">
                            Status
                          </span>

                          <span className="text-xs font-bold text-[#22C55E]">
                            Valid
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {tickets.length === 0 && (
                    <p className="mt-4 text-center text-xs text-gray-400">
                      Payment verified. Ticket records are not yet available.
                      Refresh to check again.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate("/customer-dashboard")}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-4 py-4 text-sm font-black text-[#090B10] transition hover:bg-white"
                  >
                    <Ticket size={18} />
                    View My Tickets
                  </button>
                </div>
              )}

              {/* GENERAL PAYMENT ERROR */}

              {paymentError && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4">
                  <AlertCircle
                    size={19}
                    className="mt-0.5 shrink-0 text-red-400"
                  />

                  <p className="text-sm leading-6 text-red-300">
                    {paymentError}
                  </p>
                </div>
              )}
            </div>

            {/* SECURITY INFORMATION */}

            <div className="flex items-start gap-3 px-2">
              <ShieldCheck
                size={20}
                className="shrink-0 text-[#C6F36B]"
              />

              <p className="text-xs leading-6 text-gray-500">
                MATCHDAY will never ask you to share your M-Pesa PIN with this
                website. Enter your PIN only on the official Safaricom prompt.
                Tickets are issued only after administrator verification.
              </p>
            </div>
          </section>

          {/* RIGHT: BOOKING SUMMARY */}

          <aside className="h-fit rounded-2xl border border-white/10 bg-[#11151D] p-5 sm:p-7 lg:sticky lg:top-8">

            {/* SUMMARY HEADER */}

            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-[#C6F36B]/10 p-3 text-[#C6F36B]">
                <Ticket size={23} />
              </div>

              <div>
                <h2 className="text-lg font-black">
                  Booking Summary
                </h2>

                <p className="text-xs text-gray-500">
                  Your matchday booking
                </p>
              </div>
            </div>

            {/* MATCH DETAILS */}

            <div className="rounded-xl border border-white/10 bg-[#181E29] p-5">
              <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
                SELECTED FIXTURE
              </p>

              <div className="text-center">
                <h3 className="text-lg font-black leading-7">
                  {match.homeTeam}
                </h3>

                <p className="my-2 font-mono text-xs font-bold text-[#C6F36B]">
                  VS
                </p>

                <h3 className="text-lg font-black leading-7">
                  {match.awayTeam}
                </h3>
              </div>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <CalendarDays
                    size={15}
                    className="text-[#C6F36B]"
                  />
                  {formatMatchDate(match.date)}
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Clock
                    size={15}
                    className="text-[#C6F36B]"
                  />
                  {match.time && match.time !== "TBD"
                    ? match.time
                    : "Time TBC"}
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <MapPin
                    size={15}
                    className="text-[#C6F36B]"
                  />
                  {stadium.name}
                </div>
              </div>
            </div>

            {/* SELECTED SEATS */}

            <div className="mt-7">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  Selected Seats
                </h3>

                <span className="rounded-full bg-[#C6F36B]/10 px-3 py-1 text-xs font-bold text-[#C6F36B]">
                  {seats.length} Tickets
                </span>
              </div>

              <div className="space-y-3">
                {seats.map((seat, index) => (
                  <div
                    key={`${seat.seatId || seat.standId}-${index}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {seat.standName}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Seat {seat.seatId || `${seat.row}${seat.seatNumber}`}
                        {seat.category ? ` · ${seat.category}` : ""}
                      </p>
                    </div>

                    <span className="font-mono text-xs font-bold text-gray-300">
                      {formatPrice(seat.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* PRICE BREAKDOWN */}

            <div className="mt-7 space-y-4 border-t border-white/10 pt-5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">
                  Number of tickets
                </span>

                <span className="font-semibold">
                  {seats.length}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-400">
                  Seat subtotal
                </span>

                <span className="font-mono font-semibold">
                  {formatPrice(
                    seats.reduce(
                      (sum, seat) => sum + Number(seat.price || 0),
                      0,
                    ),
                  )}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-400">
                  Additional fees
                </span>

                <span className="font-mono font-semibold">
                  KSh 0
                </span>
              </div>
            </div>

            {/* SERVER-CALCULATED TOTAL */}

            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-gray-300">
                  Total Amount
                </span>

                <span className="font-mono text-xl font-black text-[#C6F36B]">
                  {formatPrice(serverAmount)}
                </span>
              </div>

              <p className="mt-3 text-[10px] leading-5 text-gray-500">
                This amount was calculated and validated by the MATCHDAY
                backend.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
