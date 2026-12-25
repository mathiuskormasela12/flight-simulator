import { describe, expect, it } from 'vitest'
import { createInitialState, stepSim } from './sim'
import type { ControlInput, SimState, TerrainHeight } from './types'

const flatTerrain: TerrainHeight = () => 0

const idleInput: ControlInput = {
	pitch: 0,
	roll: 0,
	throttleUp: false,
	throttleDown: false,
	brake: false,
	reset: false,
	flapsDown: false,
}

function input(patch: Partial<ControlInput>): ControlInput {
	return { ...idleInput, ...patch }
}

function stepMany(state: SimState, ctrl: ControlInput, seconds: number, dt = 0.05) {
	let current = state
	let events: ReturnType<typeof stepSim>['events'] = []
	for (let elapsed = 0; elapsed < seconds; elapsed += dt) {
		const result = stepSim(current, ctrl, dt, flatTerrain)
		current = result.state
		events = events.concat(result.events)
	}
	return { state: current, events }
}

function airborneState(patch: Partial<SimState> = {}): SimState {
	return {
		position: { x: 0, y: 100, z: 0 },
		speed: 40,
		pitch: 0,
		roll: 0,
		yaw: 0,
		throttle: 0.7,
		phase: 'airborne',
		onGround: false,
		flapsDown: false,
		...patch,
	}
}

describe('createInitialState', () => {
	it('parks on the Main Strip at idle throttle with zero speed', () => {
		const state = createInitialState(flatTerrain)
		expect(state.phase).toBe('ground')
		expect(state.onGround).toBe(true)
		expect(state.speed).toBe(0)
		expect(state.throttle).toBe(0.1)
		expect(state.position.y).toBe(0)
		expect(state.pitch).toBe(0)
		expect(state.roll).toBe(0)
	})
})

describe('ground roll', () => {
	it('raises throttle and rolls down the Main Strip when Shift is held', () => {
		const { state } = stepMany(createInitialState(flatTerrain), input({ throttleUp: true }), 3)
		expect(state.throttle).toBeGreaterThan(0.9)
		expect(state.phase).toBe('takeoff-roll')
		expect(state.speed).toBeGreaterThan(20)
		expect(state.position.z).toBeLessThan(150)
		expect(state.position.y).toBe(0)
	})

	it('does not lift off below rotation speed even with pitch input', () => {
		const { state } = stepMany(createInitialState(flatTerrain), input({ pitch: 1 }), 2)
		expect(state.onGround).toBe(true)
		expect(state.speed).toBeLessThan(28.3)
	})

	it('brakes to a stop on the ground', () => {
		const rolling = stepMany(createInitialState(flatTerrain), input({ throttleUp: true }), 2).state
		const braked = stepMany(rolling, input({ brake: true, throttleDown: true }), 5).state
		expect(braked.speed).toBeLessThan(rolling.speed)
		expect(braked.phase).toBe('ground')
	})

	it('clamps throttle at full and at idle', () => {
		const full = stepMany(createInitialState(flatTerrain), input({ throttleUp: true }), 10).state
		expect(full.throttle).toBe(1)
		const idle = stepMany(full, input({ throttleDown: true }), 10).state
		expect(idle.throttle).toBe(0.1)
	})
})

describe('rotation and liftoff', () => {
	it('does not flicker back to the ground on the liftoff frame', () => {
		const justBelowRotation: SimState = {
			position: { x: 0, y: 0, z: 100 },
			speed: 28,
			pitch: 0,
			roll: 0,
			yaw: 0,
			throttle: 1,
			phase: 'takeoff-roll',
			onGround: true,
			flapsDown: false,
		}
		const first = stepSim(justBelowRotation, input({ throttleUp: true, pitch: 1 }), 0.05, flatTerrain)
		expect(first.events.map((event) => event.type)).toEqual(['liftoff'])
		expect(first.state.onGround).toBe(false)
		const second = stepSim(first.state, input({ throttleUp: true, pitch: 1 }), 0.05, flatTerrain)
		expect(second.state.onGround).toBe(false)
		expect(second.state.phase).toBe('airborne')
	})

	it('steers on the ground with roll input', () => {
		const rolling = stepMany(createInitialState(flatTerrain), input({ throttleUp: true }), 2).state
		const steered = stepMany(rolling, input({ throttleUp: true, roll: 1 }), 1).state
		expect(steered.yaw).toBeGreaterThan(0)
	})

	it('clamps dt to the step ceiling and ignores zero dt', () => {
		const state = airborneState()
		const clamped = stepSim(state, idleInput, 10, flatTerrain)
		const ceiling = stepSim(state, idleInput, 0.05, flatTerrain)
		expect(clamped.state).toEqual(ceiling.state)
		expect(stepSim(state, idleInput, 0, flatTerrain).state).toBe(state)
	})

	it('lifts off at rotation speed with pitch input', () => {
		const rolling = stepMany(createInitialState(flatTerrain), input({ throttleUp: true }), 5).state
		expect(rolling.speed).toBeGreaterThanOrEqual(28.3)
		const { state, events } = stepMany(rolling, input({ throttleUp: true, pitch: 1 }), 1)
		expect(state.onGround).toBe(false)
		expect(state.phase).toBe('airborne')
		expect(state.position.y).toBeGreaterThan(0)
		expect(events.some((event) => event.type === 'liftoff')).toBe(true)
	})
})

describe('flaps', () => {
	it('starts with flaps up', () => {
		expect(createInitialState(flatTerrain).flapsDown).toBe(false)
	})

	it('lowers the stall speed when flaps are down', () => {
		const betweenStallSpeeds: SimState = airborneState({ speed: 24, pitch: 0 })
		const withFlapsUp = stepMany(betweenStallSpeeds, input({ flapsDown: false }), 1)
		const withFlapsDown = stepMany(betweenStallSpeeds, input({ flapsDown: true }), 1)
		expect(withFlapsUp.state.position.y).toBeLessThan(100)
		expect(withFlapsDown.state.position.y).toBe(100)
		expect(withFlapsDown.state.flapsDown).toBe(true)
	})

	it('raises flaps again when the input releases', () => {
		const lowered = stepSim(airborneState(), input({ flapsDown: true }), 0.05, flatTerrain).state
		expect(lowered.flapsDown).toBe(true)
		const raised = stepSim(lowered, input({ flapsDown: false }), 0.05, flatTerrain).state
		expect(raised.flapsDown).toBe(false)
	})
})

describe('airborne pitch and roll', () => {
	it('pitches up and climbs with pitch input', () => {
		const { state } = stepMany(airborneState(), input({ pitch: 1 }), 1)
		expect(state.pitch).toBeGreaterThan(0.3)
		expect(state.position.y).toBeGreaterThan(100)
	})

	it('pitches down and descends with pitch input', () => {
		const { state } = stepMany(airborneState({ position: { x: 0, y: 200, z: 0 } }), input({ pitch: -1 }), 1)
		expect(state.pitch).toBeLessThan(-0.3)
		expect(state.position.y).toBeLessThan(200)
	})

	it('rolls right and turns right with roll input', () => {
		const { state } = stepMany(airborneState(), input({ roll: 1 }), 1)
		expect(state.roll).toBeGreaterThan(0.3)
		expect(state.yaw).toBeGreaterThan(0.1)
	})

	it('rolls left and turns left with roll input', () => {
		const { state } = stepMany(airborneState(), input({ roll: -1 }), 1)
		expect(state.roll).toBeLessThan(-0.3)
		expect(state.yaw).toBeLessThan(-0.1)
	})

	it('levels pitch and roll when inputs are released', () => {
		const tilted = airborneState({ pitch: 0.4, roll: -0.4 })
		const { state } = stepMany(tilted, idleInput, 3)
		expect(Math.abs(state.pitch)).toBeLessThan(0.05)
		expect(Math.abs(state.roll)).toBeLessThan(0.05)
	})
})

describe('landing', () => {
	it('returns to the ground when altitude reaches terrain', () => {
		const descending = airborneState({ position: { x: 0, y: 3, z: 0 }, speed: 30, pitch: -0.3 })
		const { state, events } = stepMany(descending, input({ pitch: -1 }), 2)
		expect(state.onGround).toBe(true)
		expect(state.position.y).toBe(0)
		expect(events.some((event) => event.type === 'landed')).toBe(true)
	})

	it('reports the Landing sink rate on landing', () => {
		const descending = airborneState({ position: { x: 0, y: 2, z: 0 }, speed: 30, pitch: -0.3 })
		const { events } = stepMany(descending, input({ pitch: -1 }), 2)
		const landed = events.find((event) => event.type === 'landed')
		expect(landed).toBeDefined()
		if (landed && landed.type === 'landed') {
			expect(landed.sinkRateMps).toBeLessThan(-5)
		}
	})
})

describe('reset and crash', () => {
	it('resets to the Main Strip when reset is requested', () => {
		const flying = airborneState({ position: { x: 50, y: 200, z: -80 } })
		const { state } = stepSim(flying, input({ reset: true }), 0.1, flatTerrain)
		expect(state.phase).toBe('ground')
		expect(state.speed).toBe(0)
		expect(state.position.x).toBe(0)
		expect(state.position.y).toBe(0)
	})

	it('crashes and resets when touching down in the sea', () => {
		const seaTerrain: TerrainHeight = (x) => (x > 50 ? -5 : 0)
		const overSea = airborneState({ position: { x: 60, y: 2, z: 0 }, speed: 30, pitch: -0.3 })
		let current = overSea
		let crashed = false
		for (let elapsed = 0; elapsed < 2 && !crashed; elapsed += 0.1) {
			const result = stepSim(current, input({ pitch: -1 }), 0.1, seaTerrain)
			current = result.state
			crashed = result.events.some((event) => event.type === 'crashed')
		}
		expect(crashed).toBe(true)
		expect(current.phase).toBe('ground')
		expect(current.position.x).toBe(0)
		expect(current.speed).toBe(0)
	})
})
