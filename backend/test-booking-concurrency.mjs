import "dotenv/config";
import dotenv from "dotenv";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  getIdToken,
} from "firebase/auth";

dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

const require = createRequire(import.meta.url);
const { db } = require("./firebaseAdmin");

const MATCH_ID = "scheduled-100";
const STADIUM_ID = "talanta";
const SEAT_ID = "south-A1";
const EXPECTED_AMOUNT = 500;
const API_URL = "http://localhost:5000/api/bookings/create";

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig, "booking-concurrency-test");
const auth = getAuth(app);

const rl = readline.createInterface({
  input: stdin,
  output: stdout,
});

let winner = null;
let testPassed = false;

function ask(question) {
  return rl.question(question);
}

// Password input is hidden without switching the terminal into raw mode.
async function hiddenPassword(question) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error(
      "Hidden password input requires a normal interactive PowerShell terminal.",
    );
  }

  stdout.write(question);

  return new Promise((resolve, reject) => {
    let password = "";

    function onData(data) {
      for (const char of data.toString()) {
        if (char === "\u0003") {
          cleanup();
          reject(new Error("Password input cancelled."));
          return;
        }

        if (char === "\r" || char === "\n") {
          cleanup();
          stdout.write("\n");
          resolve(password);
          return;
        }

        if (char === "\u007f" || char === "\b") {
          password = password.slice(0, -1);
        } else {
          password += char;
        }
      }
    }

    function cleanup() {
      stdin.setRawMode(false);
      stdin.removeListener("data", onData);
    }

    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

function makeSeatLockId(matchId, seatId) {
  return crypto
    .createHash("sha256")
    .update(`${matchId}_${seatId}`)
    .digest("hex");
}

async function getCustomerToken(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);

  const token = await getIdToken(credential.user);

  const result = {
    token,
    uid: credential.user.uid,
  };

  await signOut(auth);

  return result;
}

async function submitBooking(token) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      matchId: MATCH_ID,
      stadiumId: STADIUM_ID,
      seatIds: [SEAT_ID],
    }),
  });

  let body = {};

  try {
    body = await response.json();
  } catch {
    // Keep an empty response body if the server did not return JSON.
  }

  return {
    status: response.status,
    body,
  };
}

async function cleanup() {
  if (!winner) {
    console.log("\nNo winning booking was identified.");
    return;
  }

  console.log("\nVERIFYING AND CLEANING TEST RECORDS");

  const bookingRef = db.collection("bookings").doc(winner.bookingId);
  const paymentRef = db.collection("payments").doc(winner.paymentId);
  const lockRef = db
    .collection("seatLocks")
    .doc(makeSeatLockId(MATCH_ID, SEAT_ID));

  try {
    await db.runTransaction(async (transaction) => {
      const [bookingSnap, paymentSnap, lockSnap] = await Promise.all([
        transaction.get(bookingRef),
        transaction.get(paymentRef),
        transaction.get(lockRef),
      ]);

      if (!bookingSnap.exists || !paymentSnap.exists || !lockSnap.exists) {
        throw new Error("A test record is missing. Cleanup stopped.");
      }

      const booking = bookingSnap.data();
      const payment = paymentSnap.data();
      const lock = lockSnap.data();

      if (
        booking.bookingId !== winner.bookingId ||
        booking.customerId !== winner.uid ||
        booking.matchId !== MATCH_ID ||
        !booking.seatIds?.includes(SEAT_ID) ||
        booking.status !== "awaiting_payment"
      ) {
        throw new Error("Booking cleanup safety check failed.");
      }

      if (
        payment.paymentId !== winner.paymentId ||
        payment.bookingId !== winner.bookingId ||
        payment.customerId !== winner.uid ||
        payment.status !== "pending" ||
        payment.checkoutRequestId ||
        payment.merchantRequestId ||
        payment.mpesaReceiptNumber
      ) {
        throw new Error("Payment cleanup safety check failed.");
      }

      if (
        lock.bookingId !== winner.bookingId ||
        lock.customerId !== winner.uid ||
        lock.matchId !== MATCH_ID ||
        lock.seatId !== SEAT_ID ||
        lock.status !== "held"
      ) {
        throw new Error("Seat lock cleanup safety check failed.");
      }

      transaction.delete(bookingRef);
      transaction.delete(paymentRef);
      transaction.delete(lockRef);
    });

    console.log("PASS: Test booking deleted.");
    console.log("PASS: Test payment deleted.");
    console.log("PASS: Test seat lock deleted.");
  } catch (error) {
    console.error("CLEANUP STOPPED:", error.message);
    console.error("Inspect the records manually. Do not delete them blindly.");
  }
}

async function runTest() {
  try {
    console.log("\nMATCHDAY SIMULTANEOUS SEAT BOOKING TEST");
    console.log("---------------------------------------");
    console.log("Match:", MATCH_ID);
    console.log("Stadium:", STADIUM_ID);
    console.log("Seat:", SEAT_ID);
    console.log("Expected price: KSh", EXPECTED_AMOUNT);

    if (
      !firebaseConfig.apiKey ||
      !firebaseConfig.authDomain ||
      !firebaseConfig.projectId ||
      !firebaseConfig.appId
    ) {
      throw new Error(
        "Firebase configuration is missing. Check your root .env file.",
      );
    }

    const emailA = (await ask("\nCustomer A email: ")).trim();
    const passwordA = await hiddenPassword("Customer A password: ");

    const emailB = (await ask("\nCustomer B email: ")).trim();
    const passwordB = await hiddenPassword("Customer B password: ");

    if (!emailA || !emailB || !passwordA || !passwordB) {
      throw new Error("Both customers' credentials are required.");
    }

    if (emailA.toLowerCase() === emailB.toLowerCase()) {
      throw new Error("Use two different customer accounts.");
    }

    console.log("\nAUTHENTICATING CUSTOMER A");

    let customerA;

    try {
      customerA = await getCustomerToken(emailA, passwordA);
      console.log("PASS: Customer A authenticated.");
    } catch (error) {
      throw new Error(`Customer A authentication failed: ${error.code}`);
    }

    console.log("\nAUTHENTICATING CUSTOMER B");

    let customerB;

    try {
      customerB = await getCustomerToken(emailB, passwordB);
      console.log("PASS: Customer B authenticated.");
    } catch (error) {
      throw new Error(`Customer B authentication failed: ${error.code}`);
    }

    if (customerA.uid === customerB.uid) {
      throw new Error("Both accounts belong to the same Firebase user.");
    }

    console.log("\nSENDING BOTH BOOKING REQUESTS SIMULTANEOUSLY...");

    const [resultA, resultB] = await Promise.all([
      submitBooking(customerA.token),
      submitBooking(customerB.token),
    ]);

    console.log("\nCUSTOMER A HTTP:", resultA.status);
    console.log("CUSTOMER A RESPONSE:", resultA.body);

    console.log("\nCUSTOMER B HTTP:", resultB.status);
    console.log("CUSTOMER B RESPONSE:", resultB.body);

    const successful = [
      { result: resultA, customer: customerA },
      { result: resultB, customer: customerB },
    ].filter(({ result }) => result.status === 201);

    const rejected = [resultA, resultB].filter(
      (result) => result.status === 409,
    );

    if (successful.length !== 1 || rejected.length !== 1) {
      throw new Error(
        `Expected one HTTP 201 and one HTTP 409. Received ${successful.length} successes and ${rejected.length} conflicts.`,
      );
    }

    const winningResult = successful[0].result;
    const winningCustomer = successful[0].customer;

    if (
      !winningResult.body.bookingId ||
      !winningResult.body.paymentId ||
      winningResult.body.totalAmount !== EXPECTED_AMOUNT
    ) {
      throw new Error("Winning response contains invalid booking details.");
    }

    winner = {
      uid: winningCustomer.uid,
      bookingId: winningResult.body.bookingId,
      paymentId: winningResult.body.paymentId,
    };

    console.log("\nPASS: Exactly one booking succeeded.");
    console.log("PASS: The competing request was rejected.");

    console.log("\nVERIFYING FIRESTORE RECORDS");

    const bookingRef = db.collection("bookings").doc(winner.bookingId);
    const paymentRef = db.collection("payments").doc(winner.paymentId);
    const lockRef = db
      .collection("seatLocks")
      .doc(makeSeatLockId(MATCH_ID, SEAT_ID));

    const [bookingSnap, paymentSnap, lockSnap, bookingsSnap] =
      await Promise.all([
        bookingRef.get(),
        paymentRef.get(),
        lockRef.get(),
        db.collection("bookings").where("matchId", "==", MATCH_ID).get(),
      ]);

    if (!bookingSnap.exists || !paymentSnap.exists || !lockSnap.exists) {
      throw new Error("Expected Firestore records are missing.");
    }

    const booking = bookingSnap.data();
    const payment = paymentSnap.data();
    const lock = lockSnap.data();

    if (
      booking.customerId !== winner.uid ||
      booking.status !== "awaiting_payment" ||
      booking.totalAmount !== EXPECTED_AMOUNT
    ) {
      throw new Error("Booking document verification failed.");
    }

    console.log("PASS: Booking document verified.");

    if (
      payment.bookingId !== winner.bookingId ||
      payment.customerId !== winner.uid ||
      payment.status !== "pending" ||
      payment.amount !== EXPECTED_AMOUNT
    ) {
      throw new Error("Payment document verification failed.");
    }

    console.log("PASS: Payment document verified.");

    if (
      lock.bookingId !== winner.bookingId ||
      lock.customerId !== winner.uid ||
      lock.status !== "held"
    ) {
      throw new Error("Seat lock verification failed.");
    }

    console.log("PASS: Seat lock verified.");

    const seatBookings = bookingsSnap.docs.filter((doc) =>
      doc.data().seatIds?.includes(SEAT_ID),
    );

    const activeBookings = seatBookings.filter((doc) =>
      ["awaiting_payment", "awaiting_verification", "confirmed"].includes(
        doc.data().status,
      ),
    );

    if (seatBookings.length !== 1 || activeBookings.length !== 1) {
      throw new Error(
        `Expected one booking for the seat. Found ${seatBookings.length} total and ${activeBookings.length} active.`,
      );
    }

    console.log("PASS: Only one booking exists for this seat.");
    console.log("PASS: Only one active booking exists.");

    console.log("\nNO M-PESA REQUEST WAS SENT.");

    testPassed = true;
  } catch (error) {
    console.error("\nTEST FAILED:", error.message);
  } finally {
    await cleanup();
    rl.close();

    console.log("\n---------------------------------------");
    console.log(
      testPassed
        ? "SIMULTANEOUS BOOKING TEST PASSED."
        : "SIMULTANEOUS BOOKING TEST NOT PASSED.",
    );
  }
}

runTest();
