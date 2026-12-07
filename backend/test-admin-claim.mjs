import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";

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
    if (!process.stdin.isTTY) {
      reject(new Error("Run this test directly in PowerShell."));
      return;
    }

    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    let password = "";
    process.stdout.write("Enter administrator password (hidden): ");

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
        return;
      }

      if (key.name === "return" || key.name === "enter") {
        cleanup();
        resolve(password);
        return;
      }

      if (key.name === "backspace") {
        password = password.slice(0, -1);
        return;
      }

      if (str && !key.ctrl && !key.meta) {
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
      "admin@gmail.com",
      password
    );

    console.log("Administrator authentication: SUCCESS");

    // Force refresh so we test the latest custom claims.
    const tokenResult = await credential.user.getIdTokenResult(true);

    console.log("Firebase admin claim:", tokenResult.claims.admin === true ? "TRUE" : "FALSE");

    const response = await fetch(
      "http://localhost:5000/api/admin/payments/pending",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${tokenResult.token}`,
        },
      }
    );

    console.log("Admin endpoint HTTP status:", response.status);

    const body = await response.json();
    console.log("Response:", body);

    if (tokenResult.claims.admin === true && response.status === 200) {
      console.log("PASS: Administrator can access the protected endpoint.");
    } else {
      console.log("FAIL: Administrator access test did not meet expectations.");
    }
  } catch (error) {
    console.error("TEST ERROR:", error.message);
  } finally {
    await signOut(auth).catch(() => {});
  }
}

runTest();
