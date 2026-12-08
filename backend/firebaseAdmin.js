
const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

const {
  initializeApp,
  getApps,
  getApp,
  cert,
} = require("firebase-admin/app");

const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

// Load environment variables from the backend .env file
dotenv.config({
  path: path.join(__dirname, ".env"),
});

// Read the service account path from .env
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

if (!serviceAccountPath || !serviceAccountPath.trim()) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT_PATH is missing from the backend environment."
  );
}

// Resolve relative paths from the backend folder.
// Absolute paths are preserved.
const resolvedServiceAccountPath = path.isAbsolute(serviceAccountPath)
  ? serviceAccountPath
  : path.resolve(__dirname, serviceAccountPath);

// Confirm that the service account file exists
if (!fs.existsSync(resolvedServiceAccountPath)) {
  throw new Error(
    `Firebase service account file was not found: ${resolvedServiceAccountPath}`
  );
}

// Load and validate the service account JSON
let serviceAccount;

try {
  const serviceAccountContent = fs.readFileSync(
    resolvedServiceAccountPath,
    "utf8"
  );

  serviceAccount = JSON.parse(serviceAccountContent);
} catch (error) {
  throw new Error(
    `Unable to read or parse the Firebase service account JSON: ${error.message}`
  );
}

// Basic credential validation
if (
  !serviceAccount.project_id ||
  !serviceAccount.client_email ||
  !serviceAccount.private_key
) {
  throw new Error(
    "Firebase service account JSON is missing required credential fields."
  );
}

// Initialize Firebase Admin only once
const adminApp = getApps().length > 0
  ? getApp()
  : initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id
    });

// Initialize Firestore and Firebase Authentication
const db = getFirestore(adminApp);
const adminAuth = getAuth(adminApp);

module.exports = {
  adminApp,
  db,
  adminAuth,
};
