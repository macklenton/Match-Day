
import { Link } from "react-router-dom";
import { MapPin, Clock } from "lucide-react";
import { upcomingFixtures } from "../../data/matchesData";
import TeamLogo from "./TeamLogo";

// Stadium details matching the IDs in matchesData.js
const stadiums = {
  nyayo: {
    name: "Nyayo National Stadium",
    location: "Nairobi",
  },
  kasarani: {
    name: "Moi International Sports Centre",
    location: "Kasarani, Nairobi",
  },
  talanta: {
    name: "Talanta Sports City",
    location: "Jamhuri, Nairobi",
  },
};

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function UpcomingMatches() {
  const today = getTodayDate();

  // Find scheduled fixtures after today
  const futureFixtures = upcomingFixtures.filter(
    (match) => match.date > today
  );

  // Find the earliest upcoming gameweek
  const currentGameweek = futureFixtures.reduce((earliest, match) => {
    if (earliest === null || match.matchday < earliest) {
      return match.matchday;
    }

    return earliest;
  }, null);

  // Display fixtures belonging to that gameweek
  const gameweekMatches = futureFixtures.filter(
    (match) => match.matchday === currentGameweek
  );

  function formatMatchDate(date) {
    return new Date(`${date}T12:00:00`).toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }

  return (
    <section className="bg-[#090B10] px-4 py-12 text-white md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">

        {/* Heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#C6F36B]">
            Don't miss the action
          </p>

          <h2 className="text-2xl font-bold md:text-3xl">
            Upcoming Matches
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            {currentGameweek
              ? `Matchday ${currentGameweek} fixtures`
              : "No upcoming gameweek fixtures"}
          </p>
        </div>

        {/* Fixtures */}
        {gameweekMatches.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

            {gameweekMatches.map((match) => {
              const stadium = stadiums[match.stadiumId];

              return (
                <div
                  key={match.id}
                  className="rounded-2xl border border-[#303846] bg-[#181E29] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#C6F36B] hover:shadow-lg hover:shadow-black/20"
                >

                  {/* Matchday and date */}
                  <div className="mb-6 flex items-center justify-between">
                    <span className="rounded-full bg-[#C6F36B]/10 px-3 py-1 text-xs font-semibold text-[#C6F36B]">
                      Matchday {match.matchday}
                    </span>

                    <span className="text-sm text-gray-400">
                      {formatMatchDate(match.date)}
                    </span>
                  </div>

                  {/* Teams and logos */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">

                    {/* Home team */}
                    <div className="flex min-w-0 flex-col items-center text-center">
                      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#303846] bg-[#202938] p-2 transition duration-300 hover:border-[#C6F36B]">
                        <TeamLogo
                          teamName={match.homeTeam}
                          size={48}
                        />
                      </div>

                      <h3 className="text-sm font-bold leading-5 md:text-base">
                        {match.homeTeam}
                      </h3>

                      <span className="mt-1 text-[10px] uppercase tracking-wider text-gray-500">
                        Home
                      </span>
                    </div>

                    {/* VS */}
                    <div className="flex flex-col items-center">
                      <span className="text-sm font-black text-[#C6F36B]">
                        VS
                      </span>

                      <span className="mt-1 text-[9px] uppercase tracking-widest text-gray-500">
                        Kickoff
                      </span>
                    </div>

                    {/* Away team */}
                    <div className="flex min-w-0 flex-col items-center text-center">
                      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#303846] bg-[#202938] p-2 transition duration-300 hover:border-[#C6F36B]">
                        <TeamLogo
                          teamName={match.awayTeam}
                          size={48}
                        />
                      </div>

                      <h3 className="text-sm font-bold leading-5 md:text-base">
                        {match.awayTeam}
                      </h3>

                      <span className="mt-1 text-[10px] uppercase tracking-wider text-gray-500">
                        Away
                      </span>
                    </div>

                  </div>

                  {/* Stadium information */}
                  <div className="mt-6 rounded-xl border border-[#303846] bg-[#11151D] p-3">
                    <div className="flex items-start gap-3">
                      <MapPin
                        size={18}
                        className="mt-0.5 shrink-0 text-[#C6F36B]"
                      />

                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-gray-500">
                          Match Venue
                        </p>

                        <p className="mt-1 text-sm font-semibold text-white">
                          {stadium?.name || "Venue to be confirmed"}
                        </p>

                        {stadium && (
                          <p className="mt-1 text-xs text-gray-400">
                            {stadium.location}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Match footer */}
                  <div className="mt-5 flex items-center justify-between border-t border-[#303846] pt-4">
                    <div>
                      <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-gray-500">
                        <Clock size={12} />
                        Kickoff time
                      </p>

                      <span className="text-sm font-semibold text-gray-300">
                        {match.time && match.time !== "TBD"
                          ? match.time
                          : "Time TBC"}
                      </span>
                    </div>

                    {stadium ? (
                      <Link
                        to="/stadiums"
                        state={{
                          match,
                          stadiumId: match.stadiumId,
                        }}
                        className="rounded-lg bg-[#C6F36B] px-4 py-2 text-sm font-bold text-black transition hover:bg-[#b5e653]"
                      >
                        Book Ticket
                      </Link>
                    ) : (
                      <button
                        disabled
                        className="cursor-not-allowed rounded-lg bg-gray-700 px-4 py-2 text-sm font-bold text-gray-400"
                      >
                        Venue TBC
                      </button>
                    )}
                  </div>

                </div>
              );
            })}

          </div>
        ) : (
          <div className="rounded-xl border border-[#303846] bg-[#181E29] px-5 py-12 text-center">
            <h3 className="text-lg font-bold">
              No upcoming matches
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              Check Explore Matches for other gameweeks.
            </p>
          </div>
        )}

        {/* Explore all fixtures */}
        <div className="mt-8 text-center">
          <Link
            to="/explore-matches"
            className="inline-block rounded-lg border border-[#C6F36B] px-6 py-3 font-semibold text-[#C6F36B] transition hover:bg-[#C6F36B] hover:text-black"
          >
            Explore All Matches
          </Link>
        </div>

      </div>
    </section>
  );
}

export default UpcomingMatches;
