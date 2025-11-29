import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

console.log("Firebase Config Debug:", {
  apiKey: firebaseConfig.apiKey ? "Present" : "Missing",
  authDomain: firebaseConfig.authDomain ? "Present" : "Missing",
  projectId: firebaseConfig.projectId ? "Present" : "Missing",
});

// Validation Checks
if (!firebaseConfig.apiKey) {
  console.error("CRITICAL: Firebase API Key is missing.");
} else if (!firebaseConfig.apiKey.startsWith("AIza")) {
  console.warn("WARNING: Firebase API Key doesn't start with 'AIza'. It might be incorrect.");
}

if (!firebaseConfig.authDomain) {
  console.error("CRITICAL: Firebase Auth Domain is missing.");
} else if (!firebaseConfig.authDomain.includes(".firebaseapp.com")) {
  console.warn("WARNING: Firebase Auth Domain doesn't end with '.firebaseapp.com'. It usually should.");
}

if (!firebaseConfig.projectId) {
  console.error("CRITICAL: Project ID is missing.");
}

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
