import { describe, expect, it } from 'vitest'
import { createInitialState, stepSim } from './sim'
import { DEFAULT_WIND, WIND_SPEED_MPS, windsockYaw } from './wind'
import { MPS_PER_KNOT } from './types'
import type { ControlInput, SimState, TerrainHeight, Wind } from './types'

const flatTerrain: TerrainHeight = () => 0

const idleInput: ControlInput = {
	pitch: 0,
	roll: 0,
	throttleUp: false,
	throttleDown: false,
	brake: false,
	reset: false,
	flapsDown: false,
	stabilityAssist: true,
	cycleChallengeTarget: false,
	selectChallengeTarget: null,
}

function stepMany(state: SimState, ctrl: ControlInput, seconds: number, dt = 0.05, wind: Wind = DEFAULT_WIND) {
	let current = state
	for (let elapsed = 0; elapsed < seconds; elapsed += dt) {
		current = stepSim(current, ctrl, dt, flatTerrain, wind).state
	}
	return current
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
		stalled: false,
		stabilityAssist: true,
		verticalSpeed: 0,
		lastLanding: null,
		landedElapsedS: 0,
		challengeTarget: null,
		challengeCompleted: false,
		...patch,
	}
}

const NO_WIND: Wind = { x: 0, z: 0 }

describe('default wind', () => {
	it('is light: under 10 knots so it nudges rather than dominates', () => {
		expect(Math.hypot(DEFAULT_WIND.x, DEFAULT_WIND.z)).toBe(WIND_SPEED_MPS)
		expect(WIND_SPEED_MPS / MPS_PER_KNOT).toBeLessThan(10)
		expect(WIND_SPEED_MPS / MPS_PER_KNOT).toBeGreaterThan(0)
	})

	it('blows across the Main Strip takeoff heading', () => {
		expect(DEFAULT_WIND.x).toBeGreaterThan(0)
		expect(DEFAULT_WIND.z).toBe(0)
	})
})

describe('wind drift in flight', () => {
	it('drifts the Skyhopper downwind by wind speed times elapsed time', () => {
		const withWind = stepMany(airborneState(), idleInput, 10)
		const withoutWind = stepMany(airborneState(), idleInput, 10, 0.05, NO_WIND)
		expect(withWind.position.x - withoutWind.position.x).toBeCloseTo(WIND_SPEED_MPS * 10, 0)
		expect(withWind.position.z).toBeCloseTo(withoutWind.position.z, 5)
	})

	it('is measurable after a few seconds but small against cruise travel', () => {
		const drifted = stepMany(airborneState(), idleInput, 5)
		const calm = stepMany(airborneState(), idleInput, 5, 0.05, NO_WIND)
		expect(drifted.position.x - calm.position.x).toBeGreaterThan(10)
		expect(drifted.position.x - calm.position.x).toBeLessThan(Math.abs(calm.position.z) * 0.15)
	})

	it('does not change airspeed, heading, pitch, or vertical speed', () => {
		const withWind = stepMany(airborneState(), idleInput, 5)
		const withoutWind = stepMany(airborneState(), idleInput, 5, 0.05, NO_WIND)
		expect(withWind.speed).toBeCloseTo(withoutWind.speed, 5)
		expect(withWind.yaw).toBe(withoutWind.yaw)
		expect(withWind.pitch).toBe(withoutWind.pitch)
		expect(withWind.verticalSpeed).toBeCloseTo(withoutWind.verticalSpeed, 5)
	})

	it('applies along the heading as well as across it', () => {
		const tailwind: Wind = { x: 0, z: -WIND_SPEED_MPS }
		const withWind = stepMany(airborneState(), idleInput, 5, 0.05, tailwind)
		const withoutWind = stepMany(airborneState(), idleInput, 5, 0.05, NO_WIND)
		expect(withWind.position.z - withoutWind.position.z).toBeCloseTo(-WIND_SPEED_MPS * 5, 0)
		expect(withWind.position.x).toBeCloseTo(withoutWind.position.x, 5)
	})

	it('pushes the Skyhopper backwards against a headwind along the heading', () => {
		const headwind: Wind = { x: 0, z: WIND_SPEED_MPS }
		const withWind = stepMany(airborneState(), idleInput, 5, 0.05, headwind)
		const withoutWind = stepMany(airborneState(), idleInput, 5, 0.05, NO_WIND)
		expect(withWind.position.z - withoutWind.position.z).toBeCloseTo(WIND_SPEED_MPS * 5, 0)
		expect(withWind.position.x).toBeCloseTo(withoutWind.position.x, 5)
	})

	it('does not drift on the liftoff frame itself', () => {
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
			stalled: false,
			stabilityAssist: true,
			verticalSpeed: 0,
			lastLanding: null,
			landedElapsedS: 0,
			challengeTarget: null,
			challengeCompleted: false,
		}
		const ctrl = { ...idleInput, throttleUp: true, pitch: 1 }
		const withWind = stepSim(justBelowRotation, ctrl, 0.05, flatTerrain).state
		const withoutWind = stepSim(justBelowRotation, ctrl, 0.05, flatTerrain, NO_WIND).state
		expect(withWind.onGround).toBe(false)
		expect(withWind.position.x).toBe(withoutWind.position.x)
	})

	it('does not drift the Skyhopper while on the ground', () => {
		const rolling = stepMany(createInitialState(flatTerrain), { ...idleInput, throttleUp: true }, 2)
		const calm = stepMany(createInitialState(flatTerrain), { ...idleInput, throttleUp: true }, 2, 0.05, NO_WIND)
		expect(rolling.position.x).toBe(calm.position.x)
		expect(rolling.position.z).toBe(calm.position.z)
	})

	it('defaults to the light wind when no wind is passed', () => {
		const state = stepSim(airborneState(), idleInput, 0.05, flatTerrain).state
		const explicit = stepSim(airborneState(), idleInput, 0.05, flatTerrain, DEFAULT_WIND).state
		expect(state.position.x).toBeCloseTo(explicit.position.x, 5)
	})
})

describe('windsockYaw', () => {
	it('points the windsock downwind for the default wind', () => {
		expect(windsockYaw(DEFAULT_WIND)).toBeCloseTo(0, 5)
	})

	it('rotates the windsock for a wind blowing along -z', () => {
		expect(windsockYaw({ x: 0, z: -4 })).toBeCloseTo(Math.PI / 2, 5)
		expect(windsockYaw({ x: 0, z: 4 })).toBeCloseTo(-Math.PI / 2, 5)
	})
})
