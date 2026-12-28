import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// Tests never talk to the real Firebase project
vi.mock('../firebase.config', () => ({ app: {} }))
vi.mock('firebase/auth', () => {
  const FacebookAuthProvider = vi.fn(function () {})
  FacebookAuthProvider.credentialFromError = vi.fn()
  return {
    getAuth: () => ({ authStateReady: async () => {}, currentUser: { getIdToken: async () => 'test-token' } }),
    onAuthStateChanged: vi.fn(() => () => {}),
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
window.scrollTo = vi.fn()
Element.prototype.scrollBy = vi.fn()

beforeEach(() => localStorage.clear())
afterEach(cleanup)
