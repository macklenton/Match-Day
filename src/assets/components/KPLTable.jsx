
import { standings } from "../../data/standingsData";

function KPLTable() {
  // Display only the top five teams
  const topFive = standings.slice(0, 5);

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
            2026 Season
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[850px] text-left">

            <thead className="bg-[#181E29] text-gray-400 text-sm uppercase">
              <tr>
                <th className="p-4">Pos</th>
                <th className="p-4">Club</th>
                <th className="p-4 text-center">MP</th>
                <th className="p-4 text-center">W</th>
                <th className="p-4 text-center">D</th>
                <th className="p-4 text-center">L</th>
                <th className="p-4 text-center">GD</th>
                <th className="p-4 text-center">Pts</th>
                <th className="p-4 text-center">Last 5</th>
              </tr>
            </thead>

            <tbody>
              {topFive.map((team) => (
                <tr
                  key={team.position}
                  className="border-t border-white/10 hover:bg-[#181E29] transition"
                >
                  {/* Position */}
                  <td className="p-4 font-bold text-[#C6F36B]">
                    {team.position}
                  </td>

                  {/* Club */}
                  <td className="p-4 font-semibold whitespace-nowrap">
                    {team.team}
                  </td>

                  {/* Matches played */}
                  <td className="p-4 text-center text-gray-300">
                    {team.played}
                  </td>

                  {/* Wins */}
                  <td className="p-4 text-center text-gray-300">
                    {team.won}
                  </td>

                  {/* Draws */}
                  <td className="p-4 text-center text-gray-300">
                    {team.drawn}
                  </td>

                  {/* Losses */}
                  <td className="p-4 text-center text-gray-300">
                    {team.lost}
                  </td>

                  {/* Goal difference */}
                  <td className="p-4 text-center text-gray-300">
                    {team.goalDifference > 0
                      ? `+${team.goalDifference}`
                      : team.goalDifference}
                  </td>

                  {/* Points */}
                  <td className="p-4 text-center font-extrabold text-[#C6F36B]">
                    {team.points}
                  </td>

                  {/* Last five matches */}
                  <td className="p-4">
                    <div className="flex justify-center gap-1">
                      {team.lastFive.map((result, index) => (
                        <span
                          key={index}
                          className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold
                            ${
                              result === "W"
                                ? "bg-green-500/20 text-green-400"
                                : result === "D"
                                ? "bg-yellow-500/20 text-yellow-400"
                                : "bg-red-500/20 text-red-400"
                            }`}
                        >
                          {result}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>

        {/* Form legend */}
        <div className="flex flex-wrap gap-5 mt-5 text-xs text-gray-400">
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-green-500/20 text-green-400 flex items-center justify-center font-bold">
              W
            </span>
            Win
          </span>

          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-yellow-500/20 text-yellow-400 flex items-center justify-center font-bold">
              D
            </span>
            Draw
          </span>

          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
              L
            </span>
            Loss
          </span>
        </div>

        <p className="text-gray-500 text-xs mt-5">
          Standings updated manually. Data displayed is a demonstration snapshot.
        </p>

      </div>
    </section>
  );
}

export default KPLTable;
