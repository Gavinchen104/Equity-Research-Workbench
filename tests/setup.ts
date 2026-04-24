import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// jsdom 29 under Vitest is shipping a `localStorage` stub without `setItem`.
// Replace it with a simple in-memory impl so zustand's persist middleware works.
class MemoryStorage implements Storage {
  private store = new Map<string, string>()
  get length() {
    return this.store.size
  }
  clear() {
    this.store.clear()
  }
  getItem(key: string) {
    return this.store.has(key) ? (this.store.get(key) as string) : null
  }
  key(index: number) {
    return Array.from(this.store.keys())[index] ?? null
  }
  removeItem(key: string) {
    this.store.delete(key)
  }
  setItem(key: string, value: string) {
    this.store.set(key, String(value))
  }
}

const memoryLocal = new MemoryStorage()
const memorySession = new MemoryStorage()
Object.defineProperty(globalThis, 'localStorage', {
  value: memoryLocal,
  configurable: true,
})
Object.defineProperty(globalThis, 'sessionStorage', {
  value: memorySession,
  configurable: true,
})

afterEach(() => {
  cleanup()
  memoryLocal.clear()
  memorySession.clear()
})
