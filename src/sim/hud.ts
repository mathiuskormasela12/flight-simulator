import { challengeMarker } from './challenge'
import type { ChallengeMarker } from './challenge'
import { stripDisplayName } from './landing'
import { MPS_PER_KNOT } from './types'
import type { FlightPhase, LandingRating, SimState } from './types'
import { HARD_CAP_KNOTS, SOFT_CAP_KNOTS, stallSpeedKnotsFor } from './sim'

export const KNOTS_PER_MPS = 1 / MPS_PER_KNOT
export const FEET_PER_METER = 3.28084
export const STALL_WARNING_MARGIN_KNOTS = 3
export const FPM_PER_MPS = 196.85

export type HudSnapshot = {
	airspeedKnots: number
	altitudeFeet: number
	pitchDeg: number
	rollDeg: number
	headingDeg: number
	throttle: number
	phase: FlightPhase
	onGround: boolean
	stallWarning: boolean
	overspeedWarning: boolean
	stabilityAssist: boolean
	flapsDown: boolean
	verticalSpeedFpm: number
	hardCapKnots: number
	stallKnots: number
	lastLanding: { stripLabel: string; rating: LandingRating; sinkRateMps: number; speedKnots: number } | null
	challenge: ChallengeMarker | null
	challengeCompleted: boolean
}

function toDegrees(radians: number): number {
	return Math.round((radians * 180) / Math.PI)
}

export function deriveHudSnapshot(state: SimState): HudSnapshot {
	const airspeedKnots = Math.round(state.speed * KNOTS_PER_MPS)
	const airspeedKnotsUnrounded = state.speed * KNOTS_PER_MPS
	const stallKnots = stallSpeedKnotsFor(state.flapsDown, state.roll)
	return {
		airspeedKnots,
		altitudeFeet: Math.round(state.position.y * FEET_PER_METER),
		pitchDeg: toDegrees(state.pitch),
		rollDeg: toDegrees(state.roll),
		headingDeg: ((toDegrees(state.yaw) % 360) + 360) % 360,
		throttle: state.throttle,
		phase: state.phase,
		onGround: state.onGround,
		stallWarning: !state.onGround && (state.stalled || airspeedKnotsUnrounded < stallKnots + STALL_WARNING_MARGIN_KNOTS),
		overspeedWarning: !state.onGround && airspeedKnotsUnrounded >= SOFT_CAP_KNOTS,
		stabilityAssist: state.stabilityAssist,
		flapsDown: state.flapsDown,
		verticalSpeedFpm: Math.round(state.verticalSpeed * FPM_PER_MPS),
		hardCapKnots: HARD_CAP_KNOTS,
		stallKnots: Math.round(stallKnots),
		lastLanding: state.lastLanding
			? { stripLabel: stripDisplayName(state.lastLanding.stripId), rating: state.lastLanding.rating, sinkRateMps: state.lastLanding.sinkRateMps, speedKnots: state.lastLanding.speedKnots }
			: null,
		challenge: challengeMarker(state),
		challengeCompleted: state.challengeCompleted,
	}
}
