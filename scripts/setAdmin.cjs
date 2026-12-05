
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

// IMPORTANT: Replace this with the actual path to your
const serviceAccount = require(
  "C:/Users/HP/Downloads/match-day-2f169-firebase-adminsdk-fbsvc-d0489f13b2.json"
);
// Initialize Firebase Admin
initializeApp({
  credential: cert(serviceAccount),
});

async function makeAdmin() {
  try {
    const adminEmail = "admin@gmail.com";

    // Find the administrator account
    const user = await getAuth().getUserByEmail(adminEmail);

    // Assign administrator permission
    await getAuth().setCustomUserClaims(user.uid, {
      admin: true,
    });

    console.log("Administrator privileges assigned successfully!");
    console.log("Email:", user.email);
    console.log("UID:", user.uid);
    console.log("Admin:", true);

  } catch (error) {
    console.error("Failed to assign administrator:", error);
  }
}

makeAdmin();
