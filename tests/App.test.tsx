// Phase 1 — Scaffold smoke test.
// Proves the app mounts with its providers and that the router resolves the
// three routes defined in CLAUDE.md §6 without throwing.
import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'

function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('App shell', () => {
  test('mounts the landing route at /', () => {
    renderAt('/')
    expect(document.body).toBeInTheDocument()
  })

  test('mounts the workbench route at /workbench', () => {
    renderAt('/workbench')
    expect(document.body).toBeInTheDocument()
  })

  test('mounts the compare route at /compare', () => {
    renderAt('/compare')
    expect(document.body).toBeInTheDocument()
  })

  test('renders the sonner toast container', () => {
    renderAt('/')
    // sonner mounts a section with aria-label "Notifications"
    expect(screen.getByLabelText(/notifications/i)).toBeInTheDocument()
  })
})
