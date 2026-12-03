import { teams } from "../../data/teamData";

function TeamLogo({ teamName, size = 40 }) {
  const team = teams[teamName];

  if (!team) {
    return (
      <div
        className="flex items-center justify-center rounded-full bg-gray-700 text-xs text-white"
        style={{ width: size, height: size }}
      >
        ?
      </div>
    );
  }

  return (
    <img
      src={team.logo}
      alt={`${team.name} logo`}
      className="object-contain"
      style={{ width: size, height: size }}
    />
  );
}

export default TeamLogo;