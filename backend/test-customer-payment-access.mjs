import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, "../.env") });

const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
});

const auth = getAuth(app);

function getHiddenPassword() {
  return new Promise((resolve, reject) => {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    let password = "";
    process.stdout.write("Enter Customer A's new password (hidden): ");

    function cleanup() {
      process.stdin.removeListener("keypress", onKeypress);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
    }

    function onKeypress(str, key) {
      if (key.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Test cancelled."));
      } else if (key.name === "return") {
        cleanup();
        resolve(password);
      } else if (key.name === "backspace") {
        password = password.slice(0, -1);
      } else if (str && !key.ctrl && !key.meta) {
        password += str;
      }
    }

    process.stdin.on("keypress", onKeypress);
  });
}

async function runTest() {
  try {
    const password = await getHiddenPassword();

    const credential = await signInWithEmailAndPassword(
      auth,
      "mackdavis880@gmail.com",
      password
    );

    console.log("Customer authentication: SUCCESS");

    const token = await credential.user.getIdToken();

    for (const decision of ["approve", "reject"]) {
      const response = await fetch(
        "http://localhost:5000/api/admin/payments/TEST_NONEXISTENT_PAYMENT/verify",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            decision,
            note: "Security authorization test",
          }),
        }
      );

      console.log(`${decision.toUpperCase()} HTTP status:`, response.status);

      if (response.status === 403) {
        console.log(`PASS: Customer cannot ${decision} payments.`);
      } else {
        console.log(`FAIL: Expected 403 for ${decision}.`);
        console.log("Response:", await response.text());
      }
    }
  } catch (error) {
    console.error("TEST ERROR:", error.message);
  } finally {
    await signOut(auth).catch(() => {});
  }
}

runTest();
