export const firebaseConfig = Object.freeze({
  apiKey: "AIzaSyB5zIsmYfnBfkBRgchBTXdrtVy5FKc1yyc",
  authDomain: "math-game-lab.firebaseapp.com",
  projectId: "math-game-lab",
  storageBucket: "math-game-lab.firebasestorage.app",
  messagingSenderId: "915974688643",
  appId: "1:915974688643:web:fe22d42823beef17acf0b6",
});

export const appCheckSiteKey = "6LeCJCAtAAAAAJHS0Z7Ji1847r6jZOJmuZXUGJRe";

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey
      && firebaseConfig.authDomain
      && firebaseConfig.projectId
      && firebaseConfig.appId,
  );
}

export function isAppCheckConfigured() {
  return Boolean(appCheckSiteKey);
}
