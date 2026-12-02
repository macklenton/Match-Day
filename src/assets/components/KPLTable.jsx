
import { useEffect, useState } from "react";

function KPLTable() {
  const [teams, setTeams] = useState([]);
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStandings = async () => {
      try {
        setLoading(true);
        setError("");

        const apiKey = import.meta.env
          .VITE_FOOTBALL_CHARTS_API_KEY;

        const league = import.meta.env
          .VITE_FOOTBALL_CHARTS_LEAGUE;

        if (!apiKey || !league) {
          throw new Error(
            "Missing API key or league code in .env"
          );
        }

        const response = await fetch(
          `https://api.football-charts.com/api/v1/leagues/${league}/table/`,
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            `API request failed: ${response.status}`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data.table)) {
          throw new Error(
            "Unexpected standings data received."
          );
        }

        setTeams(data.table);
        setUpdatedAt(
          data.table[0]?.updated_at || ""
        );
      } catch (err) {
        console.error("KPL standings error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStandings();
  }, []);

  return (
    <section className="bg-[#090B10] text-white px-5 md:px-10 py-16">
      <div className="max-w-7xl mx-auto">

        {/* Section heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <p className="text-[#C6F36B] uppercase tracking-[4px] text-sm font-semibold mb-3">
              Kenyan Football
            </p>

            <h2 className="text-3xl md:text-4xl font-extrabold">
              FKF Premier League
              <span className="text-[#C6F36B]"> Standings</span>
            </h2>

            <p className="text-gray-400 mt-3">
              Follow your favourite teams throughout the season.
            </p>
          </div>

          <span className="text-sm text-gray-400">
            {updatedAt
              ? `Updated: ${new Date(updatedAt).toLocaleString()}`
              : "League table"}
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-16 text-gray-400">
            Loading league standings...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-[#181E29] border border-red-500/30 rounded-xl p-6 text-center">
            <p className="text-red-400 font-semibold">
              Unable to load league standings.
            </p>
            <p className="text-gray-400 text-sm mt-2">
              {error}
            </p>
          </div>
        )}

        {/* Table */}
        {!loading && !error && teams.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-[#181E29] text-gray-400 text-sm uppercase">
                <tr>
                  <th className="p-4">Pos</th>
                  <th className="p-4">Club</th>
                  <th className="p-4 text-center">P</th>
                  <th className="p-4 text-center">W</th>
                  <th className="p-4 text-center">D</th>
                  <th className="p-4 text-center">L</th>
                  <th className="p-4 text-center">GD</th>
                  <th className="p-4 text-center">Pts</th>
                </tr>
              </thead>

              <tbody>
                {teams.map((team) => (
                  <tr
                    key={team.team}
                    className="border-t border-white/10 hover:bg-[#181E29] transition"
                  >
                    <td className="p-4 font-bold text-[#C6F36B]">
                      {team.position}
                    </td>

                    <td className="p-4 font-semibold whitespace-nowrap">
                      {team.team}
                    </td>

                    <td className="p-4 text-center text-gray-300">
                      {team.played}
                    </td>

                    <td className="p-4 text-center text-gray-300">
                      {team.won}
                    </td>

                    <td className="p-4 text-center text-gray-300">
                      {team.drawn}
                    </td>

                    <td className="p-4 text-center text-gray-300">
                      {team.lost}
                    </td>

                    <td className="p-4 text-center text-gray-300">
                      {team.goals_for - team.goals_against > 0
                        ? `+${team.goals_for - team.goals_against}`
                        : team.goals_for - team.goals_against}
                    </td>

                    <td className="p-4 text-center font-extrabold text-[#C6F36B]">
                      {team.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && teams.length === 0 && (
          <p className="text-gray-400 text-center py-10">
            No standings are currently available.
          </p>
        )}

        <p className="text-gray-500 text-xs mt-4">
          Data by Football Charts. Standings depend on provider coverage.
        </p>
      </div>
    </section>
  );
}

export default KPLTable;
