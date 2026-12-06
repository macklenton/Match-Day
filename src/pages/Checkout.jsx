
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import { auth } from "../assets/firebase/firebase";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Ticket,
  Smartphone,
  
  AlertCircle,
} from "lucide-react";

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();

  // Booking information passed from SeatSelection.jsx
  const checkoutData = location.state || {};

  const {
    match,
    stadium,
    seats = [],
    totalPrice = 0,
  } = checkoutData;

  // Authentication state
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Payment state
  const [phoneNumber, setPhoneNumber] = useState("");
  const [paymentStage, setPaymentStage] = useState("details");
  const [phoneError, setPhoneError] = useState("");

  // --------------------------------------------------
  // CHECK FIREBASE AUTHENTICATION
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
  }, [navigate]);

  // --------------------------------------------------
  // CHECK BOOKING INFORMATION
  // --------------------------------------------------

  useEffect(() => {
    if (authChecking || !authenticated) return;

    if (
      !match ||
      !stadium ||
      !Array.isArray(seats) ||
      seats.length === 0 ||
      !Number.isFinite(totalPrice) ||
      totalPrice <= 0
    ) {
      navigate("/explore-matches", {
        replace: true,
      });
    }
  }, [
    authChecking,
    authenticated,
    match,
    stadium,
    seats,
    totalPrice,
    navigate,
  ]);

  // --------------------------------------------------
  // FORMAT PRICE
  // --------------------------------------------------

  const formatPrice = (amount) =>
    `KSh ${Number(amount).toLocaleString("en-KE")}`;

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
    const cleanedNumber = value.replace(/\s+/g, "");

    // Accepts Kenyan numbers such as:
    // 0712345678
    // 0112345678
    // 254712345678
    // +254712345678

    return /^(?:\+254|254|0)?[17]\d{8}$/.test(cleanedNumber);
  };

  // --------------------------------------------------
  // SIMULATE STK PUSH
  // --------------------------------------------------

  const handleSimulatePayment = (e) => {
    e.preventDefault();

    setPhoneError("");

    if (!validatePhoneNumber(phoneNumber)) {
      setPhoneError(
        "Enter a valid Kenyan phone number, e.g. 0712345678."
      );

      return;
    }

    // This is a demonstration only.
    // No request is sent to Safaricom.

    setPaymentStage("prompt");
  };

  // --------------------------------------------------
  // APPROVE DEMO PAYMENT
  // --------------------------------------------------

  const handleApproveDemoPayment = () => {
    // Simulates a successful payment response.
    // No real transaction takes place.

    setPaymentStage("success");
  };

  // --------------------------------------------------
  // RETURN TO SEAT SELECTION
  // --------------------------------------------------

  const handleBack = () => {
    navigate(-1);
  };

  // --------------------------------------------------
  // LOADING / AUTHENTICATION CHECK
  // --------------------------------------------------

  if (authChecking || !authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090B10] px-5 text-white">

        <div className="text-center">

          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#C6F36B]/20 border-t-[#C6F36B]" />

          <p className="font-body text-sm text-gray-400">
            Verifying your account...
          </p>

        </div>

      </main>
    );
  }

  if (
    !match ||
    !stadium ||
    !Array.isArray(seats) ||
    seats.length === 0 ||
    !Number.isFinite(totalPrice) ||
    totalPrice <= 0
  ) {
    return null;
  }

  // --------------------------------------------------
  // MAIN CHECKOUT PAGE
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-[#090B10] px-4 py-10 text-white sm:px-8 lg:px-16">

      <div className="mx-auto max-w-7xl">

        {/* ========================================== */}
        {/* HEADER */}
        {/* ========================================== */}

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

              <h1 className="font-display text-3xl font-black uppercase sm:text-4xl">
                Complete Your{" "}
                <span className="text-[#C6F36B]">
                  Booking.
                </span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-400">
                Review your match details and choose how you would
                like to complete your payment.
              </p>

            </div>

            <div className="flex items-center gap-2 rounded-full border border-[#22C55E]/20 bg-[#22C55E]/10 px-4 py-2 text-xs font-bold text-[#22C55E]">

              <Lock size={14} />

              Secure Checkout

            </div>

          </div>

        </div>

        {/* ========================================== */}
        {/* DEMO NOTICE */}
        {/* ========================================== */}

        <div className="mb-8 flex items-start gap-3 rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/10 p-4">

          <AlertCircle
            size={21}
            className="mt-0.5 shrink-0 text-[#F5A623]"
          />

          <div>

            <p className="font-bold text-[#F5A623]">
              DEMO PAYMENT MODE
            </p>

            <p className="mt-1 text-xs leading-6 text-gray-300">
              This is a payment interface prototype. No real M-Pesa
              transaction will be initiated and no money will be
              deducted. Never enter your actual M-Pesa PIN here.
            </p>

          </div>

        </div>

        {/* ========================================== */}
        {/* CHECKOUT CONTENT */}
        {/* ========================================== */}

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_390px]">

          {/* ======================================== */}
          {/* LEFT: PAYMENT SECTION */}
          {/* ======================================== */}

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
                  Select your preferred payment method.
                </p>

              </div>

              {/* M-PESA OPTION */}

              <div className="rounded-xl border-2 border-[#C6F36B] bg-[#C6F36B]/5 p-5">

                <div className="flex items-center justify-between gap-4">

                  <div className="flex items-center gap-4">

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
                      <Smartphone size={25} />
                    </div>

                    <div>

                      <h3 className="font-bold text-white">
                        M-Pesa
                      </h3>

                      <p className="mt-1 text-xs text-gray-400">
                        Mobile money payment
                      </p>

                    </div>

                  </div>

                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C6F36B]">

                    <CheckCircle
                      size={17}
                      className="text-[#090B10]"
                    />

                  </div>

                </div>

                <div className="mt-5 flex flex-wrap gap-2">

                  <span className="rounded-md bg-[#C6F36B]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C6F36B]">
                    M-Pesa Express
                  </span>

                  <span className="rounded-md bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    STK Push Demo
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
                  Enter the phone number that would receive the
                  simulated payment prompt.
                </p>

              </div>

              {/* PHONE NUMBER FORM */}

              <form
                onSubmit={handleSimulatePayment}
                className="space-y-5"
              >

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
                      }}
                      disabled={paymentStage !== "details"}
                      className={`w-full rounded-xl border bg-[#151C27] py-4 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F36B] focus:ring-2 focus:ring-[#C6F36B]/20 disabled:opacity-60 ${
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
                    Example: 0712345678 or 254712345678.
                    This number is only used in this demonstration.
                  </p>

                </div>

                {/* SEND SIMULATED PUSH */}

                {paymentStage === "details" && (
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-5 py-4 text-sm font-black uppercase tracking-wider text-[#090B10] transition hover:bg-white active:scale-[0.99]"
                  >

                    <Smartphone size={18} />

                    Simulate STK Push

                    <ArrowRight size={18} />

                  </button>
                )}

              </form>

              {/* ==================================== */}
              {/* SIMULATED STK PROMPT */}
              {/* ==================================== */}

              {paymentStage === "prompt" && (

                <div className="mt-6 rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/5 p-5">

                  <div className="mb-5 flex items-center gap-3">

                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F5A623]/10 text-[#F5A623]">
                      <Smartphone size={22} />
                    </div>

                    <div>

                      <h3 className="font-bold text-white">
                        M-Pesa Prompt Sent
                      </h3>

                      <p className="mt-1 text-xs text-gray-400">
                        Simulated payment request
                      </p>

                    </div>

                  </div>

                  <div className="rounded-lg bg-[#090B10] p-4">

                    <p className="text-center text-sm font-bold text-white">
                      MATCHDAY PAYMENT
                    </p>

                    <p className="mt-4 text-center text-xs leading-6 text-gray-400">
                      A simulated payment prompt has been sent to:
                    </p>

                    <p className="mt-1 text-center font-mono text-lg font-bold text-[#C6F36B]">
                      {phoneNumber}
                    </p>

                    <div className="my-5 border-t border-white/10" />

                    <div className="flex justify-between text-sm">

                      <span className="text-gray-400">
                        Amount
                      </span>

                      <span className="font-bold text-white">
                        {formatPrice(totalPrice)}
                      </span>

                    </div>

                    <p className="mt-5 text-center text-xs leading-5 text-gray-500">
                      In a real integration, the customer would
                      receive a prompt on their phone. No real
                      prompt has been sent in this prototype.
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={handleApproveDemoPayment}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-5 py-4 text-sm font-black uppercase tracking-wider text-[#090B10] transition hover:bg-white"
                  >

                    <CheckCircle size={18} />

                    Approve Demo Payment

                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentStage("details")}
                    className="mt-3 w-full rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-400 transition hover:border-white/30 hover:text-white"
                  >
                    Cancel Demo Payment
                  </button>

                </div>

              )}

              {/* ==================================== */}
              {/* DEMO SUCCESS */}
              {/* ==================================== */}

              {paymentStage === "success" && (

                <div className="mt-6 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/5 p-6 text-center">

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E]/10 text-[#22C55E]">

                    <CheckCircle size={35} />

                  </div>

                  <h3 className="mt-5 text-xl font-black text-white">
                    Demo Payment Successful!
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-gray-400">
                    Your payment simulation has been completed
                    successfully.
                  </p>

                  <div className="mt-5 rounded-xl bg-[#090B10] p-4 text-left">

                    <div className="flex justify-between gap-3 text-sm">

                      <span className="text-gray-400">
                        Payment amount
                      </span>

                      <span className="font-bold text-[#C6F36B]">
                        {formatPrice(totalPrice)}
                      </span>

                    </div>

                    <div className="mt-3 flex justify-between gap-3 text-sm">

                      <span className="text-gray-400">
                        Payment method
                      </span>

                      <span className="font-semibold">
                        M-Pesa Demo
                      </span>

                    </div>

                    <div className="mt-3 flex justify-between gap-3 text-sm">

                      <span className="text-gray-400">
                        Status
                      </span>

                      <span className="font-bold text-[#22C55E]">
                        Simulated
                      </span>

                    </div>

                  </div>

                  <p className="mt-5 text-xs leading-5 text-[#F5A623]">
                    This is not a real payment. No money was
                    deducted and no ticket has been issued.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-5 py-4 text-sm font-black uppercase tracking-wider text-[#090B10] transition hover:bg-white"
                  >
                    Return Home
                    <ArrowRight size={18} />
                  </button>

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
                MATCHDAY will never ask you to share your actual
                M-Pesa PIN with the website. Real payment
                integration will be handled securely through
                Safaricom Daraja.
              </p>

            </div>

          </section>

          {/* ======================================== */}
          {/* RIGHT: BOOKING SUMMARY */}
          {/* ======================================== */}

          <aside className="h-fit rounded-2xl border border-white/10 bg-[#11151D] p-5 sm:p-7 lg:sticky lg:top-8">

            {/* SUMMARY HEADER */}

            <div className="mb-6 flex items-center gap-3">

              <div className="rounded-xl bg-[#C6F36B]/10 p-3 text-[#C6F36B]">
                <Ticket size={23} />
              </div>

              <div>

                <h2 className="font-display text-lg font-black">
                  Booking Summary
                </h2>

                <p className="text-xs text-gray-500">
                  Review your matchday booking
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

                  <CalendarDaysIcon />

                  {formatMatchDate(match.date)}

                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">

                  <Clock size={15} className="text-[#C6F36B]" />

                  {match.time && match.time !== "TBD"
                    ? match.time
                    : "Time TBC"}

                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">

                  <MapPin size={15} className="text-[#C6F36B]" />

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
                    key={`${seat.standId}-${seat.seatNumber}-${index}`}
                    className="flex items-center justify-between gap-3"
                  >

                    <div>

                      <p className="text-sm font-semibold text-white">
                        {seat.standName}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Seat {seat.seatNumber} · {seat.category}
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
                  Subtotal
                </span>

                <span className="font-mono font-semibold">
                  {formatPrice(
                    seats.reduce(
                      (sum, seat) => sum + Number(seat.price || 0),
                      0
                    )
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

            {/* TOTAL */}

            <div className="mt-6 border-t border-white/10 pt-5">

              <div className="flex items-center justify-between gap-3">

                <span className="text-sm font-bold text-gray-300">
                  Total Amount
                </span>

                <span className="font-mono text-xl font-black text-[#C6F36B]">
                  {formatPrice(totalPrice)}
                </span>

              </div>

              <p className="mt-3 text-[10px] leading-5 text-gray-500">
                The displayed amount is a prototype calculation.
                No actual payment will be processed.
              </p>

            </div>

          </aside>

        </div>

      </div>

    </main>
  );
}

// Small reusable icon for the match date
function CalendarDaysIcon() {
  return <CalendarDays size={15} className="text-[#C6F36B]" />;
}
