const express = require("express");
const cors = require("cors");
const axios = require("axios");
const crypto = require("crypto");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables BEFORE initializing Firebase.
dotenv.config({ path: path.join(__dirname, ".env") });

const { adminAuth, db } = require("./firebaseAdmin");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const createAiRoutes = require("./ai/aiRoutes");
const createIssueRoutes = require("./issues/issueRoutes");
// --------------------------------------------------
// ENVIRONMENT
// --------------------------------------------------

const app = express();
const PORT = process.env.PORT || 5000;

const MPESA_ENV = String(process.env.MPESA_ENV || "sandbox")
  .trim()
  .toLowerCase();

if (!["sandbox", "production"].includes(MPESA_ENV)) {
  throw new Error("Invalid MPESA_ENV. Use either sandbox or production.");
}

const BASE_URL =
  MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

const BOOKINGS = "bookings";
const PAYMENTS = "payments";
const TICKETS = "tickets";
const SEAT_LOCKS = "seatLocks";
const CALLBACKS = "mpesaCallbacks";
const RECEIPT_CLAIMS = "mpesaReceiptClaims";

const HOLD_MINUTES = 10;
const CALLBACK_RETRY_MS = 15000;
const CALLBACK_BATCH_SIZE = 25;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "1mb" }));

// --------------------------------------------------
// FIREBASE AUTHENTICATION
// --------------------------------------------------

async function verifyFirebaseToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const idToken = authHeader.substring(7);

    if (!idToken) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
    }

    const decodedToken = await adminAuth.verifyIdToken(idToken);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || null,
      admin: decodedToken.admin === true,
    };

    return next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Your session is invalid or expired.",
    });
  }
}

function verifyAdmin(req, res, next) {
  if (!req.user || req.user.admin !== true) {
    return res.status(403).json({
      success: false,
      message: "Administrator access required.",
    });
  }

  return next();
}
// --------------------------------------------------
// ADMIN: MATCHDAY AI ROUTES
// --------------------------------------------------

app.use(
  "/api/admin/ai",
  createAiRoutes({
    verifyFirebaseToken,
    verifyAdmin,
  }),
);
app.use(
  "/api",
  createIssueRoutes({
    db,
    FieldValue,
    verifyFirebaseToken,
    verifyAdmin,
  }),
);
// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

function makeSeatLockId(matchId, seatId) {
  return crypto
    .createHash("sha256")
    .update(`${matchId}_${seatId}`)
    .digest("hex");
}

function makeReceiptClaimId(receiptNumber) {
  return crypto
    .createHash("sha256")
    .update(String(receiptNumber).trim().toUpperCase())
    .digest("hex");
}

function normalizePhoneNumber(phone) {
  if (phone === null || phone === undefined) return null;

  let value = String(phone).replace(/[\s-]/g, "");

  if (/^0[17]\d{8}$/.test(value)) {
    value = `254${value.substring(1)}`;
  } else if (/^\+254[17]\d{8}$/.test(value)) {
    value = value.substring(1);
  }

  return /^254[17]\d{8}$/.test(value) ? value : null;
}

function generateTimestamp() {
  const eatTime = new Date(Date.now() + 3 * 60 * 60 * 1000);

  const year = eatTime.getUTCFullYear();
  const month = String(eatTime.getUTCMonth() + 1).padStart(2, "0");
  const day = String(eatTime.getUTCDate()).padStart(2, "0");
  const hours = String(eatTime.getUTCHours()).padStart(2, "0");
  const minutes = String(eatTime.getUTCMinutes()).padStart(2, "0");
  const seconds = String(eatTime.getUTCSeconds()).padStart(2, "0");

  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

function parseStandSeat(stadium, seatId) {
  if (typeof seatId !== "string") {
    throw new Error("Invalid seat ID.");
  }

  const separatorIndex = seatId.indexOf("-");

  if (separatorIndex === -1) {
    throw new Error(`Invalid seat ID: ${seatId}`);
  }

  const standId = seatId.slice(0, separatorIndex);
  const seatNumber = seatId.slice(separatorIndex + 1);

  const stands = stadium.stands || [];
  const layout = stadium.seatLayout || {};
  const rows = layout.rows || [];
  const seatsPerRow = Number(layout.seatsPerRow);

  const stand = stands.find((item) => item.id === standId);

  if (!stand) {
    throw new Error(`Invalid stand: ${standId}`);
  }

  const match = seatNumber.match(/^([A-Z]+)([1-9]\d*)$/);

  if (!match) {
    throw new Error(`Invalid seat number: ${seatNumber}`);
  }

  const row = match[1];
  const number = Number(match[2]);

  if (!Array.isArray(rows) || !rows.includes(row)) {
    throw new Error(`Invalid row: ${row}`);
  }

  if (!Number.isInteger(seatsPerRow) || number < 1 || number > seatsPerRow) {
    throw new Error(`Invalid seat number: ${number}`);
  }

  const price = Number(stand.priceKES);

  if (!Number.isSafeInteger(price) || price <= 0) {
    throw new Error(`Invalid price for stand: ${standId}`);
  }

  return {
    seatId,
    standId,
    standName: stand.name || standId,
    category: stand.category || null,
    row,
    seatNumber: number,
    price,
  };
}

async function getAccessToken() {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;

  if (!consumerKey || !consumerSecret) {
    throw new Error("Daraja credentials are not configured.");
  }

  const credentials = Buffer.from(`${consumerKey}:${consumerSecret}`).toString(
    "base64",
  );

  const response = await axios.get(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: {
        Authorization: `Basic ${credentials}`,
      },
      timeout: 15000,
    },
  );

  if (!response.data?.access_token) {
    throw new Error("Safaricom did not return an access token.");
  }

  return response.data.access_token;
}

function getCallbackMetadata(callbackBody) {
  const items = callbackBody?.Body?.stkCallback?.CallbackMetadata?.Item || [];

  const metadata = {};

  for (const item of items) {
    if (item.Name) {
      metadata[item.Name] = item.Value ?? null;
    }
  }

  return metadata;
}

function callbackDocumentId(callback) {
  const metadata = getCallbackMetadata({
    Body: { stkCallback: callback },
  });

  const identity = [
    callback.CheckoutRequestID || "",
    callback.MerchantRequestID || "",
    callback.ResultCode ?? "",
    metadata.MpesaReceiptNumber || "",
    metadata.Amount ?? "",
    metadata.PhoneNumber ?? "",
  ].join("|");

  return crypto.createHash("sha256").update(identity).digest("hex");
}

function toDate(value) {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (value?.toDate) {
    return value.toDate();
  }

  if (value?._seconds) {
    return new Date(value._seconds * 1000);
  }

  if (value?.seconds) {
    return new Date(value.seconds * 1000);
  }

  return null;
}
function toISOString(value) {
  const date = toDate(value);
  return date ? date.toISOString() : null;
}

function serializeTicket(ticket, payment) {
  const match = ticket.match || {};
  const stadium = ticket.stadium || {};
  const seat = ticket.seat || {};

  return {
    ticketId: ticket.ticketId,
    ticketNumber: ticket.ticketId,
    bookingId: ticket.bookingId,
    bookingReference: ticket.bookingId,

    customerId: ticket.customerId,

    matchId: ticket.matchId,
    homeTeam: match.homeTeam || "Home Team",
    awayTeam: match.awayTeam || "Away Team",
    matchDate: match.date || null,
    kickoff: match.time || null,
    match,

    stadiumId: ticket.stadiumId,
    stadium: stadium.name || "Stadium",
    stadiumName: stadium.name || "Stadium",
    stadiumLocation: stadium.location || null,

    seat,
    seatId: ticket.seatId || seat.seatId || null,
    stand: seat.standName || null,
    seatNumber: seat.seatNumber || null,

    amount: ticket.amount ?? seat.price ?? 0,
    currency: ticket.currency || "KES",

    status: ticket.status || "valid",

    // This is a unique server-generated token, not a ticket ID.
    qrToken: ticket.qrToken || null,

    createdAt: toISOString(ticket.createdAt),

    paymentStatus: payment?.status || null,
    mpesaReceiptNumber: payment?.mpesaReceiptNumber || null,
    paymentMethod: "M-Pesa",
  };
}

function serializePayment(payment, paymentId) {
  return {
    paymentId,
    bookingId: payment.bookingId || null,
    bookingReference: payment.bookingId || null,

    amount: payment.amount ?? 0,
    currency: payment.currency || "KES",

    status: payment.status || "pending",
    phoneNumber: payment.phoneNumber || null,

    mpesaReceiptNumber: payment.mpesaReceiptNumber || null,
    receiptNumber: payment.mpesaReceiptNumber || null,

    transactionAmount: payment.transactionAmount ?? null,
    transactionDate: toISOString(payment.transactionDate),

    createdAt: toISOString(payment.createdAt),
    updatedAt: toISOString(payment.updatedAt),
    verifiedAt: toISOString(payment.verifiedAt),

    verificationMethod: payment.safaricomVerification?.method || null,

    ticketCount: payment.ticketCount || 0,
  };
}
function isDefiniteSafaricomRejection(error) {
  const data = error.response?.data;

  return (
    data && data.ResponseCode !== undefined && String(data.ResponseCode) !== "0"
  );
}

// --------------------------------------------------
// DURABLE CALLBACK INBOX
// --------------------------------------------------

async function storeMpesaCallback(callbackBody) {
  const callback = callbackBody?.Body?.stkCallback;

  if (!callback) {
    throw new Error("Invalid M-Pesa callback payload.");
  }

  if (
    !callback.CheckoutRequestID ||
    callback.ResultCode === undefined ||
    !Number.isSafeInteger(Number(callback.ResultCode))
  ) {
    throw new Error("Callback is missing valid transaction identifiers.");
  }

  const callbackId = callbackDocumentId(callback);
  const callbackRef = db.collection(CALLBACKS).doc(callbackId);

  await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(callbackRef);

    if (existing.exists) {
      return;
    }

    transaction.create(callbackRef, {
      checkoutRequestId: callback.CheckoutRequestID,
      merchantRequestId: callback.MerchantRequestID || null,
      resultCode: Number(callback.ResultCode),
      payload: callbackBody,
      status: "received",
      attempts: 0,
      retryable: true,
      receivedAt: FieldValue.serverTimestamp(),
      processedAt: null,
      processingError: null,
      nextRetryAt: Timestamp.now(),
    });
  });

  return callbackRef;
}

// --------------------------------------------------
// PROCESS A STORED CALLBACK
// --------------------------------------------------

async function processStoredCallback(callbackRef) {
  const callbackSnap = await callbackRef.get();

  if (!callbackSnap.exists) {
    throw new Error("Callback inbox record not found.");
  }

  const callbackRecord = callbackSnap.data();

  if (callbackRecord.status === "processed") {
    return "duplicate";
  }

  if (callbackRecord.retryable === false) {
    return "needs_reconciliation";
  }

  const callback = callbackRecord.payload?.Body?.stkCallback;

  if (!callback?.CheckoutRequestID) {
    throw new Error("Stored callback has no Checkout Request ID.");
  }

  const checkoutRequestId = callback.CheckoutRequestID;
  const resultCode = Number(callback.ResultCode);
  const metadata = getCallbackMetadata(callbackRecord.payload);

  const paymentQuery = await db
    .collection(PAYMENTS)
    .where("checkoutRequestId", "==", checkoutRequestId)
    .limit(1)
    .get();

  if (paymentQuery.empty) {
    throw new Error(
      "Matching payment not found yet. Callback will be retried.",
    );
  }

  const paymentRef = paymentQuery.docs[0].ref;

  const processingResult = await db.runTransaction(async (transaction) => {
    const paymentSnap = await transaction.get(paymentRef);

    if (!paymentSnap.exists) {
      throw new Error("Payment record not found.");
    }

    const payment = paymentSnap.data();

    if (payment.checkoutRequestId !== checkoutRequestId) {
      throw new Error("Checkout Request ID mismatch.");
    }

    if (!payment.bookingId) {
      throw new Error("Payment has no associated booking.");
    }

    const bookingRef = db.collection(BOOKINGS).doc(payment.bookingId);
    const bookingSnap = await transaction.get(bookingRef);

    if (!bookingSnap.exists) {
      throw new Error("Associated booking not found.");
    }

    const booking = bookingSnap.data();

    if (payment.processedCallbackId === callbackRef.id) {
      return "duplicate";
    }

    // A real callback must never overwrite sandbox mock evidence.
    if (payment.sandboxMock?.enabled === true) {
      return "needs_reconciliation";
    }

    // Protect independently verified payment evidence.
    if (payment.safaricomVerification?.confirmed === true) {
      return "needs_reconciliation";
    }

    if (["verified", "rejected"].includes(payment.status)) {
      return "needs_reconciliation";
    }

    if (
      payment.status === "awaiting_verification" &&
      payment.processedCallbackId
    ) {
      return "needs_reconciliation";
    }

    if (payment.status === "failed") {
      return "needs_reconciliation";
    }

    if (
      booking.status !== "awaiting_payment" &&
      booking.status !== "awaiting_verification"
    ) {
      return "needs_reconciliation";
    }

    if (
      !Array.isArray(booking.seatIds) ||
      booking.seatIds.length === 0 ||
      new Set(booking.seatIds).size !== booking.seatIds.length ||
      booking.seatIds.some(
        (seatId) => typeof seatId !== "string" || !seatId.trim(),
      )
    ) {
      return "needs_reconciliation";
    }

    const lockRefs = booking.seatIds.map((seatId) =>
      db.collection(SEAT_LOCKS).doc(makeSeatLockId(booking.matchId, seatId)),
    );

    const lockSnapshots = [];

    for (const lockRef of lockRefs) {
      lockSnapshots.push(await transaction.get(lockRef));
    }

    // --------------------------------------------------
    // SUCCESSFUL CALLBACK
    // --------------------------------------------------

    if (resultCode === 0) {
      const amount = Number(metadata.Amount);
      const phone = normalizePhoneNumber(metadata.PhoneNumber);
      const expectedPhone = normalizePhoneNumber(payment.phoneNumber);

      const receipt =
        typeof metadata.MpesaReceiptNumber === "string"
          ? metadata.MpesaReceiptNumber.trim()
          : "";

      if (
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        amount !== payment.amount ||
        amount !== booking.totalAmount ||
        !phone ||
        !expectedPhone ||
        phone !== expectedPhone ||
        !receipt
      ) {
        return "needs_reconciliation";
      }

      for (let index = 0; index < lockSnapshots.length; index++) {
        const lockSnap = lockSnapshots[index];

        if (!lockSnap.exists) {
          return "needs_reconciliation";
        }

        const lock = lockSnap.data();

        if (
          lock.bookingId !== payment.bookingId ||
          lock.customerId !== payment.customerId ||
          lock.matchId !== booking.matchId ||
          lock.seatId !== booking.seatIds[index] ||
          !["payment_pending", "payment_initiating"].includes(lock.status)
        ) {
          return "needs_reconciliation";
        }
      }

      transaction.update(paymentRef, {
        status: "awaiting_verification",
        callbackResultCode: resultCode,
        callbackResult: callback.ResultDesc || null,
        mpesaReceiptNumber: receipt,
        transactionAmount: amount,
        transactionPhone: phone,
        transactionDate: metadata.TransactionDate ?? null,
        processedCallbackId: callbackRef.id,
        callbackReceivedAt: FieldValue.serverTimestamp(),
        reconciliationRequired: false,
        updatedAt: FieldValue.serverTimestamp(),
      });

      transaction.update(bookingRef, {
        status: "awaiting_verification",
        updatedAt: FieldValue.serverTimestamp(),
      });

      return "processed";
    }

    // --------------------------------------------------
    // UNSUCCESSFUL CALLBACK
    // --------------------------------------------------

    // IMPORTANT:
    // Do not automatically fail the payment or release seats here.
    // The callback endpoint does not independently authenticate
    // the sender. Preserve the booking and locks for investigation.

    transaction.update(paymentRef, {
      callbackResultCode: resultCode,
      callbackResult:
        callback.ResultDesc || "Callback reported an unsuccessful payment.",
      callbackReceivedAt: FieldValue.serverTimestamp(),
      reconciliationRequired: true,
      callbackNeedsManualReview: true,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return "needs_reconciliation";
  });

  // --------------------------------------------------
  // UPDATE CALLBACK INBOX RECORD
  // --------------------------------------------------

  await callbackRef.update({
    status:
      processingResult === "needs_reconciliation"
        ? "pending_reconciliation"
        : "processed",

    processingError:
      processingResult === "needs_reconciliation"
        ? "Payment and booking records require manual investigation."
        : null,

    processingNote: processingResult,
    retryable: false,
    processedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return processingResult;
}

// --------------------------------------------------
// RETRY CALLBACK INBOX
// --------------------------------------------------

let callbackWorkerRunning = false;

async function retryPendingCallbacks() {
  if (callbackWorkerRunning) return;

  callbackWorkerRunning = true;

  try {
    // Only retrieve retryable records, ordered by their next retry time.
    // Successfully processed and manually flagged records are excluded.
    const snapshot = await db
      .collection(CALLBACKS)
      .where("retryable", "==", true)
      .orderBy("nextRetryAt", "asc")
      .limit(CALLBACK_BATCH_SIZE)
      .get();

    const now = Date.now();

    for (const doc of snapshot.docs) {
      const record = doc.data();

      if (!["received", "pending_reconciliation"].includes(record.status)) {
        continue;
      }

      const nextRetry = toDate(record.nextRetryAt);

      if (nextRetry && nextRetry.getTime() > now) {
        continue;
      }

      try {
        await processStoredCallback(doc.ref);
      } catch (error) {
        const attempts = Number(record.attempts || 0) + 1;

        const delay = Math.min(
          CALLBACK_RETRY_MS * Math.pow(2, Math.min(attempts - 1, 5)),
          15 * 60 * 1000,
        );

        await doc.ref.update({
          status: "pending_reconciliation",
          attempts,
          retryable: true,
          processingError: error.message,
          nextRetryAt: Timestamp.fromMillis(Date.now() + delay),
          updatedAt: FieldValue.serverTimestamp(),
        });

        console.error("Callback retry failed:", {
          callbackId: doc.id,
          attempts,
          error: error.message,
        });
      }
    }
  } catch (error) {
    console.error("Callback retry worker error:", error.message);
  } finally {
    callbackWorkerRunning = false;
  }
}

// --------------------------------------------------
// BASIC ROUTE
// --------------------------------------------------

app.get("/", (req, res) => {
  return res.json({
    success: true,
    message: "MATCHDAY backend is running.",
    environment: MPESA_ENV,
  });
});

// --------------------------------------------------
// PUBLIC: SEAT AVAILABILITY
// --------------------------------------------------

app.get("/api/seat-availability", async (req, res) => {
  try {
    const matchId = String(req.query.matchId || "").trim();

    if (!matchId || matchId.length > 150 || matchId.includes("/")) {
      return res.status(400).json({
        success: false,
        message: "A valid matchId is required.",
      });
    }

    const snapshot = await db
      .collection(SEAT_LOCKS)
      .where("matchId", "==", matchId)
      .get();

    const seats = {};
    const now = Date.now();

    snapshot.forEach((doc) => {
      const lock = doc.data();
      const seatId = lock.seatId;

      if (!seatId || typeof seatId !== "string") return;

      // Permanently sold seats.
      if (lock.status === "sold") {
        seats[seatId] = "sold";
        return;
      }

      // Payment has started or is awaiting confirmation.
      if (
        lock.status === "payment_initiating" ||
        lock.status === "payment_pending"
      ) {
        seats[seatId] = lock.status;
        return;
      }

      // Only show holds that have not expired.
      if (lock.status === "held") {
        const expiresAt = lock.expiresAt;

        const expiryTime =
          expiresAt && typeof expiresAt.toMillis === "function"
            ? expiresAt.toMillis()
            : expiresAt instanceof Date
              ? expiresAt.getTime()
              : null;

        if (expiryTime !== null && expiryTime > now) {
          seats[seatId] = "held";
        }

        return;
      }

      // Unknown lock states must not silently become available.
      if (lock.status) {
        seats[seatId] = "reserved";
      }
    });

    return res.json({
      success: true,
      seats,
    });
  } catch (error) {
    console.error("Seat availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load seat availability.",
    });
  }
});

// --------------------------------------------------
// ADMIN: MATCH MANAGEMENT
// --------------------------------------------------

function validateMatchData(data) {
  const {
    matchday,
    date,
    time,
    homeTeam,
    awayTeam,
    stadiumId,
    status,
    homeScore,
    awayScore,
    stands,
  } = data || {};

  const parsedMatchday = Number(matchday);

  if (!Number.isSafeInteger(parsedMatchday) || parsedMatchday < 1) {
    throw new Error("Enter a valid matchday.");
  }

  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(`${date}T00:00:00`))
  ) {
    throw new Error("Enter a valid match date.");
  }

  if (typeof time !== "string" || !time.trim() || time.trim().length > 50) {
    throw new Error("Enter a valid match time.");
  }

  if (
    typeof homeTeam !== "string" ||
    !homeTeam.trim() ||
    typeof awayTeam !== "string" ||
    !awayTeam.trim()
  ) {
    throw new Error("Both teams are required.");
  }

  if (homeTeam.trim().toLowerCase() === awayTeam.trim().toLowerCase()) {
    throw new Error("A team cannot play against itself.");
  }

  if (typeof stadiumId !== "string" || !stadiumId.trim()) {
    throw new Error("Select a stadium.");
  }

  if (!["scheduled", "finished"].includes(status)) {
    throw new Error("Invalid match status.");
  }

  const parsedHomeScore =
    homeScore === "" || homeScore === null || homeScore === undefined
      ? null
      : Number(homeScore);

  const parsedAwayScore =
    awayScore === "" || awayScore === null || awayScore === undefined
      ? null
      : Number(awayScore);

  if (status === "finished") {
    if (
      !Number.isSafeInteger(parsedHomeScore) ||
      parsedHomeScore < 0 ||
      !Number.isSafeInteger(parsedAwayScore) ||
      parsedAwayScore < 0
    ) {
      throw new Error("Finished matches require valid home and away scores.");
    }
  }

  if (
    status === "scheduled" &&
    ((parsedHomeScore !== null &&
      (!Number.isSafeInteger(parsedHomeScore) || parsedHomeScore < 0)) ||
      (parsedAwayScore !== null &&
        (!Number.isSafeInteger(parsedAwayScore) || parsedAwayScore < 0)))
  ) {
    throw new Error("Match scores must be non-negative whole numbers.");
  }

  if (!Array.isArray(stands) || stands.length === 0) {
    throw new Error("At least one ticket stand is required.");
  }

  const standIds = new Set();

  const cleanStands = stands.map((stand) => {
    if (
      !stand ||
      typeof stand.id !== "string" ||
      !/^[a-z0-9_]+$/i.test(stand.id) ||
      standIds.has(stand.id)
    ) {
      throw new Error("Invalid or duplicate stand ID.");
    }

    standIds.add(stand.id);

    const priceKES = Number(stand.priceKES);
    const capacity = Number(stand.capacity);

    if (
      typeof stand.name !== "string" ||
      !stand.name.trim() ||
      typeof stand.category !== "string" ||
      !stand.category.trim()
    ) {
      throw new Error("Every stand requires a name and category.");
    }

    if (!Number.isSafeInteger(priceKES) || priceKES <= 0) {
      throw new Error(`Invalid ticket price for ${stand.name}.`);
    }

    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
      throw new Error(`Invalid capacity for ${stand.name}.`);
    }

    return {
      id: stand.id,
      name: stand.name.trim(),
      category: stand.category.trim(),
      priceKES,
      capacity,
    };
  });

  return {
    matchday: parsedMatchday,
    date,
    time: time.trim(),
    homeTeam: homeTeam.trim(),
    awayTeam: awayTeam.trim(),
    stadiumId: stadiumId.trim(),
    status,
    homeScore: parsedHomeScore,
    awayScore: parsedAwayScore,
    stands: cleanStands,
  };
}

// CREATE MATCH

app.post(
  "/api/admin/matches",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const matchData = validateMatchData(req.body);

      const stadiumRef = db.collection("stadiums").doc(matchData.stadiumId);
      const stadiumSnap = await stadiumRef.get();

      if (!stadiumSnap.exists) {
        return res.status(404).json({
          success: false,
          message: "The selected stadium does not exist.",
        });
      }

      const matchRef = db.collection("matches").doc();

      const match = {
        ...matchData,
        countsForGameweekProgress: req.body.countsForGameweekProgress !== false,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };

      await matchRef.set(match);

      return res.status(201).json({
        success: true,
        message: "Match created successfully.",
        matchId: matchRef.id,
        match: {
          id: matchRef.id,
          ...matchData,
        },
      });
    } catch (error) {
      console.error("Create match error:", error.message);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to create match.",
      });
    }
  },
);

// UPDATE MATCH

app.put(
  "/api/admin/matches/:matchId",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const matchId = req.params.matchId;

      if (!matchId || matchId.includes("/")) {
        return res.status(400).json({
          success: false,
          message: "Invalid match ID.",
        });
      }

      const matchRef = db.collection("matches").doc(matchId);
      const existingSnap = await matchRef.get();

      if (!existingSnap.exists) {
        return res.status(404).json({
          success: false,
          message: "Match not found.",
        });
      }

      const matchData = validateMatchData(req.body);

      const stadiumRef = db.collection("stadiums").doc(matchData.stadiumId);
      const stadiumSnap = await stadiumRef.get();

      if (!stadiumSnap.exists) {
        return res.status(404).json({
          success: false,
          message: "The selected stadium does not exist.",
        });
      }

      const existingMatch = existingSnap.data();

      const countsForGameweekProgress =
        typeof req.body.countsForGameweekProgress === "boolean"
          ? req.body.countsForGameweekProgress
          : existingMatch.countsForGameweekProgress !== false;

      await matchRef.update({
        ...matchData,
        countsForGameweekProgress,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.json({
        success: true,
        message: "Match updated successfully.",
        matchId,
        match: {
          id: matchId,
          ...matchData,
          countsForGameweekProgress,
        },
      });
    } catch (error) {
      console.error("Update match error:", error.message);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to update match.",
      });
    }
  },
);

// --------------------------------------------------
// CUSTOMER: GET OWN BOOKING AND PAYMENT STATUS
// --------------------------------------------------

app.get("/api/bookings/:bookingId", verifyFirebaseToken, async (req, res) => {
  try {
    const bookingId = req.params.bookingId;

    if (!bookingId || bookingId.includes("/")) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const bookingRef = db.collection(BOOKINGS).doc(bookingId);
    const bookingSnap = await bookingRef.get();

    if (!bookingSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const booking = bookingSnap.data();

    // Customers can only retrieve their own bookings.
    if (booking.customerId !== req.user.uid) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const paymentSnapshot = await db
      .collection(PAYMENTS)
      .where("bookingId", "==", bookingId)
      .where("customerId", "==", req.user.uid)
      .limit(1)
      .get();

    let payment = null;
    let paymentId = null;

    if (!paymentSnapshot.empty) {
      const paymentDoc = paymentSnapshot.docs[0];

      paymentId = paymentDoc.id;
      payment = serializePayment(paymentDoc.data(), paymentId);
    }

    const ticketSnapshot = await db
      .collection(TICKETS)
      .where("bookingId", "==", bookingId)
      .where("customerId", "==", req.user.uid)
      .get();

    const tickets = ticketSnapshot.docs.map((doc) => {
      const ticket = doc.data();

      return serializeTicket(
        {
          ...ticket,
          ticketId: ticket.ticketId || doc.id,
        },
        paymentSnapshot.empty ? null : paymentSnapshot.docs[0].data(),
      );
    });

    const safeBooking = {
      bookingId,
      customerId: booking.customerId,
      matchId: booking.matchId,
      stadiumId: booking.stadiumId,
      match: booking.match || {},
      stadium: booking.stadium || {},
      seats: booking.seats || [],
      seatIds: booking.seatIds || [],
      totalAmount: booking.totalAmount ?? 0,
      currency: booking.currency || "KES",
      status: booking.status || "unknown",
      createdAt: toISOString(booking.createdAt),
      updatedAt: toISOString(booking.updatedAt),
    };

    return res.json({
      success: true,
      bookingId,
      paymentId,
      status: booking.status || "unknown",
      paymentStatus: payment?.status || "unknown",
      booking: safeBooking,
      payment,
      tickets,
    });
  } catch (error) {
    console.error("Booking status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve booking status.",
    });
  }
});

// --------------------------------------------------
// CUSTOMER: VIEW OWN TICKETS
// --------------------------------------------------

app.get("/api/customer/tickets", verifyFirebaseToken, async (req, res) => {
  try {
    const customerId = req.user.uid;

    // Never accept a customer ID from the browser.
    const ticketSnapshot = await db
      .collection(TICKETS)
      .where("customerId", "==", customerId)
      .get();

    const bookingIds = [
      ...new Set(
        ticketSnapshot.docs.map((doc) => doc.data().bookingId).filter(Boolean),
      ),
    ];

    const paymentSnapshots = await Promise.all(
      bookingIds.map((bookingId) =>
        db
          .collection(PAYMENTS)
          .where("bookingId", "==", bookingId)
          .where("customerId", "==", customerId)
          .limit(1)
          .get(),
      ),
    );

    const paymentsByBooking = new Map();

    paymentSnapshots.forEach((snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];

        paymentsByBooking.set(doc.data().bookingId, doc.data());
      }
    });

    const tickets = ticketSnapshot.docs.map((doc) => {
      const ticket = doc.data();

      return serializeTicket(
        {
          ...ticket,
          ticketId: ticket.ticketId || doc.id,
        },
        paymentsByBooking.get(ticket.bookingId),
      );
    });

    tickets.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );

    return res.json({
      success: true,
      tickets,
      total: tickets.length,
    });
  } catch (error) {
    console.error("Customer tickets error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your tickets.",
    });
  }
});

// --------------------------------------------------
// CUSTOMER: VIEW OWN PAYMENTS
// --------------------------------------------------

app.get("/api/customer/payments", verifyFirebaseToken, async (req, res) => {
  try {
    const customerId = req.user.uid;

    const snapshot = await db
      .collection(PAYMENTS)
      .where("customerId", "==", customerId)
      .get();

    const payments = snapshot.docs.map((doc) =>
      serializePayment(doc.data(), doc.id),
    );

    payments.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );

    return res.json({
      success: true,
      payments,
      total: payments.length,
    });
  } catch (error) {
    console.error("Customer payments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your payment history.",
    });
  }
});

// --------------------------------------------------
// CREATE BOOKING AND HOLD SEATS
// --------------------------------------------------

app.post("/api/bookings/create", verifyFirebaseToken, async (req, res) => {
  try {
    const { matchId, stadiumId, seatIds } = req.body || {};

    if (
      typeof matchId !== "string" ||
      !matchId.trim() ||
      typeof stadiumId !== "string" ||
      !stadiumId.trim() ||
      !Array.isArray(seatIds) ||
      seatIds.length === 0 ||
      seatIds.length > 10
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking information.",
      });
    }

    if (
      seatIds.some((id) => typeof id !== "string" || !id.trim()) ||
      new Set(seatIds).size !== seatIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or duplicate seat selections.",
      });
    }

    const matchRef = db.collection("matches").doc(matchId);
    const stadiumRef = db.collection("stadiums").doc(stadiumId);

    const [matchSnap, stadiumSnap] = await Promise.all([
      matchRef.get(),
      stadiumRef.get(),
    ]);

    if (!matchSnap.exists || !stadiumSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "Match or stadium not found.",
      });
    }

    const match = matchSnap.data();
    const stadium = stadiumSnap.data();

    if (match.status !== "scheduled") {
      return res.status(400).json({
        success: false,
        message: "This match is not available for booking.",
      });
    }

    if (match.stadiumId !== stadiumId) {
      return res.status(400).json({
        success: false,
        message: "The selected stadium does not belong to this match.",
      });
    }

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Nairobi",
    }).format(new Date());

    if (match.date && match.date < today) {
      return res.status(400).json({
        success: false,
        message: "This match date has already passed.",
      });
    }

    const layout = stadium.seatLayout || {};

    if (
      !Array.isArray(layout.rows) ||
      !Number.isInteger(Number(layout.seatsPerRow)) ||
      Number(layout.seatsPerRow) <= 0 ||
      !Array.isArray(stadium.stands)
    ) {
      return res.status(400).json({
        success: false,
        message: "The stadium seating configuration is invalid.",
      });
    }

    const seatDetails = seatIds.map((seatId) =>
      parseStandSeat(stadium, seatId),
    );

    const totalAmount = seatDetails.reduce(
      (total, seat) => total + seat.price,
      0,
    );

    if (!Number.isSafeInteger(totalAmount) || totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking amount.",
      });
    }

    const bookingRef = db.collection(BOOKINGS).doc();
    const paymentRef = db.collection(PAYMENTS).doc();

    const lockRefs = seatIds.map((seatId) =>
      db.collection(SEAT_LOCKS).doc(makeSeatLockId(matchId, seatId)),
    );

    const now = Date.now();
    const holdExpiry = Timestamp.fromMillis(now + HOLD_MINUTES * 60 * 1000);

    await db.runTransaction(async (transaction) => {
      const lockSnapshots = [];

      for (const lockRef of lockRefs) {
        lockSnapshots.push(await transaction.get(lockRef));
      }

      for (const lockSnap of lockSnapshots) {
        if (!lockSnap.exists) continue;

        const lock = lockSnap.data();

        if (lock.status === "sold") {
          throw new Error("One or more selected seats have already been sold.");
        }

        if (
          lock.status === "payment_pending" ||
          lock.status === "payment_initiating"
        ) {
          throw new Error("One or more selected seats are being paid for.");
        }

        if (lock.status === "held") {
          const expiry = toDate(lock.expiresAt);

          if (expiry && expiry.getTime() > now) {
            throw new Error(
              "One or more selected seats are currently reserved.",
            );
          }

          continue;
        }

        throw new Error(
          "One or more seats have an invalid reservation status.",
        );
      }

      transaction.set(bookingRef, {
        bookingId: bookingRef.id,
        customerId: req.user.uid,
        customerEmail: req.user.email,
        matchId,
        stadiumId,
        match: {
          homeTeam: match.homeTeam || null,
          awayTeam: match.awayTeam || null,
          date: match.date || null,
          time: match.time || null,
        },
        stadium: {
          name: stadium.name || null,
          location: stadium.location || null,
        },
        seats: seatDetails,
        seatIds,
        totalAmount,
        currency: "KES",
        status: "awaiting_payment",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      transaction.set(paymentRef, {
        paymentId: paymentRef.id,
        bookingId: bookingRef.id,
        customerId: req.user.uid,
        amount: totalAmount,
        currency: "KES",
        phoneNumber: null,
        status: "pending",
        checkoutRequestId: null,
        merchantRequestId: null,
        mpesaReceiptNumber: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      lockRefs.forEach((lockRef, index) => {
        transaction.set(lockRef, {
          matchId,
          seatId: seatIds[index],
          bookingId: bookingRef.id,
          customerId: req.user.uid,
          status: "held",
          expiresAt: holdExpiry,
          createdAt: FieldValue.serverTimestamp(),
        });
      });
    });

    return res.status(201).json({
      success: true,
      message: "Booking created. Continue to M-Pesa payment.",
      bookingId: bookingRef.id,
      paymentId: paymentRef.id,
      totalAmount,
      currency: "KES",
      seats: seatDetails,
      holdExpiresInMinutes: HOLD_MINUTES,
    });
  } catch (error) {
    console.error("Booking creation error:", error.message);

    const clientError =
      /already been sold|being paid for|currently reserved|invalid reservation status|Invalid seat|Invalid stand|Invalid row|Invalid price|Invalid seat number/.test(
        error.message,
      );

    return res.status(clientError ? 409 : 500).json({
      success: false,
      message: error.message || "Unable to create booking.",
    });
  }
});

// --------------------------------------------------
// INITIATE DARAJA STK PUSH
// --------------------------------------------------

app.post("/api/mpesa/stkpush", verifyFirebaseToken, async (req, res) => {
  let paymentRef = null;
  let bookingRef = null;
  let initiationClaimed = false;
  let safaricomAccepted = false;
  let checkoutRequestId = null;
  let merchantRequestId = null;

  try {
    const shortcode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;
    const callbackUrl = process.env.MPESA_CALLBACK_URL;

    if (!shortcode || !passkey || !callbackUrl) {
      return res.status(500).json({
        success: false,
        message: "M-Pesa configuration is incomplete.",
      });
    }

    let parsedCallbackUrl;

    try {
      parsedCallbackUrl = new URL(callbackUrl);
    } catch {
      return res.status(500).json({
        success: false,
        message: "M-Pesa callback URL is invalid.",
      });
    }

    if (parsedCallbackUrl.protocol !== "https:") {
      return res.status(500).json({
        success: false,
        message: "The M-Pesa callback URL must use HTTPS.",
      });
    }

    const { bookingId, phoneNumber } = req.body || {};

    if (typeof bookingId !== "string" || !bookingId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required.",
      });
    }

    const phone = normalizePhoneNumber(phoneNumber);

    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Kenyan M-Pesa phone number.",
      });
    }

    bookingRef = db.collection(BOOKINGS).doc(bookingId);

    const bookingSnap = await bookingRef.get();

    if (!bookingSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const booking = bookingSnap.data();

    if (booking.customerId !== req.user.uid) {
      return res.status(403).json({
        success: false,
        message: "You cannot pay for another customer's booking.",
      });
    }

    const paymentQuery = await db
      .collection(PAYMENTS)
      .where("bookingId", "==", bookingId)
      .limit(1)
      .get();

    if (paymentQuery.empty) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    paymentRef = paymentQuery.docs[0].ref;

    const accessToken = await getAccessToken();
    const timestamp = generateTimestamp();

    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString(
      "base64",
    );

    let amount;

    await db.runTransaction(async (transaction) => {
      const freshBookingSnap = await transaction.get(bookingRef);
      const freshPaymentSnap = await transaction.get(paymentRef);

      if (!freshBookingSnap.exists || !freshPaymentSnap.exists) {
        throw new Error("Booking or payment record not found.");
      }

      const freshBooking = freshBookingSnap.data();
      const freshPayment = freshPaymentSnap.data();

      if (
        freshPayment.customerId !== req.user.uid ||
        freshPayment.bookingId !== bookingId ||
        freshBooking.customerId !== req.user.uid
      ) {
        throw new Error("Payment ownership validation failed.");
      }

      if (freshPayment.amount !== freshBooking.totalAmount) {
        throw new Error("Booking and payment amounts do not match.");
      }

      if (freshBooking.status !== "awaiting_payment") {
        throw new Error("This booking is not awaiting payment.");
      }

      if (freshPayment.status !== "pending" || freshPayment.checkoutRequestId) {
        throw new Error(
          "An M-Pesa request has already been initiated. Do not retry it.",
        );
      }

      if (
        !Number.isSafeInteger(freshBooking.totalAmount) ||
        freshBooking.totalAmount <= 0
      ) {
        throw new Error("The booking amount is invalid.");
      }

      if (
        !Array.isArray(freshBooking.seatIds) ||
        freshBooking.seatIds.length === 0
      ) {
        throw new Error("The booking has no reserved seats.");
      }

      const lockRefs = freshBooking.seatIds.map((seatId) =>
        db
          .collection(SEAT_LOCKS)
          .doc(makeSeatLockId(freshBooking.matchId, seatId)),
      );

      const lockSnapshots = [];

      for (const lockRef of lockRefs) {
        lockSnapshots.push(await transaction.get(lockRef));
      }

      const now = Date.now();

      for (const lockSnap of lockSnapshots) {
        if (!lockSnap.exists) {
          throw new Error("A reserved seat could not be found.");
        }

        const lock = lockSnap.data();
        const expiry = toDate(lock.expiresAt);

        if (
          lock.bookingId !== bookingId ||
          lock.customerId !== req.user.uid ||
          lock.status !== "held" ||
          !expiry ||
          expiry.getTime() <= now
        ) {
          throw new Error("A seat reservation is no longer valid.");
        }
      }

      transaction.update(paymentRef, {
        status: "initiating",
        phoneNumber: phone,
        initiationStartedAt: FieldValue.serverTimestamp(),
        initiationError: null,
        updatedAt: FieldValue.serverTimestamp(),
      });

      for (const lockRef of lockRefs) {
        transaction.update(lockRef, {
          status: "payment_initiating",
          expiresAt: null,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      amount = freshBooking.totalAmount;
    });

    initiationClaimed = true;

    const stkResponse = await axios.post(
      `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
      {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: `MD${bookingId.substring(0, 8)}`,
        TransactionDesc: "MATCHDAY ticket payment",
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        timeout: 20000,
      },
    );

    const result = stkResponse.data || {};

    console.log("Safaricom STK response:", {
      responseCode: result.ResponseCode,
      responseDescription: result.ResponseDescription,
      checkoutRequestId: result.CheckoutRequestID || null,
      merchantRequestId: result.MerchantRequestID || null,
    });

    if (String(result.ResponseCode) !== "0" || !result.CheckoutRequestID) {
      const rejection = new Error(
        result.ResponseDescription || "Safaricom rejected the STK request.",
      );

      rejection.definiteSafaricomRejection = true;
      throw rejection;
    }

    checkoutRequestId = result.CheckoutRequestID;
    merchantRequestId = result.MerchantRequestID || null;
    safaricomAccepted = true;

    // Save Safaricom identifiers immediately after acceptance.
    await paymentRef.update({
      status: "pending",
      checkoutRequestId,
      merchantRequestId,
      stkRequestedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      initiationError: null,
    });

    await db.runTransaction(async (transaction) => {
      const freshPaymentSnap = await transaction.get(paymentRef);
      const freshBookingSnap = await transaction.get(bookingRef);

      if (!freshPaymentSnap.exists || !freshBookingSnap.exists) {
        throw new Error("Payment or booking disappeared after STK acceptance.");
      }

      const freshPayment = freshPaymentSnap.data();
      const freshBooking = freshBookingSnap.data();

      if (
        freshPayment.checkoutRequestId !== checkoutRequestId ||
        freshBooking.customerId !== req.user.uid
      ) {
        throw new Error("Payment or booking validation failed.");
      }

      const lockRefs = freshBooking.seatIds.map((seatId) =>
        db
          .collection(SEAT_LOCKS)
          .doc(makeSeatLockId(freshBooking.matchId, seatId)),
      );

      const lockSnapshots = [];

      for (const lockRef of lockRefs) {
        lockSnapshots.push(await transaction.get(lockRef));
      }

      for (const lockSnap of lockSnapshots) {
        if (!lockSnap.exists) {
          throw new Error("A seat lock is missing after STK acceptance.");
        }

        const lock = lockSnap.data();

        if (
          lock.bookingId !== bookingId ||
          lock.customerId !== req.user.uid ||
          !["payment_initiating", "payment_pending"].includes(lock.status)
        ) {
          throw new Error("A seat lock changed during STK initiation.");
        }
      }

      for (const lockRef of lockRefs) {
        transaction.update(lockRef, {
          status: "payment_pending",
          expiresAt: null,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    });

    // Process callbacks that may have arrived before the payment update.

    return res.json({
      success: true,
      message: "M-Pesa request submitted. Check your phone.",
      bookingId,
      paymentId: paymentRef.id,
      checkoutRequestId,
      customerMessage: result.CustomerMessage || null,
    });
  } catch (error) {
    console.error("STK Push error:", {
      message: error.message,
      code: error.code || null,
      httpStatus: error.response?.status || null,
      safaricomResponse: error.response?.data || null,
    });

    if (initiationClaimed && paymentRef) {
      try {
        if (safaricomAccepted) {
          await db.runTransaction(async (transaction) => {
            const latestPaymentSnap = await transaction.get(paymentRef);

            if (!latestPaymentSnap.exists) {
              throw new Error("Payment record is missing during STK recovery.");
            }

            const latestPayment = latestPaymentSnap.data();

            const callbackAlreadyProcessed =
              latestPayment.callbackResultCode !== undefined &&
              latestPayment.callbackResultCode !== null;

            const paymentAlreadyAdvanced = [
              "awaiting_verification",
              "verified",
              "paid",
              "completed",
              "failed",
              "cancelled",
              "refunded",
            ].includes(latestPayment.status);

            if (callbackAlreadyProcessed || paymentAlreadyAdvanced) {
              console.warn(
                "STK recovery preserved an already-processed payment:",
                {
                  paymentId: paymentRef.id,
                  status: latestPayment.status,
                },
              );

              return;
            }

            transaction.update(paymentRef, {
              status: "initiation_unknown",
              checkoutRequestId:
                latestPayment.checkoutRequestId || checkoutRequestId,
              merchantRequestId:
                latestPayment.merchantRequestId || merchantRequestId,
              reconciliationRequired: true,
              initiationError: error.message,
              updatedAt: FieldValue.serverTimestamp(),
            });
          });
        } else if (
          error.definiteSafaricomRejection ||
          isDefiniteSafaricomRejection(error)
        ) {
          await db.runTransaction(async (transaction) => {
            const paymentSnap = await transaction.get(paymentRef);
            const bookingSnap = await transaction.get(bookingRef);

            if (!paymentSnap.exists || !bookingSnap.exists) return;

            const payment = paymentSnap.data();
            const booking = bookingSnap.data();

            if (payment.status !== "initiating") return;

            const lockRefs = booking.seatIds.map((seatId) =>
              db
                .collection(SEAT_LOCKS)
                .doc(makeSeatLockId(booking.matchId, seatId)),
            );

            const lockSnapshots = [];

            for (const lockRef of lockRefs) {
              lockSnapshots.push(await transaction.get(lockRef));
            }

            for (const lockSnap of lockSnapshots) {
              if (!lockSnap.exists) {
                throw new Error(
                  "A seat lock is missing during STK rejection recovery.",
                );
              }

              const lock = lockSnap.data();

              if (
                lock.bookingId !== bookingRef.id ||
                lock.status !== "payment_initiating"
              ) {
                throw new Error(
                  "A seat lock changed during STK rejection recovery.",
                );
              }
            }

            transaction.update(paymentRef, {
              status: "failed",
              initiationError: error.message,
              failedAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp(),
            });

            transaction.update(bookingRef, {
              status: "payment_failed",
              updatedAt: FieldValue.serverTimestamp(),
            });

            for (const lockRef of lockRefs) {
              transaction.delete(lockRef);
            }
          });
        } else {
          await paymentRef.update({
            status: "initiation_unknown",
            reconciliationRequired: true,
            initiationError: error.message,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      } catch (updateError) {
        console.error("STK recovery update failed:", updateError.message);
      }
    }

    return res.status(502).json({
      success: false,
      message: safaricomAccepted
        ? "Safaricom accepted the request, but MATCHDAY could not complete its local update. Do not retry. The payment is being preserved for reconciliation."
        : "The payment request could not be confirmed. Do not retry immediately; investigate its status first.",
      checkoutRequestId,
      merchantRequestId,
    });
  }
});

// --------------------------------------------------
// DARAJA CALLBACK
// --------------------------------------------------

app.post("/api/mpesa/callback", async (req, res) => {
  let callbackRef;

  try {
    callbackRef = await storeMpesaCallback(req.body);

    console.log("M-Pesa callback stored:", callbackRef.id);
  } catch (error) {
    console.error("Callback storage failed:", error.message);

    return res.status(500).json({
      ResultCode: 1,
      ResultDesc: "Callback storage failed.",
    });
  }

  // The callback is durable. Safaricom can be acknowledged even if
  // processing fails because the retry worker can process it later.

  try {
    await processStoredCallback(callbackRef);
  } catch (error) {
    try {
      const existingSnap = await callbackRef.get();
      const existing = existingSnap.exists ? existingSnap.data() : {};

      const attempts = Number(existing.attempts || 0) + 1;

      await callbackRef.update({
        status: "pending_reconciliation",
        attempts,
        retryable: true,
        processingError: error.message,
        nextRetryAt: Timestamp.fromMillis(Date.now() + CALLBACK_RETRY_MS),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (updateError) {
      console.error("Unable to queue callback retry:", updateError.message);
    }

    console.error("Callback queued for retry:", error.message);
  }

  return res.json({
    ResultCode: 0,
    ResultDesc: "Callback received and stored.",
  });
});

// --------------------------------------------------
// ADMIN: QUERY EXISTING STK PUSH
// --------------------------------------------------

app.post(
  "/api/admin/payments/:paymentId/query",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const paymentRef = db.collection(PAYMENTS).doc(req.params.paymentId);
      const paymentSnap = await paymentRef.get();

      if (!paymentSnap.exists) {
        return res.status(404).json({
          success: false,
          message: "Payment not found.",
        });
      }

      const payment = paymentSnap.data();

      if (!payment.checkoutRequestId) {
        return res.status(400).json({
          success: false,
          message: "No Checkout Request ID exists for this payment.",
        });
      }

      const queryableStatuses = ["pending", "initiation_unknown", "initiating"];

      if (!queryableStatuses.includes(payment.status)) {
        return res.status(400).json({
          success: false,
          message: "This payment is not eligible for STK Query.",
        });
      }

      const shortcode = process.env.MPESA_SHORTCODE;
      const passkey = process.env.MPESA_PASSKEY;

      if (!shortcode || !passkey) {
        throw new Error("M-Pesa configuration is incomplete.");
      }

      const accessToken = await getAccessToken();
      const timestamp = generateTimestamp();

      const password = Buffer.from(
        `${shortcode}${passkey}${timestamp}`,
      ).toString("base64");

      const queryResponse = await axios.post(
        `${BASE_URL}/mpesa/stkpushquery/v1/query`,
        {
          BusinessShortCode: shortcode,
          Password: password,
          Timestamp: timestamp,
          CheckoutRequestID: payment.checkoutRequestId,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          timeout: 20000,
        },
      );

      console.log("STK Query response:", {
        responseCode: queryResponse.data.ResponseCode,
        resultCode: queryResponse.data.ResultCode,
        resultDescription: queryResponse.data.ResultDesc,
      });

      return res.json({
        success: true,
        message: "STK Query completed.",
        queryResult: {
          ResponseCode: queryResponse.data.ResponseCode ?? null,
          ResponseDescription: queryResponse.data.ResponseDescription ?? null,
          CheckoutRequestID: queryResponse.data.CheckoutRequestID ?? null,
          ResultCode: queryResponse.data.ResultCode ?? null,
          ResultDesc: queryResponse.data.ResultDesc ?? null,
        },
      });
    } catch (error) {
      console.error("STK Query error:", error.response?.data || error.message);

      return res.status(502).json({
        success: false,
        message: "Unable to query the M-Pesa request.",
        details: error.response?.data || error.message,
      });
    }
  },
);

// --------------------------------------------------
// ADMIN: VIEW PAYMENTS AWAITING VERIFICATION
// --------------------------------------------------

app.get(
  "/api/admin/payments/pending",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const allowedStatuses = [
        "pending",
        "initiating",
        "initiation_unknown",
        "awaiting_verification",
      ];

      const snapshot = await db
        .collection(PAYMENTS)
        .where("status", "in", allowedStatuses)
        .get();

      const bookingIds = [
        ...new Set(
          snapshot.docs.map((doc) => doc.data().bookingId).filter(Boolean),
        ),
      ];

      const bookingSnapshots = await Promise.all(
        bookingIds.map((id) => db.collection(BOOKINGS).doc(id).get()),
      );

      const bookingsById = new Map();

      bookingSnapshots.forEach((bookingSnapshot) => {
        if (bookingSnapshot.exists) {
          bookingsById.set(bookingSnapshot.id, bookingSnapshot.data());
        }
      });

      const results = snapshot.docs.map((doc) => {
        const payment = doc.data();
        const booking = bookingsById.get(payment.bookingId) || null;

        return {
          paymentId: doc.id,
          bookingId: payment.bookingId || null,
          customerId: payment.customerId || null,
          amount: payment.amount ?? null,
          status: payment.status,

          phoneNumber: payment.phoneNumber || null,
          transactionPhone: payment.transactionPhone || null,

          checkoutRequestId: payment.checkoutRequestId || null,
          merchantRequestId: payment.merchantRequestId || null,

          mpesaReceiptNumber: payment.mpesaReceiptNumber || null,
          transactionAmount: payment.transactionAmount ?? null,
          transactionDate: payment.transactionDate || null,

          callbackResultCode: payment.callbackResultCode ?? null,
          callbackResult: payment.callbackResult || null,

          reconciliationRequired: payment.reconciliationRequired === true,

          sandboxMock: payment.sandboxMock || null,

          verificationMethod: payment.safaricomVerification?.method || null,

          safaricomVerification: payment.safaricomVerification || null,

          initiationStartedAt: payment.initiationStartedAt || null,
          stkRequestedAt: payment.stkRequestedAt || null,
          initiationError: payment.initiationError || null,

          booking: booking
            ? {
                customerName: booking.customerName || null,
                fullName: booking.fullName || null,
                customerEmail: booking.customerEmail || null,
                match: booking.match || null,
                matchName: booking.matchName || null,
                stadium: booking.stadium || null,
                seatIds: booking.seatIds || [],
                seats: booking.seats || [],
                totalAmount: booking.totalAmount ?? null,
                status: booking.status || null,
              }
            : null,
        };
      });

      const getTime = (value) => {
        const date = toDate(value);
        return date ? date.getTime() : 0;
      };

      results.sort(
        (a, b) =>
          getTime(b.stkRequestedAt || b.initiationStartedAt) -
          getTime(a.stkRequestedAt || a.initiationStartedAt),
      );

      return res.json({
        success: true,
        payments: results,
        counts: {
          pending: results.filter((payment) => payment.status === "pending")
            .length,

          initiating: results.filter(
            (payment) => payment.status === "initiating",
          ).length,

          initiationUnknown: results.filter(
            (payment) => payment.status === "initiation_unknown",
          ).length,

          awaitingVerification: results.filter(
            (payment) => payment.status === "awaiting_verification",
          ).length,

          total: results.length,
        },
      });
    } catch (error) {
      console.error("Admin payment list error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve pending payments.",
      });
    }
  },
);

// --------------------------------------------------
// ADMIN: VERIFIED REVENUE SUMMARY
// --------------------------------------------------

app.get(
  "/api/admin/payments/revenue",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const snapshot = await db
        .collection(PAYMENTS)
        .where("status", "==", "verified")
        .get();

      let verifiedRevenue = 0;
      let verifiedPaymentCount = 0;
      let sandboxPaymentCount = 0;

      snapshot.docs.forEach((doc) => {
        const payment = doc.data();

        const verificationMethod =
          payment.safaricomVerification?.method ||
          payment.verificationMethod ||
          null;

        // Sandbox transactions are tests, not real revenue.
        if (
          payment.sandboxMock?.enabled === true ||
          verificationMethod === "sandbox_mock"
        ) {
          sandboxPaymentCount += 1;
          return;
        }

        // Only independently verified Safaricom payments count.
        const isSafaricomVerified =
          payment.safaricomVerification?.confirmed === true &&
          verificationMethod === "manual_safaricom_record_check";

        if (!isSafaricomVerified) {
          return;
        }

        const amount = Number(
          payment.transactionAmount ??
            payment.safaricomVerification?.amount ??
            payment.amount ??
            0,
        );

        if (!Number.isFinite(amount) || amount <= 0) {
          console.warn(
            "Verified payment has an invalid revenue amount:",
            doc.id,
          );
          return;
        }

        verifiedRevenue += amount;
        verifiedPaymentCount += 1;
      });

      return res.json({
        success: true,
        revenueKES: verifiedRevenue,
        verifiedPaymentCount,
        sandboxPaymentCount,
        currency: "KES",
      });
    } catch (error) {
      console.error("Verified revenue calculation error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to calculate verified revenue.",
      });
    }
  },
);

// --------------------------------------------------
// ADMIN: SANDBOX MOCK PAYMENT SIMULATOR
// --------------------------------------------------

app.post(
  "/api/admin/payments/:paymentId/mock",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      if (MPESA_ENV !== "sandbox") {
        return res.status(403).json({
          success: false,
          message: "Mock payments are only available in sandbox mode.",
        });
      }

      const { outcome } = req.body || {};

      if (!["success", "failed", "cancelled"].includes(outcome)) {
        return res.status(400).json({
          success: false,
          message: "Outcome must be success, failed, or cancelled.",
        });
      }

      const paymentRef = db.collection(PAYMENTS).doc(req.params.paymentId);

      const mockReceipt =
        outcome === "success"
          ? `TEST-${Date.now()}-${crypto
              .randomBytes(8)
              .toString("hex")
              .toUpperCase()}`
          : null;

      const transactionDate = new Date();

      const result = await db.runTransaction(async (transaction) => {
        const paymentSnap = await transaction.get(paymentRef);

        if (!paymentSnap.exists) {
          throw new Error("Payment not found.");
        }

        const payment = paymentSnap.data();

        if (
          !["pending", "initiation_unknown"].includes(payment.status) ||
          payment.mpesaReceiptNumber ||
          payment.processedCallbackId ||
          (payment.callbackResultCode !== undefined &&
            payment.callbackResultCode !== null) ||
          payment.safaricomVerification?.confirmed === true ||
          payment.sandboxMock?.enabled === true
        ) {
          throw new Error(
            "This payment is not eligible for sandbox simulation.",
          );
        }

        if (!payment.bookingId) {
          throw new Error("Payment has no associated booking.");
        }

        const bookingRef = db.collection(BOOKINGS).doc(payment.bookingId);
        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists) {
          throw new Error("Associated booking not found.");
        }

        const booking = bookingSnap.data();

        if (
          booking.customerId !== payment.customerId ||
          !Number.isSafeInteger(payment.amount) ||
          payment.amount <= 0 ||
          booking.totalAmount !== payment.amount ||
          booking.status !== "awaiting_payment"
        ) {
          throw new Error("Payment and booking details do not match.");
        }

        const phone = normalizePhoneNumber(payment.phoneNumber);

        if (!phone) {
          throw new Error("The payment phone number is invalid.");
        }

        if (
          !Array.isArray(booking.seatIds) ||
          booking.seatIds.length === 0 ||
          !Array.isArray(booking.seats) ||
          booking.seats.length !== booking.seatIds.length ||
          new Set(booking.seatIds).size !== booking.seatIds.length
        ) {
          throw new Error("Booking seat information is incomplete.");
        }

        const lockRefs = booking.seatIds.map((seatId) =>
          db
            .collection(SEAT_LOCKS)
            .doc(makeSeatLockId(booking.matchId, seatId)),
        );

        const lockSnapshots = [];

        for (const lockRef of lockRefs) {
          lockSnapshots.push(await transaction.get(lockRef));
        }

        for (let index = 0; index < lockSnapshots.length; index++) {
          const lockSnap = lockSnapshots[index];

          if (!lockSnap.exists) {
            throw new Error("A reserved seat lock is missing.");
          }

          const lock = lockSnap.data();

          if (
            lock.bookingId !== payment.bookingId ||
            lock.customerId !== payment.customerId ||
            lock.matchId !== booking.matchId ||
            lock.seatId !== booking.seatIds[index] ||
            !["payment_pending", "payment_initiating"].includes(lock.status)
          ) {
            throw new Error(
              "A seat lock has inconsistent ownership or status.",
            );
          }
        }

        const mockRecord = {
          enabled: true,
          environment: "sandbox",
          outcome,
          receiptNumber: mockReceipt,
          createdBy: req.user.uid,
          createdAt: FieldValue.serverTimestamp(),
        };

        if (outcome === "success") {
          transaction.update(paymentRef, {
            status: "awaiting_verification",
            mpesaReceiptNumber: mockReceipt,
            transactionAmount: payment.amount,
            transactionPhone: phone,
            transactionDate: Timestamp.fromDate(transactionDate),

            safaricomVerification: {
              confirmed: true,
              receiptNumber: mockReceipt,
              amount: payment.amount,
              currency: "KES",
              method: "sandbox_mock",
              verificationSource: "matchday_sandbox_simulator",
              transactionDate: Timestamp.fromDate(transactionDate),
              verifiedBy: req.user.uid,
              verifiedAt: FieldValue.serverTimestamp(),
              note: "Simulated sandbox payment. Not a real M-Pesa transaction.",
            },

            sandboxMock: mockRecord,
            reconciliationRequired: false,
            updatedAt: FieldValue.serverTimestamp(),
          });

          transaction.update(bookingRef, {
            status: "awaiting_verification",
            updatedAt: FieldValue.serverTimestamp(),
          });

          for (const lockRef of lockRefs) {
            transaction.update(lockRef, {
              status: "payment_pending",
              expiresAt: null,
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
        } else {
          const failureMessage =
            outcome === "cancelled"
              ? "Sandbox simulation: customer cancelled the payment."
              : "Sandbox simulation: payment failed.";

          transaction.update(paymentRef, {
            status: "failed",
            callbackResult: failureMessage,
            sandboxMock: mockRecord,
            failedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });

          transaction.update(bookingRef, {
            status: "payment_failed",
            updatedAt: FieldValue.serverTimestamp(),
          });

          for (const lockRef of lockRefs) {
            transaction.delete(lockRef);
          }
        }

        return {
          outcome,
          receiptNumber: mockReceipt,
          bookingId: payment.bookingId,
          amount: payment.amount,
          phone,
        };
      });

      return res.status(200).json({
        success: true,
        message:
          outcome === "success"
            ? "Sandbox payment simulated. Administrator approval is still required."
            : `Sandbox payment ${outcome}. Seat reservations released.`,
        ...result,
        environment: "sandbox",
        isMockPayment: true,
      });
    } catch (error) {
      console.error("Sandbox mock payment error:", error.message);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to simulate sandbox payment.",
      });
    }
  },
);

// --------------------------------------------------
// ADMIN: RECORD INDEPENDENT SAFARICOM VERIFICATION
// --------------------------------------------------

app.post(
  "/api/admin/payments/:paymentId/reconcile",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const {
        confirmedInSafaricom,
        receiptNumber,
        amount,
        transactionDate,
        verificationSource,
        verificationNote,
      } = req.body || {};

      if (confirmedInSafaricom !== true) {
        return res.status(400).json({
          success: false,
          message:
            "Confirm that the transaction was found in Safaricom records.",
        });
      }

      if (typeof receiptNumber !== "string" || !receiptNumber.trim()) {
        return res.status(400).json({
          success: false,
          message: "The confirmed M-Pesa receipt number is required.",
        });
      }

      if (!Number.isSafeInteger(amount) || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid confirmed transaction amount.",
        });
      }

      if (
        !["safaricom_statement", "safaricom_portal"].includes(
          verificationSource,
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Select a valid Safaricom verification source.",
        });
      }

      const parsedTransactionDate = toDate(transactionDate);

      if (!parsedTransactionDate) {
        return res.status(400).json({
          success: false,
          message: "A valid Safaricom transaction date is required.",
        });
      }

      if (
        typeof verificationNote !== "string" ||
        verificationNote.trim().length < 5
      ) {
        return res.status(400).json({
          success: false,
          message: "A verification note of at least 5 characters is required.",
        });
      }

      const confirmedReceipt = receiptNumber.trim();
      const paymentId = req.params.paymentId;

      // This catches receipts already associated with older payment records.
      const receiptQuery = await db
        .collection(PAYMENTS)
        .where("mpesaReceiptNumber", "==", confirmedReceipt)
        .limit(2)
        .get();

      if (receiptQuery.docs.some((doc) => doc.id !== paymentId)) {
        return res.status(409).json({
          success: false,
          message:
            "This M-Pesa receipt is already associated with another payment.",
        });
      }

      const paymentRef = db.collection(PAYMENTS).doc(paymentId);
      const receiptClaimRef = db
        .collection(RECEIPT_CLAIMS)
        .doc(makeReceiptClaimId(confirmedReceipt));

      const result = await db.runTransaction(async (transaction) => {
        const paymentSnap = await transaction.get(paymentRef);
        const receiptClaimSnap = await transaction.get(receiptClaimRef);

        if (!paymentSnap.exists) {
          throw new Error("Payment not found.");
        }

        const payment = paymentSnap.data();

        // Never convert sandbox evidence into manual Safaricom evidence.
        if (
          payment.sandboxMock?.enabled === true ||
          payment.safaricomVerification?.method === "sandbox_mock"
        ) {
          throw new Error(
            "Sandbox mock payments cannot use manual Safaricom reconciliation.",
          );
        }

        const recoverableStatuses = [
          "pending",
          "initiation_unknown",
          "awaiting_verification",
        ];

        if (!recoverableStatuses.includes(payment.status)) {
          throw new Error("This payment is not eligible for reconciliation.");
        }

        if (!payment.bookingId) {
          throw new Error("Payment has no associated booking.");
        }

        if (
          receiptClaimSnap.exists &&
          receiptClaimSnap.data().paymentId !== paymentId
        ) {
          throw new Error(
            "This M-Pesa receipt has already been assigned to another payment.",
          );
        }

        const bookingRef = db.collection(BOOKINGS).doc(payment.bookingId);
        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists) {
          throw new Error("Associated booking not found.");
        }

        const booking = bookingSnap.data();

        if (
          booking.customerId !== payment.customerId ||
          booking.totalAmount !== payment.amount ||
          booking.totalAmount !== amount
        ) {
          throw new Error(
            "The payment amount or booking ownership does not match.",
          );
        }

        if (
          payment.transactionAmount !== undefined &&
          payment.transactionAmount !== null &&
          Number(payment.transactionAmount) !== amount
        ) {
          throw new Error(
            "The confirmed amount conflicts with the callback amount.",
          );
        }

        if (
          payment.transactionPhone &&
          normalizePhoneNumber(payment.transactionPhone) !==
            normalizePhoneNumber(payment.phoneNumber)
        ) {
          throw new Error(
            "The callback phone number does not match the STK phone number.",
          );
        }

        if (
          payment.mpesaReceiptNumber &&
          payment.mpesaReceiptNumber !== confirmedReceipt
        ) {
          throw new Error(
            "The confirmed receipt conflicts with the callback receipt.",
          );
        }

        if (
          booking.status !== "awaiting_payment" &&
          booking.status !== "awaiting_verification"
        ) {
          throw new Error(
            "Booking is not eligible for payment reconciliation.",
          );
        }

        if (
          !Array.isArray(booking.seatIds) ||
          booking.seatIds.length === 0 ||
          new Set(booking.seatIds).size !== booking.seatIds.length
        ) {
          throw new Error("Booking seat information is incomplete.");
        }

        const lockRefs = booking.seatIds.map((seatId) =>
          db
            .collection(SEAT_LOCKS)
            .doc(makeSeatLockId(booking.matchId, seatId)),
        );

        const lockSnapshots = [];

        for (const lockRef of lockRefs) {
          lockSnapshots.push(await transaction.get(lockRef));
        }

        for (const lockSnap of lockSnapshots) {
          if (!lockSnap.exists) {
            throw new Error(
              "A seat lock is missing. Manual investigation is required.",
            );
          }

          const lock = lockSnap.data();

          if (
            lock.bookingId !== payment.bookingId ||
            lock.customerId !== payment.customerId ||
            !["payment_pending", "payment_initiating"].includes(lock.status)
          ) {
            throw new Error(
              "A seat lock has changed. Manual investigation is required.",
            );
          }
        }

        if (payment.safaricomVerification?.confirmed === true) {
          const existing = payment.safaricomVerification;

          if (
            existing.method !== "manual_safaricom_record_check" ||
            existing.receiptNumber !== confirmedReceipt ||
            existing.amount !== amount
          ) {
            throw new Error("An existing verification record does not match.");
          }

          if (!receiptClaimSnap.exists) {
            transaction.create(receiptClaimRef, {
              receiptNumber: confirmedReceipt,
              paymentId,
              createdAt: FieldValue.serverTimestamp(),
            });
          }

          return {
            alreadyRecorded: true,
            bookingId: payment.bookingId,
          };
        }

        // Reserve the receipt atomically to prevent two payments
        // from claiming the same Safaricom transaction.
        if (!receiptClaimSnap.exists) {
          transaction.create(receiptClaimRef, {
            receiptNumber: confirmedReceipt,
            paymentId,
            createdAt: FieldValue.serverTimestamp(),
          });
        }

        transaction.update(paymentRef, {
          status: "awaiting_verification",
          mpesaReceiptNumber: confirmedReceipt,
          transactionAmount: amount,
          transactionDate: Timestamp.fromDate(parsedTransactionDate),
          transactionPhone:
            payment.transactionPhone ||
            normalizePhoneNumber(payment.phoneNumber),

          safaricomVerification: {
            confirmed: true,
            receiptNumber: confirmedReceipt,
            amount,
            currency: "KES",
            method: "manual_safaricom_record_check",
            verificationSource,
            transactionDate: Timestamp.fromDate(parsedTransactionDate),
            verifiedBy: req.user.uid,
            verifiedAt: FieldValue.serverTimestamp(),
            note: verificationNote.trim(),
          },

          reconciliationRequired: false,
          callbackNeedsManualReview: false,
          updatedAt: FieldValue.serverTimestamp(),
        });

        transaction.update(bookingRef, {
          status: "awaiting_verification",
          updatedAt: FieldValue.serverTimestamp(),
        });

        for (const lockRef of lockRefs) {
          transaction.update(lockRef, {
            status: "payment_pending",
            expiresAt: null,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }

        return {
          alreadyRecorded: false,
          bookingId: payment.bookingId,
        };
      });

      return res.status(200).json({
        success: true,
        message: result.alreadyRecorded
          ? "Safaricom verification was already recorded."
          : "Safaricom verification recorded successfully.",
        ...result,
      });
    } catch (error) {
      console.error("Safaricom reconciliation error:", error.message);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to record Safaricom verification.",
      });
    }
  },
);

// --------------------------------------------------
// ADMIN: APPROVE OR REJECT PAYMENT
// --------------------------------------------------

app.post(
  "/api/admin/payments/:paymentId/verify",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { decision, verificationNote } = req.body || {};

      if (!["approve", "reject"].includes(decision)) {
        return res.status(400).json({
          success: false,
          message: "Decision must be approve or reject.",
        });
      }

      if (
        typeof verificationNote !== "string" ||
        verificationNote.trim().length < 5
      ) {
        return res.status(400).json({
          success: false,
          message: "A verification note of at least 5 characters is required.",
        });
      }

      const paymentRef = db.collection(PAYMENTS).doc(req.params.paymentId);

      const result = await db.runTransaction(async (transaction) => {
        const paymentSnap = await transaction.get(paymentRef);

        if (!paymentSnap.exists) {
          throw new Error("Payment not found.");
        }

        const payment = paymentSnap.data();

        if (!payment.bookingId) {
          throw new Error("Payment has no associated booking.");
        }

        const bookingId = payment.bookingId;

        if (payment.status === "verified") {
          if (decision !== "approve") {
            throw new Error(
              "A successfully verified payment cannot be rejected. Use a separate refund or cancellation process.",
            );
          }

          return {
            alreadyVerified: true,
            decision: "approved",
            bookingId,
            ticketCount: payment.ticketCount || null,
          };
        }

        if (payment.status === "rejected") {
          throw new Error("This payment has already been rejected.");
        }

        if (payment.status !== "awaiting_verification") {
          throw new Error(
            "Payment is not awaiting administrator verification.",
          );
        }

        const verification = payment.safaricomVerification;

        if (decision === "reject") {
          if (
            Number(payment.callbackResultCode) === 0 ||
            payment.mpesaReceiptNumber ||
            verification?.confirmed === true
          ) {
            throw new Error(
              "A payment with successful-payment evidence cannot be rejected. Handle refunds or cancellations separately.",
            );
          }

          throw new Error(
            "This payment cannot be rejected through the successful-payment verification workflow.",
          );
        }

        if (!verification || verification.confirmed !== true) {
          throw new Error(
            "Independent Safaricom verification is required before approval.",
          );
        }

        if (
          verification.receiptNumber !== payment.mpesaReceiptNumber ||
          verification.amount !== payment.amount ||
          verification.amount !== payment.transactionAmount ||
          !verification.verifiedBy ||
          !verification.verifiedAt
        ) {
          throw new Error(
            "Safaricom verification details or audit information do not match.",
          );
        }

        // Strict verification-method whitelist.
        if (verification.method === "sandbox_mock") {
          if (
            MPESA_ENV !== "sandbox" ||
            payment.sandboxMock?.enabled !== true ||
            payment.sandboxMock?.environment !== "sandbox" ||
            payment.sandboxMock?.outcome !== "success" ||
            payment.sandboxMock?.receiptNumber !== verification.receiptNumber ||
            payment.sandboxMock?.createdBy !== verification.verifiedBy
          ) {
            throw new Error(
              "Sandbox mock evidence is invalid or cannot be approved in this environment.",
            );
          }
        } else if (verification.method === "manual_safaricom_record_check") {
          if (payment.sandboxMock?.enabled === true) {
            throw new Error(
              "Sandbox mock evidence cannot be approved as a manual Safaricom transaction.",
            );
          }
        } else {
          throw new Error(
            "Unsupported verification method. Use sandbox_mock or manual_safaricom_record_check.",
          );
        }

        const bookingRef = db.collection(BOOKINGS).doc(bookingId);
        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists) {
          throw new Error("Associated booking not found.");
        }

        const booking = bookingSnap.data();

        if (
          booking.customerId !== payment.customerId ||
          booking.totalAmount !== payment.amount ||
          booking.status !== "awaiting_verification"
        ) {
          throw new Error("Booking and payment information do not match.");
        }

        if (
          !Array.isArray(booking.seatIds) ||
          booking.seatIds.length === 0 ||
          !Array.isArray(booking.seats) ||
          booking.seats.length !== booking.seatIds.length ||
          new Set(booking.seatIds).size !== booking.seatIds.length
        ) {
          throw new Error("Booking seat information is incomplete.");
        }

        const callbackAmount = Number(payment.transactionAmount);
        const callbackPhone = normalizePhoneNumber(payment.transactionPhone);
        const expectedPhone = normalizePhoneNumber(payment.phoneNumber);

        const receiptNumber =
          typeof payment.mpesaReceiptNumber === "string"
            ? payment.mpesaReceiptNumber.trim()
            : "";

        if (
          callbackAmount !== booking.totalAmount ||
          !callbackPhone ||
          !expectedPhone ||
          callbackPhone !== expectedPhone ||
          !receiptNumber
        ) {
          throw new Error("Payment details do not match the booking.");
        }

        const lockRefs = booking.seatIds.map((seatId) =>
          db
            .collection(SEAT_LOCKS)
            .doc(makeSeatLockId(booking.matchId, seatId)),
        );

        const lockSnapshots = [];

        for (const lockRef of lockRefs) {
          lockSnapshots.push(await transaction.get(lockRef));
        }

        for (let index = 0; index < lockSnapshots.length; index++) {
          const lockSnap = lockSnapshots[index];

          if (!lockSnap.exists) {
            throw new Error("A reserved seat lock is missing.");
          }

          const lock = lockSnap.data();

          if (
            lock.bookingId !== bookingId ||
            lock.customerId !== booking.customerId ||
            lock.matchId !== booking.matchId ||
            lock.seatId !== booking.seatIds[index] ||
            lock.status !== "payment_pending"
          ) {
            throw new Error(
              "A seat lock has inconsistent ownership or status.",
            );
          }
        }

        const ticketRefs = booking.seats.map((seat, index) =>
          db.collection(TICKETS).doc(`${bookingId}_${index + 1}`),
        );

        const ticketSnapshots = [];

        for (const ticketRef of ticketRefs) {
          ticketSnapshots.push(await transaction.get(ticketRef));
        }

        if (ticketSnapshots.some((snap) => snap.exists)) {
          throw new Error(
            "Ticket records already exist. Manual investigation is required.",
          );
        }

        for (let index = 0; index < booking.seats.length; index++) {
          const seat = booking.seats[index];

          if (
            !seat ||
            seat.seatId !== booking.seatIds[index] ||
            !Number.isSafeInteger(seat.price) ||
            seat.price <= 0
          ) {
            throw new Error(
              "Booking contains invalid seat or pricing information.",
            );
          }
        }

        const ticketTotal = booking.seats.reduce(
          (total, seat) => total + seat.price,
          0,
        );

        if (ticketTotal !== booking.totalAmount) {
          throw new Error("Ticket prices do not match the booking total.");
        }

        // All transaction reads are complete.
        // The following writes commit atomically.

        transaction.update(paymentRef, {
          status: "verified",
          verifiedBy: req.user.uid,
          verifiedAt: FieldValue.serverTimestamp(),
          verificationNote: verificationNote.trim(),
          ticketCount: booking.seats.length,
          updatedAt: FieldValue.serverTimestamp(),
        });

        transaction.update(bookingRef, {
          status: "confirmed",
          confirmedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        booking.seats.forEach((seat, index) => {
          const qrToken = crypto.randomBytes(32).toString("hex");

          transaction.create(ticketRefs[index], {
            ticketId: ticketRefs[index].id,
            bookingId,
            customerId: booking.customerId,
            matchId: booking.matchId,
            stadiumId: booking.stadiumId,
            match: booking.match,
            stadium: booking.stadium,
            seat,
            seatId: seat.seatId,
            amount: seat.price,
            currency: "KES",
            status: "valid",

            // Unique, unpredictable QR verification token.
            qrToken,

            createdAt: FieldValue.serverTimestamp(),
          });
        });

        lockRefs.forEach((lockRef, index) => {
          transaction.update(lockRef, {
            matchId: booking.matchId,
            seatId: booking.seatIds[index],
            bookingId,
            customerId: booking.customerId,
            status: "sold",
            soldAt: FieldValue.serverTimestamp(),
            expiresAt: null,
            updatedAt: FieldValue.serverTimestamp(),
          });
        });

        return {
          alreadyVerified: false,
          decision: "approved",
          bookingId,
          ticketCount: booking.seats.length,
        };
      });

      return res.json({
        success: true,
        message: result.alreadyVerified
          ? "Payment was already verified."
          : "Payment approved and tickets issued successfully.",
        ...result,
      });
    } catch (error) {
      console.error("Admin verification error:", error.message);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to verify payment.",
      });
    }
  },
);
// --------------------------------------------------
// ADMIN: VERIFY AND REDEEM TICKET QR CODE
// --------------------------------------------------

app.post(
  "/api/admin/tickets/verify-qr",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { qrToken } = req.body || {};

      if (typeof qrToken !== "string" || !/^[a-f0-9]{64}$/i.test(qrToken)) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket QR code.",
        });
      }

      const ticketSnapshot = await db
        .collection(TICKETS)
        .where("qrToken", "==", qrToken)
        .limit(1)
        .get();

      if (ticketSnapshot.empty) {
        return res.status(404).json({
          success: false,
          message: "Ticket not found. QR code is invalid.",
        });
      }

      const ticketRef = ticketSnapshot.docs[0].ref;

      const result = await db.runTransaction(async (transaction) => {
        const ticketSnap = await transaction.get(ticketRef);

        if (!ticketSnap.exists) {
          throw new Error("Ticket not found.");
        }

        const ticket = ticketSnap.data();

        if (ticket.status === "used") {
          throw new Error("This ticket has already been used.");
        }

        if (ticket.status !== "valid") {
          throw new Error("This ticket is not valid for entry.");
        }

        transaction.update(ticketRef, {
          status: "used",
          usedAt: FieldValue.serverTimestamp(),
          usedBy: req.user.uid,
          updatedAt: FieldValue.serverTimestamp(),
        });

        return {
          ticketId: ticket.ticketId || ticketSnap.id,
          bookingId: ticket.bookingId,
          homeTeam: ticket.match?.homeTeam || null,
          awayTeam: ticket.match?.awayTeam || null,
          stadium: ticket.stadium?.name || null,
          seat: ticket.seat || null,
          amount: ticket.amount,
          currency: ticket.currency || "KES",
        };
      });

      return res.json({
        success: true,
        message: "Ticket verified. Entry approved.",
        ticket: result,
      });
    } catch (error) {
      console.error("QR verification error:", error.message);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to verify ticket.",
      });
    }
  },
);

// --------------------------------------------------
// VERCEL CRON: RETRY PENDING M-PESA CALLBACKS
// --------------------------------------------------

function isAuthorizedCronRequest(req) {
  const secret = process.env.CRON_SECRET;
  const authorization = req.get("authorization") || "";

  if (!secret) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authorization);

  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(received, expected)
  );
}

app.get("/api/cron/retry-mpesa-callbacks", async (req, res) => {
  if (!isAuthorizedCronRequest(req)) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized.",
    });
  }

  try {
    await retryPendingCallbacks();

    return res.json({
      success: true,
      message: "M-Pesa callback retry sweep completed.",
    });
  } catch (error) {
    console.error("Scheduled callback retry failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Callback retry sweep failed.",
    });
  }
});

// --------------------------------------------------
// SERVER STARTUP: LOCAL DEVELOPMENT AND VERCEL
// --------------------------------------------------

let server = null;

// Vercel manages the HTTP server itself.
// Only start a listener during local development.
if (!process.env.VERCEL) {
  server = app.listen(PORT, () => {
    console.log(`MATCHDAY backend running on port ${PORT}`);
    console.log(`M-Pesa environment: ${MPESA_ENV}`);

    // Recover callbacks after local server restarts.
    void retryPendingCallbacks();

    // Keep automatic retries during local development.
    setInterval(() => {
      void retryPendingCallbacks();
    }, CALLBACK_RETRY_MS);
  });
}

module.exports = { app, server };
