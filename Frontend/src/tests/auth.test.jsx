import { beforeAll, beforeEach, expect, test, vi } from 'vitest'
import axios from 'axios'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { signInWithPopup, signOut } from 'firebase/auth'
import { cartItem, catalogue, mockApi, renderApp, saved, user } from './renderApp'

vi.mock('axios')
const PASSWORD = 'Secret!1'
// The app loads this page when it is opened. Loading it first keeps a slow computer from failing a test.
beforeAll(() => import('../Pages/Login'))
beforeEach(() => {
  vi.clearAllMocks()
  mockApi()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const token = () => localStorage.getItem('haatly-token')
const calls = (path) => axios.post.mock.calls.filter(([url]) => url === `/api/auth/${path}`)
const signedIn = (store) => store.getState().shop.isAuthenticated

const openLogin = async (options) => {
  const store = renderApp('/Login', options)
  await screen.findByRole('heading', { name: 'Sign in' })
  return store
}
const signIn = (password = PASSWORD) => {
  type('Email', user.email)
  type('Password', password)
  click('Sign in')
}
const signUp = (options) => {
  const store = renderApp('/createAccount', options)
  type('Name', 'Asha')
  type('Email', user.email)
  type('Password', PASSWORD)
  click('Create account')
  return store
}
const enterCode = async (code) => {
  await screen.findByText(/6-digit code/)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled())
  type('Code', code)
  click('Confirm')
}

test('signing in joins the visitor cart with the saved one and returns to the page', async () => {
  const [lipstick, laptop] = catalogue
  saved.accounts[user.email] = { password: PASSWORD }
  saved.cart = [{ ...lipstick, quantity: 1 }]
  const store = renderApp('/Cart', { cart: [{ ...lipstick, quantity: 2 }, { ...laptop, quantity: 1 }, { ...cartItem('From an old cart', 50), id: 7 }] })
  fireEvent.click(await screen.findByText('Sign in to check out'))
  await screen.findByRole('heading', { name: 'Sign in' })
  signIn()
  await waitFor(() => expect(window.location.pathname).toBe('/checkout'))
  expect(saved.cart.map(({ title, quantity }) => [title, quantity])).toEqual([['Red Lipstick', 3], ['Gaming Laptop', 1]])
  expect(store.getState().shop).toMatchObject({ isAuthenticated: true, products: [], userInfo: user })
  expect(token()).toBe('test-token')
})

test('a visitor cart that cannot be saved is kept, and the sign-in goes on', async () => {
  saved.accounts[user.email] = { password: PASSWORD }
  axios.request.mockRejectedValue(new Error('offline'))
  const store = await openLogin({ cart: [{ ...catalogue[0], quantity: 2 }] })
  signIn()
  await waitFor(() => expect(signedIn(store)).toBe(true))
  expect(store.getState().shop.products).toHaveLength(1)
})

test('signing in never asks for a code, and a wrong password is explained', async () => {
  saved.accounts[user.email] = { password: PASSWORD }
  const store = await openLogin()
  click('Sign in')
  expect(screen.getByText('Enter your email.')).toBeInTheDocument()
  signIn('Wrong!1')
  expect(await screen.findByText('The email or password is not correct.')).toBeInTheDocument()
  expect(token()).toBeNull()
  signIn()
  await waitFor(() => expect(signedIn(store)).toBe(true))
  expect(window.location.pathname).toBe('/')
  expect(axios.post.mock.calls.map(([url]) => url)).toEqual(['/api/auth/login', '/api/auth/login'])
})

test.each(['Google', 'Facebook'])('signs in with %s, and our own token counts from then on', async (name) => {
  signInWithPopup.mockResolvedValue({ user: { getIdToken: async () => 'firebase-token' } })
  const store = await openLogin()
  click(`Continue with ${name}`)
  await waitFor(() => expect(store.getState().shop.userInfo).toEqual(user))
  expect(token()).toBe('test-token')
  expect(signOut).toHaveBeenCalled()
})

test('the Google window: closing it is no mistake, and problems are explained', async () => {
  const store = await openLogin()
  signInWithPopup.mockRejectedValue({ code: 'auth/popup-closed-by-user' })
  click('Continue with Google')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled())
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  signInWithPopup.mockRejectedValue({ code: 'auth/account-exists-with-different-credential' })
  click('Continue with Facebook')
  expect(await screen.findByText(/Continue with Google instead/)).toBeInTheDocument()
  signInWithPopup.mockResolvedValue({ user: { getIdToken: async () => 'forged' } })
  click('Continue with Google')
  expect(await screen.findByText('You could not be signed in. Please try again.')).toBeInTheDocument()
  expect(signedIn(store)).toBe(false)
})

test('the right code makes the account, says so, and leaves signing in to the user', async () => {
  const store = signUp()
  await screen.findByText(/We sent a 6-digit code to asha@example.com/)
  click('Confirm')
  expect(screen.getByText('Enter the 6 digits from the email.')).toBeInTheDocument()
  await enterCode('123456')
  const dialog = await screen.findByRole('dialog', { name: 'Account created successfully' })
  expect(window.location.pathname).toBe('/Login')
  expect(calls('signup')[0][1]).toEqual({ name: 'Asha', email: user.email, mobile: '', password: PASSWORD, code: '123456' })
  expect(signedIn(store)).toBe(false)
  expect(token()).toBeNull()

  fireEvent.click(within(dialog).getByRole('button', { name: 'Sign in' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.getByLabelText('Email')).toHaveValue(user.email)
  type('Password', PASSWORD)
  click('Sign in')
  await waitFor(() => expect(signedIn(store)).toBe(true))
  expect(window.location.pathname).toBe('/')
})

test('wrong codes never make an account, however often they are tried', async () => {
  const store = signUp()
  for (const code of ['111111', '000000', '123457']) {
    await enterCode(code)
    expect(await screen.findByText('This code is not correct.')).toBeInTheDocument()
  }
  expect(saved.accounts).toEqual({})
  expect(window.location.pathname).toBe('/createAccount')
  expect(signedIn(store)).toBe(false)
})

test('the form is checked before a code is sent, and can be changed afterwards', async () => {
  renderApp('/createAccount')
  type('Name', 'Asha')
  type('Email', user.email)
  type('Password', 'weak')
  click('Create account')
  expect(screen.getByText(/Use at least 6 characters/)).toBeInTheDocument()
  expect(axios.post).not.toHaveBeenCalled()
  type('Password', PASSWORD)
  click('Create account')
  await screen.findByText(/We sent a 6-digit code/)
  click('Change the details')
  expect(screen.getByLabelText('Email')).toHaveValue(user.email)
})

test('an email that already has an account is refused at the form', async () => {
  saved.accounts[user.email] = { password: PASSWORD }
  signUp()
  expect(await screen.findByText('This email already has an account. Sign in instead.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
})

test('signing up signs out whoever was signed in before', async () => {
  const store = signUp({ signedIn: true })
  await enterCode('111111')
  expect(await screen.findByText('This code is not correct.')).toBeInTheDocument()
  expect(store.getState().shop).toMatchObject({ isAuthenticated: false, userInfo: null })
  expect(token()).toBeNull()
})

test('a code that could not be sent can be sent again', async () => {
  axios.post.mockRejectedValueOnce(new Error('offline'))
  signUp()
  expect(await screen.findByText('The code could not be sent. Please try again.')).toBeInTheDocument()
  click('Send a new code')
  expect(await screen.findByText(/We sent a 6-digit code/)).toBeInTheDocument()
})

test('a forgotten password is replaced with a code', async () => {
  saved.accounts[user.email] = { password: 'Old!pass' }
  const store = renderApp('/Login/forgotPassword')
  click('Send code')
  expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
  type('Email', user.email)
  type('New password', PASSWORD)
  click('Send code')
  expect(await screen.findByText(/If asha@example.com has a Haatly account/)).toBeInTheDocument()
  await enterCode('111111')
  expect(await screen.findByText('This code is not correct.')).toBeInTheDocument()
  expect(saved.accounts[user.email].password).toBe('Old!pass')
  await enterCode('123456')
  fireEvent.click(within(await screen.findByRole('dialog', { name: 'Password changed' })).getByRole('button'))
  signIn()
  await waitFor(() => expect(signedIn(store)).toBe(true))
})

test('a token that the backend no longer accepts signs the user out', async () => {
  axios.request.mockRejectedValue(Object.assign(new Error('401'), { response: { status: 401, data: { message: 'Please sign in again' } } }))
  const store = renderApp('/', { signedIn: true })
  await waitFor(() => expect(signedIn(store)).toBe(false))
  expect(token()).toBeNull()
})
