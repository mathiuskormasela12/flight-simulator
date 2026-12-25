import { distanceFromStrip, STRIPS } from './terrain'
import type { StripDefinition } from './terrain'
import type { LandingRating } from './types'

export const LANDING_RADIUS_M = 30
export const PERFECT_SINK_MPS = 2.5
export const GOOD_SINK_MPS = 4
export const PERFECT_ALIGNMENT_M = 5
export const HARD_IMPACT_SINK_MPS = 5
export const LANDED_DISPLAY_S = 3
export const APPROACH_ALTITUDE_M = 30

export type LandingInput = {
	sinkRateMps: number
	pitch: number
	pitchInput: number
	stripDistanceM: number | null
}

export type NearestStrip = {
	strip: StripDefinition
	distanceM: number
}

export function nearestStrip(x: number, z: number, strips: readonly StripDefinition[] = STRIPS): NearestStrip | null {
	let best: NearestStrip | null = null
	for (const strip of strips) {
		const distanceM = distanceFromStrip(x, z, strip)
		if (distanceM <= LANDING_RADIUS_M && (best === null || distanceM < best.distanceM)) {
			best = { strip, distanceM }
		}
	}
	return best
}

function isFlare(pitch: number, pitchInput: number): boolean {
	return pitch >= 0.15 || pitchInput >= 0.5
}

export function rateLanding({ sinkRateMps, pitch, pitchInput, stripDistanceM }: LandingInput): LandingRating {
	if (stripDistanceM === null) {
		return 'Hard'
	}
	const sink = Math.abs(sinkRateMps)
	if (sink > GOOD_SINK_MPS) {
		return 'Hard'
	}
	if (sink <= PERFECT_SINK_MPS && isFlare(pitch, pitchInput) && stripDistanceM <= PERFECT_ALIGNMENT_M) {
		return 'Perfect'
	}
	return 'Good'
}

export function stripDisplayName(stripId: 'main' | 'grass-1' | 'grass-2' | null): string {
	if (stripId === 'main') {
		return 'Main Strip'
	}
	if (stripId === 'grass-1') {
		return 'Grass Strip 1'
	}
	if (stripId === 'grass-2') {
		return 'Grass Strip 2'
	}
	return 'Open Field'
}
