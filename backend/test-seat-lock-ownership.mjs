
import dotenv from "dotenv";
import path from "path";
import crypto from "crypto";
import readline from "readline";
import { fileURLToPath } from "url";
import { createRequire } from "module";

import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  getIdToken,
  getIdTokenResult,
} from "firebase/auth";

// --------------------------------------------------
// ENVIRONMENT
// --------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const { db } = require("./firebaseAdmin");

const BASE_URL = "http://localhost:5000";
const TEST_AMOUNT = 500;
const TEST_PHONE = "254700000001";

const TEST_RUN_ID =
  `seat-lock-test-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

// --------------------------------------------------
// FIREBASE CLIENT CONFIGURATION
// --------------------------------------------------

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingConfig.length > 0) {
  throw new Error(
    `Missing Firebase configuration: ${missingConfig.join(", ")}`
  );
}

const firebaseApp = initializeApp(
  firebaseConfig,
  `seat-lock-test-${Date.now()}`
);

const clientAuth = getAuth(firebaseApp);

// --------------------------------------------------
// TEST STATE
// --------------------------------------------------

const fixtures = [];
const failures = [];

let adminUser;
let customerUser;
let adminToken;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// --------------------------------------------------
// INPUT FUNCTIONS
// --------------------------------------------------

// Normal visible input.
function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

// Hidden password input using the SAME readline interface.
function askHidden(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function makeSeatLockId(matchId, seatId) {
  return crypto
    .createHash("sha256")
    .update(`${matchId}_${seatId}`)
    .digest("hex");
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

async function loginUsers() {
  console.log("\nADMIN LOGIN");

  const adminEmail = await ask("Admin email: ");

  if (!validEmail(adminEmail)) {
    throw new Error(
      "Invalid admin email. Enter the complete email address only."
    );
  }

  const adminPassword = await askHidden("Admin password: ");

  const adminCredential = await signInWithEmailAndPassword(
    clientAuth,
    adminEmail,
    adminPassword
  );

  adminUser = adminCredential.user;

  const adminClaims = await getIdTokenResult(adminUser, true);

  assert(
    adminClaims.claims.admin === true,
    "The supplied admin account does not have the admin custom claim."
  );

  adminToken = await getIdToken(adminUser, true);

  console.log("PASS: Admin authenticated and admin claim confirmed.");

  console.log("\nCUSTOMER LOGIN");

  const customerEmail = await ask("Customer email: ");

  if (!validEmail(customerEmail)) {
    throw new Error(
      "Invalid customer email. Enter the complete email address only."
    );
  }

  const customerPassword = await askHidden("Customer password: ");

  const customerCredential = await signInWithEmailAndPassword(
    clientAuth,
    customerEmail,
    customerPassword
  );

  customerUser = customerCredential.user;

  assert(
    customerUser.uid !== adminUser.uid,
    "Admin and customer accounts must be different."
  );

  console.log("PASS: Customer authenticated.");
}

// --------------------------------------------------
// CREATE SYNTHETIC TEST FIXTURE
// --------------------------------------------------

function makeFixture(caseName, decision, corruptedField) {
  const suffix = crypto.randomBytes(8).toString("hex");

  const bookingId = `test-booking-${suffix}`;
  const paymentId = `test-payment-${suffix}`;

  const matchId = `test-match-${suffix}`;
  const stadiumId = `test-stadium-${suffix}`;

  const seatId = "south-A1";
  const receiptNumber = `TEST${suffix.toUpperCase()}`;

  const lockId = makeSeatLockId(matchId, seatId);

  const bookingRef = db.collection("bookings").doc(bookingId);
  const paymentRef = db.collection("payments").doc(paymentId);
  const lockRef = db.collection("seatLocks").doc(lockId);

  const ticketQuery = db
    .collection("tickets")
    .where("bookingId", "==", bookingId);

  // Start with a correct seat lock.
  const lockData = {
    testRunId: TEST_RUN_ID,
    matchId,
    seatId,
    bookingId,
    customerId: customerUser.uid,
    status: "payment_pending",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    createdAt: new Date(),
  };

  // Deliberately corrupt exactly one ownership field.
  if (corruptedField === "bookingId") {
    lockData.bookingId = `wrong-booking-${suffix}`;
  }

  if (corruptedField === "customerId") {
    lockData.customerId = `wrong-customer-${suffix}`;
  }

  if (corruptedField === "matchId") {
    lockData.matchId = `wrong-match-${suffix}`;
  }

  if (corruptedField === "seatId") {
    lockData.seatId = "wrong-seat";
  }

  const bookingData = {
    testRunId: TEST_RUN_ID,
    customerId: customerUser.uid,
    matchId,
    stadiumId,
    status: "awaiting_verification",
    seatIds: [seatId],
    seats: [
      {
        seatId,
        section: "South",
        row: "A",
        number: "1",
        price: TEST_AMOUNT,
      },
    ],
    totalAmount: TEST_AMOUNT,
    currency: "KES",
    match: {
      homeTeam: "Test Home FC",
      awayTeam: "Test Away FC",
    },
    stadium: {
      name: "Synthetic Test Stadium",
    },
    createdAt: new Date(),
  };

  const paymentData = {
    testRunId: TEST_RUN_ID,
    bookingId,
    customerId: customerUser.uid,
    status: "awaiting_verification",
    amount: TEST_AMOUNT,
    currency: "KES",
    phoneNumber: TEST_PHONE,
    transactionPhone: TEST_PHONE,
    transactionAmount: TEST_AMOUNT,
    mpesaReceiptNumber: receiptNumber,
    callbackResultCode: 0,
    callbackResult: "Synthetic successful callback.",
    callbackReceivedAt: new Date(),

    // Required for the approval route's earlier checks.
    safaricomVerification: {
      confirmed: true,
      receiptNumber,
      amount: TEST_AMOUNT,
      currency: "KES",
      method: "manual_safaricom_record_check",
      verifiedBy: adminUser.uid,
      verifiedAt: new Date(),
      note: "Synthetic test data. No real Safaricom transaction.",
    },

    createdAt: new Date(),
  };

  return {
    caseName,
    decision,
    corruptedField,

    bookingId,
    paymentId,
    matchId,
    stadiumId,
    seatId,
    lockId,
    receiptNumber,

    bookingRef,
    paymentRef,
    lockRef,
    ticketQuery,

    bookingData,
    paymentData,
    lockData,
  };
}

// --------------------------------------------------
// CREATE TEST RECORDS
// --------------------------------------------------

async function createFixture(fixture) {
  await db.runTransaction(async (transaction) => {
    transaction.create(fixture.bookingRef, fixture.bookingData);
    transaction.create(fixture.paymentRef, fixture.paymentData);
    transaction.create(fixture.lockRef, fixture.lockData);
  });

  // Track only successfully created fixtures.
  fixtures.push(fixture);
}

// --------------------------------------------------
// CALL REAL ADMIN VERIFICATION ENDPOINT
// --------------------------------------------------

async function callVerificationEndpoint(fixture) {
  const response = await fetch(
    `${BASE_URL}/api/admin/payments/${fixture.paymentId}/verify`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        decision: fixture.decision,
        verificationNote:
          "Synthetic seat-lock ownership integrity test.",
      }),
    }
  );

  let body = {};

  try {
    body = await response.json();
  } catch {
    body = {};
  }

  return {
    status: response.status,
    body,
  };
}

// --------------------------------------------------
// VERIFY THAT REJECTED OPERATIONS CHANGED NOTHING
// --------------------------------------------------

async function verifyFixtureUnchanged(fixture) {
  const [
    paymentSnapshot,
    bookingSnapshot,
    lockSnapshot,
    ticketSnapshot,
  ] = await Promise.all([
    fixture.paymentRef.get(),
    fixture.bookingRef.get(),
    fixture.lockRef.get(),
    fixture.ticketQuery.get(),
  ]);

  assert(paymentSnapshot.exists, "Payment document disappeared.");
  assert(bookingSnapshot.exists, "Booking document disappeared.");
  assert(lockSnapshot.exists, "Seat lock disappeared.");

  assert(
    paymentSnapshot.data().status === "awaiting_verification",
    `Payment changed unexpectedly: ${paymentSnapshot.data().status}`
  );

  assert(
    bookingSnapshot.data().status === "awaiting_verification",
    `Booking changed unexpectedly: ${bookingSnapshot.data().status}`
  );

  assert(
    lockSnapshot.data().testRunId === TEST_RUN_ID,
    "Seat lock test ownership marker changed."
  );

  assert(
    lockSnapshot.data().status === "payment_pending",
    "Seat lock status changed unexpectedly."
  );

  assert(
    lockSnapshot.data()[fixture.corruptedField] ===
      fixture.lockData[fixture.corruptedField],
    `Corrupted ${fixture.corruptedField} value changed unexpectedly.`
  );

  assert(
    ticketSnapshot.empty,
    `Unexpected ticket created: ${ticketSnapshot.size}`
  );
}

// --------------------------------------------------
// RUN ONE OWNERSHIP TEST
// --------------------------------------------------

async function runCase(corruptedField, decision) {
  const caseName =
    `${decision.toUpperCase()} with incorrect ${corruptedField}`;

  console.log(`\nTEST: ${caseName}`);

  const fixture = makeFixture(
    caseName,
    decision,
    corruptedField
  );

  await createFixture(fixture);

  const result = await callVerificationEndpoint(fixture);

  console.log("HTTP status:", result.status);
  console.log("Response:", result.body);

  assert(
    result.status === 400,
    `Expected HTTP 400 but received HTTP ${result.status}.`
  );

  assert(
    typeof result.body.message === "string" &&
      /lock|seat|ownership|inconsistent|missing/i.test(
        result.body.message
      ),
    "Backend did not explain the seat-lock validation failure."
  );

  await verifyFixtureUnchanged(fixture);

  console.log(
    `PASS: ${caseName} rejected. Payment, booking, lock and ticket states are safe.`
  );
}

// --------------------------------------------------
// CLEANUP SYNTHETIC RECORDS ONLY
// --------------------------------------------------

async function cleanup() {
  console.log("\nCLEANING UP SYNTHETIC TEST RECORDS");

  let cleanupFailed = false;

  for (const fixture of fixtures) {
    try {
      const [
        bookingSnapshot,
        paymentSnapshot,
        lockSnapshot,
        tickets,
      ] = await Promise.all([
        fixture.bookingRef.get(),
        fixture.paymentRef.get(),
        fixture.lockRef.get(),
        fixture.ticketQuery.get(),
      ]);

      const refsToDelete = [];

      if (bookingSnapshot.exists) {
        assert(
          bookingSnapshot.data().testRunId === TEST_RUN_ID,
          `Refusing to delete booking ${fixture.bookingId}: marker mismatch.`
        );

        refsToDelete.push(fixture.bookingRef);
      }

      if (paymentSnapshot.exists) {
        assert(
          paymentSnapshot.data().testRunId === TEST_RUN_ID,
          `Refusing to delete payment ${fixture.paymentId}: marker mismatch.`
        );

        refsToDelete.push(fixture.paymentRef);
      }

      if (lockSnapshot.exists) {
        assert(
          lockSnapshot.data().testRunId === TEST_RUN_ID,
          `Refusing to delete lock ${fixture.lockId}: marker mismatch.`
        );

        refsToDelete.push(fixture.lockRef);
      }

      for (const ticket of tickets.docs) {
        const ticketData = ticket.data();

        assert(
          ticketData.bookingId === fixture.bookingId &&
            ticketData.customerId === customerUser.uid &&
            ticketData.matchId === fixture.matchId,
          "Refusing to delete a ticket with unexpected ownership."
        );

        refsToDelete.push(ticket.ref);
      }

      const batch = db.batch();

      for (const ref of refsToDelete) {
        batch.delete(ref);
      }

      if (refsToDelete.length > 0) {
        await batch.commit();
      }

      console.log(`PASS: Cleaned ${fixture.caseName}`);
    } catch (error) {
      cleanupFailed = true;

      console.error(
        `CLEANUP WARNING: ${fixture.caseName}:`,
        error.message
      );
    }
  }

  return !cleanupFailed;
}

// --------------------------------------------------
// MAIN TEST RUNNER
// --------------------------------------------------

async function main() {
  let allPassed = true;

  try {
    console.log("==============================================");
    console.log("MATCHDAY SEAT-LOCK OWNERSHIP TEST");
    console.log("==============================================");

    console.log("Test run:", TEST_RUN_ID);
    console.log("Backend:", BASE_URL);
    console.log("No M-Pesa requests will be sent.");

    await loginUsers();

    const scenarios = [
      "bookingId",
      "customerId",
      "matchId",
      "seatId",
    ];

    for (const field of scenarios) {
      for (const decision of ["approve", "reject"]) {
        try {
          await runCase(field, decision);
        } catch (error) {
          allPassed = false;

          failures.push(
            `${decision} / ${field}: ${error.message}`
          );

          console.error(
            `FAIL: ${decision} / ${field}:`,
            error.message
          );
        }
      }
    }
  } catch (error) {
    allPassed = false;
    failures.push(error.message);

    console.error("\nTEST SETUP ERROR:", error.message);
  } finally {
    rl.close();

    const cleanupPassed = await cleanup();

    if (!cleanupPassed) {
      allPassed = false;

      failures.push(
        "One or more cleanup operations need manual attention."
      );
    }

    console.log("\n==============================================");

    if (allPassed && failures.length === 0) {
      console.log("ALL SEAT-LOCK OWNERSHIP TESTS PASSED.");
      console.log("8 corrupted ownership scenarios were rejected.");
      console.log("No M-Pesa requests were sent.");
      console.log("Synthetic records cleaned up.");
    } else {
      console.log("SEAT-LOCK OWNERSHIP TESTS FAILED.");

      for (const failure of failures) {
        console.log("-", failure);
      }

      console.log(
        "Inspect any CLEANUP WARNING before running another test."
      );

      process.exitCode = 1;
    }

    console.log("==============================================");
  }
}

main().catch((error) => {
  console.error("UNEXPECTED TEST ERROR:", error);
  process.exitCode = 1;
});
