import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// Tests never talk to the real Firebase project. Firestore is a Map kept in memory:
// "users/<email>/<list>/<id>" -> document
export const firestore = new Map()

vi.mock('../firebase.config', () => ({ app: {}, authentication: {}, db: {}, default: {} }))
vi.mock('firebase/auth', () => {
  const FacebookAuthProvider = vi.fn(function () {})
  FacebookAuthProvider.credentialFromError = vi.fn()
  return {
    getAuth: vi.fn(() => ({})),
    signOut: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    signInWithPopup: vi.fn(),
    createUserWithEmailAndPassword: vi.fn(),
    updateProfile: vi.fn(),
    sendEmailVerification: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    linkWithCredential: vi.fn(),
    fetchSignInMethodsForEmail: vi.fn(),
    GoogleAuthProvider: vi.fn(function () {}),
    FacebookAuthProvider,
  }
})
vi.mock('firebase/firestore', () => ({
  collection: (db, ...path) => path.join('/'),
  doc: (parent, id) => `${parent}/${id}`,
  getDoc: vi.fn(),
  setDoc: vi.fn(),
}))

window.scrollTo = vi.fn()
Element.prototype.scrollBy = vi.fn()

beforeEach(async () => {
  const { getDoc, setDoc } = await import('firebase/firestore')
  firestore.clear()
  localStorage.clear()
  getDoc.mockImplementation(async (path) => ({
    exists: () => firestore.has(path),
    data: () => structuredClone(firestore.get(path)),
  }))
  setDoc.mockImplementation(async (path, data) => {
    // The real Firestore refuses undefined values too
    if (JSON.stringify(data, (key, value) => (value === undefined ? '!undefined!' : value)).includes('!undefined!')) throw new Error('undefined value')
    firestore.set(path, { ...firestore.get(path), ...structuredClone(data) })
  })
})
afterEach(cleanup)
