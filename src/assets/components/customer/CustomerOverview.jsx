
import {
  Ticket,
  CalendarDays,
  CheckCircle2,
  Wallet,
  Clock,
  MapPin,
  ArrowRight,
  Activity,
} from "lucide-react";

import StatusBadge from "./StatusBadge";

export default function CustomerOverview({
  profile,
  tickets = [],
  payments = [],
  onNavigate,
}) {
  const customerName =
    profile?.name?.trim()?.split(" ")[0] || "Fan";

  const upcomingTickets = tickets.filter(
    (ticket) =>
      ["active", "confirmed", "paid"].includes(
        String(ticket.status || "").toLowerCase()
      )
  );

  const completedTickets = tickets.filter(
    (ticket) =>
      ["used", "completed"].includes(
        String(ticket.status || "").toLowerCase()
      )
  );

  const totalSpent = payments
    .filter(
      (payment) =>
        ["paid", "completed", "successful"].includes(
          String(payment.status || "").toLowerCase()
        )
    )
    .reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

  const statistics = [
    {
      label: "Total Tickets",
      value: tickets.length,
      icon: Ticket,
      iconStyle: "bg-lime-400/10 text-lime-400",
    },
    {
      label: "Upcoming Matches",
      value: upcomingTickets.length,
      icon: CalendarDays,
      iconStyle: "bg-blue-400/10 text-blue-400",
    },
    {
      label: "Completed Matches",
      value: completedTickets.length,
      icon: CheckCircle2,
      iconStyle: "bg-emerald-400/10 text-emerald-400",
    },
    {
      label: "Total Spent",
      value: `KES ${totalSpent.toLocaleString("en-KE")}`,
      icon: Wallet,
      iconStyle: "bg-purple-400/10 text-purple-400",
    },
  ];

  const recentActivity = [
    ...tickets.map((ticket) => ({
      id: ticket.id || ticket.ticketId || ticket.bookingReference,
      type: "ticket",
      title: "Match ticket",
      description:
        ticket.matchName ||
        ticket.match?.name ||
        ticket.fixture ||
        "Football match booking",
      status: ticket.status,
      date:
        ticket.createdAt ||
        ticket.purchaseDate ||
        ticket.bookingDate,
    })),

    ...payments.map((payment) => ({
      id: payment.id || payment.paymentId,
      type: "payment",
      title: "Payment activity",
      description:
        payment.reference ||
        payment.bookingReference ||
        "Ticket payment",
      status: payment.status,
      date:
        payment.createdAt ||
        payment.updatedAt ||
        payment.paymentDate,
    })),
  ]
    .filter((activity) => activity.id)
    .sort((a, b) => {
      const dateA = new Date(a.date || 0).getTime();
      const dateB = new Date(b.date || 0).getTime();

      return dateB - dateA;
    })
    .slice(0, 5);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate =
      typeof date?.toDate === "function"
        ? date.toDate()
        : new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-8">

      {/* WELCOME SECTION */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 p-6 sm:p-8">

        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-lime-400/10 blur-3xl" />

        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 text-sm font-semibold text-lime-400">
            YOUR MATCHDAY EXPERIENCE
          </p>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Welcome back, {customerName}!
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">
            Your next football experience is just around the
            corner. Manage your tickets, track your payments
            and get ready for matchday.
          </p>

          <button
            type="button"
            onClick={() => onNavigate?.("tickets")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-lime-300"
          >
            View My Tickets
            <ArrowRight size={17} />
          </button>
        </div>
      </section>

      {/* STATISTICS */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-white">
            Dashboard Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            A quick summary of your MATCHDAY activity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-400">
                    {stat.label}
                  </p>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconStyle}`}
                  >
                    <Icon size={21} />
                  </div>
                </div>

                <h3 className="mt-5 text-2xl font-black text-white">
                  {stat.value}
                </h3>
              </div>
            );
          })}
        </div>
      </section>

      {/* RECENT ACTIVITY */}
      <section>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Recent Activity
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your latest ticket and payment updates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.("payments")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-lime-400 transition hover:text-lime-300"
          >
            View Payments
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

          {recentActivity.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-slate-500">
                <Activity size={26} />
              </div>

              <h3 className="font-bold text-white">
                No Recent Activity
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Your ticket bookings and payment activities
                will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {recentActivity.map((activity) => (
                <div
                  key={`${activity.type}-${activity.id}`}
                  className="flex flex-col gap-4 p-5 transition hover:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-lime-400">
                      {activity.type === "ticket" ? (
                        <Ticket size={20} />
                      ) : (
                        <Wallet size={20} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white">
                        {activity.title}
                      </h3>

                      <p className="mt-1 truncate text-sm text-slate-400">
                        {activity.description}
                      </p>

                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                        <Clock size={13} />
                        {formatDate(activity.date)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <StatusBadge status={activity.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
