
import {
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Trophy,
} from "lucide-react";

export default function MatchList({
  matches = [],
  stadiums = [],
  loading = false,
  search = "",
  onEdit,
}) {
  const filteredMatches = matches.filter((match) => {
    const searchTerm = search.trim().toLowerCase();

    if (!searchTerm) return true;

    return [
      match.homeTeam,
      match.awayTeam,
      match.matchday,
      match.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(searchTerm);
  });

  const getStadiumName = (stadiumId) => {
    const stadium = stadiums.find(
      (item) => item.id === stadiumId
    );

    return stadium?.name || "Stadium not assigned";
  };

  const formatDate = (date) => {
    if (!date) return "Date not set";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-KE",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
  };

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-400">
        Loading fixtures...
      </div>
    );
  }

  if (!filteredMatches.length) {
    return (
      <div className="text-center py-12 border border-dashed border-[#303846] rounded-xl">
        <CalendarDays
          size={32}
          className="text-gray-500 mx-auto mb-3"
        />

        <p className="text-white font-semibold">
          No matches found
        </p>

        <p className="text-sm text-gray-500 mt-2">
          Try another search or add a new fixture.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {filteredMatches.map((match) => (
        <div
          key={match.id}
          className="bg-[#090B10] border border-[#262E3D] rounded-xl p-4 md:p-5"
        >
          {/* MATCH HEADER */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Trophy size={16} className="text-[#C6F36B]" />

              <span>
                Matchday {match.matchday ?? "—"}
              </span>
            </div>

            <span
              className={`text-xs font-semibold px-3 py-1.5 rounded-full w-fit ${
                match.status === "finished"
                  ? "bg-blue-500/10 text-blue-400"
                  : "bg-[#C6F36B]/10 text-[#C6F36B]"
              }`}
            >
              {match.status || "Unknown"}
            </span>
          </div>

          {/* TEAMS */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div>
              <p className="text-white font-bold text-sm md:text-base">
                {match.homeTeam}
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Home
              </p>
            </div>

            <div className="text-center min-w-[55px]">
              {match.status === "finished" ? (
                <p className="text-xl font-bold text-[#C6F36B]">
                  {match.homeScore ?? 0} - {match.awayScore ?? 0}
                </p>
              ) : (
                <p className="text-sm font-bold text-gray-500">
                  VS
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-white font-bold text-sm md:text-base">
                {match.awayTeam}
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Away
              </p>
            </div>
          </div>

          {/* MATCH DETAILS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5 pt-4 border-t border-[#262E3D]">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <CalendarDays size={15} className="text-[#C6F36B]" />
              {formatDate(match.date)}
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Clock size={15} className="text-[#C6F36B]" />
              {match.time || "TBD"}
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-400 sm:col-span-2">
              <MapPin size={15} className="text-[#C6F36B]" />
              {getStadiumName(match.stadiumId)}
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex justify-end mt-5">
            <button
              type="button"
              onClick={() => onEdit?.(match)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#303846] text-white text-sm hover:border-[#C6F36B] hover:text-[#C6F36B] transition"
            >
              <Pencil size={15} />
              Edit Match
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
