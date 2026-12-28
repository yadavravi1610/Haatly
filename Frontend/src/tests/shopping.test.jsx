import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { setDoc } from 'firebase/firestore'
import { cartItem, catalogue, path, renderApp } from './renderApp'
import { firestore } from './setup'

vi.mock('axios')
beforeEach(() => {
  axios.get.mockResolvedValue({ data: { products: catalogue } })
})

const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const address = { name: 'Asha', mobile: '9876543210', address: '12', area: '', landmark: '', city: 'Jaipur', pincode: '302001', state: 'Rajasthan', country: 'India' }
const order = { ...cartItem('Office Laptop', 100), uniqueNumber: 'ORD-1', address, paymentMethod: 'Cash on delivery', date: '2026-01-05T10:00:00.000Z' }

describe('a visitor', () => {
  test('adds a product in the chosen quantity and is told so', async () => {
    const store = renderApp('/beauty/Red%20Lipstick')
    await screen.findByRole('heading', { name: 'Red Lipstick' })
    click('Increase quantity')
    click('Add to cart')
    expect(await screen.findByText('Red Lipstick added to cart')).toBeInTheDocument()
    expect(store.getState().shop.products[0]).toMatchObject({ title: 'Red Lipstick', quantity: 2, price: 1104 })
  })
  test('changes and removes cart items, and sees the right total', async () => {
    renderApp('/Cart', { cart: [cartItem('Pen', 200)] })
    await screen.findByText('Shopping cart')
    expect(screen.getByText('₹240')).toBeInTheDocument() // with ₹40 delivery
    click('Increase quantity')
    expect(await screen.findByText('₹440')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeEnabled())
    click('Increase quantity')
    expect(await screen.findByText('Free')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Pen' })).toBeEnabled())
    click('Remove Pen')
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument()
  })
  test('must sign in to buy now', async () => {
    renderApp('/laptops/Gaming%20Laptop')
    await screen.findByRole('heading', { name: 'Gaming Laptop' })
    click('Buy now')
    await waitFor(() => expect(window.location.pathname).toBe('/Login'))
  })
})

describe('a signed-in user', () => {
  test('keeps the cart in Firestore, even for a product without a brand', async () => {
    renderApp('/beauty/Red%20Lipstick', { signedIn: true })
    await screen.findByRole('heading', { name: 'Red Lipstick' })
    click('Add to cart')
    await screen.findByText('Red Lipstick added to cart')
    expect(firestore.get(path('cart')).cart[0]).toMatchObject({ title: 'Red Lipstick', quantity: 1 })
  })
  test('adds an address and places an order', async () => {
    firestore.set(path('cart'), { cart: [cartItem('Office Laptop', 67915, 2)] })
    renderApp('/checkout', { signedIn: true })
    await screen.findByText('Order summary')
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled()
    click('Save address')
    expect(screen.getByText('Enter a 6-digit pincode.')).toBeInTheDocument()
    for (const [label, value] of [['Full name', 'आशा यादव'], ['Mobile number', '9876543210'], ['House number, building', '12'], ['Pincode', '302001'], ['Town or city', 'Jaipur'], ['State', 'Rajasthan']]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
    }
    click('Save address')
    await screen.findByText('Delivery address')
    fireEvent.click(screen.getByLabelText(/Cash on delivery/))
    expect(screen.getByLabelText(/Card, UPI/)).toBeDisabled()
    click('Place order')
    expect(await screen.findByText(/Your order is placed/)).toBeInTheDocument()
    expect(firestore.get(path('orders')).orders[0]).toMatchObject({ title: 'Office Laptop', quantity: 2, address: { city: 'Jaipur' } })
    expect(firestore.get(path('cart')).cart).toEqual([])
  })
  test('keeps the cart when the order cannot be saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    firestore.set(path('cart'), { cart: [cartItem('Office Laptop', 67915)] })
    firestore.set(path('shippingAddresses'), { Addresses: [address] })
    const store = renderApp('/checkout', { signedIn: true })
    fireEvent.click(await screen.findByLabelText(/Asha/))
    fireEvent.click(screen.getByLabelText(/Cash on delivery/))
    setDoc.mockRejectedValue(new Error('offline'))
    click('Place order')
    expect(await screen.findByText(/could not be placed/)).toBeInTheDocument()
    expect(firestore.get(path('cart')).cart).toHaveLength(1)
    expect(store.getState().shop.orders).toEqual([])
  })
  test('cancels an order', async () => {
    firestore.set(path('orders'), { orders: [order] })
    const store = renderApp('/orders', { signedIn: true })
    store.dispatch({ type: 'shop/addToOrders', payload: [order] })
    fireEvent.click(await screen.findByText('Cancel order'))
    expect(await screen.findByText('Cancelled (1)')).toBeInTheDocument()
    expect(firestore.get(path('orders')).orders).toEqual([])
    expect(firestore.get(path('cancelOrders')).cancelOrders).toHaveLength(1)
  })
  test('does not lose an order when cancelling fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    firestore.set(path('orders'), { orders: [order] })
    const store = renderApp('/orders', { signedIn: true })
    store.dispatch({ type: 'shop/addToOrders', payload: [order] })
    setDoc.mockRejectedValue(new Error('offline'))
    fireEvent.click(await screen.findByText('Cancel order'))
    expect(await screen.findByText(/could not be updated/)).toBeInTheDocument()
    expect(firestore.get(path('orders')).orders).toHaveLength(1)
    expect(screen.getByText('Orders (1)')).toBeInTheDocument()
  })
  test('signs out from the account menu', async () => {
    const store = renderApp('/', { signedIn: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Your account' }))
    click('Sign out')
    await waitFor(() => expect(store.getState().shop).toMatchObject({ userInfo: null, isAuthenticated: false }))
  })
})
