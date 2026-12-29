import { expect, test } from 'vitest'
import { imageUrl } from '../utils/imageUrl'

const start = 'https://res.cloudinary.com/demo/image/upload/'

test('asks Cloudinary for the size that is shown, once', () => {
  const small = `${start}f_auto,q_auto,c_limit,w_120/v1/haatly/a.webp`
  expect(imageUrl(`${start}v1/haatly/a.webp`, 60)).toBe(small)
  expect(imageUrl(small, 60)).toBe(small)
})

test('leaves other images as they are', () => {
  expect(imageUrl('https://cdn.example/a.webp', 60)).toBe('https://cdn.example/a.webp')
  expect(imageUrl(undefined, 60)).toBeUndefined()
})
