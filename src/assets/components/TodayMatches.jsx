
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

import { getMatches, getStadiums } from "../firebase/matchService";
import TeamLogo from "./TeamLogo";

// Get today's date using the Kenya timezone
function getTodayDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;

  return `${year}-${month}-${day}`;
}

function TodayMatches() {
  const [matches, setMatches] = useState([]);
  const [stadiums, setStadiums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch matches and stadiums from Firestore
  useEffect(() => {
    async function loadTodayMatches() {
      try {
        setLoading(true);
        setError("");

        const [matchesData, stadiumsData] = await Promise.all([
          getMatches(),
          getStadiums(),
        ]);

        setMatches(matchesData);
        setStadiums(stadiumsData);
      } catch (err) {
        console.error("Error loading today's matches:", err);
        setError("We couldn't load today's matches. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadTodayMatches();
  }, []);

  const today = getTodayDate();

  // Get today's scheduled fixtures
  const todayMatches = matches
    .filter(
      (match) =>
        match.status === "scheduled" &&
        match.date === today
    )
    .sort((a, b) => {
      return (a.time || "").localeCompare(b.time || "");
    });

  // Find a stadium using its Firestore document ID
  function getStadium(stadiumId) {
    if (!stadiumId) return null;

    return stadiums.find((stadium) => stadium.id === stadiumId);
  }

  // Format today's date
  const formattedToday = new Date(
    `${today}T12:00:00`
  ).toLocaleDateString("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Africa/Nairobi",
  });

  // Loading state
  if (loading) {
    return (
      <section className="bg-[#090B10] px-4 py-12 text-white md:px-10 lg:px-16">
        <div className="mx-auto max-w-7xl rounded-xl border border-[#303846] bg-[#181E29] px-5 py-12 text-center">
          <p className="text-sm text-gray-400">
            Loading today's matches...
          </p>
        </div>
      </section>
    );
  }

  // Error state
  if (error) {
    return (
      <section className="bg-[#090B10] px-4 py-12 text-white md:px-10 lg:px-16">
        <div className="mx-auto max-w-7xl rounded-xl border border-red-500/30 bg-[#181E29] px-5 py-12 text-center">
          <h3 className="text-lg font-bold text-red-400">
            Unable to load today's matches
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            {error}
          </p>
        </div>
      </section>
    );
  }

  // Don't render this section when there are no matches today
  if (todayMatches.length === 0) {
    return null;
  }

  return (
    <section className="bg-[#090B10] px-4 py-12 text-white md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">

        {/* Section heading */}
        <div className="mb-8 flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75"></span>
            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500"></span>
          </span>

          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#C6F36B]">
              Matchday
            </p>

            <h2 className="text-2xl font-bold md:text-3xl">
              Today's Matches
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              {formattedToday} · {todayMatches.length}{" "}
              {todayMatches.length === 1 ? "fixture" : "fixtures"}
            </p>
          </div>
        </div>

        {/* Today's fixtures */}
        <div className="grid gap-5 md:grid-cols-2">

          {todayMatches.map((match) => {
            const stadium = getStadium(match.stadiumId);

            return (
              <div
                key={match.id}
                className="rounded-2xl border border-[#303846] bg-[#181E29] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#C6F36B]/60 hover:shadow-lg hover:shadow-black/20 md:p-6"
              >

                {/* Matchday and time */}
                <div className="mb-6 flex items-center justify-between">
                  <span className="rounded-full bg-[#C6F36B]/10 px-3 py-1 text-xs font-semibold text-[#C6F36B]">
                    Matchday {match.matchday}
                  </span>

                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-400">
                    <span className="h-2 w-2 rounded-full bg-orange-400"></span>
                    {match.time && match.time !== "TBD"
                      ? match.time
                      : "Time TBC"}
                  </span>
                </div>

                {/* Teams and logos */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">

                  {/* Home team */}
                  <div className="flex min-w-0 flex-col items-center text-center">
                    <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#303846] bg-[#202938] p-2 transition hover:border-[#C6F36B]">
                      <TeamLogo
                        teamName={match.homeTeam}
                        size={48}
                      />
                    </div>

                    <h3 className="text-sm font-bold leading-5 md:text-lg">
                      {match.homeTeam}
                    </h3>

                    <span className="mt-1 text-[10px] font-medium uppercase tracking-widest text-gray-500">
                      Home
                    </span>
                  </div>

                  {/* VS */}
                  <div className="flex flex-col items-center">
                    <span className="text-sm font-black text-[#C6F36B]">
                      VS
                    </span>

                    <span className="mt-1 text-[9px] uppercase tracking-widest text-gray-500">
                      Matchday
                    </span>
                  </div>

                  {/* Away team */}
                  <div className="flex min-w-0 flex-col items-center text-center">
                    <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#303846] bg-[#202938] p-2 transition hover:border-[#C6F36B]">
                      <TeamLogo
                        teamName={match.awayTeam}
                        size={48}
                      />
                    </div>

                    <h3 className="text-sm font-bold leading-5 md:text-lg">
                      {match.awayTeam}
                    </h3>

                    <span className="mt-1 text-[10px] font-medium uppercase tracking-widest text-gray-500">
                      Away
                    </span>
                  </div>

                </div>

                {/* Stadium information */}
                <div className="mt-5 flex items-center gap-2 border-t border-[#303846] pt-4 text-xs text-gray-400">
                  <MapPin
                    size={15}
                    className="shrink-0 text-[#C6F36B]"
                  />

                  <span>
                    {stadium
                      ? stadium.name
                      : "Venue not confirmed"}
                  </span>
                </div>

                {/* Booking button */}
                <div className="mt-4 border-t border-[#303846] pt-5">
                  {stadium ? (
                    <Link
                      to="/stadiums"
                      state={{
                        match,
                        stadiumId: match.stadiumId,
                      }}
                      className="block w-full rounded-lg bg-[#C6F36B] px-5 py-3 text-center font-bold text-black transition hover:bg-[#b5e653]"
                    >
                      Book Ticket
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="block w-full cursor-not-allowed rounded-lg bg-white/10 px-5 py-3 text-center font-bold text-gray-500"
                    >
                      Venue TBC
                    </button>
                  )}
                </div>

              </div>
            );
          })}

        </div>
      </div>
    </section>
  );
}

export default TodayMatches;
