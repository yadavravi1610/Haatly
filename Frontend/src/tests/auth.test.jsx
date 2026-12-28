import { beforeEach, expect, test, vi } from 'vitest'
import axios from 'axios'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth'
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
  axios.request.mockRejectedValue(new Error('offline'))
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

test('creates an account without a mobile number', async () => {
  createUserWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  renderApp('/createAccount')
  type('Name', 'Asha')
  type('Email', user.email)
  type('Password', 'weak')
  click('Create account')
  expect(screen.getByText(/Use at least 6 characters/)).toBeInTheDocument()
  type('Password', 'Secret!1')
  click('Create account')
  expect(await screen.findByText('Account created')).toBeInTheDocument()
  await waitFor(() => expect(sendEmailVerification).toHaveBeenCalled())
  expect(updateProfile).toHaveBeenCalledWith(firebaseUser, { displayName: 'Asha' })
  expect(saved.account).toEqual({ name: 'Asha', mobile: '' })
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
