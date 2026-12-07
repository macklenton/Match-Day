
import dotenv from "dotenv";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import readline from "node:readline";

import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";

const require = createRequire(import.meta.url);
const { db: adminDb } = require("./firebaseAdmin");

const currentDir = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(currentDir, "../.env"),
});

const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
});

const auth = getAuth(app);
const BASE_URL = "http://localhost:5000";

const MATCH_ID = "scheduled-100";
const STADIUM_ID = "talanta";
const SEAT_ID = "south-A1";
const EXPECTED_AMOUNT = 500;

let createdBookingId = null;
let createdPaymentId = null;
let customerUid = null;

function lockId(matchId, seatId) {
  return crypto
    .createHash("sha256")
    .update(`${matchId}_${seatId}`)
    .digest("hex");
}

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

async function verifyAndCleanup() {
  if (!createdBookingId || !createdPaymentId || !customerUid) {
    console.log("No complete test booking was created. Nothing to clean.");
    return;
  }

  console.log("\nVERIFYING AND CLEANING TEST RECORDS");

  const bookingRef = adminDb.collection("bookings").doc(createdBookingId);
  const paymentRef = adminDb.collection("payments").doc(createdPaymentId);

  const seatLockRef = adminDb
    .collection("seatLocks")
    .doc(lockId(MATCH_ID, SEAT_ID));

  await adminDb.runTransaction(async (transaction) => {
    const [bookingSnap, paymentSnap, lockSnap] = await Promise.all([
      transaction.get(bookingRef),
      transaction.get(paymentRef),
      transaction.get(seatLockRef),
    ]);

    if (!bookingSnap.exists || !paymentSnap.exists || !lockSnap.exists) {
      throw new Error("A test record is missing. Manual inspection required.");
    }

    const booking = bookingSnap.data();
    const payment = paymentSnap.data();
    const lock = lockSnap.data();

    const safe =
      booking.bookingId === createdBookingId &&
      booking.customerId === customerUid &&
      booking.matchId === MATCH_ID &&
      booking.status === "awaiting_payment" &&
      booking.seatIds?.includes(SEAT_ID) &&
      payment.paymentId === createdPaymentId &&
      payment.bookingId === createdBookingId &&
      payment.customerId === customerUid &&
      payment.status === "pending" &&
      !payment.checkoutRequestId &&
      !payment.merchantRequestId &&
      !payment.mpesaReceiptNumber &&
      lock.bookingId === createdBookingId &&
      lock.customerId === customerUid &&
      lock.matchId === MATCH_ID &&
      lock.seatId === SEAT_ID &&
      lock.status === "held";

    if (!safe) {
      throw new Error(
        "Cleanup safety checks failed. Records were NOT deleted."
      );
    }

    transaction.delete(bookingRef);
    transaction.delete(paymentRef);
    transaction.delete(seatLockRef);
  });

  console.log("PASS: Test booking deleted.");
  console.log("PASS: Test payment deleted.");
  console.log("PASS: Test seat lock deleted.");
}

async function main() {
  try {
    console.log("MATCHDAY SUCCESSFUL BOOKING TEST");
    console.log("Match:", MATCH_ID);
    console.log("Stadium:", STADIUM_ID);
    console.log("Seat:", SEAT_ID);

    const email = await ask("Customer email: ");
    const password = await hiddenPassword("Customer password");

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    customerUid = credential.user.uid;

    console.log("Customer authentication: SUCCESS");

    const token = await credential.user.getIdToken();

    const response = await fetch(`${BASE_URL}/api/bookings/create`, {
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

    const result = await response.json();

    if (response.status !== 201 || !result.success) {
      throw new Error(
        `Booking creation failed: HTTP ${response.status} - ${result.message}`
      );
    }

    createdBookingId = result.bookingId;
    createdPaymentId = result.paymentId;

    console.log("PASS: Booking created.");
    console.log("Booking ID:", createdBookingId);
    console.log("Payment ID:", createdPaymentId);

    if (result.totalAmount !== EXPECTED_AMOUNT) {
      throw new Error("Unexpected booking amount.");
    }

    console.log("PASS: Booking amount is KSh 500.");

    const [bookingSnap, paymentSnap, lockSnap] = await Promise.all([
      adminDb.collection("bookings").doc(createdBookingId).get(),
      adminDb.collection("payments").doc(createdPaymentId).get(),
      adminDb.collection("seatLocks").doc(lockId(MATCH_ID, SEAT_ID)).get(),
    ]);

    if (!bookingSnap.exists) throw new Error("Booking document missing.");
    if (!paymentSnap.exists) throw new Error("Payment document missing.");
    if (!lockSnap.exists) throw new Error("Seat lock missing.");

    const booking = bookingSnap.data();
    const payment = paymentSnap.data();
    const lock = lockSnap.data();

    if (
      booking.customerId !== customerUid ||
      booking.status !== "awaiting_payment" ||
      booking.totalAmount !== EXPECTED_AMOUNT &&
        booking.totalAmount !== undefined
    ) {
      throw new Error("Booking document validation failed.");
    }

    console.log("PASS: Booking document verified.");

    if (
      payment.bookingId !== createdBookingId ||
      payment.customerId !== customerUid ||
      payment.status !== "pending" ||
      payment.amount !== EXPECTED_AMOUNT ||
      payment.checkoutRequestId !== null
    ) {
      throw new Error("Payment document validation failed.");
    }

    console.log("PASS: Payment document verified.");

    if (
      lock.bookingId !== createdBookingId ||
      lock.customerId !== customerUid ||
      lock.status !== "held" ||
      lock.seatId !== SEAT_ID
    ) {
      throw new Error("Seat lock validation failed.");
    }

    console.log("PASS: Seat lock verified.");

    console.log("\nNO M-PESA REQUEST WAS SENT.");
  } catch (error) {
    console.error("\nTEST ERROR:", error.message);
  } finally {
    try {
      await verifyAndCleanup();
    } catch (error) {
      console.error("CLEANUP WARNING:", error.message);
      console.error("Inspect the test records manually.");
    }

    await signOut(auth).catch(() => {});
  }
}

await main();
