
const stadiumIds = ["nyayo", "kasarani", "talanta"];

// Demo stadium assignment.
// This cycles through the three stadiums for demonstration only.
const getDemoStadium = (index) => {
  return stadiumIds[index % stadiumIds.length];
};

const completedMatches = [
  // MATCHDAY 8
  ["Matchday 8", "2026-11-20", "Bandari", 0, "Murang'a SEAL", 2],
  ["Matchday 8", "2026-11-20", "Mathare United", 1, "Kakamega Homeboyz", 1],
  ["Matchday 8", "2026-11-21", "Migori Youth", 0, "AFC Leopards", 1],
  ["Matchday 8", "2026-11-21", "Mombasa United", 1, "Ulinzi Stars", 1],
  ["Matchday 8", "2026-11-21", "Kenya Police", 1, "APS Bomet", 2],
  ["Matchday 8", "2026-11-22", "Shabana", 0, "Mara Sugar", 1],
  ["Matchday 8", "2026-11-22", "KCB", 1, "3K", 0],
  ["Matchday 8", "2026-11-22", "Posta Rangers", 1, "Gor Mahia FC", 2],

  // MATCHDAY 9
  ["Matchday 9", "2026-11-24", "Bandari", 1, "Mathare United", 0],
  ["Matchday 9", "2026-11-25", "Kakamega Homeboyz", 3, "Shabana", 2],
  ["Matchday 9", "2026-11-25", "APS Bomet", 0, "Migori Youth", 0],
  ["Matchday 9", "2026-11-25", "Tusker", 2, "Posta Rangers", 1],
  ["Matchday 9", "2026-11-25", "3K", 0, "Nairobi United", 2],
  ["Matchday 9", "2026-11-25", "Ulinzi Stars", 0, "AFC Leopards", 0],
  ["Matchday 9", "2026-11-26", "Murang'a SEAL", 0, "KCB", 4],
  ["Matchday 9", "2026-11-26", "Mara Sugar", 0, "Kenya Police", 0],
  ["Matchday 9", "2026-11-26", "Gor Mahia FC", 3, "Mombasa United", 0],

  // MATCHDAY 10
  ["Matchday 10", "2026-11-29", "Shabana", 2, "Ulinzi Stars", 1],
  ["Matchday 10", "2026-11-29", "KCB", 1, "Bandari", 0],
  ["Matchday 10", "2026-11-29", "Posta Rangers", 0, "Nairobi United", 0],
  ["Matchday 10", "2026-11-29", "AFC Leopards", 1, "Tusker", 1],
  ["Matchday 10", "2026-11-30", "Kenya Police", 2, "Murang'a SEAL", 0],
  ["Matchday 10", "2026-11-30", "Mombasa United", 0, "APS Bomet", 0],
  ["Matchday 10", "2026-11-30", "Mara Sugar", 2, "Kakamega Homeboyz", 2],
  ["Matchday 10", "2026-11-30", "Mathare United", 1, "Gor Mahia FC", 3],
].map((match, index) => ({
  id: `finished-${index + 1}`,
  matchday: Number(match[0].replace("Matchday ", "")),
  date: match[1],
  homeTeam: match[2],
  homeScore: match[3],
  awayTeam: match[4],
  awayScore: match[5],
  stadiumId: match[6] ?? getDemoStadium(index),
  status: "finished",
  time: null,
}));

const scheduledMatches = [
  // FIXTURES LISTED AS TODAY — 2 DECEMBER 2026
  ["Matchday 8", "2026-12-02", "16:00", "Nairobi United", "Tusker"],
  ["Matchday 10", "2026-12-02", "14:00", "Migori Youth", "3K"],

  // MATCHDAY 11
  ["Matchday 11", "2026-12-05", "13:00", "KCB", "Mara Sugar"],
  ["Matchday 11", "2026-12-05", "15:00", "Kakamega Homeboyz", "Migori Youth"],
  ["Matchday 11", "2026-12-05", "15:00", "Nairobi United", "Ulinzi Stars"],
  ["Matchday 11", "2026-12-05", "15:00", "Murang'a SEAL", "Shabana"],
  ["Matchday 11", "2026-12-05", "16:00", "Tusker", "Mombasa United"],
  ["Matchday 11", "2026-12-06", "14:00", "3K", "Mathare United"],
  ["Matchday 11", "2026-12-06", "15:00", "Bandari", "Kenya Police"],
  ["Matchday 11", "2026-12-06", "15:00", "APS Bomet", "Posta Rangers"],
  ["Matchday 11", "2026-12-06", "16:00", "Gor Mahia FC", "AFC Leopards"],

  // MATCHDAY 12
  ["Matchday 12", "2026-12-11", "14:00", "Posta Rangers", "Kakamega Homeboyz"],
  ["Matchday 12", "2026-12-11", "15:00", "Ulinzi Stars", "KCB"],
  ["Matchday 12", "2026-12-11", "15:00", "Mombasa United", "3K"],
  ["Matchday 12", "2026-12-11", "16:00", "Kenya Police", "Tusker"],
  ["Matchday 12", "2026-12-12", "14:00", "Mathare United", "Nairobi United"],
  ["Matchday 12", "2026-12-12", "15:00", "Migori Youth", "Murang'a SEAL"],
  ["Matchday 12", "2026-12-13", "14:00", "AFC Leopards", "APS Bomet"],
  ["Matchday 12", "2026-12-13", "16:00", "Shabana", "Bandari"],

  // MATCHDAY 15
  ["Matchday 15", "2026-12-12", "TBD", "Bandari", "Kakamega Homeboyz"],
  ["Matchday 15", "2026-12-12", "TBD", "Murang'a SEAL", "Mombasa United"],
  ["Matchday 15", "2026-12-12", "TBD", "Posta Rangers", "Mara Sugar"],
  ["Matchday 15", "2026-12-12", "TBD", "Mathare United", "Kenya Police"],
  ["Matchday 15", "2026-12-12", "TBD", "APS Bomet", "Shabana"],
  ["Matchday 15", "2026-12-12", "TBD", "Gor Mahia FC", "Tusker"],
  ["Matchday 15", "2026-12-12", "TBD", "Nairobi United", "Migori Youth"],
  ["Matchday 15", "2026-12-12", "TBD", "3K", "Ulinzi Stars"],
  ["Matchday 15", "2026-12-12", "TBD", "KCB", "AFC Leopards"],

  // MATCHDAY 13
  ["Matchday 13", "2026-12-15", "15:00", "KCB", "Kenya Police"],
  ["Matchday 13", "2026-12-16", "15:00", "Murang'a SEAL", "Kakamega Homeboyz"],
  ["Matchday 13", "2026-12-16", "15:00", "Posta Rangers", "Migori Youth"],
  ["Matchday 13", "2026-12-16", "15:00", "Mathare United", "Mombasa United"],
  ["Matchday 13", "2026-12-16", "18:00", "Nairobi United", "AFC Leopards"],
  ["Matchday 13", "2026-12-17", "15:00", "Bandari", "Mara Sugar"],
  ["Matchday 13", "2026-12-17", "15:00", "3K", "Shabana"],
  ["Matchday 13", "2026-12-17", "15:00", "APS Bomet", "Tusker"],
  ["Matchday 13", "2026-12-17", "18:00", "Gor Mahia FC", "Ulinzi Stars"],

  // MATCHDAY 16
  ["Matchday 16", "2026-12-16", "TBD", "Tusker", "Murang'a SEAL"],
  ["Matchday 16", "2026-12-16", "TBD", "Migori Youth", "KCB"],
  ["Matchday 16", "2026-12-16", "TBD", "Mombasa United", "Nairobi United"],
  ["Matchday 16", "2026-12-16", "TBD", "Ulinzi Stars", "Bandari"],
  ["Matchday 16", "2026-12-16", "TBD", "AFC Leopards", "Posta Rangers"],
  ["Matchday 16", "2026-12-16", "TBD", "Shabana", "Gor Mahia FC"],
  ["Matchday 16", "2026-12-16", "TBD", "Kenya Police", "3K"],
  ["Matchday 16", "2026-12-16", "TBD", "Mara Sugar", "Mathare United"],
  ["Matchday 16", "2026-12-16", "TBD", "Kakamega Homeboyz", "APS Bomet"],

  // MATCHDAY 17
  ["Matchday 17", "2026-12-19", "TBD", "APS Bomet", "Mara Sugar"],
  ["Matchday 17", "2026-12-19", "TBD", "Bandari", "Mombasa United"],
  ["Matchday 17", "2026-12-19", "TBD", "Posta Rangers", "Ulinzi Stars"],
  ["Matchday 17", "2026-12-19", "TBD", "KCB", "Tusker"],
  ["Matchday 17", "2026-12-19", "TBD", "Gor Mahia FC", "Migori Youth"],
  ["Matchday 17", "2026-12-19", "TBD", "3K", "Kakamega Homeboyz"],
  ["Matchday 17", "2026-12-19", "TBD", "Mathare United", "Shabana"],
  ["Matchday 17", "2026-12-19", "TBD", "Murang'a SEAL", "AFC Leopards"],
  ["Matchday 17", "2026-12-19", "TBD", "Nairobi United", "Kenya Police"],

  // MATCHDAY 14
  ["Matchday 14", "2026-12-20", "15:00", "Mombasa United", "Posta Rangers"],
  ["Matchday 14", "2026-12-20", "15:00", "Kakamega Homeboyz", "Nairobi United"],
  ["Matchday 14", "2026-12-20", "15:00", "AFC Leopards", "Mathare United"],
  ["Matchday 14", "2026-12-21", "13:00", "Mara Sugar", "Murang'a SEAL"],
  ["Matchday 14", "2026-12-21", "15:00", "Tusker", "3K"],
  ["Matchday 14", "2026-12-21", "15:00", "Ulinzi Stars", "APS Bomet"],
  ["Matchday 14", "2026-12-21", "15:00", "Shabana", "KCB"],
  ["Matchday 14", "2026-12-21", "15:00", "Kenya Police", "Gor Mahia FC"],
  ["Matchday 14", "2026-12-21", "16:00", "Migori Youth", "Bandari"],

  // MATCHDAY 18
  ["Matchday 18", "2027-01-09", "TBD", "Ulinzi Stars", "Nairobi United"],
  ["Matchday 18", "2027-01-09", "TBD", "AFC Leopards", "3K"],
  ["Matchday 18", "2027-01-09", "TBD", "Shabana", "Murang'a SEAL"],
  ["Matchday 18", "2027-01-09", "TBD", "Migori Youth", "APS Bomet"],
  ["Matchday 18", "2027-01-09", "TBD", "Mombasa United", "Gor Mahia FC"],
  ["Matchday 18", "2027-01-09", "TBD", "Kenya Police", "Bandari"],
  ["Matchday 18", "2027-01-09", "TBD", "Kakamega Homeboyz", "Posta Rangers"],
  ["Matchday 18", "2027-01-09", "TBD", "Mara Sugar", "KCB"],
  ["Matchday 18", "2027-01-09", "TBD", "Tusker", "Mathare United"],

  // MATCHDAY 19
  ["Matchday 19", "2027-01-16", "TBD", "Ulinzi Stars", "Kakamega Homeboyz"],
  ["Matchday 19", "2027-01-16", "TBD", "Gor Mahia FC", "Mara Sugar"],
  ["Matchday 19", "2027-01-16", "TBD", "3K", "Migori Youth"],
  ["Matchday 19", "2027-01-16", "TBD", "Murang'a SEAL", "Bandari"],
  ["Matchday 19", "2027-01-16", "TBD", "AFC Leopards", "Kenya Police"],
  ["Matchday 19", "2027-01-16", "TBD", "Nairobi United", "Shabana"],
  ["Matchday 19", "2027-01-16", "TBD", "Tusker", "APS Bomet"],
  ["Matchday 19", "2027-01-16", "TBD", "Mombasa United", "KCB"],
  ["Matchday 19", "2027-01-16", "TBD", "Posta Rangers", "Mathare United"],

  // MATCHDAY 20
  ["Matchday 20", "2027-01-23", "TBD", "Mathare United", "AFC Leopards"],
  ["Matchday 20", "2027-01-23", "TBD", "Bandari", "Gor Mahia FC"],
  ["Matchday 20", "2027-01-23", "TBD", "Mara Sugar", "3K"],
  ["Matchday 20", "2027-01-23", "TBD", "Migori Youth", "Posta Rangers"],
  ["Matchday 20", "2027-01-23", "TBD", "Kenya Police", "Mombasa United"],
  ["Matchday 20", "2027-01-23", "TBD", "KCB", "Ulinzi Stars"],
  ["Matchday 20", "2027-01-23", "TBD", "Shabana", "Tusker"],
  ["Matchday 20", "2027-01-23", "TBD", "APS Bomet", "Nairobi United"],
  ["Matchday 20", "2027-01-23", "TBD", "Kakamega Homeboyz", "Murang'a SEAL"],

  // MATCHDAY 21
  ["Matchday 21", "2027-02-06", "TBD", "Tusker", "Bandari"],
  ["Matchday 21", "2027-02-06", "TBD", "Mombasa United", "Mathare United"],
  ["Matchday 21", "2027-02-06", "TBD", "Ulinzi Stars", "Shabana"],
  ["Matchday 21", "2027-02-06", "TBD", "Gor Mahia FC", "APS Bomet"],
  ["Matchday 21", "2027-02-06", "TBD", "Posta Rangers", "Kenya Police"],
  ["Matchday 21", "2027-02-06", "TBD", "Migori Youth", "Kakamega Homeboyz"],
  ["Matchday 21", "2027-02-06", "TBD", "Nairobi United", "Murang'a SEAL"],
  ["Matchday 21", "2027-02-06", "TBD", "AFC Leopards", "Mara Sugar"],
  ["Matchday 21", "2027-02-06", "TBD", "3K", "KCB"],

  // MATCHDAY 22
  ["Matchday 22", "2027-02-13", "TBD", "Kenya Police", "Migori Youth"],
  ["Matchday 22", "2027-02-13", "TBD", "APS Bomet", "AFC Leopards"],
  ["Matchday 22", "2027-02-13", "TBD", "KCB", "Posta Rangers"],
  ["Matchday 22", "2027-02-13", "TBD", "Bandari", "Ulinzi Stars"],
  ["Matchday 22", "2027-02-13", "TBD", "Shabana", "Mombasa United"],
  ["Matchday 22", "2027-02-13", "TBD", "Mathare United", "3K"],
  ["Matchday 22", "2027-02-13", "TBD", "Kakamega Homeboyz", "Tusker"],
  ["Matchday 22", "2027-02-13", "TBD", "Murang'a SEAL", "Gor Mahia FC"],
  ["Matchday 22", "2027-02-13", "TBD", "Mara Sugar", "Nairobi United"],

  // MATCHDAY 23
  ["Matchday 23", "2027-02-16", "TBD", "Nairobi United", "3K"],
  ["Matchday 23", "2027-02-16", "TBD", "Shabana", "Kakamega Homeboyz"],
  ["Matchday 23", "2027-02-16", "TBD", "AFC Leopards", "KCB"],
  ["Matchday 23", "2027-02-16", "TBD", "Gor Mahia FC", "Mathare United"],
  ["Matchday 23", "2027-02-16", "TBD", "Posta Rangers", "APS Bomet"],
  ["Matchday 23", "2027-02-16", "TBD", "Migori Youth", "Mara Sugar"],
  ["Matchday 23", "2027-02-16", "TBD", "Ulinzi Stars", "Murang'a SEAL"],
  ["Matchday 23", "2027-02-16", "TBD", "Tusker", "Kenya Police"],
  ["Matchday 23", "2027-02-16", "TBD", "Mombasa United", "Bandari"],
].map((match, index) => ({
  id: `scheduled-${index + 1}`,
  matchday: Number(match[0].replace("Matchday ", "")),
  date: match[1],
  time: match[2],
  homeTeam: match[3],
  awayTeam: match[4],
  stadiumId: match[5] ?? getDemoStadium(index),
  homeScore: null,
  awayScore: null,
  status: "scheduled",

  countsForGameweekProgress: !(
    match[1] === "2026-12-02" &&
    (match[0] === "Matchday 8" || match[0] === "Matchday 10")
  ),
}));

// One shared array for the entire MATCHDAY application
export const matches = [
  ...completedMatches,
  ...scheduledMatches,
].sort((a, b) => {
  return new Date(a.date) - new Date(b.date);
});

// Completed fixtures
export const completedFixtures = matches.filter(
  (match) => match.status === "finished"
);

// Upcoming fixtures
export const upcomingFixtures = matches.filter(
  (match) => match.status === "scheduled"
);

// Get all available gameweeks in numerical order
export const gameweeks = [
  ...new Set(matches.map((match) => match.matchday)),
].sort((a, b) => a - b);

// Automatically identify the current gameweek
export const getCurrentGameweek = () => {
  const currentGameweek = gameweeks.find((gameweek) => {
    const gameweekMatches = matches.filter(
      (match) =>
        match.matchday === gameweek &&
        match.countsForGameweekProgress !== false
    );

    return (
      gameweekMatches.length > 0 &&
      gameweekMatches.some(
        (match) => match.status !== "finished"
      )
    );
  });

  return currentGameweek ?? gameweeks[gameweeks.length - 1];
};
