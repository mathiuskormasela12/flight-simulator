import { MPS_PER_KNOT } from './types'
import type { FlightPhase, SimState } from './types'

export const KNOTS_PER_MPS = 1 / MPS_PER_KNOT
export const FEET_PER_METER = 3.28084
export const STALL_SPEED_KNOTS = 50
export const STALL_WARNING_MARGIN_KNOTS = 3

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
}

function toDegrees(radians: number): number {
	return Math.round((radians * 180) / Math.PI)
}

export function deriveHudSnapshot(state: SimState): HudSnapshot {
	const airspeedKnots = Math.round(state.speed * KNOTS_PER_MPS)
	return {
		airspeedKnots,
		altitudeFeet: Math.round(state.position.y * FEET_PER_METER),
		pitchDeg: toDegrees(state.pitch),
		rollDeg: toDegrees(state.roll),
		headingDeg: ((toDegrees(state.yaw) % 360) + 360) % 360,
		throttle: state.throttle,
		phase: state.phase,
		onGround: state.onGround,
		stallWarning: !state.onGround && airspeedKnots < STALL_SPEED_KNOTS + STALL_WARNING_MARGIN_KNOTS,
	}
}
