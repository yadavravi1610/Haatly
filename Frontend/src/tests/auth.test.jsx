import { beforeEach, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth'
import { cartItem, catalogue, path, renderApp, user } from './renderApp'
import { firestore } from './setup'

vi.mock('axios')
beforeEach(() => {
  axios.get.mockResolvedValue({ data: { products: catalogue } })
})

const firebaseUser = { uid: user.id, displayName: user.name, email: user.email, photoURL: null, phoneNumber: null }
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

test('signing in joins the visitor cart with the saved one and returns to the page', async () => {
  firestore.set(path('cart'), { cart: [cartItem('Pen', 10, 1)] })
  signInWithEmailAndPassword.mockResolvedValue({ user: firebaseUser })
  const store = renderApp('/Cart', { cart: [cartItem('Pen', 10, 2), cartItem('Book', 50)] })
  fireEvent.click(await screen.findByText('Sign in to check out'))
  await screen.findByRole('heading', { name: 'Sign in' })
  type('Email', user.email)
  type('Password', 'Secret!1')
  click('Sign in')
  await waitFor(() => expect(window.location.pathname).toBe('/checkout'))
  expect(firestore.get(path('cart')).cart.map(({ title, quantity }) => [title, quantity])).toEqual([['Pen', 3], ['Book', 1]])
  expect(store.getState().shop).toMatchObject({ isAuthenticated: true, products: [] })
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
  expect(firestore.get(path('details')).mobile).toBeNull()
})

test('sends a password reset email', async () => {
  renderApp('/Login/forgotPassword')
  click('Send link')
  expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
  type('Email', user.email)
  click('Send link')
  expect(await screen.findByText(/a link to set a new password is on its way/)).toBeInTheDocument()
  expect(sendPasswordResetEmail).toHaveBeenCalledWith({}, user.email)
})
