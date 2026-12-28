import { describe, expect, test } from 'vitest'
import reducer, {
  addToCart, deleteProduct, resetCart, setQuantity,
  setUserInfo, userSignOut, buyNow, resetBuyNowProduct,
} from '../Redux/shopSlice'

const start = reducer(undefined, { type: 'init' })
const shirt = { title: 'Shirt', category: 'mens-shirts', price: 10, quantity: 1 }
const withShirt = reducer(start, addToCart(shirt))

describe('cart', () => {
  test('adds a new product', () => {
    expect(withShirt.products).toEqual([shirt])
  })
  test('adding the same product again raises its quantity', () => {
    const state = reducer(withShirt, addToCart({ ...shirt, quantity: 2 }))
    expect(state.products).toHaveLength(1)
    expect(state.products[0].quantity).toBe(3)
  })
  test('sets the quantity, which never goes below 1', () => {
    const change = (quantity) => reducer(withShirt, setQuantity({ ...shirt, quantity })).products[0].quantity
    expect(change(4)).toBe(4)
    expect(change(0)).toBe(1)
  })
  test('deletes one product', () => {
    expect(reducer(withShirt, deleteProduct(shirt)).products).toEqual([])
  })
  test('clears the cart', () => {
    expect(reducer(withShirt, resetCart()).products).toEqual([])
  })
})

test('signing out clears the user', () => {
  const signedIn = reducer(start, setUserInfo({ id: '1' }))
  expect(signedIn.userInfo).toEqual({ id: '1' })
  expect(reducer(signedIn, userSignOut()).userInfo).toBeNull()
})

test('sets and clears the Buy Now product', () => {
  const buying = reducer(start, buyNow(shirt))
  expect(buying.buyNowProduct).toEqual(shirt)
  expect(reducer(buying, resetBuyNowProduct()).buyNowProduct).toBeNull()
})
