
const { db } = require("./firebaseAdmin");

// --------------------------------------------------
// MATCHDAY DEMO STADIUM ASSIGNMENT MIGRATION
// --------------------------------------------------

const STADIUM_IDS = ["nyayo", "kasarani", "talanta"];
const EXPECTED_MATCH_COUNT = 143;

const APPLY_CHANGES = process.argv.includes("--apply");

async function assignDemoStadiums() {
  console.log("\nMATCHDAY DEMO VENUE MIGRATION");
  console.log("----------------------------------");

  // 1. Confirm that all three stadiums exist.
  console.log("\nChecking stadium documents...");

  for (const stadiumId of STADIUM_IDS) {
    const stadiumDoc = await db
      .collection("stadiums")
      .doc(stadiumId)
      .get();

    if (!stadiumDoc.exists) {
      throw new Error(
        `Stadium document "${stadiumId}" does not exist.`
      );
    }

    console.log(`Verified: ${stadiumId}`);
  }

  // 2. Retrieve all existing matches.
  console.log("\nLoading matches from Firestore...");

  const snapshot = await db.collection("matches").get();

  if (snapshot.size !== EXPECTED_MATCH_COUNT) {
    throw new Error(
      `Expected ${EXPECTED_MATCH_COUNT} matches, but found ${snapshot.size}. Migration stopped.`
    );
  }

  // 3. Sort consistently by date and document ID.
  const matches = snapshot.docs.sort((a, b) => {
    const dateA = String(a.data().date || "");
    const dateB = String(b.data().date || "");

    const dateComparison = dateA.localeCompare(dateB);

    if (dateComparison !== 0) {
      return dateComparison;
    }

    return a.id.localeCompare(b.id);
  });

  // 4. Generate deterministic assignments.
  const assignments = matches.map((document, index) => {
    const stadiumId = STADIUM_IDS[index % STADIUM_IDS.length];

    return {
      id: document.id,
      stadiumId,
      date: document.data().date || "Unknown date",
      homeTeam: document.data().homeTeam || "Unknown",
      awayTeam: document.data().awayTeam || "Unknown",
    };
  });

  // 5. Display the proposed assignments.
  console.log("\nPROPOSED DEMO ASSIGNMENTS");
  console.log("----------------------------------");

  const counts = {
    nyayo: 0,
    kasarani: 0,
    talanta: 0,
  };

  assignments.forEach((assignment) => {
    counts[assignment.stadiumId]++;

    console.log(
      `${assignment.id} | ${assignment.date} | ` +
      `${assignment.homeTeam} vs ${assignment.awayTeam} | ` +
      `${assignment.stadiumId}`
    );
  });

  console.log("\nASSIGNMENT SUMMARY");
  console.table(counts);

  // 6. Preview by default. Only write with --apply.
  if (!APPLY_CHANGES) {
    console.log("\nPREVIEW ONLY.");
    console.log(
      "No Firestore documents were changed."
    );
    console.log(
      "Run with --apply to save these assignments."
    );
    return;
  }

  // 7. Update only the venue-related fields.
  console.log("\nApplying assignments to Firestore...");

  const batch = db.batch();

  let updated = 0;

  for (const assignment of assignments) {
    const matchRef = db
      .collection("matches")
      .doc(assignment.id);

    batch.update(matchRef, {
      stadiumId: assignment.stadiumId,
      venueAssignmentType: "demo",
    });

    updated++;
  }

  await batch.commit();

  console.log(`Updated ${updated} match documents.`);

  // 8. Verify the saved assignments.
  console.log("\nVERIFYING FIRESTORE DATA...");

  const verification = await db
    .collection("matches")
    .get();

  const verifiedCounts = {
    nyayo: 0,
    kasarani: 0,
    talanta: 0,
  };

  let failures = 0;

  verification.docs.forEach((document) => {
    const data = document.data();

    if (
      !STADIUM_IDS.includes(data.stadiumId) ||
      data.venueAssignmentType !== "demo"
    ) {
      failures++;
      console.error(
        `Verification failed: ${document.id}`
      );
      return;
    }

    verifiedCounts[data.stadiumId]++;
  });

  console.table(verifiedCounts);

  if (failures > 0 || verification.size !== EXPECTED_MATCH_COUNT) {
    throw new Error(
      `Verification failed. Invalid documents: ${failures}`
    );
  }

  console.log("\nMIGRATION COMPLETED SUCCESSFULLY.");
  console.log("All 143 matches have demo stadium assignments.");
}

assignDemoStadiums()
  .catch((error) => {
    console.error("\nMIGRATION FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  });
