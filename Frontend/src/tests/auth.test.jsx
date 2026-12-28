import { beforeEach, expect, test, vi } from 'vitest'
import axios from 'axios'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile } from 'firebase/auth'
import { cartItem, catalogue, mockApi, renderApp, saved, user } from './renderApp'

vi.mock('axios')
beforeEach(() => {
  mockApi()
})

const firebaseUser = { uid: user.id, displayName: user.name, email: user.email, photoURL: null, phoneNumber: null }
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

test('signing in joins the visitor cart with the saved one and returns to the page', async () => {
  const [lipstick, laptop] = catalogue
  saved.cart = [{ ...lipstick, quantity: 1 }]
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = renderApp('/Cart', { cart: [{ ...lipstick, quantity: 2 }, { ...laptop, quantity: 1 }, { ...cartItem('From an old cart', 50), id: 7 }] })
  fireEvent.click(await screen.findByText('Sign in to check out'))
  await screen.findByRole('heading', { name: 'Sign in' })
  type('Email', user.email)
  type('Password', 'Secret!1')
  click('Sign in')
  await waitFor(() => expect(window.location.pathname).toBe('/checkout'))
  expect(saved.cart.map(({ title, quantity }) => [title, quantity])).toEqual([['Red Lipstick', 3], ['Gaming Laptop', 1]])
  expect(store.getState().shop).toMatchObject({ isAuthenticated: true, products: [] })
})

test('a visitor cart that cannot be saved is kept, and the sign-in goes on', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const answer = axios.request.getMockImplementation()
  axios.request.mockImplementation(async (request) => {
    if (request.url === '/api/cart') throw new Error('offline')
    return answer(request)
  })
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = renderApp('/Login', { cart: [{ ...catalogue[0], quantity: 2 }] })
  type('Email', user.email)
  type('Password', 'Secret!1')
  click('Sign in')
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(true))
  expect(store.getState().shop.products).toHaveLength(1)
})

test('a wrong password is explained', async () => {
  signInWithEmailAndPassword.mockRejectedValue({ code: 'auth/invalid-credential' })
  renderApp('/Login')
  click('Sign in')
  expect(screen.getByText('Enter your email.')).toBeInTheDocument()
  type('Email', user.email)
  type('Password', 'wrong')
  click('Sign in')
  expect(await screen.findByText('The email or password is not correct.')).toBeInTheDocument()
})

test('signs in with Google', async () => {
  signInWithPopup.mockResolvedValue({ user: firebaseUser })
  const store = renderApp('/Login')
  click('Continue with Google')
  await waitFor(() => expect(store.getState().shop.userInfo).toEqual(user))
})

const signUp = (password = 'Secret!1') => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  updateProfile.mockResolvedValue()
  const store = renderApp('/createAccount')
  type('Name', 'Asha')
  type('Email', user.email)
  type('Password', password)
  click('Create account')
  return store
}
const enterCode = async (code) => {
  await screen.findByText(/We sent a 6-digit code to asha@example.com/)
  type('Code', code)
  click('Confirm')
}

test('Firebase gets the new account only after the right code', async () => {
  saved.verified = false
  createUserWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = signUp('weak')
  expect(screen.getByText(/Use at least 6 characters/)).toBeInTheDocument()
  type('Password', 'Secret!1')
  click('Create account')
  await screen.findByText(/We sent a 6-digit code/)
  click('Confirm')
  expect(screen.getByText('Enter the 6 digits from the email.')).toBeInTheDocument()
  await enterCode('111111')
  expect(await screen.findByText('This code is not correct.')).toBeInTheDocument()
  expect(createUserWithEmailAndPassword).not.toHaveBeenCalled()
  await enterCode('123456')
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(true))
  expect(createUserWithEmailAndPassword).toHaveBeenCalledTimes(1)
  expect(updateProfile).toHaveBeenCalledWith(firebaseUser, { displayName: 'Asha' })
  expect(saved.account).toEqual({ name: 'Asha', mobile: '' })
})

test('the details can be changed before the account is made', async () => {
  signUp()
  await screen.findByText(/We sent a 6-digit code/)
  click('Change the details')
  expect(screen.getByLabelText('Email')).toHaveValue(user.email)
  expect(createUserWithEmailAndPassword).not.toHaveBeenCalled()
})

test('when making the account fails, the next try needs no second code', async () => {
  saved.verified = false
  createUserWithEmailAndPassword.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ user: firebaseUser })
  const store = signUp()
  await enterCode('123456')
  expect(await screen.findByText('The account could not be created. Please try again.')).toBeInTheDocument()
  click('Create account')
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(true))
})

test('an old sign-up that was never finished is used when it is tried again', async () => {
  saved.verified = false
  createUserWithEmailAndPassword.mockRejectedValue({ code: 'auth/email-already-in-use' })
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = signUp()
  await enterCode('123456')
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(true))
  expect(saved.verified).toBe(true)
})

test('signing up again with a finished account just signs in and changes nothing', async () => {
  createUserWithEmailAndPassword.mockRejectedValue({ code: 'auth/email-already-in-use' })
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = signUp()
  await enterCode('123456')
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(true))
  expect(saved.account).toBeNull()
})

test('an email whose account has another password is refused', async () => {
  createUserWithEmailAndPassword.mockRejectedValue({ code: 'auth/email-already-in-use' })
  signInWithEmailAndPassword.mockRejectedValue({ code: 'auth/invalid-credential' })
  const store = signUp()
  await enterCode('123456')
  expect(await screen.findByText(/This email already has an account/)).toBeInTheDocument()
  expect(store.getState().shop.isAuthenticated).toBe(false)
})

test('signing in with an email that was never confirmed asks for the code', async () => {
  saved.verified = false
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = renderApp('/Login')
  type('Email', user.email)
  type('Password', 'Secret!1')
  click('Sign in')
  await screen.findByText(/We sent a 6-digit code/)
  expect(store.getState().shop.isAuthenticated).toBe(false)
  click('Use a different account')
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  expect(signOut).toHaveBeenCalled()
  type('Password', 'Secret!1')
  click('Sign in')
  await screen.findByText(/We sent a 6-digit code/)
  type('Code', '123456')
  click('Confirm')
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(true))
})

test('a code that could not be sent can be sent again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  saved.verified = false
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const answer = axios.request.getMockImplementation()
  let broken = true
  axios.request.mockImplementation(async (request) => {
    if (broken && request.url === '/api/account/otp') throw new Error('offline')
    return answer(request)
  })
  renderApp('/Login')
  type('Email', user.email)
  type('Password', 'Secret!1')
  click('Sign in')
  expect(await screen.findByText('The code could not be sent. Please try again.')).toBeInTheDocument()
  broken = false
  click('Send a new code')
  expect(await screen.findByText(/We sent a 6-digit code/)).toBeInTheDocument()
})

test('a session from before the check is signed out when the email is not confirmed', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  saved.verified = false
  const store = renderApp('/', { signedIn: true })
  await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(false))
})

test('sends a password reset email', async () => {
  renderApp('/Login/forgotPassword')
  click('Send link')
  expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
  type('Email', user.email)
  click('Send link')
  expect(await screen.findByText(/a link to set a new password is on its way/)).toBeInTheDocument()
  expect(sendPasswordResetEmail).toHaveBeenCalledWith(expect.anything(), user.email)
})
