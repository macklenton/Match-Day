
const path = require("path");
const { pathToFileURL } = require("url");
const { FieldValue } = require("firebase-admin/firestore");

const { db } = require("./firebaseAdmin");

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const matchesFilePath = path.resolve(
  __dirname,
  "../src/data/matchesData.js"
);

const stadiums = [
  {
    id: "nyayo",
    name: "Nyayo National Stadium",
    location: "Nairobi, Kenya",
    description:
      "A historic sporting venue in the heart of Nairobi, known for hosting major football matches.",
    capacityLabel: "About 30,000",
  },
  {
    id: "kasarani",
    name: "Moi International Sports Centre",
    location: "Kasarani, Nairobi, Kenya",
    description:
      "A major multi-purpose sporting complex and one of Kenya's best-known football venues.",
    capacityLabel: "About 60,000",
  },
  {
    id: "talanta",
    name: "Talanta Sports City",
    location: "Jamhuri, Nairobi, Kenya",
    description:
      "A modern sports venue designed to provide an exciting experience for Kenyan sports fans.",
    capacityLabel: "Above 60,000",
  },
];

// These are the stand details currently used by SeatSelection.jsx.
// They are sample ticketing prices, not verified official stadium prices.

const stands = [
  {
    id: "west",
    name: "West Stand",
    category: "VIP",
    priceKES: 2500,
  },
  {
    id: "east",
    name: "East Stand",
    category: "Premium",
    priceKES: 1800,
  },
  {
    id: "north",
    name: "North Stand",
    category: "Regular",
    priceKES: 1000,
  },
  {
    id: "south",
    name: "South Stand",
    category: "Economy",
    priceKES: 500,
  },
];

const seatLayout = {
  rows: ["A", "B", "C", "D"],
  seatsPerRow: 10,
};

// --------------------------------------------------
// GET CURRENT DATE IN KENYA
// --------------------------------------------------

function getKenyaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = {};

  for (const part of parts) {
    values[part.type] = part.value;
  }

  return `${values.year}-${values.month}-${values.day}`;
}

// --------------------------------------------------
// DETERMINE FIXTURE STATUS
// --------------------------------------------------

function getFixtureStatus(match, today) {
  if (match.status === "finished") {
    return "finished";
  }

  // A match becomes finished only after its calendar
  // day has ended in Kenya.

  if (match.date < today) {
    return "finished";
  }

  return "scheduled";
}

// --------------------------------------------------
// CREATE DOCUMENT WITHOUT OVERWRITING EXISTING DATA
// --------------------------------------------------

async function createIfMissing(collectionName, documentId, data) {
  const documentRef = db
    .collection(collectionName)
    .doc(documentId);

  try {
    await documentRef.create(data);

    console.log(`CREATED: ${collectionName}/${documentId}`);

    return "created";
  } catch (error) {
    if (
      error.code === 6 ||
      error.code === "already-exists"
    ) {
      console.log(`SKIPPED: ${collectionName}/${documentId} already exists`);

      return "skipped";
    }

    throw error;
  }
}

// --------------------------------------------------
// IMPORT STADIUMS
// --------------------------------------------------

async function importStadiums() {
  console.log("\nIMPORTING STADIUMS...");

  const results = {
    created: 0,
    skipped: 0,
    failed: 0,
  };

  for (const stadium of stadiums) {
    try {
      const result = await createIfMissing(
        "stadiums",
        stadium.id,
        {
          ...stadium,
          stands,
          seatLayout,
          createdAt: FieldValue.serverTimestamp(),
        }
      );

      results[result]++;
    } catch (error) {
      results.failed++;

      console.error(
        `FAILED: Stadium ${stadium.id}`,
        error.message
      );
    }
  }

  return results;
}

// --------------------------------------------------
// IMPORT MATCHES
// --------------------------------------------------

async function importMatches() {
  console.log("\nIMPORTING MATCHES...");

  const { matches } = await import(
    pathToFileURL(matchesFilePath).href
  );

  if (!Array.isArray(matches) || matches.length === 0) {
    throw new Error(
      "No matches were found in matchesData.js."
    );
  }

  const today = getKenyaDate();

  console.log(`Kenya date: ${today}`);
  console.log(`Fixtures found: ${matches.length}`);

  const results = {
    created: 0,
    skipped: 0,
    failed: 0,
  };

  const usedIds = new Set();

  for (const match of matches) {
    try {
      if (
        !match.id ||
        !match.date ||
        !match.homeTeam ||
        !match.awayTeam
      ) {
        throw new Error("Fixture is missing required fields.");
      }

      if (usedIds.has(match.id)) {
        throw new Error(`Duplicate fixture ID: ${match.id}`);
      }

      usedIds.add(match.id);

      const status = getFixtureStatus(match, today);

      const matchData = {
        ...match,
        status,
        stadiumId: match.stadiumId ?? null,
        updatedAt: FieldValue.serverTimestamp(),
      };

      const result = await createIfMissing(
        "matches",
        match.id,
        matchData
      );

      results[result]++;
    } catch (error) {
      results.failed++;

      console.error(
        `FAILED: Fixture ${match.id || "unknown"}`,
        error.message
      );
    }
  }

  return results;
}

// --------------------------------------------------
// MAIN MIGRATION
// --------------------------------------------------

async function migrateFirestore() {
  console.log("==================================");
  console.log("MATCHDAY FIRESTORE MIGRATION");
  console.log("==================================");

  const stadiumResults = await importStadiums();
  const matchResults = await importMatches();

  console.log("\n==================================");
  console.log("MIGRATION SUMMARY");
  console.log("==================================");

  console.log("\nSTADIUMS");
  console.log("Created:", stadiumResults.created);
  console.log("Skipped:", stadiumResults.skipped);
  console.log("Failed:", stadiumResults.failed);

  console.log("\nMATCHES");
  console.log("Created:", matchResults.created);
  console.log("Skipped:", matchResults.skipped);
  console.log("Failed:", matchResults.failed);

  const totalFailed =
    stadiumResults.failed + matchResults.failed;

  console.log("\n==================================");

  if (totalFailed > 0) {
    console.log("MIGRATION COMPLETED WITH ERRORS.");
    process.exitCode = 1;
  } else {
    console.log("MIGRATION COMPLETED SUCCESSFULLY.");
  }
}

// --------------------------------------------------
// RUN
// --------------------------------------------------

migrateFirestore().catch((error) => {
  console.error("\nMIGRATION FAILED:");
  console.error(error);

  process.exitCode = 1;
});
