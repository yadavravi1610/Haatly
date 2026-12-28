import { configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import App from '../App'
import shopReducer, { addToCart, setUserAuthentication, setUserInfo } from '../Redux/shopSlice'

export const product = (id, title, category, price, rating, extra = {}) => ({
  id, title, category, price, rating,
  description: `${title} description`,
  brand: 'Test Brand',
  discountPercentage: 10,
  stock: 5,
  thumbnail: `${id}.png`,
  images: [`${id}.png`],
  ...extra,
})

// Prices in dollars, as DummyJSON sends them
export const catalogue = [
  product(1, 'Red Lipstick', 'beauty', 12.99, 4.6, { brand: undefined }),
  product(2, 'Gaming Laptop', 'laptops', 1499.5, 3.2),
  product(3, 'Office Laptop', 'laptops', 799, 4.1),
  product(4, 'Old Laptop', 'laptops', 99, 2.1, { stock: 0 }),
]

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
