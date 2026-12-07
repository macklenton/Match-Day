const express = require("express");
const cors = require("cors");
const axios = require("axios");
const crypto = require("crypto");
const dotenv = require("dotenv");
const path = require("path");

const { adminAuth, db } = require("./firebaseAdmin");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");

// --------------------------------------------------
// ENVIRONMENT
// --------------------------------------------------

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 5000;

const MPESA_ENV = process.env.MPESA_ENV || "sandbox";

const BASE_URL =
  MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

const BOOKINGS = "bookings";
const PAYMENTS = "payments";
const TICKETS = "tickets";
const SEAT_LOCKS = "seatLocks";
const CALLBACKS = "mpesaCallbacks";

const HOLD_MINUTES = 10;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "OPTIONS"],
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

    next();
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

  next();
}

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

function makeSeatLockId(matchId, seatId) {
  return crypto
    .createHash("sha256")
    .update(`${matchId}_${seatId}`)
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

// Uses the actual Firestore stadium structure:
// seatLayout: { rows: ["A", "B", "C", "D"], seatsPerRow: 10 }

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

  const match = seatNumber.match(/^([A-Z])([1-9]\d*)$/);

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

  return response.data.access_token;
}

function getCallbackMetadata(callback) {
  const items = callback?.Body?.stkCallback?.CallbackMetadata?.Item || [];

  const metadata = {};

  for (const item of items) {
    if (item.Name) {
      metadata[item.Name] = item.Value ?? null;
    }
  }

  return metadata;
}

async function storeMpesaCallback(callbackBody) {
  const callback = callbackBody?.Body?.stkCallback;

  if (!callback) {
    throw new Error("Invalid M-Pesa callback payload.");
  }

  const callbackRef = db.collection(CALLBACKS).doc();

  await callbackRef.set({
    checkoutRequestId: callback.CheckoutRequestID || null,
    merchantRequestId: callback.MerchantRequestID || null,
    resultCode:
      callback.ResultCode !== undefined ? Number(callback.ResultCode) : null,
    payload: callbackBody,
    status: "received",
    receivedAt: FieldValue.serverTimestamp(),
    processedAt: null,
    processingError: null,
  });

  return callbackRef;
}

// --------------------------------------------------
// BASIC ROUTE
// --------------------------------------------------

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MATCHDAY backend is running.",
    environment: MPESA_ENV,
  });
});

// --------------------------------------------------
// CREATE BOOKING AND HOLD SEATS
// --------------------------------------------------

app.post("/api/bookings/create", verifyFirebaseToken, async (req, res) => {
  try {
    const { matchId, stadiumId, seatIds } = req.body;

    // 1. Validate booking input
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

    // 2. Retrieve match and stadium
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

    // 3. Validate match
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

    // 4. Validate stadium seating configuration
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

    // 5. Validate selected seats and calculate server-side price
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

    // 6. Prepare Firestore references
    const bookingRef = db.collection(BOOKINGS).doc();
    const paymentRef = db.collection(PAYMENTS).doc();

    const lockRefs = seatIds.map((seatId) =>
      db.collection(SEAT_LOCKS).doc(makeSeatLockId(matchId, seatId)),
    );

    const now = Date.now();

    const holdExpiry = Timestamp.fromMillis(now + HOLD_MINUTES * 60 * 1000);

    // 7. Create booking, payment and seat locks atomically
    await db.runTransaction(async (transaction) => {
      const lockSnapshots = [];

      // READ ALL LOCKS FIRST
      for (const lockRef of lockRefs) {
        const lockSnap = await transaction.get(lockRef);
        lockSnapshots.push(lockSnap);
      }

      // VALIDATE ALL LOCKS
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
          if (lock.expiresAt && lock.expiresAt.toMillis() > now) {
            throw new Error(
              "One or more selected seats are currently reserved.",
            );
          }

          // An expired hold can be replaced.
          continue;
        }

        // Reject unexpected or incomplete lock states.
        throw new Error(
          "One or more seats have an invalid reservation status.",
        );
      }

      // ALL READS ARE COMPLETE. WRITES BEGIN HERE.

      // CREATE BOOKING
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

      // CREATE PAYMENT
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

      // HOLD SELECTED SEATS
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

    // 8. Return booking information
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

    return res.status(409).json({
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

  try {
    // --------------------------------------------------
    // 1. VALIDATE M-PESA CONFIGURATION
    // --------------------------------------------------

    if (!["sandbox", "production"].includes(MPESA_ENV)) {
      return res.status(500).json({
        success: false,
        message: "Invalid M-Pesa environment configuration.",
      });
    }

    const shortcode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;
    const callbackUrl = process.env.MPESA_CALLBACK_URL;

    if (!shortcode || !passkey || !callbackUrl) {
      return res.status(500).json({
        success: false,
        message: "M-Pesa configuration is incomplete.",
      });
    }

    if (!callbackUrl.startsWith("https://")) {
      return res.status(500).json({
        success: false,
        message: "The M-Pesa callback URL must use HTTPS.",
      });
    }

    // --------------------------------------------------
    // 2. VALIDATE REQUEST
    // --------------------------------------------------

    const { bookingId, phoneNumber } = req.body;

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

    // --------------------------------------------------
    // 3. FIND AND VERIFY BOOKING
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 4. GET DARAJA ACCESS TOKEN
    // Do this before claiming the booking so a token
    // failure does not unnecessarily lock the seats.
    // --------------------------------------------------

    const accessToken = await getAccessToken();
    const timestamp = generateTimestamp();

    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString(
      "base64",
    );

    // --------------------------------------------------
    // 5. CLAIM PAYMENT INITIATION TRANSACTIONALLY
    // IMPORTANT: READ ALL DOCUMENTS BEFORE ANY WRITES.
    // --------------------------------------------------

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
        freshPayment.bookingId !== bookingId
      ) {
        throw new Error("Payment ownership validation failed.");
      }

      if (freshPayment.amount !== freshBooking.totalAmount) {
        throw new Error("Booking and payment amounts do not match.");
      }

      if (freshBooking.customerId !== req.user.uid) {
        throw new Error("You cannot pay for another customer's booking.");
      }

      if (freshBooking.status !== "awaiting_payment") {
        throw new Error("This booking is not awaiting payment.");
      }

      if (
        freshPayment.bookingId !== bookingId ||
        freshPayment.status !== "pending" ||
        freshPayment.checkoutRequestId
      ) {
        throw new Error("An M-Pesa request has already been initiated.");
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

      // Prepare all seat-lock references.
      const lockRefs = freshBooking.seatIds.map((seatId) =>
        db
          .collection(SEAT_LOCKS)
          .doc(makeSeatLockId(freshBooking.matchId, seatId)),
      );

      // READ ALL LOCKS FIRST.
      const lockSnapshots = [];

      for (const lockRef of lockRefs) {
        const lockSnap = await transaction.get(lockRef);
        lockSnapshots.push(lockSnap);
      }

      // Validate every lock before writing anything.
      const now = Date.now();

      for (const lockSnap of lockSnapshots) {
        if (!lockSnap.exists) {
          throw new Error("A reserved seat could not be found.");
        }

        const lock = lockSnap.data();

        if (lock.bookingId !== bookingId || lock.status !== "held") {
          throw new Error("A seat reservation is no longer valid.");
        }

        if (
          !lock.expiresAt ||
          typeof lock.expiresAt.toMillis !== "function" ||
          lock.expiresAt.toMillis() <= now
        ) {
          throw new Error("Your seat reservation has expired.");
        }
      }

      // ALL READS ARE NOW COMPLETE.
      // We can safely perform transaction writes.

      transaction.update(paymentRef, {
        status: "initiating",
        phoneNumber: phone,
        initiationStartedAt: FieldValue.serverTimestamp(),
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

    // --------------------------------------------------
    // 6. SEND STK PUSH REQUEST TO SAFARICOM
    // --------------------------------------------------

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

    const result = stkResponse.data;
    console.log("========== SAFARICOM STK PUSH RESPONSE ==========");
    console.log("Response Code:", result.ResponseCode);
    console.log("Response Description:", result.ResponseDescription);
    console.log("Customer Message:", result.CustomerMessage);
    console.log("Checkout Request ID:", result.CheckoutRequestID);
    console.log("Merchant Request ID:", result.MerchantRequestID);
    console.log("=================================================");

    if (result.ResponseCode !== "0" || !result.CheckoutRequestID) {
      throw new Error(
        result.ResponseDescription || "STK Push request was not accepted.",
      );
    }

    // --------------------------------------------------
    // 7. SAVE SAFARICOM REQUEST DETAILS
    // --------------------------------------------------

    const batch = db.batch();

    batch.update(paymentRef, {
      status: "pending",
      checkoutRequestId: result.CheckoutRequestID,
      merchantRequestId: result.MerchantRequestID || null,
      stkRequestedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // The booking remains awaiting_payment.
    // Seat locks remain protected while payment is pending.
    const freshBookingSnap = await bookingRef.get();

    if (!freshBookingSnap.exists) {
      throw new Error("Booking could not be found after STK initiation.");
    }

    const freshBooking = freshBookingSnap.data();

    for (const seatId of freshBooking.seatIds) {
      const lockRef = db
        .collection(SEAT_LOCKS)
        .doc(makeSeatLockId(freshBooking.matchId, seatId));

      batch.update(lockRef, {
        status: "payment_pending",
        expiresAt: null,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();

    // --------------------------------------------------
    // 8. RETURN SUCCESS RESPONSE
    // --------------------------------------------------

    return res.json({
      success: true,
      message: "M-Pesa request submitted. Check your phone.",
      bookingId,
      paymentId: paymentRef.id,
      checkoutRequestId: result.CheckoutRequestID,
      customerMessage: result.CustomerMessage || null,
    });
  } catch (error) {
    console.error("========== STK PUSH DIAGNOSTICS ==========");
    console.error("Error message:", error.message);
    console.error("Error code:", error.code || "Not provided");
    console.error("HTTP status:", error.response?.status || "No HTTP response");
    console.error(
      "Safaricom response:",
      error.response?.data || "No response data",
    );
    console.error("Error stack:", error.stack);
    console.error("==========================================");

    // --------------------------------------------------
    // 9. HANDLE UNCERTAIN INITIATION
    // --------------------------------------------------

    if (initiationClaimed && paymentRef) {
      try {
        await paymentRef.update({
          status: "initiation_unknown",
          initiationError: error.message,
          updatedAt: FieldValue.serverTimestamp(),
        });
      } catch (updateError) {
        console.error(
          "Could not record STK initiation error:",
          updateError.message,
        );
      }
    }

    return res.status(500).json({
      success: false,
      message:
        "The payment request could not be confirmed. Do not retry immediately; the payment requires reconciliation.",
    });
  }
});

// --------------------------------------------------
// DARAJA CALLBACK
// --------------------------------------------------

app.post("/api/mpesa/callback", async (req, res) => {
  let callbackRef = null;
  let checkoutRequestId = null;

  // --------------------------------------------------
  // 1. STORE CALLBACK BEFORE PROCESSING
  // --------------------------------------------------

  try {
    callbackRef = await storeMpesaCallback(req.body);

    const callback = req.body?.Body?.stkCallback;
    checkoutRequestId = callback?.CheckoutRequestID || null;

    console.log("M-Pesa callback stored:", callbackRef.id);
  } catch (error) {
    console.error("Could not store M-Pesa callback:", error.message);

    // No durable callback record exists.
    return res.status(500).json({
      ResultCode: 1,
      ResultDesc: "Callback storage failed.",
    });
  }

  // From this point onward, the original callback is safely stored.
  // Processing failures must not erase that record.

  try {
    const callback = req.body?.Body?.stkCallback;

    // --------------------------------------------------
    // 2. VALIDATE CALLBACK DATA
    // --------------------------------------------------

    if (!callback?.CheckoutRequestID || callback.ResultCode === undefined) {
      await callbackRef.update({
        status: "pending_reconciliation",
        processingError: "Missing CheckoutRequestID or ResultCode.",
        retryable: true,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.json({
        ResultCode: 0,
        ResultDesc: "Callback stored for reconciliation.",
      });
    }
    const resultCode = Number(callback.ResultCode);

    if (!Number.isFinite(resultCode)) {
      await callbackRef.update({
        status: "pending_reconciliation",
        processingError: "Invalid callback ResultCode.",
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.json({
        ResultCode: 0,
        ResultDesc: "Callback stored for reconciliation.",
      });
    }

    const metadata = getCallbackMetadata(req.body);

    // --------------------------------------------------
    // 3. FIND MATCHING PAYMENT
    // --------------------------------------------------

    const paymentQuery = await db
      .collection(PAYMENTS)
      .where("checkoutRequestId", "==", checkoutRequestId)
      .limit(1)
      .get();

    if (paymentQuery.empty) {
      console.error("No payment found for stored callback:", checkoutRequestId);

      await callbackRef.update({
        status: "pending_reconciliation",
        processingError:
          "No matching payment found. The callback may have arrived before the payment request was saved.",
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.json({
        ResultCode: 0,
        ResultDesc: "Callback stored for reconciliation.",
      });
    }

    const paymentRef = paymentQuery.docs[0].ref;

    // --------------------------------------------------
    // 4. PROCESS PAYMENT TRANSACTIONALLY
    // --------------------------------------------------

    const processingResult = await db.runTransaction(async (transaction) => {
      const paymentSnap = await transaction.get(paymentRef);

      if (!paymentSnap.exists) {
        throw new Error("Payment record not found.");
      }

      const payment = paymentSnap.data();

      if (payment.checkoutRequestId !== checkoutRequestId) {
        throw new Error("Payment request ID mismatch.");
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

      // --------------------------------------------------
      // 5. HANDLE ALREADY-PROCESSED PAYMENTS
      // --------------------------------------------------

      const terminalStatuses = [
        "awaiting_verification",
        "verified",
        "rejected",
        "failed",
      ];

      if (terminalStatuses.includes(payment.status)) {
        const sameResult = Number(payment.callbackResultCode) === resultCode;

        const sameReceipt =
          payment.mpesaReceiptNumber === (metadata.MpesaReceiptNumber || null);

        const sameAmount =
          Number(payment.transactionAmount) === Number(metadata.Amount);

        const samePhone =
          normalizePhoneNumber(payment.transactionPhone) ===
          normalizePhoneNumber(metadata.PhoneNumber);

        if (sameResult && sameReceipt && sameAmount && samePhone) {
          return "duplicate";
        }

        return "needs_reconciliation";
      }

      // --------------------------------------------------
      // 6. SUCCESSFUL PAYMENT CALLBACK
      // Admin verification is still required.
      // --------------------------------------------------

      if (resultCode === 0) {
        // Verify callback amount against both payment and booking.
        const callbackAmount = Number(metadata.Amount);

        if (
          !Number.isSafeInteger(callbackAmount) ||
          callbackAmount <= 0 ||
          callbackAmount !== booking.totalAmount ||
          payment.amount !== booking.totalAmount
        ) {
          return "needs_reconciliation";
        }

        // Verify callback phone against the STK Push phone.
        const callbackPhone = normalizePhoneNumber(metadata.PhoneNumber);
        const expectedPhone = normalizePhoneNumber(payment.phoneNumber);

        if (
          !callbackPhone ||
          !expectedPhone ||
          callbackPhone !== expectedPhone
        ) {
          return "needs_reconciliation";
        }

        // A successful payment must have a receipt number.
        const receiptNumber =
          typeof metadata.MpesaReceiptNumber === "string"
            ? metadata.MpesaReceiptNumber.trim()
            : "";

        if (!receiptNumber) {
          return "needs_reconciliation";
        }

        transaction.update(paymentRef, {
          status: "awaiting_verification",
          callbackResultCode: resultCode,
          mpesaReceiptNumber: receiptNumber,
          transactionAmount: callbackAmount,
          transactionPhone: callbackPhone,
          transactionDate: metadata.TransactionDate ?? null,
          callbackResult: callback.ResultDesc || null,
          callbackReceivedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        transaction.update(bookingRef, {
          status: "awaiting_verification",
          updatedAt: FieldValue.serverTimestamp(),
        });

        return "processed";
      }

      // --------------------------------------------------
      // 7. FAILED PAYMENT CALLBACK
      // Preserve booking and seat locks until reconciliation.
      // --------------------------------------------------

      transaction.update(paymentRef, {
        callbackResultCode: resultCode,
        callbackResult: callback.ResultDesc || "Payment failure reported.",
        callbackReceivedAt: FieldValue.serverTimestamp(),
        reconciliationRequired: true,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return "needs_reconciliation";
    });

    // --------------------------------------------------
    // 8. UPDATE CALLBACK INBOX STATUS
    // --------------------------------------------------

    if (processingResult === "needs_reconciliation") {
      await callbackRef.update({
        status: "pending_reconciliation",
        processingNote: "Payment outcome requires independent reconciliation.",
        retryable: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      await callbackRef.update({
        status: "processed",
        processingNote:
          processingResult === "duplicate"
            ? "Duplicate callback delivery; payment was not changed."
            : null,
        processedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    console.log("M-Pesa callback processing result:", {
      callbackId: callbackRef.id,
      checkoutRequestId,
      result: processingResult,
    });

    // --------------------------------------------------
    // 9. ACKNOWLEDGE DURABLY STORED CALLBACK
    // --------------------------------------------------

    return res.json({
      ResultCode: 0,
      ResultDesc: "Callback received and stored.",
    });
  } catch (error) {
    console.error("Callback processing error:", error.message);

    // The original payload remains in mpesaCallbacks.
    try {
      await callbackRef.update({
        status: "pending_reconciliation",
        processingError: error.message,
        retryable: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (updateError) {
      console.error(
        "Could not update callback inbox status:",
        updateError.message,
      );
    }

    // Acknowledge because the callback is already durably stored.
    // It can be recovered through reconciliation.
    return res.json({
      ResultCode: 0,
      ResultDesc: "Callback stored for later processing.",
    });
  }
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

      const terminalStatuses = ["verified", "rejected", "failed"];

      const queryableStatuses = ["pending", "initiation_unknown", "initiating"];

      const canQuery =
        !terminalStatuses.includes(payment.status) &&
        (queryableStatuses.includes(payment.status) ||
          payment.reconciliationRequired === true);

      if (!canQuery) {
        return res.status(400).json({
          success: false,
          message: "This payment is not eligible for reconciliation.",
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

      console.log("STK QUERY RESPONSE:", {
        responseCode: queryResponse.data.ResponseCode,
        resultCode: queryResponse.data.ResultCode,
        resultDescription: queryResponse.data.ResultDesc,
      });

      // Diagnostic only. Do not automatically verify payment.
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

      const results = [];

      for (const doc of snapshot.docs) {
        const payment = doc.data();

        const bookingSnap = payment.bookingId
          ? await db.collection(BOOKINGS).doc(payment.bookingId).get()
          : null;

        const booking = bookingSnap?.exists ? bookingSnap.data() : null;

        results.push({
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
        });
      }

      // Newest payment activity first.
      results.sort((a, b) => {
        const getTime = (value) => {
          if (!value) return 0;
          if (typeof value.toMillis === "function") {
            return value.toMillis();
          }
          if (value._seconds) return value._seconds * 1000;
          return new Date(value).getTime() || 0;
        };

        return (
          getTime(b.stkRequestedAt || b.initiationStartedAt) -
          getTime(a.stkRequestedAt || a.initiationStartedAt)
        );
      });

      return res.json({
        success: true,
        payments: results,
        counts: {
          pending: results.filter((p) => p.status === "pending").length,
          initiating: results.filter((p) => p.status === "initiating").length,
          initiationUnknown: results.filter(
            (p) => p.status === "initiation_unknown",
          ).length,
          awaitingVerification: results.filter(
            (p) => p.status === "awaiting_verification",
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
// ADMIN: RECORD INDEPENDENT SAFARICOM VERIFICATION
// --------------------------------------------------

app.post(
  "/api/admin/payments/:paymentId/reconcile",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { confirmedInSafaricom, receiptNumber, amount, verificationNote } =
        req.body || {};

      // 1. Validate administrator confirmation.

      if (confirmedInSafaricom !== true) {
        return res.status(400).json({
          success: false,
          message:
            "You must confirm that the transaction was found in Safaricom records.",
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
        typeof verificationNote !== "string" ||
        verificationNote.trim().length < 5
      ) {
        return res.status(400).json({
          success: false,
          message: "A verification note of at least 5 characters is required.",
        });
      }

      const confirmedReceipt = receiptNumber.trim();
      const paymentRef = db.collection(PAYMENTS).doc(req.params.paymentId);

      const result = await db.runTransaction(async (transaction) => {
        // 2. Read payment.

        const paymentSnap = await transaction.get(paymentRef);

        if (!paymentSnap.exists) {
          throw new Error("Payment not found.");
        }

        const payment = paymentSnap.data();

        if (payment.status !== "awaiting_verification") {
          throw new Error(
            "Only payments awaiting verification can be reconciled.",
          );
        }

        if (!payment.bookingId) {
          throw new Error("Payment has no associated booking.");
        }

        // 3. Read associated booking.

        const bookingRef = db.collection(BOOKINGS).doc(payment.bookingId);

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists) {
          throw new Error("Associated booking not found.");
        }

        const booking = bookingSnap.data();

        if (booking.status !== "awaiting_verification") {
          throw new Error("Booking is not awaiting payment verification.");
        }

        // 4. Check the submitted details against stored records.

        if (
          !payment.mpesaReceiptNumber ||
          confirmedReceipt !== payment.mpesaReceiptNumber
        ) {
          throw new Error(
            "The confirmed receipt number does not match the payment callback.",
          );
        }

        if (
          amount !== payment.amount ||
          amount !== payment.transactionAmount ||
          amount !== booking.totalAmount
        ) {
          throw new Error(
            "The confirmed amount does not match the booking and payment records.",
          );
        }

        // 5. Protect existing verification records.

        if (payment.safaricomVerification?.confirmed === true) {
          const existing = payment.safaricomVerification;

          if (
            existing.receiptNumber !== confirmedReceipt ||
            existing.amount !== amount
          ) {
            throw new Error(
              "An existing Safaricom verification record does not match.",
            );
          }

          return {
            alreadyRecorded: true,
            bookingId: payment.bookingId,
          };
        }

        // 6. Record the administrator's verification.

        transaction.update(paymentRef, {
          safaricomVerification: {
            confirmed: true,
            receiptNumber: confirmedReceipt,
            amount,
            currency: "KES",
            method: "manual_safaricom_record_check",
            verifiedBy: req.user.uid,
            verifiedAt: FieldValue.serverTimestamp(),
            note: verificationNote.trim(),
          },
          updatedAt: FieldValue.serverTimestamp(),
        });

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
      // --------------------------------------------------
      // 1. VALIDATE ADMIN DECISION
      // --------------------------------------------------

      const { decision, verificationNote } = req.body;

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

      // --------------------------------------------------
      // 2. GET PAYMENT REFERENCE
      // --------------------------------------------------

      const paymentRef = db.collection(PAYMENTS).doc(req.params.paymentId);

      const result = await db.runTransaction(async (transaction) => {
        // READ PAYMENT.
        const paymentSnap = await transaction.get(paymentRef);

        if (!paymentSnap.exists) {
          throw new Error("Payment not found.");
        }

        const payment = paymentSnap.data();

        if (!payment.bookingId) {
          throw new Error("Payment has no associated booking.");
        }

        const bookingId = payment.bookingId;

        // --------------------------------------------------
        // 3. CHECK PAYMENT STATUS
        // --------------------------------------------------

        if (payment.status === "verified") {
          if (decision !== "approve") {
            throw new Error(
              "This payment is already approved and cannot be rejected.",
            );
          }

          return {
            alreadyVerified: true,
            decision: "approved",
            bookingId,
          };
        }

        if (payment.status === "rejected") {
          throw new Error("This payment has already been rejected.");
        }

        if (payment.status !== "awaiting_verification") {
          throw new Error("Payment is not awaiting admin verification.");
        }
        // APPROVAL MUST HAVE INDEPENDENT SAFARICOM VERIFICATION.

        if (decision === "approve") {
          const safaricomVerification = payment.safaricomVerification;

          if (
            !safaricomVerification ||
            safaricomVerification.confirmed !== true
          ) {
            throw new Error(
              "Independent Safaricom verification must be completed before approval.",
            );
          }

          if (
            safaricomVerification.receiptNumber !==
            payment.mpesaReceiptNumber ||
            safaricomVerification.amount !== payment.amount ||
            safaricomVerification.amount !== payment.transactionAmount
          ) {
            throw new Error(
              "Safaricom verification details do not match the payment.",
            );
          }

          if (
            !safaricomVerification.verifiedBy ||
            !safaricomVerification.verifiedAt
          ) {
            throw new Error(
              "Safaricom verification audit information is incomplete.",
            );
          }
        }

        // --------------------------------------------------
        // 4. READ BOOKING
        // --------------------------------------------------

        const bookingRef = db.collection(BOOKINGS).doc(bookingId);

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists) {
          throw new Error("Associated booking not found.");
        }

        const booking = bookingSnap.data();

        if (booking.customerId !== payment.customerId) {
          throw new Error("Payment and booking customer records do not match.");
        }
        if (booking.totalAmount !== payment.amount) {
          throw new Error("Booking total does not match the payment amount.");
        }

        if (booking.status !== "awaiting_verification") {
          throw new Error("Booking is not awaiting payment verification.");
        }

        if (
          !Array.isArray(booking.seatIds) ||
          booking.seatIds.length === 0 ||
          !Array.isArray(booking.seats) ||
          booking.seats.length !== booking.seatIds.length
        ) {
          throw new Error(
            "Booking seat information is incomplete or inconsistent.",
          );
        }

        // --------------------------------------------------
        // 5. PREPARE SEAT-LOCK REFERENCES
        // --------------------------------------------------

        const lockRefs = booking.seatIds.map((seatId) =>
          db
            .collection(SEAT_LOCKS)
            .doc(makeSeatLockId(booking.matchId, seatId)),
        );

        const lockSnapshots = [];

        // READ ALL LOCKS BEFORE ANY WRITES.
        for (const lockRef of lockRefs) {
          lockSnapshots.push(await transaction.get(lockRef));
        }

        // --------------------------------------------------
        // 6. REJECT PAYMENT
        // --------------------------------------------------

        if (decision === "reject") {
          // Validate every lock before changing anything.
          for (let index = 0; index < lockSnapshots.length; index++) {
            const lockSnap = lockSnapshots[index];

            if (!lockSnap.exists) {
              throw new Error(
                "A seat lock is missing. Manual investigation is required before rejection.",
              );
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
                "A seat lock has inconsistent ownership or status. Manual investigation is required.",
              );
            }
          }

          // All locks are verified. Now perform rejection.
          transaction.update(paymentRef, {
            status: "rejected",
            verifiedBy: req.user.uid,
            verifiedAt: FieldValue.serverTimestamp(),
            verificationNote: verificationNote.trim(),
            updatedAt: FieldValue.serverTimestamp(),
          });

          transaction.update(bookingRef, {
            status: "rejected",
            updatedAt: FieldValue.serverTimestamp(),
          });

          // Delete only the verified locks belonging to this booking.
          for (const lockRef of lockRefs) {
            transaction.delete(lockRef);
          }

          return {
            decision: "rejected",
            bookingId,
            ticketCount: 0,
          };
        }

        // --------------------------------------------------
        // 7. VALIDATE PAYMENT DETAILS BEFORE APPROVAL
        // --------------------------------------------------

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
          throw new Error(
            "Payment details do not match the booking. Investigate the Safaricom transaction before approval.",
          );
        }

        // IMPORTANT:
        // The administrator must independently confirm the
        // transaction using Safaricom payment records.
        // Matching callback fields alone is not sufficient.

        // --------------------------------------------------
        // 8. VALIDATE ALL SEAT LOCKS
        // --------------------------------------------------

        for (let index = 0; index < lockSnapshots.length; index++) {
          const lockSnap = lockSnapshots[index];

          if (!lockSnap.exists) {
            throw new Error(
              "A reserved seat lock is missing. Manual investigation is required.",
            );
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
              "A seat lock has inconsistent ownership or status. Manual investigation is required.",
            );
          }
        }

        
        // --------------------------------------------------
        // 9. PREPARE TICKET REFERENCES
        // --------------------------------------------------

        const ticketRefs = booking.seats.map((seat, index) =>
        db.collection(TICKETS).doc(`${bookingId}_${index + 1}`),
      );

      const ticketSnapshots = [];

      // READ ALL TICKETS BEFORE ANY WRITES.
      for (const ticketRef of ticketRefs) {
        ticketSnapshots.push(await transaction.get(ticketRef));
      }

      if (ticketSnapshots.some((snap) => snap.exists)) {
        throw new Error(
          "Ticket records already exist. Manual investigation is required.",
        );
      }

      // --------------------------------------------------
      // 10. VALIDATE EACH SEAT AND ITS PRICE
      // --------------------------------------------------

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

      // --------------------------------------------------
      // 11. APPROVE PAYMENT
      // ALL TRANSACTION READS ARE NOW COMPLETE.
      // --------------------------------------------------

      transaction.update(paymentRef, {
        status: "verified",
        verifiedBy: req.user.uid,
        verifiedAt: FieldValue.serverTimestamp(),
        verificationNote: verificationNote.trim(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      transaction.update(bookingRef, {
        status: "confirmed",
        confirmedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // --------------------------------------------------
      // 12. CREATE CUSTOMER TICKETS
      // --------------------------------------------------

      booking.seats.forEach((seat, index) => {
        transaction.set(ticketRefs[index], {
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
          createdAt: FieldValue.serverTimestamp(),
        });
      });

      // --------------------------------------------------
      // 13. MARK SEATS AS PERMANENTLY SOLD
      // --------------------------------------------------

      lockRefs.forEach((lockRef, index) => {
        transaction.set(lockRef, {
          matchId: booking.matchId,
          seatId: booking.seatIds[index],
          bookingId,
          customerId: booking.customerId,
          status: "sold",
          soldAt: FieldValue.serverTimestamp(),
          expiresAt: null,
        });
      });

      return {
        decision: "approved",
        bookingId,
        ticketCount: booking.seats.length,
      };
    });

// --------------------------------------------------
// 14. RETURN RESULT
// --------------------------------------------------

return res.json({
  success: true,
  message: result.alreadyVerified
    ? "Payment was already verified."
    : `Payment ${result.decision} successfully.`,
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
// START SERVER
// --------------------------------------------------

app.listen(PORT, () => {
  console.log(`MATCHDAY backend running on port ${PORT}`);
  console.log(`M-Pesa environment: ${MPESA_ENV}`);
});
