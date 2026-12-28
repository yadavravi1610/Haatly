import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { onAuthStateChanged } from 'firebase/auth'
import { address, cartItem, catalogue, mockApi, renderApp, saved, savedOrder } from './renderApp'

vi.mock('axios')
beforeEach(() => {
  mockApi()
})

const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const [, gaming, office] = catalogue
// Makes the next requests that change something fail
const failChanges = (response) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const answer = axios.request.getMockImplementation()
  axios.request.mockImplementation(async (request) => {
    if (request.method !== 'get') throw Object.assign(new Error('failed'), { response })
    return answer(request)
  })
}
const openCheckout = async () => {
  fireEvent.click(await screen.findByLabelText(/Asha/))
  fireEvent.click(screen.getByLabelText(/Cash on delivery/))
}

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
  test('keeps the cart in the database', async () => {
    renderApp('/beauty/Red%20Lipstick', { signedIn: true })
    await screen.findByRole('heading', { name: 'Red Lipstick' })
    click('Add to cart')
    await screen.findByText('Red Lipstick added to cart')
    expect(saved.cart).toMatchObject([{ title: 'Red Lipstick', quantity: 1 }])
  })
  test('changes and removes saved cart items', async () => {
    saved.cart = [{ ...office, quantity: 1 }]
    renderApp('/Cart', { signedIn: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Increase quantity' }))
    await waitFor(() => expect(saved.cart[0].quantity).toBe(2))
    const remove = screen.getByRole('button', { name: 'Remove Office Laptop' })
    await waitFor(() => expect(remove).toBeEnabled())
    fireEvent.click(remove)
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument()
    expect(saved.cart).toEqual([])
  })
  test('is told what the backend refused', async () => {
    renderApp('/beauty/Red%20Lipstick', { signedIn: true })
    await screen.findByRole('heading', { name: 'Red Lipstick' })
    failChanges({ status: 409, data: { message: 'This product is out of stock' } })
    click('Add to cart')
    expect(await screen.findByText('This product is out of stock.')).toBeInTheDocument()
  })
  test('adds an address and places an order', async () => {
    saved.cart = [{ ...office, quantity: 2 }]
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
    expect(await screen.findByText('Office Laptop')).toBeInTheDocument()
    expect(saved.orders[0]).toMatchObject({ items: [{ title: 'Office Laptop', quantity: 2 }], address: { city: 'Jaipur' } })
    expect(saved.cart).toEqual([])
    expect(screen.getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument()
  })
  test('buys one product now and keeps the cart', async () => {
    saved.cart = [{ ...office, quantity: 1 }]
    saved.addresses = [address]
    renderApp('/laptops/Gaming%20Laptop', { signedIn: true })
    await screen.findByRole('heading', { name: 'Gaming Laptop' })
    click('Buy now')
    await openCheckout()
    click('Place order')
    expect(await screen.findByText(/Your order is placed/)).toBeInTheDocument()
    expect(saved.orders[0].items).toMatchObject([{ title: 'Gaming Laptop' }])
    expect(saved.cart).toHaveLength(1)
  })
  test('sees the new price when it changed during checkout', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    saved.cart = [{ ...office, quantity: 1 }]
    saved.addresses = [address]
    renderApp('/checkout', { signedIn: true })
    await openCheckout()
    saved.cart[0].price = 70000
    click('Place order')
    expect(await screen.findByText('A price has changed.')).toBeInTheDocument()
    expect((await screen.findAllByText('₹70,000')).length).toBeGreaterThan(0)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled())
    click('Place order')
    expect(await screen.findByText(/Your order is placed/)).toBeInTheDocument()
  })
  test('keeps the cart when the order cannot be saved', async () => {
    saved.cart = [{ ...office, quantity: 1 }]
    saved.addresses = [address]
    renderApp('/checkout', { signedIn: true })
    await openCheckout()
    failChanges()
    click('Place order')
    expect(await screen.findByText(/could not be placed/)).toBeInTheDocument()
    expect(screen.getByText('Office Laptop')).toBeInTheDocument()
    expect(saved.orders).toEqual([])
  })
  test('deletes an address', async () => {
    saved.cart = [{ ...office, quantity: 1 }]
    saved.addresses = [address]
    renderApp('/checkout', { signedIn: true })
    await openCheckout()
    click('Delete')
    expect(await screen.findByText('Where should we deliver?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled()
    expect(saved.addresses).toEqual([])
  })
  test('cancels an order', async () => {
    saved.orders = [savedOrder([{ ...office, quantity: 1 }, { ...gaming, quantity: 1 }])]
    renderApp('/orders', { signedIn: true })
    fireEvent.click(await screen.findByText('Cancel order'))
    expect(await screen.findByText('Cancelled (1)')).toBeInTheDocument()
    expect(screen.getByText('Orders (0)')).toBeInTheDocument()
    expect(saved.orders[0].status).toBe('cancelled')
  })
  test('does not lose an order when cancelling fails', async () => {
    saved.orders = [savedOrder([{ ...office, quantity: 1 }])]
    renderApp('/orders', { signedIn: true })
    await screen.findByText('Cancel order')
    failChanges()
    fireEvent.click(screen.getByText('Cancel order'))
    expect(await screen.findByText(/could not be updated/)).toBeInTheDocument()
    expect(screen.getByText('Orders (1)')).toBeInTheDocument()
  })
  test('signs out from the account menu', async () => {
    const store = renderApp('/', { signedIn: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Your account' }))
    click('Sign out')
    await waitFor(() => expect(store.getState().shop).toMatchObject({ userInfo: null, isAuthenticated: false }))
  })
  test('is signed out here too when Firebase has no user any more', async () => {
    onAuthStateChanged.mockImplementationOnce((auth, tell) => { setTimeout(() => tell(null)); return () => {} })
    const store = renderApp('/', { signedIn: true })
    await waitFor(() => expect(store.getState().shop.isAuthenticated).toBe(false))
  })
})
