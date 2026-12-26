import { describe, expect, it } from 'vitest'
import { createInitialState, stallSpeedKnotsFor, stepSim } from './sim'
import { GRASS_STRIPS } from './terrain'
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
	stabilityAssist: true,
	cycleChallengeTarget: false,
	selectChallengeTarget: null,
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

function stepUntilLanding(state: SimState, ctrl: ControlInput, maxSteps = 40) {
	let current = state
	const events: ReturnType<typeof stepSim>['events'] = []
	for (let step = 0; step < maxSteps; step += 1) {
		const result = stepSim(current, ctrl, 0.05, flatTerrain)
		current = result.state
		events.push(...result.events)
		if (result.events.some((event) => event.type === 'landed' || event.type === 'crashed')) {
			break
		}
	}
	return { state: current, events }
}

function gentleLanding(patch: Partial<SimState> = {}): SimState {
	return airborneState({ position: { x: 0, y: 0.4, z: 0 }, speed: 30, pitch: 0, verticalSpeed: -3.5, throttle: 0.1, ...patch })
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
			stalled: false,
			stabilityAssist: true,
			verticalSpeed: 0,
			lastLanding: null,
			landedElapsedS: 0,
			challengeTarget: null,
			challengeCompleted: false,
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
		expect(stallSpeedKnotsFor(false, 0)).toBe(50)
		expect(stallSpeedKnotsFor(true, 0)).toBe(46)
	})

	it('raises the stall angle when flaps are down', () => {
		const atStallAlpha: SimState = airborneState({ speed: 40, pitch: 0.3, verticalSpeed: 0 })
		const withFlapsUp = stepSim(atStallAlpha, input({ flapsDown: false, pitch: 1 }), 0.05, flatTerrain)
		const withFlapsDown = stepSim(atStallAlpha, input({ flapsDown: true, pitch: 1 }), 0.05, flatTerrain)
		expect(withFlapsUp.state.stalled).toBe(true)
		expect(withFlapsDown.state.stalled).toBe(false)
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

describe('stall by angle of attack', () => {
	it('stalls at high angle of attack even well above stall speed', () => {
		const highAlpha: SimState = airborneState({ speed: 60, pitch: 0.4, verticalSpeed: 0 })
		const result = stepSim(highAlpha, input({ pitch: 1 }), 0.05, flatTerrain)
		expect(result.events.some((event) => event.type === 'stalled')).toBe(true)
		expect(result.state.stalled).toBe(true)
	})

	it('drops the nose while stalled despite pitch-up input', () => {
		const highAlpha: SimState = airborneState({ speed: 35, pitch: 0.4, verticalSpeed: 0 })
		const { state } = stepMany(highAlpha, input({ pitch: 1 }), 0.35)
		expect(state.pitch).toBeLessThan(0.25)
	})

	it('does not stall at low airspeed when the nose is down', () => {
		const lowAndDown: SimState = airborneState({ speed: 20, pitch: -0.3, verticalSpeed: 0 })
		const { state, events } = stepMany(lowAndDown, input({ pitch: -1 }), 0.5)
		expect(events.some((event) => event.type === 'stalled')).toBe(false)
		expect(state.stalled).toBe(false)
	})

	it('recovers from a stall once the nose drops', () => {
		const highAlpha: SimState = airborneState({ speed: 60, pitch: 0.4, verticalSpeed: 0 })
		const { state, events } = stepMany(highAlpha, input({ pitch: 1 }), 2)
		expect(events.some((event) => event.type === 'stall-recovered')).toBe(true)
		expect(state.stalled).toBe(false)
	})

	it('stalls in a banked turn at a speed above the level stall speed', () => {
		const banked: SimState = airborneState({ speed: 30, pitch: 0.35, roll: 0.9, verticalSpeed: 0 })
		const result = stepSim(banked, input({ roll: 1 }), 0.05, flatTerrain)
		expect(result.state.stalled).toBe(true)
	})

	it('stalls sooner in a banked turn than level at the same speed and input', () => {
		const banked: SimState = airborneState({ speed: 28, pitch: 0.2, roll: 0.9, verticalSpeed: 0 })
		const level: SimState = airborneState({ speed: 28, pitch: 0.2, roll: 0, verticalSpeed: 0 })
		const bankedResult = stepMany(banked, input({ pitch: 1, roll: 1 }), 0.6)
		const levelResult = stepMany(level, input({ pitch: 1, roll: 1 }), 0.6)
		expect(bankedResult.state.stalled).toBe(true)
		expect(levelResult.state.stalled).toBe(false)
	})

	it('raises the stall speed in a banked turn', () => {
		expect(stallSpeedKnotsFor(false, Math.PI / 3)).toBeCloseTo(70.7, 0)
		expect(stallSpeedKnotsFor(false, 0.6)).toBeGreaterThan(50)
	})
})

describe('drag polar and thrust balance', () => {
	it('holds about 110 knots in level flight at about 70% throttle', () => {
		const cruise: SimState = airborneState({ speed: 110 * 0.514444, pitch: 0, verticalSpeed: 0, throttle: 0.7 })
		const { state } = stepMany(cruise, input({}), 3)
		expect(state.speed * (1 / 0.514444)).toBeGreaterThan(105)
		expect(state.speed * (1 / 0.514444)).toBeLessThan(115)
		expect(state.throttle).toBe(0.7)
		expect(Math.abs(state.verticalSpeed)).toBeLessThan(2)
		expect(state.position.y).toBeGreaterThan(80)
	})

	it('falls with airspeed: propeller thrust gains less at high speed', () => {
		const slow = stepSim(airborneState({ speed: 30, throttle: 1 }), input({}), 0.05, flatTerrain).state
		const fast = stepSim(airborneState({ speed: 90, throttle: 1 }), input({}), 0.05, flatTerrain).state
		expect(slow.speed - 30).toBeGreaterThan(fast.speed - 90)
	})

	it('speeds up at full throttle and slows at idle throttle in level flight', () => {
		const level: SimState = airborneState({ speed: 40, pitch: 0, verticalSpeed: 0, throttle: 1 })
		const full = stepMany(level, input({}), 2).state
		expect(full.speed).toBeGreaterThan(40)
		const idle = stepMany({ ...level, throttle: 0.1 }, input({}), 2).state
		expect(idle.speed).toBeLessThan(40)
	})
})

describe('speed caps', () => {
	it('hard-caps speed at 163 knots', () => {
		const overspeed: SimState = airborneState({ speed: 84, throttle: 1 })
		const result = stepSim(overspeed, input({}), 0.05, flatTerrain)
		expect(result.state.speed).toBeLessThanOrEqual(163 * 0.514444)
	})

	it('soft-cap drag brings speed down from above 140 knots', () => {
		const fast: SimState = airborneState({ speed: 78, throttle: 1 })
		const { state } = stepMany(fast, input({}), 1)
		expect(state.speed).toBeLessThan(78)
		expect(state.speed).toBeLessThan(140 * 0.514444 + 2)
	})
})

describe('Stability Assist', () => {
	it('levels pitch and roll faster when enabled than when off', () => {
		const tilted: SimState = airborneState({ pitch: 0.4, roll: -0.4 })
		const assisted = stepMany(tilted, input({ stabilityAssist: true }), 0.3).state
		const unassisted = stepMany(tilted, input({ stabilityAssist: false }), 0.3).state
		expect(Math.abs(assisted.pitch)).toBeLessThan(Math.abs(unassisted.pitch))
		expect(Math.abs(assisted.roll)).toBeLessThan(Math.abs(unassisted.roll))
	})

	it('holds attitude when inputs are released with Stability Assist off', () => {
		const tilted: SimState = airborneState({ pitch: 0.2, roll: -0.3 })
		const { state } = stepMany(tilted, input({ stabilityAssist: false }), 0.3)
		expect(state.pitch).toBeCloseTo(0.2, 5)
		expect(state.roll).toBeCloseTo(-0.3, 5)
	})

	it('weakens while inputs are partially deflected', () => {
		const tilted: SimState = airborneState({ pitch: 0.4, roll: 0 })
		const assisted = stepMany(tilted, input({ stabilityAssist: true, pitch: 0.5 }), 0.6).state
		const unassisted = stepMany(tilted, input({ stabilityAssist: false, pitch: 0.5 }), 0.6).state
		expect(assisted.pitch).toBeLessThan(unassisted.pitch)
	})

	it('defaults to on and can be switched off', () => {
		expect(createInitialState(flatTerrain).stabilityAssist).toBe(true)
		const off = stepSim(airborneState(), input({ stabilityAssist: false }), 0.05, flatTerrain).state
		expect(off.stabilityAssist).toBe(false)
		const backOn = stepSim(off, input({ stabilityAssist: true }), 0.05, flatTerrain).state
		expect(backOn.stabilityAssist).toBe(true)
	})
})

describe('ground effect', () => {
	it('retains more speed near the ground than high above it', () => {
		const low: SimState = airborneState({ position: { x: 0, y: 1, z: 0 }, speed: 30, pitch: 0.15, throttle: 0.1 })
		const high: SimState = airborneState({ position: { x: 0, y: 100, z: 0 }, speed: 30, pitch: 0.15, throttle: 0.1 })
		const lowResult = stepMany(low, input({}), 0.3).state
		const highResult = stepMany(high, input({}), 0.3).state
		expect(lowResult.speed).toBeGreaterThan(highResult.speed)
	})

	it('makes flares float: sink is less near the ground', () => {
		const low: SimState = airborneState({ position: { x: 0, y: 1, z: 0 }, speed: 30, pitch: 0, throttle: 0.1 })
		const high: SimState = airborneState({ position: { x: 0, y: 100, z: 0 }, speed: 30, pitch: 0, throttle: 0.1 })
		const lowResult = stepMany(low, input({}), 0.3).state
		const highResult = stepMany(high, input({}), 0.3).state
		expect(lowResult.verticalSpeed).toBeGreaterThan(highResult.verticalSpeed)
	})
})

describe('landing', () => {
	it('returns to the ground when altitude reaches terrain', () => {
		const descending = gentleLanding()
		const { state, events } = stepUntilLanding(descending, input({ pitch: 0.5 }))
		expect(state.onGround).toBe(true)
		expect(state.position.y).toBe(0)
		expect(events.some((event) => event.type === 'landed')).toBe(true)
	})

	it('reports the Landing sink rate, Strip, and rating on landing', () => {
		const descending = gentleLanding()
		const { events } = stepUntilLanding(descending, input({ pitch: 0.5 }))
		const landed = events.find((event) => event.type === 'landed')
		expect(landed).toBeDefined()
		if (landed && landed.type === 'landed') {
			expect(landed.sinkRateMps).toBeLessThan(0)
			expect(landed.sinkRateMps).toBeGreaterThan(-5)
			expect(landed.stripId).toBe('main')
			expect(['Perfect', 'Good']).toContain(landed.rating)
		}
	})
})

describe('landing rules', () => {
	it('recognises a landing on each Grass Strip by proximity', () => {
		for (const strip of GRASS_STRIPS) {
			const { events } = stepUntilLanding(gentleLanding({ position: { x: strip.x, y: 0.4, z: strip.z } }), input({ pitch: 0.5 }))
			const landed = events.find((event) => event.type === 'landed')
			expect(landed).toBeDefined()
			if (landed && landed.type === 'landed') {
				expect(landed.stripId).toBe(strip.id)
			}
		}
	})

	it('rates a landing away from every Strip as an Open Field landing rated Hard', () => {
		const { state, events } = stepUntilLanding(gentleLanding({ position: { x: 200, y: 0.4, z: 200 } }), input({ pitch: 0.5 }))
		const landed = events.find((event) => event.type === 'landed')
		expect(landed).toBeDefined()
		if (landed && landed.type === 'landed') {
			expect(landed.stripId).toBeNull()
			expect(landed.rating).toBe('Hard')
		}
		expect(state.phase).toBe('landed')
		expect(state.lastLanding?.stripId).toBeNull()
		expect(state.lastLanding?.rating).toBe('Hard')
	})

	it('crashes on a hard ground impact and resets to the Main Strip', () => {
		const hard = airborneState({ position: { x: 0, y: 0.5, z: 0 }, speed: 30, pitch: -0.3, verticalSpeed: -6, throttle: 0.7 })
		const { state, events } = stepUntilLanding(hard, input({ pitch: -1 }))
		const crashed = events.find((event) => event.type === 'crashed')
		expect(crashed).toBeDefined()
		if (crashed && crashed.type === 'crashed') {
			expect(crashed.reason).toBe('hard-impact')
		}
		expect(state.phase).toBe('ground')
		expect(state.position).toEqual({ x: 0, y: 0, z: 150 })
		expect(state.speed).toBe(0)
		expect(state.throttle).toBe(0.1)
		expect(state.lastLanding).toBeNull()
	})

	it('crashes when stalled into the ground and resets to the Main Strip', () => {
		const stalled = airborneState({ position: { x: 0, y: 0.4, z: 0 }, speed: 35, pitch: 0.4, verticalSpeed: -4, throttle: 0.7 })
		const { state, events } = stepUntilLanding(stalled, input({ pitch: 1 }))
		const crashed = events.find((event) => event.type === 'crashed')
		expect(crashed).toBeDefined()
		if (crashed && crashed.type === 'crashed') {
			expect(crashed.reason).toBe('stall')
		}
		expect(state.phase).toBe('ground')
		expect(state.position).toEqual({ x: 0, y: 0, z: 150 })
		expect(state.speed).toBe(0)
		expect(state.throttle).toBe(0.1)
		expect(state.lastLanding).toBeNull()
	})

	it('shows the Landing Rating in the landed phase before resetting to the Main Strip', () => {
		const landed = stepUntilLanding(gentleLanding(), input({ pitch: 0.5 }))
		expect(landed.state.phase).toBe('landed')
		expect(landed.state.lastLanding).not.toBeNull()
		const waiting = stepMany(landed.state, idleInput, 2)
		expect(waiting.state.phase).toBe('landed')
		expect(waiting.state.lastLanding).not.toBeNull()
		const reset = stepMany(waiting.state, idleInput, 2)
		expect(reset.state.phase).toBe('ground')
		expect(reset.state.position.x).toBe(0)
		expect(reset.state.speed).toBeLessThan(1)
		expect(reset.state.lastLanding).toBeNull()
	})

	it('resets from the landed phase with R', () => {
		const landed = stepUntilLanding(gentleLanding(), input({ pitch: 0.5 })).state
		expect(landed.phase).toBe('landed')
		const { state, events } = stepSim(landed, input({ reset: true }), 0.05, flatTerrain)
		expect(events.some((event) => event.type === 'reset')).toBe(true)
		expect(state.phase).toBe('ground')
		expect(state.lastLanding).toBeNull()
	})

	it('resets from approach with R', () => {
		const approaching = airborneState({ position: { x: 0, y: 20, z: 0 }, speed: 30, pitch: -0.1, verticalSpeed: -2 })
		const { state, events } = stepSim(approaching, input({ reset: true }), 0.05, flatTerrain)
		expect(events.some((event) => event.type === 'reset')).toBe(true)
		expect(state.phase).toBe('ground')
		expect(state.position).toEqual({ x: 0, y: 0, z: 150 })
	})

	it('reports approach when low and descending, then airborne again when climbing', () => {
		const descending = stepSim(airborneState({ position: { x: 0, y: 20, z: 0 }, speed: 30, pitch: -0.1, verticalSpeed: -2 }), idleInput, 0.05, flatTerrain)
		expect(descending.state.phase).toBe('approach')
		const climbing = stepSim(airborneState({ position: { x: 0, y: 20, z: 0 }, speed: 30, pitch: 0.2, verticalSpeed: 2 }), idleInput, 0.05, flatTerrain)
		expect(climbing.state.phase).toBe('airborne')
	})
})

describe('landing tuning playtest with default wind', () => {
	it('earns Perfect on a flared approach from a shallow descent', () => {
		const { events } = stepUntilLanding(gentleLanding({ verticalSpeed: -2 }), input({ pitch: 0.5 }))
		const landed = events.find((event) => event.type === 'landed')
		expect(landed).toMatchObject({ type: 'landed', stripId: 'main', rating: 'Perfect' })
	})

	it('earns only Good for the same descent without a Flare', () => {
		const { events } = stepUntilLanding(gentleLanding({ verticalSpeed: -2 }), input({ pitch: 0 }))
		const landed = events.find((event) => event.type === 'landed')
		expect(landed).toMatchObject({ type: 'landed', stripId: 'main', rating: 'Good' })
	})

	it('lets a Flare rescue a steep descent from Hard to Good', () => {
		const flared = stepUntilLanding(gentleLanding({ verticalSpeed: -4 }), input({ pitch: 0.5 }))
		const unflared = stepUntilLanding(gentleLanding({ verticalSpeed: -4 }), input({ pitch: 0 }))
		expect(flared.events.find((event) => event.type === 'landed')).toMatchObject({ rating: 'Good' })
		expect(unflared.events.find((event) => event.type === 'landed')).toMatchObject({ rating: 'Hard' })
	})

	it('still crashes a very steep unflared descent above the hard-impact threshold', () => {
		const { events } = stepUntilLanding(gentleLanding({ verticalSpeed: -5.2 }), input({ pitch: 0 }))
		expect(events.some((event) => event.type === 'crashed' && event.reason === 'hard-impact')).toBe(true)
	})

	it('keeps a flared landing on the Main Strip despite wind drift', () => {
		const { state, events } = stepUntilLanding(gentleLanding({ verticalSpeed: -2 }), input({ pitch: 0.5 }))
		expect(events.some((event) => event.type === 'landed' && event.stripId === 'main')).toBe(true)
		expect(Math.abs(state.position.x)).toBeLessThan(30)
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
		for (let elapsed = 0; elapsed < 4 && !crashed; elapsed += 0.1) {
			const result = stepSim(current, input({ pitch: -1 }), 0.1, seaTerrain)
			current = result.state
			crashed = result.events.some((event) => event.type === 'crashed')
		}
		expect(crashed).toBe(true)
		expect(current.phase).toBe('ground')
		expect(current.position).toEqual({ x: 0, y: 0, z: 150 })
		expect(current.speed).toBe(0)
		expect(current.lastLanding).toBeNull()
	})
})
