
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

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function testLogin(email, label) {
  console.log(`\n${label}: ${email}`);

  const password = await ask("Enter password: ");

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    console.log("Authentication: SUCCESS");
    console.log("UID available:", Boolean(result.user.uid));
    console.log("UID length:", result.user.uid.length);

    await signOut(auth);
  } catch (error) {
    console.log("Authentication: FAILED");
    console.log("Error code:", error.code);
  }
}

try {
  await testLogin("mackdavis880@gmail.com", "Customer A");
  await testLogin("macklenton616@gmail.com", "Customer B");
} finally {
  await signOut(auth).catch(() => {});
  process.exit(0);
}
