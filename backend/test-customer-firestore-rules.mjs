import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import readline from "node:readline";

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

const require = createRequire(import.meta.url);
const { db: adminDb, adminAuth } = require("./firebaseAdmin");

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

const customers = [
  { email: "mackdavis880@gmail.com", label: "Customer A" },
  { email: "macklenton616@gmail.com", label: "Customer B" },
];

const collections = ["bookings", "payments", "tickets"];
const runId = randomUUID();

const testDocs = {};
let passed = 0;
let failed = 0;

function hiddenPassword(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("Run this script in an interactive PowerShell terminal."));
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

function report(name, success, detail = "") {
  console.log(
    `${success ? "PASS" : "FAIL"}: ${name}` +
    (detail ? ` (${detail})` : "")
  );

  if (success) passed++;
  else failed++;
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

      await reference.set({
        customerId: customer.uid,
        status: "security_test",
        testRunId: runId,
      });

      testDocs[customer.email][collectionName] = reference.id;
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
    throw new Error("Authenticated account UID does not match expected customer.");
  }

  console.log("Firebase authentication: SUCCESS");

  for (const collectionName of collections) {
    const ownId = testDocs[customer.email][collectionName];
    const otherId = testDocs[otherCustomer.email][collectionName];

    await expectAllowed(
      `${customer.label} reads own ${collectionName}`,
      () => getDoc(doc(getFirestore(app), collectionName, ownId))
    );

    await expectDenied(
      `${customer.label} cannot read other customer's ${collectionName}`,
      () => getDoc(doc(getFirestore(app), collectionName, otherId))
    );
  }

  for (const collectionName of collections) {
    const ownId = testDocs[customer.email][collectionName];

    await expectDenied(
      `${customer.label} cannot create ${collectionName}`,
      () => setDoc(
        doc(getFirestore(app), collectionName, randomUUID()),
        {
          customerId: customer.uid,
          status: "unauthorized_test",
        }
      )
    );

    await expectDenied(
      `${customer.label} cannot update own ${collectionName}`,
      () => updateDoc(
        doc(getFirestore(app), collectionName, ownId),
        { status: "tampered" }
      )
    );

    await expectDenied(
      `${customer.label} cannot delete own ${collectionName}`,
      () => deleteDoc(
        doc(getFirestore(app), collectionName, ownId)
      )
    );
  }

  await signOut(auth);
}

async function cleanup() {
  console.log("\nCLEANING UP TEMPORARY TEST DOCUMENTS");

  for (const customer of customers) {
    for (const collectionName of collections) {
      const id = testDocs[customer.email]?.[collectionName];

      if (id) {
        await adminDb.collection(collectionName).doc(id).delete();
      }
    }
  }

  console.log("Temporary test documents cleaned up.");
}

async function main() {
  try {
    console.log("MATCHDAY CUSTOMER FIRESTORE RULES TEST");
    console.log("Project:", process.env.VITE_FIREBASE_PROJECT_ID);

    await prepareTestData();

    for (const customer of customers) {
      const password = await hiddenPassword(
        `Enter the current password for ${customer.label}`
      );

      await testCustomer(
        customer,
        customers.find((other) => other !== customer),
        password
      );
    }
  } catch (error) {
    console.error("\nTEST ERROR:", error.message);
  } finally {
    await signOut(auth).catch(() => {});

    try {
      await cleanup();
    } catch (error) {
      console.error(
        "WARNING: Temporary test cleanup failed:",
        error.message
      );
      console.error("Check the temporary documents in Firestore.");
    }

    console.log("\n----------------------------------");
    console.log("Passed:", passed);
    console.log("Failed:", failed);
    console.log("----------------------------------");

    if (failed > 0) {
      process.exitCode = 1;
    }
  }
}

await main();
