
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Search,
  CalendarDays,
  MapPin,
  Clock,
  Download,
  QrCode,
  LoaderCircle,
  ChevronRight,
  AlertCircle,
  Ticket,
  Wallet,
} from "lucide-react";

import { onAuthStateChanged, signOut } from "firebase/auth";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import { useNavigate } from "react-router-dom";

import { auth } from "../firebase/firebase";

// CUSTOMER COMPONENTS
import CustomerSidebar, {
  navigation,
} from "./customer/CustomerSidebar";

import CustomerHeader from "./customer/CustomerHeader";
import StatusBadge from "./customer/StatusBadge";
import EmptyState from "./customer/EmptyState";
import PaymentList from "./customer/PaymentList";
import CustomerProfile from "./customer/CustomerProfile";

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

function displayText(value, fallback = "N/A") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  if (typeof value === "object") {
    if (Array.isArray(value)) {
      return value.length
        ? value.map((item) => displayText(item, "")).join(", ")
        : fallback;
    }

    const possibleValues = [
      value.name,
      value.label,
      value.title,
      value.value,
      value.seatNumber,
      value.seatId,
      value.standName,
    ];

    const foundValue = possibleValues.find(
      (item) =>
        item !== null &&
        item !== undefined &&
        typeof item !== "object" &&
        String(item).trim() !== ""
    );

    return foundValue !== undefined
      ? String(foundValue)
      : fallback;
  }

  return String(value);
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  let date;

  if (value?.seconds) {
    date = new Date(value.seconds * 1000);
  } else if (value?._seconds) {
    date = new Date(value._seconds * 1000);
  } else if (
    typeof value === "object" &&
    typeof value.toDate === "function"
  ) {
    date = value.toDate();
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMoney(amount) {
  const value = Number(amount);

  return `KES ${
    (Number.isFinite(value) ? value : 0).toLocaleString("en-KE")
  }`;
}

// --------------------------------------------------
// TICKET HELPERS
// --------------------------------------------------

function getTicketIdentifier(ticket) {
  return displayText(
    ticket.ticketNumber || ticket.ticketId || ticket.id,
    "Ticket"
  );
}

function getTicketStadium(ticket) {
  return displayText(
    ticket.stadium ||
      ticket.stadiumName ||
      ticket.stadiumLocation ||
      ticket.match?.stadium,
    "Stadium unavailable"
  );
}

function getTicketKickoff(ticket) {
  return displayText(
    ticket.kickoffTime ||
      ticket.kickoff ||
      ticket.match?.kickoff,
    "Time unavailable"
  );
}

function getSeatDetails(ticket) {
  const seat =
    ticket?.seat && typeof ticket.seat === "object"
      ? ticket.seat
      : {};

  const stand =
    ticket?.stand && typeof ticket.stand === "object"
      ? ticket.stand
      : {};

  const seatValue =
    seat.seatNumber ||
    seat.seatId ||
    (typeof ticket?.seat !== "object" ? ticket?.seat : null) ||
    ticket?.seatNumber;

  const standValue =
    seat.standName ||
    stand.standName ||
    stand.name ||
    (typeof ticket?.stand !== "object" ? ticket?.stand : null) ||
    seat.category;

  return {
    gate: displayText(ticket?.gate),
    stand: displayText(standValue),
    seat: displayText(seatValue),
    row: displayText(seat.row),
    category: displayText(seat.category),
  };
}

// --------------------------------------------------
// CUSTOMER DASHBOARD
// --------------------------------------------------

export default function CustomerDashboard() {
  const navigate = useNavigate();

  // ----------------------------------------------
  // STATE
  // ----------------------------------------------

  const [activeTab, setActiveTab] = useState("overview");

  const [tickets, setTickets] = useState([]);
  const [payments, setPayments] = useState([]);
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedQr, setSelectedQr] = useState("");
  const [qrError, setQrError] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // ----------------------------------------------
  // LOAD CUSTOMER DATA
  // ----------------------------------------------

  const loadDashboard = useCallback(async (user) => {
    try {
      setLoading(true);
      setError("");

      if (!user) {
        throw new Error(
          "Please sign in to view your dashboard."
        );
      }

      const token = await user.getIdToken();

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [
        ticketsResponse,
        paymentsResponse,
      ] = await Promise.all([
        fetch(`${API_URL}/api/customer/tickets`, {
          headers,
        }),

        fetch(`${API_URL}/api/customer/payments`, {
          headers,
        }),
      ]);

      if (!ticketsResponse.ok) {
        const result = await ticketsResponse
          .json()
          .catch(() => ({}));

        throw new Error(
          result.error ||
            result.message ||
            "Unable to load your tickets."
        );
      }

      if (!paymentsResponse.ok) {
        const result = await paymentsResponse
          .json()
          .catch(() => ({}));

        throw new Error(
          result.error ||
            result.message ||
            "Unable to load your payments."
        );
      }

      const ticketsData = await ticketsResponse.json();
      const paymentsData = await paymentsResponse.json();

      setTickets(
        Array.isArray(ticketsData.tickets)
          ? ticketsData.tickets
          : []
      );

      setPayments(
        Array.isArray(paymentsData.payments)
          ? paymentsData.payments
          : []
      );

      setProfile({
        name: user.displayName || "MATCHDAY Customer",
        email: user.email || "",
        phone: user.phoneNumber || "",
      });
    } catch (err) {
      setError(
        err.message || "Unable to load your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ----------------------------------------------
  // FIREBASE AUTHENTICATION
  // ----------------------------------------------

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        if (!user) {
          setProfile(null);
          setTickets([]);
          setPayments([]);

          setSelectedTicket(null);
          setSelectedQr("");
          setQrError("");

          setSearchTerm("");
          setMobileMenuOpen(false);
          setError("");

          setLoading(false);

          navigate("/login", {
            replace: true,
          });

          return;
        }

        loadDashboard(user);
      }
    );

    return () => unsubscribe();
  }, [loadDashboard, navigate]);

  // ----------------------------------------------
  // DASHBOARD CALCULATIONS
  // ----------------------------------------------

  const completedPayments = useMemo(() => {
    return payments.filter((payment) =>
      [
        "verified",
        "paid",
        "completed",
        "success",
      ].includes(
        String(payment.status || "").toLowerCase()
      )
    );
  }, [payments]);

  const upcomingTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const status = String(
        ticket.status || ""
      ).toLowerCase();

      const rawDate =
        ticket.matchDate || ticket.match?.date;

      if (
        ["used", "cancelled", "expired"].includes(status)
      ) {
        return false;
      }

      if (!rawDate) {
        return true;
      }

      let matchDate;

      if (rawDate?.seconds) {
        matchDate = new Date(rawDate.seconds * 1000);
      } else if (rawDate?._seconds) {
        matchDate = new Date(rawDate._seconds * 1000);
      } else if (
        typeof rawDate === "object" &&
        typeof rawDate.toDate === "function"
      ) {
        matchDate = rawDate.toDate();
      } else {
        matchDate = new Date(rawDate);
      }

      return (
        !Number.isNaN(matchDate.getTime()) &&
        matchDate >= new Date()
      );
    });
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return tickets;

    return tickets.filter((ticket) => {
      const seatDetails = getSeatDetails(ticket);

      const searchableValues = [
        ticket.ticketNumber,
        ticket.ticketId,
        ticket.bookingReference,
        ticket.homeTeam,
        ticket.awayTeam,
        ticket.stadium,
        ticket.stadiumName,
        seatDetails.seat,
        seatDetails.stand,
        seatDetails.gate,
      ];

      return searchableValues.some((value) =>
        displayText(value, "")
          .toLowerCase()
          .includes(search)
      );
    });
  }, [tickets, searchTerm]);

  // ----------------------------------------------
  // SECURE QR CODE
  // ----------------------------------------------

  async function getTicketQr(ticket) {
    if (!ticket.qrToken) {
      throw new Error(
        "This ticket does not have a secure QR token yet. Please contact MATCHDAY support."
      );
    }

    return QRCode.toDataURL(ticket.qrToken, {
      width: 400,
      margin: 2,
      errorCorrectionLevel: "H",
    });
  }

  async function openTicket(ticket) {
    setSelectedTicket(ticket);
    setSelectedQr("");
    setQrError("");

    try {
      const qr = await getTicketQr(ticket);
      setSelectedQr(qr);
    } catch (err) {
      setQrError(
        err.message || "Unable to generate ticket QR code."
      );
    }
  }

  function closeTicket() {
    setSelectedTicket(null);
    setSelectedQr("");
    setQrError("");
  }

  // ----------------------------------------------
  // DOWNLOAD DIGITAL TICKET
  // ----------------------------------------------

  async function downloadTicket(ticket) {
    try {
      setDownloading(true);

      const ticketIdentifier =
        getTicketIdentifier(ticket);

      const seatDetails = getSeatDetails(ticket);

      const qrCode = await getTicketQr(ticket);

      const pdf = new jsPDF();

      pdf.setFillColor(15, 23, 42);
      pdf.rect(0, 0, 210, 297, "F");

      pdf.setTextColor(163, 230, 53);
      pdf.setFontSize(25);
      pdf.text("MATCHDAY", 20, 25);

      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(18);
      pdf.text("YOUR DIGITAL MATCH TICKET", 20, 43);

      pdf.setDrawColor(163, 230, 53);
      pdf.line(20, 51, 190, 51);

      pdf.setFontSize(15);

      pdf.text(
        `${displayText(
          ticket.homeTeam,
          "Home Team"
        )} VS ${displayText(
          ticket.awayTeam,
          "Away Team"
        )}`,
        20,
        68
      );

      pdf.setFontSize(11);

      const details = [
        `Ticket number: ${ticketIdentifier}`,
        `Booking reference: ${displayText(ticket.bookingReference)}`,
        `Customer: ${displayText(profile?.name, "Customer")}`,
        `Match date: ${formatDate(ticket.matchDate)}`,
        `Kickoff: ${getTicketKickoff(ticket)}`,
        `Stadium: ${getTicketStadium(ticket)}`,
        `Gate: ${seatDetails.gate}`,
        `Stand: ${seatDetails.stand}`,
        `Seat: ${seatDetails.seat}`,
        `Ticket status: ${displayText(ticket.status, "Unknown")}`,
        `Payment status: ${displayText(ticket.paymentStatus, "Unknown")}`,
      ];

      details.forEach((detail, index) => {
        pdf.text(detail, 20, 88 + index * 11);
      });

      pdf.addImage(qrCode, "PNG", 130, 215, 55, 55);

      pdf.setTextColor(163, 230, 53);
      pdf.setFontSize(10);

      pdf.text(
        "Present this QR code at the stadium entrance.",
        20,
        250
      );

      pdf.setTextColor(200, 200, 200);
      pdf.setFontSize(9);

      pdf.text(
        "Ticket validity must be confirmed by the MATCHDAY server.",
        20,
        265
      );

      pdf.save(`MATCHDAY-${ticketIdentifier}.pdf`);
    } catch (err) {
      alert(
        err.message || "Unable to download ticket."
      );
    } finally {
      setDownloading(false);
    }
  }

  // ----------------------------------------------
  // SIGN OUT
  // ----------------------------------------------

  async function handleSignOut() {
    try {
      setLoading(true);

      setProfile(null);
      setTickets([]);
      setPayments([]);

      setSelectedTicket(null);
      setSelectedQr("");
      setQrError("");

      setSearchTerm("");
      setError("");

      await signOut(auth);

      navigate("/login", {
        replace: true,
      });
    } catch (err) {
      setLoading(false);

      setError(
        err.message || "Unable to sign out."
      );
    }
  }

  // ----------------------------------------------
  // TICKET CARD
  // ----------------------------------------------

  function renderTicket(ticket) {
    const ticketIdentifier =
      getTicketIdentifier(ticket);

    const seatDetails = getSeatDetails(ticket);

    const homeTeam = displayText(
      ticket.homeTeam,
      "Home Team"
    );

    const awayTeam = displayText(
      ticket.awayTeam,
      "Away Team"
    );

    return (
      <article
        key={
          ticket.ticketId ||
          ticket.id ||
          ticketIdentifier
        }
        className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-lg transition hover:border-lime-400/40"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <span className="text-xs font-bold tracking-widest text-lime-400">
            MATCHDAY DIGITAL TICKET
          </span>

          <StatusBadge status={ticket.status} />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-7">
          <div className="flex min-w-0 flex-1 flex-col items-center text-center">
            {ticket.homeCrest ? (
              <img
                src={ticket.homeCrest}
                alt={homeTeam}
                className="mb-3 h-14 w-14 object-contain"
              />
            ) : (
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-lg font-bold text-lime-400">
                {homeTeam.slice(0, 2).toUpperCase()}
              </div>
            )}

            <h3 className="text-sm font-bold text-white">
              {homeTeam}
            </h3>
          </div>

          <span className="text-sm font-black text-lime-400">
            VS
          </span>

          <div className="flex min-w-0 flex-1 flex-col items-center text-center">
            {ticket.awayCrest ? (
              <img
                src={ticket.awayCrest}
                alt={awayTeam}
                className="mb-3 h-14 w-14 object-contain"
              />
            ) : (
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-lg font-bold text-lime-400">
                {awayTeam.slice(0, 2).toUpperCase()}
              </div>
            )}

            <h3 className="text-sm font-bold text-white">
              {awayTeam}
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-800 px-5 py-5 sm:grid-cols-2">
          <div className="flex items-center gap-3 text-slate-300">
            <CalendarDays
              size={17}
              className="text-lime-400"
            />

            <span className="text-sm">
              {formatDate(ticket.matchDate)}
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-300">
            <Clock
              size={17}
              className="text-lime-400"
            />

            <span className="text-sm">
              {getTicketKickoff(ticket)}
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-300 sm:col-span-2">
            <MapPin
              size={17}
              className="shrink-0 text-lime-400"
            />

            <span className="text-sm">
              {getTicketStadium(ticket)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-slate-800 bg-slate-950/60 px-5 py-4 text-center">
          {[
            ["GATE", seatDetails.gate],
            ["STAND", seatDetails.stand],
            ["SEAT", seatDetails.seat],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[10px] font-bold tracking-widest text-slate-500">
                {label}
              </p>

              <p className="mt-1 break-words text-lg font-bold text-white">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-slate-500">
              Ticket number
            </p>

            <p className="mt-1 break-all text-sm font-semibold text-white">
              {ticketIdentifier}
            </p>
          </div>

          <button
            type="button"
            onClick={() => openTicket(ticket)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-lime-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-lime-300"
          >
            <QrCode size={17} />
            View ticket
          </button>
        </div>
      </article>
    );
  }

  // ----------------------------------------------
  // OVERVIEW CONTENT
  // ----------------------------------------------

  function renderOverview() {
    const stats = [
      {
        label: "My Tickets",
        value: tickets.length,
        detail: "Digital tickets issued",
        icon: Ticket,
      },
      {
        label: "Upcoming Matches",
        value: upcomingTickets.length,
        detail: "Your next matchday experiences",
        icon: CalendarDays,
      },
      {
        label: "Completed Payments",
        value: completedPayments.length,
        detail: "Verified transactions",
        icon: Wallet,
      },
    ];

    return (
      <>
        {/* WELCOME SECTION */}
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-lime-950/50 p-6 sm:p-8">
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-bold tracking-[0.25em] text-lime-400">
              YOUR MATCHDAY ACCOUNT
            </p>

            <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl">
              Welcome back, {profile?.name?.split(" ")[0] || "Fan"}!
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">
              Your tickets, payments and upcoming football experiences, all in
              one place.
            </p>
          </div>

          <Ticket className="absolute -right-4 -bottom-8 h-44 w-44 rotate-12 text-lime-400/10" />
        </section>

        {/* STATISTICS */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-400">
                    {stat.label}
                  </span>

                  <Icon
                    className="text-lime-400"
                    size={21}
                  />
                </div>

                <p className="mt-5 text-3xl font-black text-white">
                  {stat.value}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {stat.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* UPCOMING TICKETS */}
        <section className="mb-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">
                Upcoming Match Tickets
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your next football experiences.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("tickets")}
              className="inline-flex items-center gap-1 text-sm font-semibold text-lime-400 hover:text-lime-300"
            >
              View all
              <ChevronRight size={16} />
            </button>
          </div>

          {upcomingTickets.length ? (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {upcomingTickets.slice(0, 2).map(renderTicket)}
            </div>
          ) : (
            <EmptyState
              icon={Ticket}
              title="No upcoming tickets"
              message="Your verified match tickets will appear here."
            />
          )}
        </section>

        {/* RECENT PAYMENTS */}
        <section>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">
                Recent Payments
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your latest payment activity.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("payments")}
              className="inline-flex items-center gap-1 text-sm font-semibold text-lime-400 hover:text-lime-300"
            >
              View history
              <ChevronRight size={16} />
            </button>
          </div>

          {payments.length ? (
            <PaymentList
              payments={payments.slice(0, 4)}
              displayText={displayText}
              formatDate={formatDate}
              formatMoney={formatMoney}
            />
          ) : (
            <EmptyState
              icon={Wallet}
              title="No payments yet"
              message="Your payment activity will appear here."
            />
          )}
        </section>
      </>
    );
  }

  // ----------------------------------------------
  // MY TICKETS
  // ----------------------------------------------

  function renderTickets() {
    return (
      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-white">
              My Tickets
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              All your MATCHDAY digital tickets in one place.
            </p>
          </div>

          <span className="rounded-full bg-lime-400/10 px-4 py-2 text-sm font-semibold text-lime-400">
            {tickets.length} tickets
          </span>
        </div>

        {/* SEARCH */}
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <Search size={18} className="text-slate-500" />

          <input
            type="text"
            placeholder="Search tickets, teams or stadiums..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
        </div>

        {/* TICKET RESULTS */}
        {filteredTickets.length ? (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filteredTickets.map(renderTicket)}
          </div>
        ) : (
          <EmptyState
            icon={Ticket}
            title="No tickets found"
            message="Your tickets will appear here after successful payment verification."
          />
        )}
      </section>
    );
  }

  // ----------------------------------------------
  // PAYMENT HISTORY
  // ----------------------------------------------

  function renderPayments() {
    return (
      <section>
        <div className="mb-6">
          <h1 className="text-2xl font-black text-white">
            Payment History
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Review your MATCHDAY transactions.
          </p>
        </div>

        {payments.length ? (
          <PaymentList
            payments={payments}
            showReceipt
            displayText={displayText}
            formatDate={formatDate}
            formatMoney={formatMoney}
          />
        ) : (
          <EmptyState
            icon={Wallet}
            title="No payment history"
            message="Your transactions will appear here."
          />
        )}
      </section>
    );
  }

  // ----------------------------------------------
  // ACTIVE TAB
  // ----------------------------------------------

  function renderActiveContent() {
    switch (activeTab) {
      case "tickets":
        return renderTickets();

      case "payments":
        return renderPayments();

      case "profile":
        return (
          <CustomerProfile
            profile={profile}
            displayText={displayText}
          />
        );

      default:
        return renderOverview();
    }
  }

  // ----------------------------------------------
  // LOADING SCREEN
  // ----------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-slate-950 text-slate-300">
        <LoaderCircle
          className="animate-spin text-lime-400"
          size={38}
        />

        <p className="text-sm">
          Loading your MATCHDAY dashboard...
        </p>
      </div>
    );
  }

  // ----------------------------------------------
  // MAIN DASHBOARD
  // ----------------------------------------------

  return (
    <div className="min-h-[calc(100vh-5rem)] w-full bg-slate-950 text-white">
      <div className="relative flex min-h-[calc(100vh-5rem)] w-full">

        {/* SIDEBAR */}
        <CustomerSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          mobileMenuOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          onSignOut={handleSignOut}
        />

        {/* MOBILE OVERLAY */}
        {mobileMenuOpen && (
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="fixed inset-0 z-40 bg-black/70 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">

          {/* DASHBOARD HEADER */}
          <CustomerHeader
            activeTab={activeTab}
            navigation={navigation}
            profile={profile}
            onOpenMenu={() => setMobileMenuOpen(true)}
          />

          {/* PAGE CONTENT */}
          <div className="mx-auto min-h-[calc(100vh-9rem)] max-w-[1600px] p-4 sm:p-8">

            {/* ERROR MESSAGE */}
            {error && (
              <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle size={19} />

                <span className="flex-1">
                  {error}
                </span>

                {auth.currentUser && (
                  <button
                    type="button"
                    onClick={() =>
                      loadDashboard(auth.currentUser)
                    }
                    className="font-bold text-white underline"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* ACTIVE PAGE */}
            {renderActiveContent()}

          </div>
        </main>
      </div>

      {/* ------------------------------------------
          TICKET DETAILS MODAL
      ------------------------------------------ */}

      {selectedTicket && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          onClick={closeTicket}
        >
          <div
            className="my-auto w-full max-w-xl rounded-3xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-widest text-lime-400">
                  MATCHDAY
                </p>

                <h2 className="mt-2 text-xl font-black text-white">
                  Digital Match Ticket
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Keep this ticket ready for matchday.
                </p>
              </div>

              <button
                type="button"
                onClick={closeTicket}
                className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:text-white"
                aria-label="Close ticket"
              >
                <span className="text-xl">&times;</span>
              </button>
            </div>

            {/* MATCH DETAILS */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
              <div className="text-center">
                <p className="text-lg font-black text-white">
                  {displayText(
                    selectedTicket.homeTeam,
                    "Home Team"
                  )}
                </p>

                <p className="my-1 text-sm font-black text-lime-400">
                  VS
                </p>

                <p className="text-lg font-black text-white">
                  {displayText(
                    selectedTicket.awayTeam,
                    "Away Team"
                  )}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800 pt-5 text-sm">
                <div>
                  <p className="text-xs text-slate-500">
                    Match date
                  </p>

                  <p className="mt-1 text-white">
                    {formatDate(selectedTicket.matchDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Kickoff
                  </p>

                  <p className="mt-1 text-white">
                    {getTicketKickoff(selectedTicket)}
                  </p>
                </div>

                <div className="col-span-2">
                  <p className="text-xs text-slate-500">
                    Stadium
                  </p>

                  <p className="mt-1 text-white">
                    {getTicketStadium(selectedTicket)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Stand
                  </p>

                  <p className="mt-1 text-white">
                    {getSeatDetails(selectedTicket).stand}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Seat
                  </p>

                  <p className="mt-1 text-white">
                    {getSeatDetails(selectedTicket).seat}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Gate
                  </p>

                  <p className="mt-1 text-white">
                    {getSeatDetails(selectedTicket).gate}
                  </p>
                </div>

                <div className="col-span-2">
                  <p className="text-xs text-slate-500">
                    Ticket number
                  </p>

                  <p className="mt-1 break-all font-semibold text-white">
                    {getTicketIdentifier(selectedTicket)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-center">
                <StatusBadge status={selectedTicket.status} />
              </div>
            </div>

            {/* SECURE QR CODE */}
            <div className="mt-6 rounded-2xl border border-slate-700 bg-white p-5 text-center">
              {selectedQr ? (
                <img
                  src={selectedQr}
                  alt="Secure MATCHDAY ticket QR code"
                  className="mx-auto h-48 w-48"
                />
              ) : qrError ? (
                <div className="py-5">
                  <AlertCircle
                    size={35}
                    className="mx-auto text-red-500"
                  />

                  <p className="mt-3 text-sm font-semibold text-red-600">
                    QR code unavailable
                  </p>

                  <p className="mt-2 text-xs text-slate-600">
                    {qrError}
                  </p>
                </div>
              ) : (
                <LoaderCircle
                  className="mx-auto animate-spin text-slate-700"
                  size={38}
                />
              )}

              <p className="mt-3 text-xs font-semibold text-slate-600">
                Scan this code using the MATCHDAY ticket validation system.
              </p>
            </div>

            {/* DOWNLOAD PDF */}
            <button
              type="button"
              disabled={downloading || !selectedQr}
              onClick={() => downloadTicket(selectedTicket)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 py-4 text-sm font-black text-slate-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloading ? (
                <LoaderCircle
                  className="animate-spin"
                  size={19}
                />
              ) : (
                <Download size={19} />
              )}

              {downloading
                ? "Preparing ticket..."
                : "Download PDF Ticket"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
