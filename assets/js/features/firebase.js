/**
 * firebase.js — lazily-initialised Firebase app.
 *
 * The SDK is imported on first use rather than on every page load, so the
 * catalogue pages ship no Firebase code at all.
 *
 * Note on the config below: a Firebase web `apiKey` is a public project
 * identifier, not a secret — it is meant to ship in client code. What actually
 * protects the data is the Realtime Database security rules. See README.md.
 */

export const firebaseConfig = {
  apiKey: 'AIzaSyCOjTLqA5Q8JtWTkVQ7dKc_LtSn-9q4mXw',
  authDomain: 'clothes-selling-website.firebaseapp.com',
  projectId: 'clothes-selling-website',
  storageBucket: 'clothes-selling-website.firebasestorage.app',
  messagingSenderId: '699337775340',
  appId: '1:699337775340:web:d2d8820488870a08c26dc9',
  measurementId: 'G-C9JPC47DNL',
};

const SDK_VERSION = '10.12.2';
const base = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

let servicesPromise = null;

/**
 * @returns {Promise<{auth: object, database: object, authApi: object, dbApi: object}>}
 * @throws when the SDK cannot be reached (offline, blocked, or misconfigured).
 */
export function getFirebase() {
  if (!servicesPromise) {
    servicesPromise = (async () => {
      const [{ initializeApp, getApps }, authApi, dbApi] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-auth.js`),
        import(`${base}/firebase-database.js`),
      ]);

      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

      return {
        app,
        auth: authApi.getAuth(app),
        database: dbApi.getDatabase(app),
        authApi,
        dbApi,
      };
    })().catch((error) => {
      servicesPromise = null;
      throw error;
    });
  }
  return servicesPromise;
}
