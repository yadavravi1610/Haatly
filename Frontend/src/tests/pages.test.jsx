import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { catalogue, renderApp } from './renderApp'

vi.mock('axios')
beforeEach(() => axios.get.mockResolvedValue({ data: { products: catalogue } }))

const addButtons = () => screen.getAllByRole('button', { name: 'Add to Cart' })

describe('pages open', () => {
  test('home', async () => {
    renderApp('/')
    expect(await screen.findByText('Shop today’s deals')).toBeInTheDocument()
  })
  test('login', async () => {
    renderApp('/Login')
    expect(await screen.findByText('Continue')).toBeInTheDocument()
  })
  test('sign up', async () => {
    renderApp('/createAccount')
    expect(await screen.findByText('Create Account')).toBeInTheDocument()
  })
  test('product details', async () => {
    renderApp('/laptops/Gaming%20Laptop')
    expect(await screen.findByRole('heading', { name: 'Gaming Laptop' })).toBeInTheDocument()
  })
  test('orders sends a visitor to login', async () => {
    renderApp('/orders')
    await waitFor(() => expect(window.location.pathname).toBe('/Login'))
  })
})

describe('product list', () => {
  test('shows every product', async () => {
    renderApp('/allProducts')
    expect(await screen.findByText('Total : 3')).toBeInTheDocument()
  })
  test('a category shows only its own products', async () => {
    renderApp('/laptops')
    expect(await screen.findByText('Total : 2')).toBeInTheDocument()
  })
  test('filters by price', async () => {
    renderApp('/allProducts')
    fireEvent.click(await screen.findByText('Over ₹1,000'))
    expect(screen.getByText('Total : 1')).toBeInTheDocument()
  })
  test('sorts by price, high to low', async () => {
    const store = renderApp('/allProducts')
    const sort = await screen.findByDisplayValue('Default Sorting')
    fireEvent.change(sort, { target: { value: 'highToLow' } })
    // The first product on the page is now the dearest one
    fireEvent.click(addButtons()[0])
    expect(store.getState().amazon.products[0].title).toBe('Gaming Laptop')
  })
})

test('a visitor can add a product to the cart', async () => {
  const store = renderApp('/allProducts')
  await screen.findByText('Total : 3')
  fireEvent.click(addButtons()[0])
  expect(store.getState().amazon.products[0]).toMatchObject({ title: 'Red Lipstick', quantity: 1 })
})
