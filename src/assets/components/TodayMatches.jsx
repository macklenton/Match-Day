import { Link } from "react-router-dom";
import { matches } from "../../data/matchesData";

// Returns today's date in YYYY-MM-DD format using the user's local date
function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function TodayMatches() {
  const today = getTodayDate();

  const todayMatches = matches.filter(
    (match) =>
      match.status === "scheduled" &&
      match.date === today
  );

  // Don't render this section when there are no matches today
  if (todayMatches.length === 0) {
    return null;
  }

  return (
    <section className="bg-[#090B10] px-4 py-12 text-white md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">

        <div className="mb-6 flex items-center gap-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-red-500"></span>

          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#C6F36B]">
              Matchday
            </p>

            <h2 className="text-2xl font-bold md:text-3xl">
              Today's Matches
            </h2>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {todayMatches.map((match) => (
            <div
              key={match.id}
              className="rounded-2xl border border-[#303846] bg-[#181E29] p-5 md:p-6"
            >
              <div className="mb-6 flex items-center justify-between">
                <span className="rounded-full bg-[#C6F36B]/10 px-3 py-1 text-xs font-semibold text-[#C6F36B]">
                  Matchday {match.matchday}
                </span>

                <span className="text-sm text-gray-400">
                  {match.time || "Time TBC"}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
                <h3 className="text-sm font-bold md:text-lg">
                  {match.homeTeam}
                </h3>

                <span className="text-sm font-bold text-gray-500">
                  VS
                </span>

                <h3 className="text-sm font-bold md:text-lg">
                  {match.awayTeam}
                </h3>
              </div>

              <div className="mt-6 border-t border-[#303846] pt-5">
                <Link
                  to="/seat-selection"
                  state={{ match }}
                  className="block w-full rounded-lg bg-[#C6F36B] px-5 py-3 text-center font-bold text-black transition hover:bg-[#b5e653]"
                >
                  Book Ticket
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TodayMatches;