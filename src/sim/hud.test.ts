import { describe, expect, it } from 'vitest'
import { deriveHudSnapshot } from './hud'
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
})
