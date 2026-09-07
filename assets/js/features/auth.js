/**
 * auth.js — authentication built on Firebase Auth.
 *
 * Security note: the old register form let the visitor pick their own role
 * from a <select> that included "admin", so anyone could grant themselves
 * admin by choosing it in a dropdown. Registration now always writes the
 * "user" role; privilege changes must be made from the Firebase console (and
 * enforced by database rules), never by the client.
 */

import { getFirebase } from './firebase.js';

/** Firebase error codes mapped to messages a shopper can act on. */
const ERROR_MESSAGES = {
  'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
  'auth/user-disabled': 'Tài khoản này đã bị khoá.',
  'auth/user-not-found': 'Email hoặc mật khẩu không đúng.',
  'auth/wrong-password': 'Email hoặc mật khẩu không đúng.',
  'auth/invalid-credential': 'Email hoặc mật khẩu không đúng.',
  'auth/email-already-in-use': 'Email này đã được đăng ký.',
  'auth/weak-password': 'Mật khẩu phải có ít nhất 6 ký tự.',
  'auth/too-many-requests': 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.',
  'auth/network-request-failed': 'Không kết nối được máy chủ. Kiểm tra kết nối mạng của bạn.',
  'auth/missing-password': 'Vui lòng nhập mật khẩu.',
};

export function describeAuthError(error) {
  return (
    ERROR_MESSAGES[error?.code] ??
    'Không thể kết nối dịch vụ đăng nhập. Vui lòng thử lại sau.'
  );
}

/** Shape the app uses internally, independent of the Firebase user object. */
function toProfile(user, extra = {}) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || extra.username || user.email?.split('@')[0] || 'Khách',
    role: extra.role ?? 'user',
  };
}

export async function signUp({ email, password, username }) {
  const { auth, database, authApi, dbApi } = await getFirebase();
  const credential = await authApi.createUserWithEmailAndPassword(auth, email, password);

  await authApi.updateProfile(credential.user, { displayName: username });

  await dbApi.set(dbApi.ref(database, `Users/${credential.user.uid}`), {
    email,
    username,
    role: 'user', // never taken from user input
    createdAt: Date.now(),
    lastLogin: Date.now(),
  });

  return toProfile(credential.user, { username, role: 'user' });
}

export async function signIn({ email, password }) {
  const { auth, database, authApi, dbApi } = await getFirebase();
  const credential = await authApi.signInWithEmailAndPassword(auth, email, password);

  let extra = {};
  try {
    const snapshot = await dbApi.get(dbApi.ref(database, `Users/${credential.user.uid}`));
    if (snapshot.exists()) {
      const value = snapshot.val();
      extra = { username: value.username ?? value.Username, role: value.role ?? value.Role ?? 'user' };
    }
    await dbApi.update(dbApi.ref(database, `Users/${credential.user.uid}`), {
      lastLogin: Date.now(),
    });
  } catch {
    // A missing profile row must not block sign-in; fall back to defaults.
  }

  return toProfile(credential.user, extra);
}

export async function sendReset(email) {
  const { auth, authApi } = await getFirebase();
  await authApi.sendPasswordResetEmail(auth, email);
}

export async function signOut() {
  const { auth, authApi } = await getFirebase();
  await authApi.signOut(auth);
}

/**
 * Observe the signed-in user. Resolves to `null` (rather than rejecting) when
 * Firebase is unreachable, so the header still renders for offline visitors.
 *
 * @param {(profile: object|null) => void} callback
 * @returns {Promise<() => void>} unsubscribe
 */
export async function onAuthChange(callback) {
  try {
    const { auth, database, authApi, dbApi } = await getFirebase();

    return authApi.onAuthStateChanged(auth, async (user) => {
      if (!user) {
        callback(null);
        return;
      }
      let extra = {};
      try {
        const snapshot = await dbApi.get(dbApi.ref(database, `Users/${user.uid}`));
        if (snapshot.exists()) {
          const value = snapshot.val();
          extra = {
            username: value.username ?? value.Username,
            role: value.role ?? value.Role ?? 'user',
          };
        }
      } catch {
        /* profile is optional */
      }
      callback(toProfile(user, extra));
    });
  } catch {
    callback(null);
    return () => {};
  }
}

/** Persist an order under the signed-in user, if there is one. */
export async function saveOrder(order) {
  try {
    const { auth, database, dbApi } = await getFirebase();
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    await dbApi.set(dbApi.ref(database, `Orders/${uid}/${order.code}`), order);
    return true;
  } catch {
    return false;
  }
}
