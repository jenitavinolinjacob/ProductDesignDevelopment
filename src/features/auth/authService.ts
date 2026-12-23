import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, requireFirestore } from '../../lib/firebase'

function requireAuth() {
  if (!auth) {
    throw new Error('Firebase is not configured. Set the Firebase values in .env.local before using authentication.')
  }
  return auth
}

export async function register(email: string, password: string, displayName: string) {
  const firebaseAuth = requireAuth()
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password)
  await updateProfile(credential.user, { displayName })
  await setDoc(doc(requireFirestore(), 'users', credential.user.uid), {
    userId: credential.user.uid,
    email,
    displayName,
    createdAt: serverTimestamp(),
  })
  return credential.user
}

export async function login(email: string, password: string) {
  return signInWithEmailAndPassword(requireAuth(), email, password)
}

export async function logout() {
  await signOut(requireAuth())
}
