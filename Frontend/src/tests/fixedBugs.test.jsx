import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen } from '@testing-library/react'
import axios from 'axios'
import { productsData } from '../api/api'
import { cartItem, catalogue, renderApp } from './renderApp'

vi.mock('axios')
beforeEach(() => {
  axios.get.mockResolvedValue({ data: { products: catalogue } })
})

describe('bugs of the original app stay fixed', () => {
  test('loads the whole catalogue, not only 100 products', async () => {
    await productsData()
    expect(axios.get.mock.lastCall[0]).toContain('limit=0')
  })
  test('an unknown product shows a "not found" page instead of crashing', async () => {
    renderApp('/laptops/No%20Such%20Product')
    expect(await screen.findByText('Product not found')).toBeInTheDocument()
  })
  test('the cart shows a normal price, not 12.99.00', async () => {
    renderApp('/Cart', { cart: [cartItem('Pen', 1104)] })
    await screen.findByText('Shopping cart')
    expect(screen.getAllByText('₹1,104').length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toContain('.00')
  })
  test('the filter sidebar has no stray "x"', async () => {
    renderApp('/allProducts')
    await screen.findByText('4 products')
    expect(screen.queryByText('x', { exact: true })).toBeNull()
  })
  test.each(['/', '/allProducts', '/laptops/Gaming%20Laptop', '/Login', '/createAccount', '/Login/forgotPassword'])('%s does not mention Amazon', async (url) => {
    renderApp(url)
    await screen.findByRole('heading', { level: 1 })
    expect(document.body.innerHTML).not.toMatch(/amazon/i)
  })
})
