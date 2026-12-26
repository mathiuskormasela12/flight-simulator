import { describe, expect, it } from 'vitest'
import { deriveHudSnapshot } from './hud'
import { STRIPS } from './terrain'
import type { SimState } from './types'

function state(patch: Partial<SimState> = {}): SimState {
	return {
		position: { x: 0, y: 100, z: 0 },
		speed: 25.7222,
		pitch: 0.1,
		roll: -0.2,
		yaw: Math.PI / 2,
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

describe('deriveHudSnapshot', () => {
	it('converts airspeed to knots and altitude to feet', () => {
		const snapshot = deriveHudSnapshot(state())
		expect(snapshot.airspeedKnots).toBe(50)
		expect(snapshot.altitudeFeet).toBe(328)
	})

	it('converts pitch and roll to degrees and yaw to a 0-360 heading', () => {
		const snapshot = deriveHudSnapshot(state())
		expect(snapshot.pitchDeg).toBe(6)
		expect(snapshot.rollDeg).toBe(-11)
		expect(snapshot.headingDeg).toBe(90)
	})

	it('wraps a negative heading back into 0-360', () => {
		const snapshot = deriveHudSnapshot(state({ yaw: -Math.PI / 2 }))
		expect(snapshot.headingDeg).toBe(270)
	})

	it('passes throttle, phase and ground state through', () => {
		const snapshot = deriveHudSnapshot(state({ throttle: 0.1, phase: 'ground', onGround: true }))
		expect(snapshot.throttle).toBe(0.1)
		expect(snapshot.phase).toBe('ground')
		expect(snapshot.onGround).toBe(true)
	})

	it('warns about stall only when airborne and slow', () => {
		expect(deriveHudSnapshot(state({ speed: 25.7222 })).stallWarning).toBe(true)
		expect(deriveHudSnapshot(state({ speed: 40 })).stallWarning).toBe(false)
		expect(deriveHudSnapshot(state({ speed: 20, onGround: true })).stallWarning).toBe(false)
	})

	it('warns about three knots above the flap-adjusted stall speed', () => {
		expect(deriveHudSnapshot(state({ speed: 47 * 0.514444, flapsDown: true })).stallWarning).toBe(true)
		expect(deriveHudSnapshot(state({ speed: 50 * 0.514444, flapsDown: true })).stallWarning).toBe(false)
		expect(deriveHudSnapshot(state({ speed: 52 * 0.514444, roll: 0 })).stallWarning).toBe(true)
		expect(deriveHudSnapshot(state({ speed: 53 * 0.514444, roll: 0 })).stallWarning).toBe(false)
	})

	it('warns when stalled even above stall speed', () => {
		expect(deriveHudSnapshot(state({ speed: 60, stalled: true })).stallWarning).toBe(true)
	})

	it('warns on overspeed at the soft cap', () => {
		expect(deriveHudSnapshot(state({ speed: 138 * 0.514444 })).overspeedWarning).toBe(true)
		expect(deriveHudSnapshot(state({ speed: 110 * 0.514444 })).overspeedWarning).toBe(false)
	})

	it('raises the stall speed in a banked turn', () => {
		expect(deriveHudSnapshot(state({ roll: 0.5 })).stallKnots).toBe(53)
		expect(deriveHudSnapshot(state({ roll: 0 })).stallKnots).toBe(50)
	})

	it('passes Stability Assist state through', () => {
		expect(deriveHudSnapshot(state({ stabilityAssist: false })).stabilityAssist).toBe(false)
	})

	it('exposes the hard cap, flaps state and stall speed for the current configuration', () => {
		expect(deriveHudSnapshot(state()).hardCapKnots).toBe(163)
		expect(deriveHudSnapshot(state()).flapsDown).toBe(false)
		expect(deriveHudSnapshot(state({ roll: 0 })).stallKnots).toBe(50)
		expect(deriveHudSnapshot(state({ roll: 0, flapsDown: true })).stallKnots).toBe(46)
	})

	it('converts vertical speed to feet per minute', () => {
		expect(deriveHudSnapshot(state({ verticalSpeed: 5 })).verticalSpeedFpm).toBe(984)
		expect(deriveHudSnapshot(state({ verticalSpeed: -2.54 })).verticalSpeedFpm).toBe(-500)
		expect(deriveHudSnapshot(state({ verticalSpeed: 0 })).verticalSpeedFpm).toBe(0)
	})
})

describe('deriveHudSnapshot challenge', () => {
	it('exposes no challenge when there is no target', () => {
		const snapshot = deriveHudSnapshot(state())
		expect(snapshot.challenge).toBeNull()
		expect(snapshot.challengeCompleted).toBe(false)
	})

	it('exposes the target label, relative bearing and distance', () => {
		const grass1 = STRIPS.find((strip) => strip.id === 'grass-1')
		expect(grass1).toBeDefined()
		const snapshot = deriveHudSnapshot(state({ position: { x: grass1?.x ?? 0, y: 100, z: (grass1?.z ?? 0) + 200 }, yaw: 0, challengeTarget: 'grass-1' }))
		expect(snapshot.challenge).toEqual({ stripId: 'grass-1', label: 'Grass Strip 1', relativeBearingDeg: 0, distanceM: 200 })
	})

	it('passes the completed flag through', () => {
		expect(deriveHudSnapshot(state({ challengeTarget: 'main', challengeCompleted: true })).challengeCompleted).toBe(true)
	})
})

describe('deriveHudSnapshot last landing', () => {
	it('exposes the last landing with a display name', () => {
		const snapshot = deriveHudSnapshot(state({
			phase: 'landed',
			onGround: true,
			lastLanding: { stripId: 'grass-2', rating: 'Good', sinkRateMps: -3.4, speedKnots: 58 },
		}))
		expect(snapshot.phase).toBe('landed')
		expect(snapshot.lastLanding).toEqual({ stripLabel: 'Grass Strip 2', rating: 'Good', sinkRateMps: -3.4, speedKnots: 58 })
	})

	it('labels an Open Field landing and passes null when there is no landing yet', () => {
		expect(deriveHudSnapshot(state({ lastLanding: { stripId: null, rating: 'Hard', sinkRateMps: -3, speedKnots: 55 } })).lastLanding?.stripLabel).toBe('Open Field')
		expect(deriveHudSnapshot(state()).lastLanding).toBeNull()
	})
})
