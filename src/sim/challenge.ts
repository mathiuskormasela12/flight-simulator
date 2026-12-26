import { stripDisplayName } from './landing'
import { STRIPS } from './terrain'
import type { StripDefinition } from './terrain'
import type { LandingRating, StripId, Vec3 } from './types'

export const CHALLENGE_STRIP_ORDER: readonly StripId[] = STRIPS.map((strip) => strip.id)

export function nextChallengeTarget(current: StripId | null): StripId {
	if (current === null) {
		return CHALLENGE_STRIP_ORDER[0]
	}
	const index = CHALLENGE_STRIP_ORDER.indexOf(current)
	return CHALLENGE_STRIP_ORDER[(index + 1) % CHALLENGE_STRIP_ORDER.length]
}

export function challengeStrip(stripId: StripId | null): StripDefinition | null {
	if (stripId === null) {
		return null
	}
	return STRIPS.find((strip) => strip.id === stripId) ?? null
}

export function isChallengeComplete(target: StripId | null, stripId: StripId | null, rating: LandingRating): boolean {
	return target !== null && stripId === target && (rating === 'Good' || rating === 'Perfect')
}

export type ChallengeMarker = {
	stripId: StripId
	label: string
	relativeBearingDeg: number
	distanceM: number
}

function toDegrees360(radians: number): number {
	return ((radians * 180) / Math.PI + 360) % 360
}

function normalizeRelativeBearing(degrees: number): number {
	const wrapped = ((degrees + 180) % 360 + 360) % 360 - 180
	return wrapped === -180 ? 180 : wrapped
}

export function challengeMarker(state: { position: Vec3; yaw: number; challengeTarget: StripId | null }): ChallengeMarker | null {
	const strip = challengeStrip(state.challengeTarget)
	if (strip === null) {
		return null
	}
	const dx = strip.x - state.position.x
	const dz = strip.z - state.position.z
	const bearingDeg = toDegrees360(Math.atan2(dx, -dz))
	const headingDeg = toDegrees360(state.yaw)
	return {
		stripId: strip.id,
		label: stripDisplayName(strip.id),
		relativeBearingDeg: normalizeRelativeBearing(bearingDeg - headingDeg),
		distanceM: Math.round(Math.hypot(dx, dz)),
	}
}
