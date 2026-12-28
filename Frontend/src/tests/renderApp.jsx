import axios from 'axios'
import { configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import App from '../App'
import shopReducer, { addToCart, setUserAuthentication, setUserInfo } from '../Redux/shopSlice'

export const product = (id, title, category, price, rating, extra = {}) => ({
  id, title, category, price, rating,
  brand: 'Test Brand',
  discountPercentage: 10,
  stock: 5,
  thumbnail: `${id}.png`,
  ...extra,
})

// The products as GET /api/products sends them
export const catalogue = [
  product(1, 'Red Lipstick', 'beauty', 1104, 4.6, { brand: '' }),
  product(2, 'Gaming Laptop', 'laptops', 127458, 3.2),
  product(3, 'Office Laptop', 'laptops', 67915, 4.1),
  product(4, 'Old Laptop', 'laptops', 8415, 2.1, { stock: 0 }),
]

// Answers like our backend. The test file itself has to call vi.mock('axios').
export const mockApi = (products = catalogue) => {
  axios.get.mockImplementation(async (url) => {
    if (url === '/api/products') return { data: { success: true, products } }
    const found = products.find(({ id }) => url === `/api/products/${id}`)
    if (!found) throw new Error(`Request failed with status code 404: ${url}`)
    return {
      data: {
        success: true,
        product: {
          ...found, description: `${found.title} description`, images: [`${found.id}-large.png`, `${found.id}-back.png`],
          reviews: [{ rating: 5, comment: 'Works well', reviewerName: 'Ravi' }], returnPolicy: '30 days return policy',
        },
      },
    }
  })
}

export const user = { id: 'u1', name: 'Asha', email: 'asha@example.com', image: null }
export const path = (list) => `users/${user.email}/${list}/${user.id}`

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
