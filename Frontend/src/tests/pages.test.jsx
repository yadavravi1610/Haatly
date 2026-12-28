import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import axios from 'axios'
import { catalogue, idOf, mockApi, renderApp } from './renderApp'

vi.mock('axios')
beforeEach(() => {
  mockApi()
})

const addButtons = () => screen.getAllByRole('button', { name: 'Add to cart' })

describe('pages open', () => {
  test('home', async () => {
    renderApp('/')
    expect(await screen.findByText('Shop by category')).toBeInTheDocument()
  })
  test('product details', async () => {
    renderApp('/laptops/Gaming%20Laptop')
    expect(await screen.findByRole('heading', { name: 'Gaming Laptop' })).toBeInTheDocument()
  })
  test('an unknown category', async () => {
    renderApp('/spaceships')
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })
  test('an address that does not exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    renderApp('/one/two/three')
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })
  test('a message with a retry button when the products cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    axios.get.mockImplementation(async () => { throw new Error('offline') })
    renderApp('/')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
  test.each(['/orders', '/checkout'])('%s sends a visitor to login', async (url) => {
    renderApp(url)
    await waitFor(() => expect(window.location.pathname).toBe('/Login'))
  })
})

test('the products are loaded once, not again on every page', async () => {
  axios.get.mockClear()
  renderApp('/')
  fireEvent.click(await screen.findByText('Shop all products'))
  await screen.findByText('4 products')
  expect(axios.get).toHaveBeenCalledTimes(1)
})

describe('product details', () => {
  test('come from the API, one product at a time', async () => {
    renderApp('/laptops/Gaming%20Laptop')
    expect(await screen.findByText('Gaming Laptop description')).toBeInTheDocument()
    expect(axios.get).toHaveBeenLastCalledWith(`/api/products/${idOf(2)}`)
    expect(screen.getByText('30 days return policy')).toBeInTheDocument()
    expect(screen.getByText('Works well')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show image 2' }))
    expect(screen.getByRole('img', { name: 'Gaming Laptop' })).toHaveAttribute('src', 'back.png')
  })
  test('can fail without taking the page down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    axios.get.mockImplementation(async (url) => {
      if (url === '/api/products') return { data: { products: catalogue } }
      throw new Error('offline')
    })
    renderApp('/laptops/Gaming%20Laptop')
    expect(await screen.findByText(/description could not be loaded/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buy now' })).toBeEnabled()
  })
})

describe('product list', () => {
  test('a category shows only its own products', async () => {
    renderApp('/laptops')
    expect(await screen.findByText('3 products')).toBeInTheDocument()
  })
  test('filters by price and rating, and keeps the choice in the address', async () => {
    renderApp('/allProducts')
    fireEvent.click(await screen.findByLabelText('Over ₹25,000'))
    expect(await screen.findByText('2 products')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('4 stars and up'))
    expect(await screen.findByText('1 product')).toBeInTheDocument()
    expect(window.location.search).toBe('?price=25000-&rating=4')
  })
  test('sorts by price, high to low', async () => {
    const store = renderApp('/allProducts')
    fireEvent.change(await screen.findByLabelText('Sort products'), { target: { value: 'highToLow' } })
    await waitFor(() => expect(window.location.search).toBe('?sort=highToLow'))
    fireEvent.click(addButtons()[0])
    expect(store.getState().shop.products[0].title).toBe('Gaming Laptop')
  })
  test('offers to clear filters that match nothing', async () => {
    renderApp('/allProducts?q=nothing')
    fireEvent.click(await screen.findByText('Clear search and filters'))
    expect(await screen.findByText('4 products')).toBeInTheDocument()
  })
})

test('search suggests products and opens the results', async () => {
  renderApp('/')
  const box = await screen.findByLabelText('Search products')
  fireEvent.change(box, { target: { value: 'office' } })
  expect(within(screen.getByRole('search')).getByText('Office Laptop')).toBeInTheDocument()
  fireEvent.submit(box)
  expect(await screen.findByText('Results for “office”')).toBeInTheDocument()
  expect(screen.getByText('1 product')).toBeInTheDocument()
})

test('the category menu opens, and closes with Escape', async () => {
  renderApp('/')
  fireEvent.click((await screen.findAllByRole('button', { name: 'All categories' }))[0])
  expect(screen.getByRole('dialog', { name: 'Categories' })).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('a product that is out of stock cannot be added', async () => {
  renderApp('/laptops/Old%20Laptop')
  expect((await screen.findAllByText('Out of stock')).length).toBeGreaterThan(0)
  expect(screen.queryByRole('button', { name: 'Buy now' })).toBeNull()
})

test('finds the city for a pincode', async () => {
  renderApp('/')
  fireEvent.click(await screen.findByText('Set pincode'))
  fireEvent.click(screen.getByText('Apply'))
  expect(screen.getByText('Enter a 6-digit pincode.')).toBeInTheDocument()
  axios.get.mockResolvedValue({ data: [{ PostOffice: [{ District: 'Jaipur', Pincode: '302001' }] }] })
  fireEvent.change(screen.getByLabelText('Pincode'), { target: { value: '302001' } })
  fireEvent.click(screen.getByText('Apply'))
  expect(await screen.findByText('Jaipur 302001')).toBeInTheDocument()
})
