import { describe, expect, it } from 'vitest'
import type { TerrainHeight } from '../sim/types'
import { createSimStore, stepSimStore } from './simStore'

const flatTerrain: TerrainHeight = () => 0

describe('simStore', () => {
	it('starts parked on the Main Strip at idle throttle', () => {
		const store = createSimStore(flatTerrain)
		expect(store.state.phase).toBe('ground')
		expect(store.state.onGround).toBe(true)
		expect(store.state.speed).toBe(0)
		expect(store.state.throttle).toBe(0.1)
		expect(store.state.position.y).toBe(0)
	})

	it('seeds Stability Assist from the persisted setting', () => {
		const store = createSimStore(flatTerrain, false)
		expect(store.state.stabilityAssist).toBe(false)
		expect(store.input.stabilityAssist).toBe(false)
		expect(createSimStore(flatTerrain).state.stabilityAssist).toBe(true)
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

	it('resets to the Main Strip through the reset input', () => {
		const store = createSimStore(flatTerrain)
		store.input.throttleUp = true
		for (let i = 0; i < 10; i += 1) {
			stepSimStore(store, 0.1)
		}
		store.input.throttleUp = false
		store.input.reset = true
		stepSimStore(store, 0.1)
		expect(store.state.speed).toBe(0)
		expect(store.state.phase).toBe('ground')
		expect(store.state.position.z).toBe(150)
	})
})
