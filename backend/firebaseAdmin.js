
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

// Load local backend environment variables.
dotenv.config({
  path: path.join(__dirname, ".env"),
});

function loadServiceAccount() {
  // Vercel deployment: credentials supplied securely
  // through the FIREBASE_SERVICE_ACCOUNT_JSON variable.
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (serviceAccountJson && serviceAccountJson.trim()) {
    try {
      const credentials = JSON.parse(serviceAccountJson);

      if (
        !credentials.project_id ||
        !credentials.client_email ||
        !credentials.private_key
      ) {
        throw new Error(
          "Firebase service account JSON is missing required fields."
        );
      }

      // Restore newlines if the private key was stored with escaped newlines.
      credentials.private_key = credentials.private_key.replace(/\\n/g, "\n");

      return credentials;
    } catch (error) {
      throw new Error(
        `Unable to parse FIREBASE_SERVICE_ACCOUNT_JSON: ${error.message}`,
        { cause: error }
      );
    }
  }

  // Local development: load credentials from the JSON file.
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

  if (!serviceAccountPath || !serviceAccountPath.trim()) {
    throw new Error(
      "Provide FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH."
    );
  }

  const resolvedPath = path.isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : path.resolve(__dirname, serviceAccountPath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(
      `Firebase service account file was not found: ${resolvedPath}`
    );
  }

  try {
    const credentials = JSON.parse(
      fs.readFileSync(resolvedPath, "utf8")
    );

    if (
      !credentials.project_id ||
      !credentials.client_email ||
      !credentials.private_key
    ) {
      throw new Error(
        "Firebase service account JSON is missing required fields."
      );
    }

    return credentials;
  } catch (error) {
    throw new Error(
      `Unable to load Firebase service account file: ${error.message}`,
      { cause: error }
    );
  }
}

const serviceAccount = loadServiceAccount();

// Initialize Firebase Admin only once.
const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.project_id,
      });

// Initialize Firestore and Firebase Authentication.
const db = getFirestore(adminApp);
const adminAuth = getAuth(adminApp);

module.exports = {
  adminApp,
  db,
  adminAuth,
};
