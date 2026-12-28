const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

// Firebase only runs the Google and Facebook windows. Checking a token needs just the project's id,
// which is public (it is in the frontend too), so there is no secret key here.
const app = initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || "fir-d5c36" });

const verifyToken = (token) => getAuth(app).verifyIdToken(token);

module.exports = { verifyToken };
