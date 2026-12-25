import { describe, expect, it } from 'vitest'
import { createInitialState } from '../sim/sim'
import type { TerrainHeight } from '../sim/types'
import { createSimStore, resetSimStore, stepSimStore } from './simStore'

const flatTerrain: TerrainHeight = () => 0

describe('simStore', () => {
	it('starts parked on the Main Strip', () => {
		const store = createSimStore(flatTerrain)
		expect(store.state).toEqual(createInitialState(flatTerrain))
	})

	it('mutates state in place when stepped with input', () => {
		const store = createSimStore(flatTerrain)
		store.input.throttleUp = true
		for (let i = 0; i < 20; i += 1) {
			stepSimStore(store, 0.1)
		}
		expect(store.state.speed).toBeGreaterThan(5)
		expect(store.state.throttle).toBeGreaterThan(0.5)
	})

	it('resets to the Main Strip', () => {
		const store = createSimStore(flatTerrain)
		store.input.throttleUp = true
		for (let i = 0; i < 10; i += 1) {
			stepSimStore(store, 0.1)
		}
		resetSimStore(store)
		expect(store.state.speed).toBe(0)
		expect(store.state.phase).toBe('ground')
	})
})
