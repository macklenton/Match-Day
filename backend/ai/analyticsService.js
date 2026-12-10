
const { db } = require("../firebaseAdmin");

const COLLECTIONS = {
  MATCHES: "matches",
  BOOKINGS: "bookings",
  TICKETS: "tickets",
  PAYMENTS: "payments",
};

const TOP_LIMIT = 5;

function comparePerformance(a, b, field) {
  return (
    b[field] - a[field] ||
    a.homeTeam.localeCompare(b.homeTeam)
  );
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

  // Create a performance record for every match.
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

  // Count bookings against their corresponding matches.
  bookingsSnapshot.docs.forEach((doc) => {
    const booking = doc.data();
    const match = matchPerformance.get(booking.matchId);

    if (!match) return;

    match.totalBookings += 1;

    if (booking.status === "confirmed") {
      match.confirmedBookings += 1;
    }
  });

  // Only valid, issued tickets count as sales.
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

  // Group match performance by the official competition matchday.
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

module.exports = {
  getMatchAnalytics,
};
