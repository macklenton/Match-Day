import dotenv from "dotenv";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import readline from "node:readline";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(currentDir, "../.env") });

const require = createRequire(import.meta.url);
const { db } = require("./firebaseAdmin");

const app = initializeApp(
  {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    appId: process.env.VITE_FIREBASE_APP_ID,
  },
  `admin-payment-test-${Date.now()}`,
);

const auth = getAuth(app);
const BASE_URL = "http://localhost:5000";

const TEST_AMOUNT = 500;
const TEST_RECEIPT = `TEST${Date.now()}`;
const TEST_PHONE = "254700000001";

const MATCH_ID = `TEST_MATCH_${Date.now()}`;
const STADIUM_ID = `TEST_STADIUM_${Date.now()}`;
const SEAT_ID = "south-A1";

const bookingRef = db.collection("bookings").doc();
const paymentRef = db.collection("payments").doc();

const bookingId = bookingRef.id;
const paymentId = paymentRef.id;

const lockId = crypto
  .createHash("sha256")
  .update(`${MATCH_ID}_${SEAT_ID}`)
  .digest("hex");

const lockRef = db.collection("seatLocks").doc(lockId);
const ticketRef = db.collection("tickets").doc(`${bookingId}_1`);

let customerUid = null;
let recordsCreated = false;
let testPassed = false;

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function hiddenPassword(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("Run this script in PowerShell."));
      return;
    }

    process.stdout.write(question + " (input hidden): ");

    let password = "";

    const finish = (value) => {
      process.stdin.removeListener("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
      resolve(value);
    };

    const onData = (chunk) => {
      for (const character of chunk.toString()) {
        if (character === "\u0003") {
          process.stdin.removeListener("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          reject(new Error("Cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish(password);
          return;
        }

        if (character === "\u007f" || character === "\u0008") {
          password = password.slice(0, -1);
        } else {
          password += character;
        }
      }
    };

    process.stdin.setEncoding("utf8");
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function login(label) {
  const email = await ask(`${label} email: `);
  const password = await hiddenPassword(`${label} password`);

  const credential = await signInWithEmailAndPassword(auth, email, password);
  const token = await credential.user.getIdToken(true);
  const uid = credential.user.uid;

  await signOut(auth);

  console.log(`PASS: ${label} authenticated.`);

  return { token, uid };
}

async function request(token, endpoint, body) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  let result = {};

  try {
    result = await response.json();
  } catch {
    // Preserve an empty response if the server returns non-JSON.
  }

  return { status: response.status, body: result };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }

  console.log(`PASS: ${message}`);
}

async function createSyntheticRecords() {
  const booking = {
    bookingId,
    customerId: customerUid,
    matchId: MATCH_ID,
    stadiumId: STADIUM_ID,
    match: {
      homeTeam: "TEST HOME",
      awayTeam: "TEST AWAY",
      date: "2027-02-06",
    },
    stadium: {
      name: "TEST STADIUM",
    },
    status: "awaiting_verification",
    seatIds: [SEAT_ID],
    seats: [{ seatId: SEAT_ID, price: TEST_AMOUNT }],
    totalAmount: TEST_AMOUNT,
    createdAt: new Date(),
  };

  const payment = {
    paymentId,
    bookingId,
    customerId: customerUid,
    amount: TEST_AMOUNT,
    status: "awaiting_verification",
    phoneNumber: TEST_PHONE,
    transactionPhone: TEST_PHONE,
    transactionAmount: TEST_AMOUNT,
    mpesaReceiptNumber: TEST_RECEIPT,
    checkoutRequestId: `TEST_CHECKOUT_${Date.now()}`,
    merchantRequestId: `TEST_MERCHANT_${Date.now()}`,
    createdAt: new Date(),
  };

  const lock = {
    matchId: MATCH_ID,
    seatId: SEAT_ID,
    bookingId,
    customerId: customerUid,
    status: "payment_pending",
    expiresAt: null,
  };

  await db.runTransaction(async (transaction) => {
    const [bookingSnap, paymentSnap, lockSnap, ticketSnap] = await Promise.all([
      transaction.get(bookingRef),
      transaction.get(paymentRef),
      transaction.get(lockRef),
      transaction.get(ticketRef),
    ]);

    assert(!bookingSnap.exists, "Synthetic booking ID is unused.");
    assert(!paymentSnap.exists, "Synthetic payment ID is unused.");
    assert(!lockSnap.exists, "Synthetic seat lock ID is unused.");
    assert(!ticketSnap.exists, "Synthetic ticket ID is unused.");

    transaction.create(bookingRef, booking);
    transaction.create(paymentRef, payment);
    transaction.create(lockRef, lock);
  });

  recordsCreated = true;
  console.log("PASS: Synthetic booking, payment and seat lock created.");
}

async function cleanup() {
  if (!recordsCreated) {
    console.log("No complete synthetic test records to clean.");
    return;
  }

  console.log("\nCLEANING SYNTHETIC TEST RECORDS");

  await db.runTransaction(async (transaction) => {
    const [bookingSnap, paymentSnap, lockSnap, ticketSnap] = await Promise.all([
      transaction.get(bookingRef),
      transaction.get(paymentRef),
      transaction.get(lockRef),
      transaction.get(ticketRef),
    ]);

    if (!bookingSnap.exists || !paymentSnap.exists || !lockSnap.exists) {
      throw new Error("A test record is missing. Cleanup stopped.");
    }

    const booking = bookingSnap.data();
    const payment = paymentSnap.data();
    const lock = lockSnap.data();

    if (
      booking.bookingId !== bookingId ||
      booking.customerId !== customerUid ||
      booking.matchId !== MATCH_ID ||
      payment.paymentId !== paymentId ||
      payment.bookingId !== bookingId ||
      payment.customerId !== customerUid ||
      lock.bookingId !== bookingId ||
      lock.matchId !== MATCH_ID ||
      lock.seatId !== SEAT_ID
    ) {
      throw new Error("Cleanup ownership checks failed. Nothing deleted.");
    }

    if (
      ticketSnap.exists &&
      (ticketSnap.data().bookingId !== bookingId ||
        ticketSnap.data().customerId !== customerUid)
    ) {
      throw new Error("Ticket ownership check failed. Nothing deleted.");
    }

    transaction.delete(bookingRef);
    transaction.delete(paymentRef);
    transaction.delete(lockRef);

    if (ticketSnap.exists) {
      transaction.delete(ticketRef);
    }
  });

  console.log("PASS: Synthetic booking deleted.");
  console.log("PASS: Synthetic payment deleted.");
  console.log("PASS: Synthetic seat lock deleted.");
  console.log("PASS: Synthetic ticket deleted if it existed.");
}

async function main() {
  try {
    console.log("\nMATCHDAY ADMIN PAYMENT VERIFICATION TEST");
    console.log("-----------------------------------------");

    assert(
      Boolean(process.env.VITE_FIREBASE_API_KEY) &&
        Boolean(process.env.VITE_FIREBASE_AUTH_DOMAIN) &&
        Boolean(process.env.VITE_FIREBASE_PROJECT_ID) &&
        Boolean(process.env.VITE_FIREBASE_APP_ID),
      "Firebase client configuration loaded.",
    );

    const admin = await login("Admin");
    const customer = await login("Customer");

    customerUid = customer.uid;

    assert(
      admin.uid !== customer.uid,
      "Admin and customer are different Firebase accounts.",
    );

    await createSyntheticRecords();

    const reconcileEndpoint = `/api/admin/payments/${paymentId}/reconcile`;

    const verifyEndpoint = `/api/admin/payments/${paymentId}/verify`;

    console.log("\n1. CUSTOMER ACCESS TEST");

    const customerReconcile = await request(customer.token, reconcileEndpoint, {
      confirmedInSafaricom: true,
      receiptNumber: TEST_RECEIPT,
      amount: TEST_AMOUNT,
      verificationNote: "Synthetic test",
    });

    assert(
      customerReconcile.status === 403,
      `Customer reconciliation access denied (HTTP ${customerReconcile.status}).`,
    );

    const customerApproval = await request(customer.token, verifyEndpoint, {
      decision: "approve",
      verificationNote: "Synthetic test",
    });

    assert(
      customerApproval.status === 403,
      `Customer approval access denied (HTTP ${customerApproval.status}).`,
    );

    console.log("\n2. APPROVAL WITHOUT RECONCILIATION");

    const prematureApproval = await request(admin.token, verifyEndpoint, {
      decision: "approve",
      verificationNote: "Testing premature approval",
    });

    assert(
      prematureApproval.status === 400,
      "Approval rejected before independent reconciliation.",
    );

    console.log("\n3. INVALID RECONCILIATION DETAILS");

    const wrongReceipt = await request(admin.token, reconcileEndpoint, {
      confirmedInSafaricom: true,
      receiptNumber: "WRONG_RECEIPT",
      amount: TEST_AMOUNT,
      verificationNote: "Testing wrong receipt",
    });

    assert(wrongReceipt.status === 400, "Incorrect receipt rejected.");

    const wrongAmount = await request(admin.token, reconcileEndpoint, {
      confirmedInSafaricom: true,
      receiptNumber: TEST_RECEIPT,
      amount: TEST_AMOUNT + 100,
      verificationNote: "Testing wrong amount",
    });

    assert(wrongAmount.status === 400, "Incorrect amount rejected.");

    console.log("\n4. CORRECT RECONCILIATION");

    const reconciliation = await request(admin.token, reconcileEndpoint, {
      confirmedInSafaricom: true,
      receiptNumber: TEST_RECEIPT,
      amount: TEST_AMOUNT,
      verificationNote: "Synthetic test reconciliation",
    });

    assert(
      reconciliation.status === 200 && reconciliation.body.success === true,
      `Correct reconciliation accepted (HTTP ${reconciliation.status}).`,
    );

    const paymentAfterReconciliation = await paymentRef.get();

    const reconciledPayment = paymentAfterReconciliation.data();

    assert(
      reconciledPayment.safaricomVerification?.confirmed === true,
      "Safaricom verification audit was recorded.",
    );

    assert(
      reconciledPayment.safaricomVerification?.receiptNumber === TEST_RECEIPT &&
        reconciledPayment.safaricomVerification?.amount === TEST_AMOUNT,
      "Reconciliation receipt and amount match.",
    );

    const repeatedReconciliation = await request(
      admin.token,
      reconcileEndpoint,
      {
        confirmedInSafaricom: true,
        receiptNumber: TEST_RECEIPT,
        amount: TEST_AMOUNT,
        verificationNote: "Repeated synthetic reconciliation",
      },
    );

    assert(
      repeatedReconciliation.status === 200 &&
        repeatedReconciliation.body.alreadyRecorded === true,
      "Repeated identical reconciliation is idempotent.",
    );

    console.log("\n5. ADMIN APPROVAL");

    const approval = await request(admin.token, verifyEndpoint, {
      decision: "approve",
      verificationNote: "Synthetic test approval",
    });

    assert(
      approval.status === 200 &&
        approval.body.success === true &&
        approval.body.ticketCount === 1,
      "Admin approval succeeded and returned one ticket.",
    );

    const [finalPayment, finalBooking, finalLock, finalTicket] =
      await Promise.all([
        paymentRef.get(),
        bookingRef.get(),
        lockRef.get(),
        ticketRef.get(),
      ]);

    assert(
      finalPayment.data().status === "verified",
      "Payment status is verified.",
    );

    assert(
      finalBooking.data().status === "confirmed",
      "Booking status is confirmed.",
    );

    assert(finalLock.data().status === "sold", "Seat lock status is sold.");

    assert(
      finalTicket.exists &&
        finalTicket.data().bookingId === bookingId &&
        finalTicket.data().customerId === customerUid &&
        finalTicket.data().status === "valid",
      "Customer ticket was created correctly.",
    );

    console.log("\n6. DUPLICATE APPROVAL TEST");

    const repeatedApproval = await request(admin.token, verifyEndpoint, {
      decision: "approve",
      verificationNote: "Repeated synthetic approval",
    });

    assert(
      repeatedApproval.status === 200 &&
        repeatedApproval.body.alreadyVerified === true,
      "Repeated approval handled idempotently.",
    );

    const repeatedReject = await request(admin.token, verifyEndpoint, {
      decision: "reject",
      verificationNote: "Testing rejection after approval",
    });

    console.log("REPEATED REJECTION HTTP:", repeatedReject.status);
    console.log("REPEATED REJECTION RESPONSE:", repeatedReject.body);

    assert(
      repeatedReject.status === 400,
      "Already-approved payment cannot subsequently be rejected.",
    );

    assert(
      repeatedReject.status === 400,
      "Already-approved payment cannot subsequently be rejected.",
    );

    const ticketsAfterRepeat = await db
      .collection("tickets")
      .where("bookingId", "==", bookingId)
      .get();

    assert(
      ticketsAfterRepeat.size === 1,
      "Repeated approval did not create duplicate tickets.",
    );

    testPassed = true;

    console.log("\nALL ADMIN PAYMENT VERIFICATION TESTS PASSED.");
    console.log("NO M-PESA REQUEST WAS SENT.");
    console.log("NO REAL CUSTOMER BOOKING WAS MODIFIED.");
  } catch (error) {
    console.error("\nTEST FAILED:", error.message);
  } finally {
    try {
      await cleanup();
    } catch (error) {
      console.error("\nCLEANUP WARNING:", error.message);
      console.error("Inspect the synthetic records manually.");
    }

    await signOut(auth).catch(() => {});

    console.log("\n-----------------------------------------");
    console.log(
      testPassed
        ? "ADMIN PAYMENT VERIFICATION TEST PASSED."
        : "ADMIN PAYMENT VERIFICATION TEST NOT PASSED.",
    );
  }
}

await main();
