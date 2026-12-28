import axios from 'axios'
import { configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import App from '../App'
import shopReducer, { addToCart, setUserAuthentication, setUserInfo } from '../Redux/shopSlice'

// Our database gives ids of 24 characters
export const idOf = (number) => String(number).padStart(24, '0')

export const product = (number, title, category, price, rating, extra = {}) => ({
  id: idOf(number), title, category, price, rating,
  brand: 'Test Brand',
  discountPercentage: 10,
  stock: 5,
  thumbnail: `${number}.png`,
  ...extra,
})

// The products as GET /api/products sends them
export const catalogue = [
  product(1, 'Red Lipstick', 'beauty', 1104, 4.6, { brand: '' }),
  product(2, 'Gaming Laptop', 'laptops', 127458, 3.2),
  product(3, 'Office Laptop', 'laptops', 67915, 4.1),
  product(4, 'Old Laptop', 'laptops', 8415, 2.1, { stock: 0 }),
]

// What the backend has saved for the signed-in user. Emptied by mockApi().
export const saved = { cart: [], addresses: [], orders: [], account: null, verified: true }

const refuse = (status, message) => { throw Object.assign(new Error(message), { response: { status, data: { message } } }) }

const answer = ({ method, url, data }) => {
  const [, list, id] = url.replace('/api', '').split('/')
  if (list !== 'account' && !saved.verified) refuse(403, 'Confirm your email first')
  switch (`${method} ${list}`) {
    case 'get account': return { verified: saved.verified }
    case 'post account':
      if (id === 'verify') {
        if (data.code !== '123456') refuse(400, 'This code is not correct')
        saved.verified = true
      }
      if (id === 'confirm') {
        if (data.ticket !== 'ticket') refuse(400, 'This code no longer works')
        saved.verified = true
      }
      return {}
    case 'put account': saved.account = data; return {}
    case 'post cart':
      data.items.forEach((item) => {
        const old = saved.cart.find((line) => line.id === item.id)
        if (old) old.quantity += item.quantity
        else saved.cart.push({ ...catalogue.find((entry) => entry.id === item.id), quantity: item.quantity })
      })
      break
    case 'patch cart': saved.cart.find((item) => item.id === id).quantity = data.quantity; break
    case 'delete cart': saved.cart = saved.cart.filter((item) => id && item.id !== id); break
    case 'post addresses': saved.addresses.push({ ...data, id: `a${saved.addresses.length + 1}` }); break
    case 'delete addresses': saved.addresses = saved.addresses.filter((address) => address.id !== id); break
    case 'post orders': {
      const items = data.items
        ? data.items.map((item) => ({ ...catalogue.find((entry) => entry.id === item.id), quantity: item.quantity }))
        : saved.cart
      if (items.reduce((sum, { price, quantity }) => sum + price * quantity, 0) !== data.total) refuse(409, 'A price has changed')
      const order = savedOrder(items, { address: saved.addresses.find((address) => address.id === data.addressId) })
      saved.orders.unshift(order)
      if (!data.items) saved.cart = []
      return { order }
    }
    case 'patch orders': {
      const order = saved.orders.find((entry) => entry.id === id)
      order.status = data.status
      return { order }
    }
    default:
  }
  return { items: saved.cart, addresses: saved.addresses, orders: saved.orders }
}

// Answers like our backend. The test file itself has to call vi.mock('axios').
export const mockApi = (products = catalogue) => {
  Object.assign(saved, { cart: [], addresses: [], orders: [], account: null, verified: true })
  axios.request.mockImplementation(async (request) => {
    if (request.headers.Authorization !== 'Bearer test-token') refuse(401, 'Please sign in')
    return { data: structuredClone(answer(request)) }
  })
  axios.post.mockImplementation(async (url, data) => {
    if (url === '/api/signup/verify' && data.code !== '123456') refuse(400, 'This code is not correct')
    return { data: { success: true, ticket: 'ticket' } }
  })
  axios.get.mockImplementation(async (url) => {
    if (url === '/api/products') return { data: { success: true, products } }
    const found = products.find(({ id }) => url === `/api/products/${id}`)
    if (!found) throw new Error(`Request failed with status code 404: ${url}`)
    return {
      data: {
        success: true,
        product: {
          ...found, description: `${found.title} description`, images: ['large.png', 'back.png'],
          reviews: [{ rating: 5, comment: 'Works well', reviewerName: 'Ravi' }], returnPolicy: '30 days return policy',
        },
      },
    }
  })
}

export const user = { id: 'u1', name: 'Asha', email: 'asha@example.com', image: null }

export const address = { id: 'a1', name: 'Asha', mobile: '9876543210', address: '12', area: '', landmark: '', city: 'Jaipur', pincode: '302001', state: 'Rajasthan', country: 'India' }

export const savedOrder = (items, extra) => ({
  id: 'o1', number: 'ORD-1', createdAt: '2026-01-05T10:00:00.000Z', status: 'placed', paymentMethod: 'cod', address, delivery: 0,
  items: items.map((item) => ({ ...item, product: item.id })),
  total: items.reduce((sum, { price, quantity }) => sum + price * quantity, 0),
  ...extra,
})

export const cartItem = (title, price, quantity = 1) => ({ title, price, quantity, category: 'laptops', thumbnail: 'x.png', stock: 5 })

// Shows the whole app at a URL, as a visitor (or a signed-in user) would see it
export const renderApp = (url, { cart = [], signedIn = false } = {}) => {
  window.history.pushState({}, '', url)
  const store = configureStore({ reducer: { shop: shopReducer } })
  cart.forEach((item) => store.dispatch(addToCart(item)))
  if (signedIn) {
    store.dispatch(setUserInfo(user))
    store.dispatch(setUserAuthentication(true))
  }
  render(<Provider store={store}><App /></Provider>)
  return store
}
