import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// Tests never talk to the real Firebase project
vi.mock('../firebase.config', () => ({ app: {} }))
vi.mock('firebase/auth', () => ({
  getAuth: () => ({}),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(async () => {}),
  GoogleAuthProvider: vi.fn(function () {}),
  FacebookAuthProvider: vi.fn(function () {}),
}))
window.scrollTo = vi.fn()
Element.prototype.scrollBy = vi.fn()

beforeEach(() => localStorage.clear())
afterEach(cleanup)
