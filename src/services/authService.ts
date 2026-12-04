import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { getFirebaseServices } from './firebase';

function requireAuth() {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase non è ancora configurato.');
  }
  return services.auth;
}

export function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Indirizzo email non valido.';
    case 'auth/user-disabled':
      return 'Questo account è stato disabilitato.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email o password non corretti.';
    case 'auth/email-already-in-use':
      return 'Esiste già un account registrato con questa email.';
    case 'auth/weak-password':
      return 'La password deve contenere almeno 6 caratteri.';
    case 'auth/too-many-requests':
      return 'Troppi tentativi falliti. Riprova tra qualche minuto.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Accesso con Google annullato.';
    case 'auth/popup-blocked':
      return 'Il browser ha bloccato il popup di Google. Consenti i popup per questo sito.';
    case 'auth/network-request-failed':
      return 'Errore di rete. Controlla la connessione internet.';
    default:
      return error instanceof Error
        ? error.message
        : 'Si è verificato un errore durante l’accesso.';
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const auth = requireAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const auth = requireAuth();
  const cred = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  const cleanName = displayName.trim();
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  return cred.user;
}

export async function resetPassword(email: string): Promise<void> {
  const auth = requireAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signInWithGooglePopup(): Promise<User> {
  const auth = requireAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithGoogleIdToken(idToken: string): Promise<User> {
  const auth = requireAuth();
  const credential = GoogleAuthProvider.credential(idToken);
  const cred = await signInWithCredential(auth, credential);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  const auth = requireAuth();
  await signOut(auth);
}
