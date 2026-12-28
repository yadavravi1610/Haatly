import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { cartItem, mockApi, renderApp } from './renderApp'

vi.mock('axios')
beforeEach(() => {
  mockApi()
})

describe('bugs of the original app stay fixed', () => {
  test('two products with the same title stay apart in the cart', async () => {
    const watch = (category) => ({ ...cartItem('Moonphase', 1000), category })
    const store = renderApp('/Cart', { cart: [watch('mens-watches'), watch('womens-watches')] })
    const remove = await screen.findAllByRole('button', { name: 'Remove Moonphase' })
    expect(remove).toHaveLength(2)
    fireEvent.click(remove[0])
    await waitFor(() => expect(store.getState().shop.products.map(({ category }) => category)).toEqual(['womens-watches']))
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
