
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(currentDir, "../.env"),
});

const require = createRequire(import.meta.url);
const { db: adminDb, adminAuth } = require("./firebaseAdmin");

const requiredEnv = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_APP_ID",
  "TEST_CUSTOMER_A_EMAIL",
  "TEST_CUSTOMER_B_EMAIL",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
});

const auth = getAuth(app);
const clientDb = getFirestore(app);

const customers = [
  {
    email: process.env.TEST_CUSTOMER_A_EMAIL,
    label: "Customer A",
  },
  {
    email: process.env.TEST_CUSTOMER_B_EMAIL,
    label: "Customer B",
  },
];

const collections = ["bookings", "payments", "tickets"];
const runId = randomUUID();
const testDocs = {};

let passed = 0;
let failed = 0;
let cleanupFailed = false;

function report(name, success, detail = "") {
  console.log(
    `${success ? "PASS" : "FAIL"}: ${name}` +
      (detail ? ` (${detail})` : "")
  );

  if (success) passed++;
  else failed++;
}

function hiddenPassword(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(
        new Error("Run this test in an interactive terminal.")
      );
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
          reject(new Error("Password entry cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish(password);
          return;
        }

        if (character === "\u0008" || character === "\u007f") {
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

async function expectAllowed(name, operation) {
  try {
    await operation();
    report(name, true);
  } catch (error) {
    report(name, false, error.code || error.message);
  }
}

async function expectDenied(name, operation) {
  try {
    await operation();
    report(name, false, "Operation unexpectedly succeeded");
  } catch (error) {
    report(
      name,
      error.code === "permission-denied",
      error.code || error.message
    );
  }
}

async function prepareTestData() {
  console.log("\nPREPARING TEMPORARY FIRESTORE DOCUMENTS");

  for (const customer of customers) {
    const account = await adminAuth.getUserByEmail(customer.email);

    customer.uid = account.uid;
    testDocs[customer.email] = {};

    for (const collectionName of collections) {
      const reference = adminDb.collection(collectionName).doc();

      // Track the document before writing, so cleanup can
      // also inspect a document if the write partially fails.
      testDocs[customer.email][collectionName] = reference.id;

      await reference.set({
        customerId: customer.uid,
        status: "security_test",
        testRunId: runId,
      });
    }
  }

  if (customers[0].uid === customers[1].uid) {
    throw new Error("The two customer accounts have identical UIDs.");
  }

  console.log("Temporary test documents prepared.");
}

async function testCustomer(customer, otherCustomer, password) {
  console.log(`\nTESTING ${customer.label}`);
  console.log("----------------------------------");

  const credential = await signInWithEmailAndPassword(
    auth,
    customer.email,
    password
  );

  if (credential.user.uid !== customer.uid) {
    throw new Error(
      "Authenticated account UID does not match expected customer."
    );
  }

  console.log("Firebase authentication: SUCCESS");

  for (const collectionName of collections) {
    const ownId = testDocs[customer.email][collectionName];
    const otherId = testDocs[otherCustomer.email][collectionName];

    await expectAllowed(
      `${customer.label} reads own ${collectionName}`,
      () => getDoc(doc(clientDb, collectionName, ownId))
    );

    await expectDenied(
      `${customer.label} cannot read other customer's ${collectionName}`,
      () => getDoc(doc(clientDb, collectionName, otherId))
    );
  }

  for (const collectionName of collections) {
    const ownId = testDocs[customer.email][collectionName];

    await expectDenied(
      `${customer.label} cannot create ${collectionName}`,
      () =>
        setDoc(doc(clientDb, collectionName, randomUUID()), {
          customerId: customer.uid,
          status: "unauthorized_test",
        })
    );

    await expectDenied(
      `${customer.label} cannot update own ${collectionName}`,
      () =>
        updateDoc(doc(clientDb, collectionName, ownId), {
          status: "tampered",
        })
    );

    await expectDenied(
      `${customer.label} cannot delete own ${collectionName}`,
      () => deleteDoc(doc(clientDb, collectionName, ownId))
    );
  }

  await signOut(auth);
}

async function cleanup() {
  console.log("\nCLEANING UP TEMPORARY TEST DOCUMENTS");

  for (const customer of customers) {
    for (const collectionName of collections) {
      const id = testDocs[customer.email]?.[collectionName];

      if (!id) continue;

      try {
        const reference = adminDb.collection(collectionName).doc(id);
        const snapshot = await reference.get();

        if (!snapshot.exists) continue;

        const data = snapshot.data();

        if (
          data.testRunId !== runId ||
          data.customerId !== customer.uid
        ) {
          throw new Error(
            "Document ownership verification failed. Not deleting."
          );
        }

        await reference.delete();

        console.log(
          `Cleaned: ${collectionName}/${id}`
        );
      } catch (error) {
        cleanupFailed = true;

        console.error(
          `CLEANUP WARNING: ${collectionName}/${id}`,
          error.message
        );
      }
    }
  }
}

async function main() {
  try {
    console.log("\nMATCHDAY CUSTOMER FIRESTORE RULES TEST");
    console.log("Project:", process.env.VITE_FIREBASE_PROJECT_ID);
    console.log("Run ID:", runId);

    await prepareTestData();

    for (const customer of customers) {
      const otherCustomer = customers.find(
        (other) => other !== customer
      );

      const password = await hiddenPassword(
        `Enter the current password for ${customer.label}`
      );

      await testCustomer(customer, otherCustomer, password);
    }
  } catch (error) {
    report("Test setup or execution", false, error.message);
  } finally {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Sign-out warning:", error.message);
    }

    await cleanup();

    console.log("\n----------------------------------");
    console.log("Passed:", passed);
    console.log("Failed:", failed);
    console.log("Cleanup failed:", cleanupFailed);
    console.log("----------------------------------");

    if (failed > 0 || cleanupFailed) {
      process.exitCode = 1;
    } else {
      console.log("CUSTOMER FIRESTORE RULES TEST PASSED.");
    }
  }
}

await main();
