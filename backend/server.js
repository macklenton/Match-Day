const express = require("express");
const cors = require("cors");
const axios = require("axios");
const crypto = require("crypto");
const dotenv = require("dotenv");
const path = require("path");

const { adminAuth, db } = require("./firebaseAdmin");
// --------------------------------------------------
// LOAD ENVIRONMENT VARIABLES
// --------------------------------------------------

/**
 * VERIFY FIREBASE CUSTOMER AUTHENTICATION
 */
async function verifyFirebaseToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    // Require a Bearer token
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in.",
      });
    }

    const idToken = authHeader.split(" ")[1];

    if (!idToken) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Verify the token with Firebase Admin
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    // Attach verified customer identity to the request
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || null,
    };

    next();
  } catch (error) {
    console.error("Firebase authentication failed:", error.message);

    return res.status(401).json({
      success: false,
      message: "Your session is invalid or expired. Please sign in again.",
    });
  }
}

dotenv.config({
  path: path.join(__dirname, ".env"),
});

// Safe diagnostics - never print actual secrets
console.log("STK test key loaded:", Boolean(process.env.MPESA_TEST_API_KEY));
console.log("STK test key length:", process.env.MPESA_TEST_API_KEY?.length);
console.log("M-Pesa environment:", process.env.MPESA_ENV);

// --------------------------------------------------
// INITIALIZE EXPRESS
// --------------------------------------------------

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

app.use(express.json());

const PORT = process.env.PORT || 5000;

const BASE_URL =
  process.env.MPESA_ENV === "sandbox"
    ? "https://sandbox.safaricom.co.ke"
    : "https://api.safaricom.co.ke";

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get("/", (req, res) => {
  res.json({
    message: "MATCHDAY backend is running!",
    environment: process.env.MPESA_ENV,
  });
});

// --------------------------------------------------
// GENERATE DARAJA ACCESS TOKEN
// --------------------------------------------------

async function getAccessToken() {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;

  if (!consumerKey || !consumerSecret) {
    throw new Error("Missing Daraja API credentials.");
  }

  const response = await axios.get(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    {
      auth: {
        username: consumerKey,
        password: consumerSecret,
      },
      timeout: 15000,
    },
  );

  if (!response.data.access_token) {
    throw new Error("Daraja did not return an access token.");
  }

  return response.data.access_token;
}

// --------------------------------------------------
// GENERATE EAST AFRICAN TIME TIMESTAMP
// --------------------------------------------------

function generateTimestamp() {
  const date = new Date(Date.now() + 3 * 60 * 60 * 1000);

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const seconds = String(date.getUTCSeconds()).padStart(2, "0");

  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

// --------------------------------------------------
// FORMAT KENYAN PHONE NUMBER
// --------------------------------------------------

function formatPhoneNumber(phone) {
  const cleaned = String(phone || "").replace(/[\s-]/g, "");

  if (/^0[17]\d{8}$/.test(cleaned)) {
    return `254${cleaned.substring(1)}`;
  }

  if (/^254[17]\d{8}$/.test(cleaned)) {
    return cleaned;
  }

  if (/^\+254[17]\d{8}$/.test(cleaned)) {
    return cleaned.substring(1);
  }

  throw new Error("Enter a valid Kenyan phone number.");
}

// --------------------------------------------------
// PROTECTED SANDBOX STK PUSH TEST
// --------------------------------------------------

app.post("/api/mpesa/stkpush/test", async (req, res) => {
  // Diagnostic logs - these should appear when the endpoint is reached
  console.log("\n--------------------------------");
  console.log("STK TEST ENDPOINT HIT");
  console.log("Test key available:", Boolean(process.env.MPESA_TEST_API_KEY));
  console.log("Test key length:", process.env.MPESA_TEST_API_KEY?.length);
  console.log("--------------------------------");

  try {
    // Sandbox-only protection
    if (process.env.MPESA_ENV !== "sandbox") {
      return res.status(403).json({
        success: false,
        message: "This test endpoint is sandbox only.",
      });
    }

    // Validate temporary test API key
    const testKey = process.env.MPESA_TEST_API_KEY;

    if (!testKey) {
      console.error("ERROR: Test API key is missing inside the endpoint.");

      return res.status(500).json({
        success: false,
        message: "Test API key is not configured.",
      });
    }

    const suppliedKey = req.get("x-test-api-key");

    if (
      !suppliedKey ||
      suppliedKey.length !== testKey.length ||
      !crypto.timingSafeEqual(Buffer.from(suppliedKey), Buffer.from(testKey))
    ) {
      console.error("ERROR: Invalid test API key supplied.");

      return res.status(401).json({
        success: false,
        message: "Unauthorized test request.",
      });
    }

    console.log("Test API key validated successfully.");

    // Validate amount
    const amount = Number(req.body.amount);

    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 150000) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid whole-number test amount.",
      });
    }

    // Validate phone
    const phoneNumber = formatPhoneNumber(req.body.phoneNumber);

    // Load STK configuration
    const shortcode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;
    const callbackUrl = process.env.MPESA_CALLBACK_URL;

    if (!shortcode || !passkey || !callbackUrl) {
      return res.status(500).json({
        success: false,
        message: "Missing STK Push configuration.",
      });
    }

    if (!callbackUrl.startsWith("https://")) {
      return res.status(500).json({
        success: false,
        message: "Callback URL must use HTTPS.",
      });
    }

    console.log("Preparing sandbox STK Push...");

    // Generate access token
    const accessToken = await getAccessToken();

    // Generate timestamp and password
    const timestamp = generateTimestamp();

    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString(
      "base64",
    );

    // Prepare Safaricom STK request
    const stkPayload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: shortcode,
      PhoneNumber: phoneNumber,
      CallBackURL: callbackUrl,
      AccountReference: "MATCHDAYTEST",
      TransactionDesc: "MATCHDAY TEST",
    };

    // Submit Safaricom STK Push request
    const response = await axios.post(
      `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
      stkPayload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      },
    );

    console.log("Safaricom STK Push response received.");

    // This is only an acknowledgement, NOT payment confirmation
    return res.status(200).json({
      success: true,
      message: "STK Push request submitted to Safaricom.",
      data: {
        MerchantRequestID: response.data.MerchantRequestID,
        CheckoutRequestID: response.data.CheckoutRequestID,
        ResponseCode: response.data.ResponseCode,
        ResponseDescription: response.data.ResponseDescription,
        CustomerMessage: response.data.CustomerMessage,
      },
    });
  } catch (error) {
    console.error("STK Push error:", error.response?.data || error.message);

    return res.status(400).json({
      success: false,
      message:
        error.response?.data?.errorMessage ||
        error.response?.data?.ResponseDescription ||
        error.message ||
        "STK Push request failed.",
    });
  }
});

// --------------------------------------------------
// M-PESA CALLBACK PLACEHOLDER
// --------------------------------------------------

app.post("/api/mpesa/callback", (req, res) => {
  console.log("M-Pesa callback received.");
  console.log(JSON.stringify(req.body, null, 2));

  // This placeholder does NOT verify or update a payment.
  return res.json({
    ResultCode: 0,
    ResultDesc: "Callback received.",
  });
});
app.get("/api/auth/test", verifyFirebaseToken, (req, res) => {
  return res.json({
    success: true,
    message: "Firebase authentication verified successfully.",
    uid: req.user.uid,
  });
});
// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(PORT, () => {
  console.log(`MATCHDAY backend running on port ${PORT}`);
});
