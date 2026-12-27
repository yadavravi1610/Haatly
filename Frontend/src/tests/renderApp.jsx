import { configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import App from '../App'
import amazonReducer from '../Redux/amazonSlice'

export const product = (id, title, category, price, rating) => ({
  id, title, category, price, rating,
  description: `${title} description`,
  brand: 'Test Brand',
  discountPercentage: 10,
  stock: 5,
  thumbnail: `${id}.png`,
  images: [`${id}.png`],
})

export const catalogue = [
  product(1, 'Red Lipstick', 'beauty', 12.99, 4.6),
  product(2, 'Gaming Laptop', 'laptops', 1499.5, 3.2),
  product(3, 'Office Laptop', 'laptops', 799, 4.1),
]

// Shows the whole app at a URL, as a visitor would see it
export const renderApp = (url, products = []) => {
  window.history.pushState({}, '', url)
  const store = configureStore({ reducer: { amazon: amazonReducer } })
  if (products.length) {
    store.dispatch({ type: 'amazon/addToCart', payload: products[0] })
  }
  render(<Provider store={store}><App /></Provider>)
  return store
}
