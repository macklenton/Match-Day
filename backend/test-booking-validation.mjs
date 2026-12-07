
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline";

import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";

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

async function sendBookingRequest(name, body, token = null) {
  try {
    const headers = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}/api/bookings/create`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    const result = await response.json().catch(() => ({}));

    const passed = response.status >= 400 && response.status < 500;

    console.log(
      `${passed ? "PASS" : "CHECK"}: ${name} | HTTP ${response.status}`
    );

    if (!passed) {
      console.log("Response:", result);
    }

    return response.status;
  } catch (error) {
    console.log(`ERROR: ${name} | ${error.message}`);
    return null;
  }
}

async function main() {
  try {
    console.log("MATCHDAY BOOKING VALIDATION TEST");
    console.log("Project:", process.env.VITE_FIREBASE_PROJECT_ID);

    // Test 1: Unauthenticated request
    await sendBookingRequest(
      "Unauthenticated customer cannot create booking",
      {
        matchId: "scheduled-100",
        stadiumId: "talanta",
        seatIds: ["south-D2"],
      }
    );

    // Authenticate customer
    const email = await new Promise((resolve) => {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      rl.question("Customer email: ", (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    });

    const password = await hiddenPassword("Customer password");

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const token = await credential.user.getIdToken();

    console.log("Customer authentication: SUCCESS");

    // Test 2: Invalid request body
    await sendBookingRequest(
      "Rejects missing booking fields",
      {},
      token
    );

    // Test 3: Nonexistent match
    await sendBookingRequest(
      "Rejects nonexistent match",
      {
        matchId: "test-nonexistent-match",
        stadiumId: "talanta",
        seatIds: ["south-D2"],
      },
      token
    );

    // Test 4: Nonexistent stadium
    await sendBookingRequest(
      "Rejects nonexistent stadium",
      {
        matchId: "scheduled-100",
        stadiumId: "test-nonexistent-stadium",
        seatIds: ["south-D2"],
      },
      token
    );

    // Test 5: Invalid seat format
    await sendBookingRequest(
      "Rejects invalid seat ID",
      {
        matchId: "scheduled-100",
        stadiumId: "talanta",
        seatIds: ["invalid-seat"],
      },
      token
    );

    console.log("\nBOOKING VALIDATION TESTS FINISHED");
  } catch (error) {
    console.error("\nTEST ERROR:", error.message);
  } finally {
    await signOut(auth).catch(() => {});
  }
}

await main();
