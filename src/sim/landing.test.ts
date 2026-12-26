import { describe, expect, it } from 'vitest'
import { LANDING_RADIUS_M, nearestStrip, rateLanding } from './landing'
import { GRASS_STRIPS, MAIN_STRIP } from './terrain'

describe('rateLanding', () => {
	it('rates a gentle flared landing on the Strip as Perfect', () => {
		expect(rateLanding({ sinkRateMps: -1.5, pitch: 0.3, pitchInput: 1, stripDistanceM: 0 })).toBe('Perfect')
	})

	it('counts a nose-up attitude as a Flare even without pitch input', () => {
		expect(rateLanding({ sinkRateMps: -2, pitch: 0.2, pitchInput: 0, stripDistanceM: 0 })).toBe('Perfect')
	})

	it('rates a moderate sink rate as Good', () => {
		expect(rateLanding({ sinkRateMps: -3, pitch: 0.3, pitchInput: 1, stripDistanceM: 0 })).toBe('Good')
	})

	it('rates a gentle landing without a Flare as Good', () => {
		expect(rateLanding({ sinkRateMps: -1, pitch: 0, pitchInput: 0, stripDistanceM: 0 })).toBe('Good')
	})

	it('rates a landing far from the Strip centre as Good, not Perfect', () => {
		expect(rateLanding({ sinkRateMps: -1, pitch: 0.3, pitchInput: 1, stripDistanceM: 20 })).toBe('Good')
	})

	it('rates a sink rate above the Good threshold as Hard', () => {
		expect(rateLanding({ sinkRateMps: -4.5, pitch: 0.3, pitchInput: 1, stripDistanceM: 0 })).toBe('Hard')
	})

	it('counts a nose-up input as a Flare even when the attitude is level', () => {
		expect(rateLanding({ sinkRateMps: -1, pitch: 0, pitchInput: 0.5, stripDistanceM: 0 })).toBe('Perfect')
	})

	it('keeps the Good boundary at 4 m/s and the Perfect boundary at 2.75 m/s', () => {
		expect(rateLanding({ sinkRateMps: -4, pitch: 0.3, pitchInput: 1, stripDistanceM: 0 })).toBe('Good')
		expect(rateLanding({ sinkRateMps: -2.75, pitch: 0.3, pitchInput: 1, stripDistanceM: 5 })).toBe('Perfect')
		expect(rateLanding({ sinkRateMps: -2.8, pitch: 0.3, pitchInput: 1, stripDistanceM: 0 })).toBe('Good')
		expect(rateLanding({ sinkRateMps: -2.5, pitch: 0.3, pitchInput: 1, stripDistanceM: 6 })).toBe('Good')
	})

	it('rates every Open Field landing as Hard', () => {
		expect(rateLanding({ sinkRateMps: -1, pitch: 0.3, pitchInput: 1, stripDistanceM: null })).toBe('Hard')
	})
})

describe('nearestStrip', () => {
	it('finds the Main Strip at its centre', () => {
		const found = nearestStrip(MAIN_STRIP.x, MAIN_STRIP.z)
		expect(found?.strip).toBe(MAIN_STRIP)
		expect(found?.distanceM).toBe(0)
	})

	it('finds each Grass Strip at its centre', () => {
		for (const strip of GRASS_STRIPS) {
			expect(nearestStrip(strip.x, strip.z)?.strip).toBe(strip)
		}
	})

	it('finds a Strip just beyond its end within the landing radius', () => {
		const found = nearestStrip(MAIN_STRIP.x, MAIN_STRIP.length / 2 + 10)
		expect(found?.strip).toBe(MAIN_STRIP)
		expect(found?.distanceM).toBe(10)
	})

	it('finds a Strip exactly at the landing radius', () => {
		expect(nearestStrip(MAIN_STRIP.x, MAIN_STRIP.length / 2 + LANDING_RADIUS_M)?.strip).toBe(MAIN_STRIP)
	})

	it('returns null beyond the landing radius', () => {
		expect(nearestStrip(MAIN_STRIP.x, MAIN_STRIP.length / 2 + LANDING_RADIUS_M + 1)).toBeNull()
	})

	it('returns null for a landing away from every Strip', () => {
		expect(nearestStrip(200, 200)).toBeNull()
	})
})
