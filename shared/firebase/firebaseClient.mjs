import {
  appCheckSiteKey,
  firebaseConfig,
  isAppCheckConfigured,
  isFirebaseConfigured,
} from "./firebaseConfig.mjs";

const FIREBASE_VERSION = "11.10.0";

let appPromise = null;
let servicesPromise = null;

export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super("Firebase 尚未設定，請先填入 shared/firebase/firebaseConfig.mjs。");
    this.name = "FirebaseNotConfiguredError";
  }
}

export async function getFirebaseApp() {
  if (!isFirebaseConfigured()) {
    throw new FirebaseNotConfiguredError();
  }

  if (!appPromise) {
    appPromise = import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`)
      .then(({ getApps, initializeApp }) => getApps()[0] ?? initializeApp(firebaseConfig));
  }

  return appPromise;
}

export async function getFirebaseServices() {
  if (!servicesPromise) {
    servicesPromise = initializeServices();
  }

  return servicesPromise;
}

async function initializeServices() {
  const app = await getFirebaseApp();
  const [{ getFirestore }, { getAuth }] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`),
  ]);

  if (isAppCheckConfigured() && typeof window !== "undefined") {
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import(
      `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app-check.js`
    );
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  return {
    app,
    db: getFirestore(app),
    auth: getAuth(app),
  };
}

export async function getFirestoreApi() {
  return import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`);
}

export async function getAuthApi() {
  return import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`);
}
