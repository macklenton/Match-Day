
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  MapPin,
} from "lucide-react";

import TeamLogo from "../TeamLogo";

import {
  matches,
  gameweeks,
  getCurrentGameweek,
} from "../../../data/matchesData";

import { stadiums } from "../stadiums/StadiumShowcase";

function MatchdayFixtures() {
  // Get today's date in YYYY-MM-DD format
  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  // Automatically select the current gameweek
  const [selectedGameweek, setSelectedGameweek] = useState(
    () => getCurrentGameweek()
  );

  // Update the selected gameweek when the data changes
  useEffect(() => {
    setSelectedGameweek(getCurrentGameweek());
  }, []);

  // Get fixtures for the selected gameweek
  const gameweekMatches = useMemo(() => {
    return matches
      .filter((match) => match.matchday === selectedGameweek)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [selectedGameweek]);

  // Find selected gameweek position
  const currentIndex = gameweeks.indexOf(selectedGameweek);

  // Previous gameweek
  const goToPrevious = () => {
    if (currentIndex > 0) {
      setSelectedGameweek(gameweeks[currentIndex - 1]);
    }
  };

  // Next gameweek
  const goToNext = () => {
    if (currentIndex < gameweeks.length - 1) {
      setSelectedGameweek(gameweeks[currentIndex + 1]);
    }
  };

  // Format match dates
  const formatDate = (date) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  // Count completed and upcoming matches
  const finishedCount = gameweekMatches.filter(
    (match) => match.status === "finished"
  ).length;

  const scheduledCount = gameweekMatches.filter(
    (match) => match.status === "scheduled"
  ).length;

  // Group fixtures by date
  const matchesByDate = gameweekMatches.reduce((groups, match) => {
    if (!groups[match.date]) {
      groups[match.date] = [];
    }

    groups[match.date].push(match);
    return groups;
  }, {});

  return (
    <section
      id="fixtures"
      className="bg-[#090B10] px-5 py-16 text-white md:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-7xl">

        {/* Section heading */}
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#C6F36B]">
            The fixtures
          </p>

          <h2 className="text-3xl font-black uppercase md:text-4xl">
            Season <span className="text-[#C6F36B]">Fixtures</span>
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-gray-400">
            Follow every gameweek, check completed results and discover upcoming
            Kenyan football matches.
          </p>
        </div>

        {/* Gameweek navigation */}
        <div className="mb-8 flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-[#11151D] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
              Browse gameweeks
            </p>

            <h3 className="mt-1 text-2xl font-black">
              Gameweek {selectedGameweek}
              <span className="ml-2 text-sm font-medium text-gray-500">
                of 34
              </span>
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goToPrevious}
              disabled={currentIndex <= 0}
              aria-label="Previous gameweek"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 text-white transition hover:border-[#C6F36B] hover:bg-[#C6F36B] hover:text-black disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={22} />
            </button>

            <span className="min-w-24 text-center text-sm font-bold text-[#C6F36B]">
              {currentIndex + 1} / {gameweeks.length}
            </span>

            <button
              type="button"
              onClick={goToNext}
              disabled={currentIndex === gameweeks.length - 1}
              aria-label="Next gameweek"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 text-white transition hover:border-[#C6F36B] hover:bg-[#C6F36B] hover:text-black disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>

        {/* Gameweek summary */}
        <div className="mb-6 flex flex-wrap gap-5 text-xs font-semibold text-gray-400">
          <span>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#C6F36B]"></span>
            {finishedCount} Completed
          </span>

          <span>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-orange-400"></span>
            {scheduledCount} Upcoming
          </span>
        </div>

        {/* Fixtures grouped by date */}
        <div className="space-y-8">
          {Object.entries(matchesByDate).map(([date, dateMatches]) => (
            <div key={date}>

              {/* Date heading */}
              <div className="mb-4 flex items-center gap-3">
                <CalendarDays size={18} className="text-[#C6F36B]" />

                <h4 className="text-sm font-bold uppercase tracking-wider">
                  {formatDate(date)}
                </h4>

                <div className="h-px flex-1 bg-white/10"></div>
              </div>

              {/* Match cards */}
              <div className="grid gap-4 md:grid-cols-2">
                {dateMatches.map((match) => {
                  const isFinished = match.status === "finished";

                  // Find the stadium assigned to this fixture
                  const stadium = stadiums.find(
                    (item) => item.id === match.stadiumId
                  );

                  return (
                    <div
                      key={match.id}
                      className="rounded-xl border border-white/10 bg-[#11151D] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#C6F36B]/50 hover:shadow-lg hover:shadow-black/20"
                    >

                      {/* Match status and time */}
                      <div className="mb-6 flex items-center justify-between">
                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            isFinished
                              ? "bg-white/10 text-gray-400"
                              : "bg-orange-400/10 text-orange-400"
                          }`}
                        >
                          {isFinished ? "Full Time" : "Upcoming"}
                        </span>

                        <span className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                          <Clock size={14} />
                          {isFinished ? "FT" : match.time || "Time TBA"}
                        </span>
                      </div>

                      {/* Teams, logos and scores */}
                      <div className="flex items-center justify-between gap-2">

                        {/* Home team */}
                        <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-[#1C2430] p-2">
                            <TeamLogo
                              teamName={match.homeTeam}
                              size={48}
                            />
                          </div>

                          <h5 className="text-sm font-bold leading-5">
                            {match.homeTeam}
                          </h5>
                        </div>

                        {/* Match score */}
                        <div className="flex min-w-20 flex-col items-center">
                          {isFinished ? (
                            <span className="text-2xl font-black tabular-nums">
                              {match.homeScore} - {match.awayScore}
                            </span>
                          ) : (
                            <span className="text-sm font-black text-gray-500">
                              VS
                            </span>
                          )}

                          <span className="mt-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                            {isFinished ? "Result" : "Kick Off"}
                          </span>
                        </div>

                        {/* Away team */}
                        <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-[#1C2430] p-2">
                            <TeamLogo
                              teamName={match.awayTeam}
                              size={48}
                            />
                          </div>

                          <h5 className="text-sm font-bold leading-5">
                            {match.awayTeam}
                          </h5>
                        </div>

                      </div>

                      {/* Stadium information */}
                      <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-gray-400">
                        <MapPin size={14} className="shrink-0 text-[#C6F36B]" />
                        <span>
                          {stadium
                            ? stadium.name
                            : "Venue not confirmed"}
                        </span>
                      </div>

                      {/* Match footer */}
                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                        <span className="text-[11px] text-gray-500">
                          Matchday {match.matchday}
                        </span>

                        {!isFinished && (
                          stadium ? (
                            <Link
                              to="/stadiums"
                              state={{
                                match,
                                stadiumId: match.stadiumId,
                              }}
                              className="rounded-lg bg-[#C6F36B] px-4 py-2 text-xs font-bold text-black transition hover:bg-[#b5e653]"
                            >
                              Get Tickets
                            </Link>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="cursor-not-allowed rounded-lg bg-white/10 px-4 py-2 text-xs font-bold text-gray-500"
                            >
                              Venue TBC
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Empty state */}
        {gameweekMatches.length === 0 && (
          <div className="rounded-xl border border-white/10 bg-[#11151D] px-5 py-16 text-center">
            <CalendarDays
              className="mx-auto mb-4 text-gray-500"
              size={35}
            />

            <h3 className="text-lg font-bold">
              No fixtures available
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              There are currently no matches listed for this gameweek.
            </p>
          </div>
        )}

      </div>
    </section>
  );
}

export default MatchdayFixtures;
