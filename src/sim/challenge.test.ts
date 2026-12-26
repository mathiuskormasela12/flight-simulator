import { describe, expect, it } from 'vitest'
import { applyLandingToRecords, DEFAULT_RECORDS } from '../state/records'
import { createInitialState, stepSim } from './sim'
import { challengeMarker, challengeStrip, isChallengeComplete, nextChallengeTarget } from './challenge'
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

function gentleLanding(patch: Partial<SimState> = {}): SimState {
	return airborneState({ position: { x: 0, y: 0.4, z: 0 }, speed: 30, pitch: 0, verticalSpeed: -3.5, throttle: 0.1, ...patch })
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

describe('nextChallengeTarget', () => {
	it('starts at the Main Strip when there is no target yet', () => {
		expect(nextChallengeTarget(null)).toBe('main')
	})

	it('cycles Main Strip, Grass Strip 1, Grass Strip 2, then back to Main Strip', () => {
		let target = nextChallengeTarget(null)
		expect(target).toBe('main')
		target = nextChallengeTarget(target)
		expect(target).toBe('grass-1')
		target = nextChallengeTarget(target)
		expect(target).toBe('grass-2')
		target = nextChallengeTarget(target)
		expect(target).toBe('main')
	})
})

describe('challengeStrip', () => {
	it('finds each Strip definition by id and returns null for no target', () => {
		expect(challengeStrip('main')?.id).toBe('main')
		expect(challengeStrip('grass-1')?.id).toBe('grass-1')
		expect(challengeStrip('grass-2')?.id).toBe('grass-2')
		expect(challengeStrip(null)).toBeNull()
	})
})

describe('isChallengeComplete', () => {
	it('completes on a Good or Perfect landing on the target Strip', () => {
		expect(isChallengeComplete('main', 'main', 'Good')).toBe(true)
		expect(isChallengeComplete('grass-1', 'grass-1', 'Perfect')).toBe(true)
	})

	it('does not complete on a Hard landing on the target Strip', () => {
		expect(isChallengeComplete('main', 'main', 'Hard')).toBe(false)
	})

	it('does not complete on a Good or Perfect landing on a different Strip', () => {
		expect(isChallengeComplete('main', 'grass-1', 'Perfect')).toBe(false)
		expect(isChallengeComplete('grass-2', 'main', 'Good')).toBe(false)
	})

	it('does not complete on an Open Field landing or with no target', () => {
		expect(isChallengeComplete('main', null, 'Good')).toBe(false)
		expect(isChallengeComplete(null, 'main', 'Perfect')).toBe(false)
	})
})

describe('challengeMarker', () => {
	it('returns null when there is no target', () => {
		expect(challengeMarker(airborneState())).toBeNull()
	})

	it('points straight ahead when the target is in front of the Skyhopper', () => {
		const marker = challengeMarker(airborneState({ position: { x: 0, y: 100, z: 200 }, yaw: 0, challengeTarget: 'main' }))
		expect(marker?.stripId).toBe('main')
		expect(marker?.label).toBe('Main Strip')
		expect(marker?.relativeBearingDeg).toBe(0)
		expect(marker?.distanceM).toBe(200)
	})

	it('points to the right when the target is to the right of the Skyhopper', () => {
		const marker = challengeMarker(airborneState({ position: { x: -100, y: 100, z: 0 }, yaw: 0, challengeTarget: 'main' }))
		expect(marker?.relativeBearingDeg).toBe(90)
	})

	it('points to the left when the target is to the left of the Skyhopper', () => {
		const marker = challengeMarker(airborneState({ position: { x: 100, y: 100, z: 0 }, yaw: 0, challengeTarget: 'main' }))
		expect(marker?.relativeBearingDeg).toBe(-90)
	})

	it('wraps relative bearing into -180 to 180', () => {
		const behind = challengeMarker(airborneState({ position: { x: 0, y: 100, z: -100 }, yaw: 0, challengeTarget: 'main' }))
		expect(behind?.relativeBearingDeg).toBe(180)
		const turned = challengeMarker(airborneState({ position: { x: 0, y: 100, z: 200 }, yaw: Math.PI, challengeTarget: 'main' }))
		expect(turned?.relativeBearingDeg).toBe(180)
	})
})

describe('challenge in the sim step', () => {
	it('starts with no target and cycles the target with the L input', () => {
		const initial = createInitialState(flatTerrain)
		expect(initial.challengeTarget).toBeNull()
		expect(initial.challengeCompleted).toBe(false)
		const first = stepSim(initial, input({ cycleChallengeTarget: true }), 0.05, flatTerrain)
		expect(first.state.challengeTarget).toBe('main')
		expect(first.events).toContainEqual({ type: 'challenge-target', stripId: 'main' })
		const second = stepSim(first.state, input({ cycleChallengeTarget: true }), 0.05, flatTerrain)
		expect(second.state.challengeTarget).toBe('grass-1')
		const third = stepSim(second.state, input({ cycleChallengeTarget: true }), 0.05, flatTerrain)
		expect(third.state.challengeTarget).toBe('grass-2')
		const fourth = stepSim(third.state, input({ cycleChallengeTarget: true }), 0.05, flatTerrain)
		expect(fourth.state.challengeTarget).toBe('main')
	})

	it('selects a target directly from the menu selection input', () => {
		const result = stepSim(createInitialState(flatTerrain), input({ selectChallengeTarget: 'grass-2' }), 0.05, flatTerrain)
		expect(result.state.challengeTarget).toBe('grass-2')
		expect(result.events).toContainEqual({ type: 'challenge-target', stripId: 'grass-2' })
	})

	it('completes the Challenge on a Good or Perfect landing on the target Strip', () => {
		const { state, events } = stepUntilLanding(gentleLanding({ challengeTarget: 'main' }), input({ pitch: 0.5 }))
		expect(events.some((event) => event.type === 'challenge-completed')).toBe(true)
		expect(state.challengeCompleted).toBe(true)
	})

	it('does not complete the Challenge on a landing on a different Strip', () => {
		const { state, events } = stepUntilLanding(gentleLanding({ challengeTarget: 'grass-1' }), input({ pitch: 0.5 }))
		expect(events.some((event) => event.type === 'landed')).toBe(true)
		expect(events.some((event) => event.type === 'challenge-completed')).toBe(false)
		expect(state.challengeCompleted).toBe(false)
	})

	it('does not complete the Challenge on a Hard landing on the target Strip', () => {
		const hard = airborneState({ position: { x: 0, y: 0.1, z: 0 }, speed: 30, pitch: 0, verticalSpeed: -4.1, throttle: 0.7, challengeTarget: 'main' })
		const { events } = stepUntilLanding(hard, input({ pitch: 0 }))
		const landed = events.find((event) => event.type === 'landed')
		expect(landed?.type).toBe('landed')
		if (landed?.type === 'landed') {
			expect(landed.rating).toBe('Hard')
		}
		expect(events.some((event) => event.type === 'challenge-completed')).toBe(false)
	})

	it('keeps the target across a reset but clears a completed flag', () => {
		const completed = stepUntilLanding(gentleLanding({ challengeTarget: 'main', challengeCompleted: true }), input({ pitch: 0.5 })).state
		const reset = stepSim(completed, input({ reset: true }), 0.05, flatTerrain)
		expect(reset.state.challengeTarget).toBe('main')
		expect(reset.state.challengeCompleted).toBe(false)
	})

	it('updates best rating and total Landings once for the completing landing', () => {
		const { events } = stepUntilLanding(gentleLanding({ challengeTarget: 'main' }), input({ pitch: 0.5 }))
		const landed = events.find((event) => event.type === 'landed')
		expect(landed).toBeDefined()
		if (landed?.type === 'landed') {
			const records = applyLandingToRecords(DEFAULT_RECORDS, landed.stripId, landed.rating)
			expect(records.totalLandings).toBe(1)
			expect(records.bestRatingByStrip.main).toBe(landed.rating)
		}
	})
})
