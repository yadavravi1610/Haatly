import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { address, catalogue, mockApi, renderApp, saved } from './renderApp'

vi.mock('axios')

// Stands in for Razorpay's window: the visitor pays, or closes it
let opened, visitorPays, scriptLoads
const proof = { razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 'signed' }

beforeEach(() => {
  mockApi()
  saved.cart = [{ ...catalogue[2], quantity: 1 }]
  saved.addresses = [address]
  opened = []
  visitorPays = true
  scriptLoads = true
  window.Razorpay = function (options) {
    this.open = () => { opened.push(options); if (visitorPays) options.handler(proof); else options.modal.ondismiss() }
  }
  const append = document.head.append.bind(document.head)
  vi.spyOn(document.head, 'append').mockImplementation((element) => {
    if (element.tagName !== 'SCRIPT') return append(element)
    queueMicrotask(() => (scriptLoads ? element.onload() : element.onerror(new Event('error'))))
  })
})
afterEach(() => vi.restoreAllMocks())

const payOnline = async () => {
  renderApp('/checkout', { signedIn: true })
  fireEvent.click(await screen.findByLabelText(/Card, UPI/))
  fireEvent.click(screen.getByRole('radio', { name: /12, Jaipur|Asha/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Pay ₹67,915' }))
}
const sent = (path) => axios.request.mock.calls.map(([request]) => request).filter(({ method, url }) => method === 'post' && url.endsWith(path))

// First, because the script is loaded only once
test('orders nothing when the payment window cannot be loaded', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  scriptLoads = false
  await payOnline()
  expect(await screen.findByText(/could not be placed/)).toBeInTheDocument()
  expect(sent('/orders')).toEqual([])
})

test('pays online and sees the paid order', async () => {
  await payOnline()
  expect(await screen.findByText(/Your payment is received/)).toBeInTheDocument()
  expect(await screen.findByText(/Online payment, paid/)).toBeInTheDocument()
  expect(opened[0]).toMatchObject({ key: 'rzp_test_key', order_id: 'order_1', amount: 6791500, prefill: { contact: '+919876543210', email: 'asha@example.com' } })
  expect(sent('/payment')[0].data).toEqual({ paymentId: 'pay_1', signature: 'signed' })
  await waitFor(() => expect(screen.getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument())
})

test('closing the payment window orders nothing and keeps the cart', async () => {
  visitorPays = false
  await payOnline()
  expect(await screen.findByText(/payment was not completed/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Pay ₹67,915' })).toBeEnabled()
  expect(sent('/payment')).toEqual([])
  expect(saved.cart).toHaveLength(1)
})

test('is told when a product was sold out during the payment', async () => {
  saved.paymentAnswer = 'cancelled'
  await payOnline()
  expect(await screen.findByText(/your money is sent back/)).toBeInTheDocument()
  expect(await screen.findByText('Cancelled (1)')).toBeInTheDocument()
})

test('is not asked to pay again when our server does not answer after the payment', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  saved.paymentAnswer = 'fails'
  await payOnline()
  expect(await screen.findByText(/Please do not pay again/)).toBeInTheDocument()
})
