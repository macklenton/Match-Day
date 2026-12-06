
const path = require("path");
const dotenv = require("dotenv");

const {
  initializeApp,
  getApps,
  getApp,
  cert,
} = require("firebase-admin/app");

const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

// Load backend environment variables
dotenv.config({
  path: path.join(__dirname, ".env"),
});

// Get service account file path
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

if (!serviceAccountPath) {
  throw new Error("Firebase service account path is missing.");
}

// Load service account credentials
const serviceAccount = require(path.resolve(serviceAccountPath));

// Initialize Firebase Admin only once
const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      credential: cert(serviceAccount),
    });

// Connect to Firestore
const db = getFirestore(adminApp);

// Connect to Firebase Authentication
const adminAuth = getAuth(adminApp);

module.exports = {
  adminApp,
  db,
  adminAuth,
};
