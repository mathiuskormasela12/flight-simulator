import { atom, createStore } from 'jotai'
import { describe, expect, it } from 'vitest'

describe('foundations', () => {
  it('runs Vitest and reads and writes a Jotai atom through a store', () => {
    const count = atom(0)
    const store = createStore()
    expect(store.get(count)).toBe(0)
    store.set(count, 1)
    expect(store.get(count)).toBe(1)
  })
})
