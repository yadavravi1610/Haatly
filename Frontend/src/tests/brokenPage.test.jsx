import { expect, test, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { mockApi, renderApp } from './renderApp'

vi.mock('axios')
// Like a tab that was open while a new version of the site came out
vi.mock('../Pages/Login', () => ({ default: () => { throw new Error('old and new files do not fit') } }))

test('a page that breaks offers to try again, and shows no technical text', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mockApi()
  renderApp('/Login')
  expect(await screen.findByText('Something went wrong')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  expect(screen.queryByText(/do not fit/)).not.toBeInTheDocument()
})
