import { describe, expect, it } from 'vitest'
import { DEFAULT_WIND } from '../sim/wind'
import type { SimState, TerrainHeight } from '../sim/types'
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

	it('defaults its wind to the light default wind', () => {
		expect(createSimStore(flatTerrain).wind).toEqual(DEFAULT_WIND)
	})

	it('forwards a custom wind to stepSim when stepping airborne', () => {
		const store = createSimStore(flatTerrain, true, { x: 2, z: 0 })
		store.state = {
			position: { x: 0, y: 100, z: 0 },
			speed: 40,
			pitch: 0,
			roll: 0,
			yaw: 0,
			throttle: 0.7,
			phase: 'airborne',
			onGround: false,
			flapsDown: false,
			stalled: false,
			stabilityAssist: true,
			verticalSpeed: 0,
			lastLanding: null,
			landedElapsedS: 0,
			challengeTarget: null,
			challengeCompleted: false,
		} satisfies SimState
		for (let i = 0; i < 20; i += 1) {
			stepSimStore(store, 0.05)
		}
		expect(store.state.position.x).toBeCloseTo(2, 5)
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
