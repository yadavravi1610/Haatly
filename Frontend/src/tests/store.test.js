import { expect, test } from 'vitest'
import { addToCart } from '../Redux/amazonSlice'
import { persistor, store } from '../Redux/store'

test('the cart is saved in localStorage, so a page reload keeps it', async () => {
  store.dispatch(addToCart({ title: 'Shirt', price: 10, quantity: 1 }))
  await persistor.flush()
  const saved = JSON.parse(localStorage.getItem('persist:root'))
  expect(JSON.parse(saved.products)).toEqual([{ title: 'Shirt', price: 10, quantity: 1 }])
})
