import { expect, test } from 'vitest'
import { deliveryCharge } from '../constants'
import { categoryName, formatPrice, originalPrice, productPath } from '../utils/format'
import { matchesSearch } from '../utils/search'

test('prices use rupees and Indian digit groups', () => {
  expect(formatPrice(127458)).toBe('₹1,27,458')
})
test('the original price is worked out from the discount', () => {
  expect(originalPrice({ price: 900, discountPercentage: 10 })).toBe(1000)
})
test('category names are readable', () => {
  expect(categoryName('womens-dresses')).toBe("Women's dresses")
  expect(categoryName('mens-shirts')).toBe("Men's shirts")
  expect(categoryName('skin-care')).toBe('Skin care')
})
test('product links are safe for any title', () => {
  expect(productPath({ category: 'tops', title: 'A/B & C?' })).toBe('/tops/A%2FB%20%26%20C%3F')
})
test('delivery is free from ₹499', () => {
  expect(deliveryCharge(498)).toBe(40)
  expect(deliveryCharge(499)).toBe(0)
})
test('a search matches every word, in any order', () => {
  const item = { title: 'Black Gown', category: 'womens-dresses', brand: 'Heshe' }
  expect(matchesSearch(item, 'dresses black')).toBe(true)
  expect(matchesSearch(item, 'black shoes')).toBe(false)
})
