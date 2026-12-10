
const { db } = require("../firebaseAdmin");

const COLLECTIONS = {
  MATCHES: "matches",
  BOOKINGS: "bookings",
  TICKETS: "tickets",
  PAYMENTS: "payments",
  ISSUES: "customerIssues",
};

const TOP_LIMIT = 5;
const ISSUE_CONTEXT_LIMIT = 30;

function comparePerformance(a, b, field) {
  return (
    b[field] - a[field] ||
    a.homeTeam.localeCompare(b.homeTeam)
  );
}

function issueDateToIso(value) {
  if (!value) return null;

  if (typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    const parsed = new Date(value);

    return Number.isNaN(parsed.getTime())
      ? null
      : parsed.toISOString();
  }

  return null;
}

function redactContactDetails(message) {
  return String(message || "")
    .replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      "[email redacted]"
    )
    .replace(
      /(?:\+?254|0)\s?\d{3}[\s-]?\d{3}[\s-]?\d{3}\b/g,
      "[phone redacted]"
    )
    .slice(0, 1200);
}

async function getMatchAnalytics() {
  const [
    matchesSnapshot,
    bookingsSnapshot,
    ticketsSnapshot,
    paymentsSnapshot,
  ] = await Promise.all([
    db.collection(COLLECTIONS.MATCHES).get(),
    db.collection(COLLECTIONS.BOOKINGS).get(),
    db.collection(COLLECTIONS.TICKETS).get(),
    db
      .collection(COLLECTIONS.PAYMENTS)
      .where("status", "==", "awaiting_verification")
      .get(),
  ]);

  const matchPerformance = new Map();

  matchesSnapshot.docs.forEach((doc) => {
    const match = doc.data();

    matchPerformance.set(doc.id, {
      matchId: doc.id,
      homeTeam: match.homeTeam || "Unknown",
      awayTeam: match.awayTeam || "Unknown",
      date: match.date || null,
      time: match.time || null,
      matchday: Number.isSafeInteger(Number(match.matchday))
        ? Number(match.matchday)
        : null,
      status: match.status || "unknown",
      totalBookings: 0,
      confirmedBookings: 0,
      ticketsSold: 0,
      ticketRevenueKES: 0,
    });
  });

  bookingsSnapshot.docs.forEach((doc) => {
    const booking = doc.data();
    const match = matchPerformance.get(booking.matchId);

    if (!match) return;

    match.totalBookings += 1;

    if (booking.status === "confirmed") {
      match.confirmedBookings += 1;
    }
  });

  ticketsSnapshot.docs.forEach((doc) => {
    const ticket = doc.data();

    if (ticket.status !== "valid") return;

    const match = matchPerformance.get(ticket.matchId);

    if (!match) return;

    match.ticketsSold += 1;

    const amount = Number(ticket.amount);

    if (Number.isFinite(amount) && amount > 0) {
      match.ticketRevenueKES += amount;
    }
  });

  const performance = Array.from(matchPerformance.values());

  const highestSellingMatches = [...performance]
    .sort((a, b) => comparePerformance(a, b, "ticketsSold"))
    .slice(0, TOP_LIMIT);

  const lowestSellingMatches = [...performance]
    .sort(
      (a, b) =>
        a.ticketsSold - b.ticketsSold ||
        a.homeTeam.localeCompare(b.homeTeam)
    )
    .slice(0, TOP_LIMIT);

  const highestBookedMatches = [...performance]
    .sort((a, b) => comparePerformance(a, b, "totalBookings"))
    .slice(0, TOP_LIMIT);

  const matchdayMap = new Map();

  performance.forEach((match) => {
    if (match.matchday === null) return;

    if (!matchdayMap.has(match.matchday)) {
      matchdayMap.set(match.matchday, {
        matchday: match.matchday,
        matches: 0,
        totalBookings: 0,
        confirmedBookings: 0,
        ticketsSold: 0,
        ticketRevenueKES: 0,
      });
    }

    const group = matchdayMap.get(match.matchday);

    group.matches += 1;
    group.totalBookings += match.totalBookings;
    group.confirmedBookings += match.confirmedBookings;
    group.ticketsSold += match.ticketsSold;
    group.ticketRevenueKES += match.ticketRevenueKES;
  });

  const matchdayPerformance = Array.from(matchdayMap.values()).sort(
    (a, b) => a.matchday - b.matchday
  );

  const totalTicketRevenueKES = performance.reduce(
    (total, match) => total + match.ticketRevenueKES,
    0
  );

  const totalValidTicketsSold = performance.reduce(
    (total, match) => total + match.ticketsSold,
    0
  );

  const confirmedBookings = bookingsSnapshot.docs.filter(
    (doc) => doc.data().status === "confirmed"
  ).length;

  return {
    generatedAt: new Date().toISOString(),

    totals: {
      totalMatches: matchesSnapshot.size,
      totalBookings: bookingsSnapshot.size,
      confirmedBookings,
      ticketsSold: totalValidTicketsSold,
      ticketRevenueKES: totalTicketRevenueKES,
      paymentsAwaitingVerification: paymentsSnapshot.size,
    },

    highestSellingMatches,
    lowestSellingMatches,
    highestBookedMatches,
    matchdayPerformance,
  };
}

async function getCustomerIssueAnalytics() {
  const snapshot = await db
    .collection(COLLECTIONS.ISSUES)
    .get();

  const issues = snapshot.docs.map((doc) => doc.data());

  const summary = {
    total: issues.length,
    unresolved: issues.filter(
      (issue) => issue.status !== "resolved"
    ).length,
    resolved: issues.filter(
      (issue) => issue.status === "resolved"
    ).length,
    urgent: issues.filter(
      (issue) =>
        issue.priority === "urgent" &&
        issue.status !== "resolved"
    ).length,
  };

  const categoryCounts = {};
  const priorityCounts = {};

  issues.forEach((issue) => {
    const category = issue.category || "other";
    const priority = issue.priority || "normal";

    categoryCounts[category] =
      (categoryCounts[category] || 0) + 1;

    priorityCounts[priority] =
      (priorityCounts[priority] || 0) + 1;
  });

  const byCategory = Object.entries(categoryCounts).map(
    ([category, count]) => ({ category, count })
  );

  const byPriority = Object.entries(priorityCounts).map(
    ([priority, count]) => ({ priority, count })
  );

  const unresolvedIssues = issues
    .filter((issue) => issue.status !== "resolved")
    .map((issue) => ({
      subject: String(issue.subject || "No subject").slice(0, 120),
      category: issue.category || "other",
      priority: issue.priority || "normal",
      status: issue.status || "open",
      createdAt: issueDateToIso(issue.createdAt),
      message: redactContactDetails(issue.message),
    }))
    .sort((a, b) => {
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });

  return {
    generatedAt: new Date().toISOString(),
    summary,
    byCategory,
    byPriority,
    unresolvedIssues: unresolvedIssues.slice(
      0,
      ISSUE_CONTEXT_LIMIT
    ),
    unresolvedIssuesIncluded: Math.min(
      unresolvedIssues.length,
      ISSUE_CONTEXT_LIMIT
    ),
    unresolvedIssuesOmitted: Math.max(
      unresolvedIssues.length - ISSUE_CONTEXT_LIMIT,
      0
    ),
  };
}

module.exports = {
  getMatchAnalytics,
  getCustomerIssueAnalytics,
};
