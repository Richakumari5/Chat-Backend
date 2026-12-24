import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { env } from "./env.config.js";
import { logger } from "../utils/logger.js";

let firestore: Firestore | undefined;
let auth: Auth | undefined;

function initializeFirebase(): void {
  if (getApps().length === 0) {
    initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
    logger.info("Firebase Admin SDK initialized", {
      emulator: Boolean(env.FIRESTORE_EMULATOR_HOST),
    });
  }
}

export function getFirestoreDb(): Firestore {
  if (!firestore) {
    initializeFirebase();
    firestore = getFirestore();
  }
  return firestore;
}

export function getFirebaseAuth(): Auth {
  if (!auth) {
    initializeFirebase();
    auth = getAuth();
  }
  return auth;
}
