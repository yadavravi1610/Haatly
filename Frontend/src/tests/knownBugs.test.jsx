import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen } from '@testing-library/react'
import axios from 'axios'
import { productsData } from '../api/api'
import { catalogue, renderApp } from './renderApp'

vi.mock('axios')
beforeEach(() => axios.get.mockResolvedValue({ data: { products: catalogue } }))

// Each test describes the CORRECT behaviour and is marked "fails" because the app does
// not do it yet. Once a bug is fixed its test turns red: change test.fails to test then.
describe('known bugs from the original app', () => {
  test.fails('loads the whole catalogue, not only 100 products', async () => {
    await productsData()
    expect(axios.get.mock.lastCall[0]).not.toContain('limit=100')
  })

  test.fails('an unknown product shows a "not found" page instead of crashing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderApp('/laptops/No%20Such%20Product')
    expect(await screen.findByText(/not found/i)).toBeInTheDocument()
  })

  test.fails('the cart shows a price once, not as 12.99.00', async () => {
    renderApp('/Cart', [{ ...catalogue[0], quantity: 1 }])
    await screen.findByText('Shopping Cart')
    expect(screen.queryAllByText(/12\.99\.00/)).toHaveLength(0)
  })

  test.fails('the filter sidebar has no stray "x"', async () => {
    renderApp('/allProducts')
    await screen.findByText('Total : 3')
    expect(screen.queryByText('x', { exact: true, ignore: 'svg', selector: 'div' })).toBeNull()
  })
})
