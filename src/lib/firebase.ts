import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

// Firebase web config is a public identifier, not a secret.
// Access control is enforced by firestore.rules on the server side.
// Fill in from Firebase Console → Project settings → Your apps → Web app.
const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "ulsome-website.firebaseapp.com",
    projectId: "ulsome-website",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export function isFirebaseConfigured(): boolean {
    return firebaseConfig.apiKey !== "" && firebaseConfig.appId !== "";
}

let cached: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;

export function getFirebase() {
    if (cached) return cached;
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    cached = { app, auth: getAuth(app), db: getFirestore(app) };
    return cached;
}
