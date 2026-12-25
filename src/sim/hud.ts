import type { FlightPhase, SimState } from './types'

export const KNOTS_PER_MPS = 1 / 0.514444
export const FEET_PER_METER = 3.28084
export const STALL_SPEED_KNOTS = 50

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

export function deriveHudSnapshot(state: SimState): HudSnapshot {
	const airspeedKnots = Math.round(state.speed * KNOTS_PER_MPS)
	return {
		airspeedKnots,
		altitudeFeet: Math.round(state.position.y * FEET_PER_METER),
		pitchDeg: Math.round((state.pitch * 180) / Math.PI),
		rollDeg: Math.round((state.roll * 180) / Math.PI),
		headingDeg: ((Math.round((state.yaw * 180) / Math.PI) % 360) + 360) % 360,
		throttle: state.throttle,
		phase: state.phase,
		onGround: state.onGround,
		stallWarning: !state.onGround && airspeedKnots < STALL_SPEED_KNOTS + 3,
	}
}
