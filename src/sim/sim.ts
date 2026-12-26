import { isChallengeComplete, nextChallengeTarget } from './challenge'
import { APPROACH_ALTITUDE_M, HARD_IMPACT_SINK_MPS, LANDED_DISPLAY_S, nearestStrip, rateLanding } from './landing'
import { islandTerrainHeight, MAIN_STRIP } from './terrain'
import { DEFAULT_WIND } from './wind'
import { MPS_PER_KNOT } from './types'
import type { ControlInput, FlightPhase, LastLanding, SimEvent, SimResult, SimState, StripId, TerrainHeight, Wind } from './types'

const IDLE_THROTTLE = 0.1
const THROTTLE_UP_RATE = 1.5
const THROTTLE_DOWN_RATE = 0.8
const ROTATION_SPEED_MPS = 28.3
const GRAVITY_MPS2 = 9.81

const STALL_SPEED_KNOTS = 50
const STALL_SPEED_FLAPS_DOWN_KNOTS = 46
const CL_MAX = 1.6
const CL_MAX_FLAPS_DOWN = 1.85
const CL_ZERO_ALPHA = 0.2
const STALL_ALPHA_RAD = 0.28
const STALL_ALPHA_FLAPS_DOWN_RAD = 0.32
const CD_ZERO_LIFT = 0.03
const INDUCED_DRAG_FACTOR = 0.04
const DRAG_SCALE = 0.1134
const MAX_THRUST_ACCEL = 26
const THRUST_FALLOFF_SPEED_MPS = 180
export const SOFT_CAP_KNOTS = 137.5
const SOFT_CAP_DRAG = 2
export const HARD_CAP_KNOTS = 163
const GROUND_EFFECT_HEIGHT_M = 3
const GROUND_EFFECT_REDUCTION = 0.6
const GROUND_EFFECT_LIFT_BOOST = 0.3
const VERTICAL_DAMPING = 0.15
const MAX_VERTICAL_SPEED_MPS = 30
const POST_STALL_DROP_SLOPE = 2
const POST_STALL_CL_FLOOR = 0.4
const STALL_HYSTERESIS_RAD = 0.1
const MIN_COS_ROLL = 0.3
const MAX_PITCH_RAD = 0.55
const MAX_ROLL_RAD = 0.9
const PITCH_RATE_RAD_S = 0.6
const ROLL_RATE_RAD_S = 2
const TURN_RATE_RAD_S = 1.5
const GROUND_STEER_RATE_RAD_S = 0.5
const ROLLING_RESISTANCE_MPS2 = 2.5
const BRAKE_ACCEL_MPS2 = 12
const STALL_NOSE_DROP_RAD = -0.35
const STABILITY_PITCH_RATE_RAD_S = 1.4
const STABILITY_ROLL_RATE_RAD_S = 3.5
const STABILITY_TARGET_PULL = 0.3
const MAX_DT_S = 0.05

export function createInitialState(terrainHeight: TerrainHeight = islandTerrainHeight): SimState {
	const x = MAIN_STRIP.x
	const z = MAIN_STRIP.startZ ?? MAIN_STRIP.z + MAIN_STRIP.length / 2 - 50
	return {
		position: { x, y: terrainHeight(x, z), z },
		speed: 0,
		pitch: 0,
		roll: 0,
		yaw: 0,
		throttle: IDLE_THROTTLE,
		phase: 'ground',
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
}

function initialStatePreservingChallenge(terrainHeight: TerrainHeight, challengeTarget: StripId | null): SimState {
	return { ...createInitialState(terrainHeight), challengeTarget, challengeCompleted: false }
}

function moveTowardsDamped(current: number, target: number, maxDelta: number): number {
	const delta = target - current
	const step = maxDelta * Math.min(1, Math.max(0.25, Math.abs(delta) * 2.5))
	return current + Math.sign(delta) * Math.min(Math.abs(delta), step)
}

export function stallSpeedKnotsFor(flapsDown: boolean, roll: number): number {
	const base = flapsDown ? STALL_SPEED_FLAPS_DOWN_KNOTS : STALL_SPEED_KNOTS
	return base / Math.sqrt(Math.max(MIN_COS_ROLL, Math.cos(roll)))
}

function stallAlphaFor(flapsDown: boolean): number {
	return flapsDown ? STALL_ALPHA_FLAPS_DOWN_RAD : STALL_ALPHA_RAD
}

function clMaxFor(flapsDown: boolean): number {
	return flapsDown ? CL_MAX_FLAPS_DOWN : CL_MAX
}

function stallSpeedMpsFor(flapsDown: boolean): number {
	return stallSpeedKnotsFor(flapsDown, 0) * MPS_PER_KNOT
}

function liftCoefficient(alpha: number, flapsDown: boolean): number {
	const clMax = clMaxFor(flapsDown)
	const stallAlpha = stallAlphaFor(flapsDown)
	if (alpha <= stallAlpha) {
		const slope = (clMax - CL_ZERO_ALPHA) / stallAlpha
		return Math.max(0.05, CL_ZERO_ALPHA + slope * alpha)
	}
	return clMax * Math.max(POST_STALL_CL_FLOOR, 1 - (alpha - stallAlpha) * POST_STALL_DROP_SLOPE)
}

function flightPathAngle(verticalSpeed: number, speed: number): number {
	return Math.atan2(verticalSpeed, Math.max(1, speed))
}

function groundEffectProximity(heightAboveGround: number): number {
	return Math.max(0, 1 - Math.max(0, heightAboveGround) / GROUND_EFFECT_HEIGHT_M)
}

function dragAccel(speed: number, cl: number, heightAboveGround: number, airborne: boolean): number {
	const proximity = airborne ? groundEffectProximity(heightAboveGround) : 0
	const induced = INDUCED_DRAG_FACTOR * cl * cl * (1 - GROUND_EFFECT_REDUCTION * proximity)
	return DRAG_SCALE * speed * speed * (CD_ZERO_LIFT + induced)
}

function groundPhase(speed: number): 'ground' | 'takeoff-roll' {
	if (speed > 0.5) {
		return 'takeoff-roll'
	}
	return 'ground'
}

function crash(terrainHeight: TerrainHeight, reason: 'sea' | 'hard-impact' | 'stall', challengeTarget: StripId | null): SimResult {
	return { state: initialStatePreservingChallenge(terrainHeight, challengeTarget), events: [{ type: 'crashed', reason }] }
}

export function stepSim(state: SimState, input: ControlInput, dtRaw: number, terrainHeight: TerrainHeight, wind: Wind = DEFAULT_WIND): SimResult {
	if (input.reset) {
		return { state: initialStatePreservingChallenge(terrainHeight, state.challengeTarget), events: [{ type: 'reset' }] }
	}
	const dt = Math.min(Math.max(dtRaw, 0), MAX_DT_S)
	if (dt === 0) {
		return { state, events: [] }
	}
	const events: SimEvent[] = []
	let challengeTarget = state.challengeTarget
	let challengeCompleted = state.challengeCompleted
	const selectedTarget = input.selectChallengeTarget ?? (input.cycleChallengeTarget ? nextChallengeTarget(challengeTarget) : null)
	if (selectedTarget !== null) {
		challengeTarget = selectedTarget
		challengeCompleted = false
		events.push({ type: 'challenge-target', stripId: challengeTarget })
	}
	if (state.phase === 'landed') {
		const landedElapsedS = state.landedElapsedS + dt
		if (landedElapsedS >= LANDED_DISPLAY_S) {
			events.push({ type: 'reset' })
			return { state: initialStatePreservingChallenge(terrainHeight, challengeTarget), events }
		}
		return { state: { ...state, landedElapsedS, challengeTarget, challengeCompleted }, events }
	}
	let throttle = state.throttle
	if (input.throttleUp) {
		throttle = Math.min(1, throttle + THROTTLE_UP_RATE * dt)
	} else if (input.throttleDown) {
		throttle = Math.max(IDLE_THROTTLE, throttle - THROTTLE_DOWN_RATE * dt)
	}
	const onGround = state.onGround
	const flapsDown = input.flapsDown
	const stabilityAssist = input.stabilityAssist
	const stallAlpha = stallAlphaFor(flapsDown)
	const stallSpeedMps = stallSpeedMpsFor(flapsDown)
	let pitchTarget = input.pitch * MAX_PITCH_RAD
	let rollTarget = onGround ? 0 : input.roll * MAX_ROLL_RAD
	if (!onGround) {
		if (stabilityAssist) {
			const deflection = Math.max(Math.abs(input.pitch), Math.abs(input.roll))
			const assist = 1 - deflection
			pitchTarget *= 1 - STABILITY_TARGET_PULL * assist
			rollTarget *= 1 - STABILITY_TARGET_PULL * assist
		} else {
			if (input.pitch === 0) {
				pitchTarget = state.pitch
			}
			if (input.roll === 0) {
				rollTarget = state.roll
			}
		}
	}
	const pitchRate = !onGround && input.pitch === 0 && stabilityAssist ? STABILITY_PITCH_RATE_RAD_S : PITCH_RATE_RAD_S
	const rollRate = !onGround && input.roll === 0 && stabilityAssist ? STABILITY_ROLL_RATE_RAD_S : ROLL_RATE_RAD_S
	const preliminaryPitch = moveTowardsDamped(state.pitch, pitchTarget, pitchRate * dt)
	const preliminaryAlpha = preliminaryPitch - flightPathAngle(state.verticalSpeed, state.speed)
	const stalled = !onGround && (preliminaryAlpha > stallAlpha || (state.stalled && preliminaryAlpha > stallAlpha - STALL_HYSTERESIS_RAD))
	if (stalled && !state.stalled) {
		events.push({ type: 'stalled' })
	}
	if (!stalled && state.stalled && !onGround) {
		events.push({ type: 'stall-recovered' })
	}
	const pitch = stalled ? moveTowardsDamped(state.pitch, STALL_NOSE_DROP_RAD, PITCH_RATE_RAD_S * dt) : preliminaryPitch
	const roll = moveTowardsDamped(state.roll, rollTarget, rollRate * dt)
	let yaw = state.yaw
	if (onGround) {
		if (input.roll !== 0 && state.speed > 0.5) {
			yaw += input.roll * GROUND_STEER_RATE_RAD_S * Math.min(1, state.speed / 8) * dt
		}
	} else {
		yaw += Math.sin(roll) * TURN_RATE_RAD_S * dt
	}
	const alpha = pitch - flightPathAngle(state.verticalSpeed, state.speed)
	const cl = liftCoefficient(alpha, flapsDown)
	const heightAboveGround = state.position.y - terrainHeight(state.position.x, state.position.z)
	const thrust = throttle * MAX_THRUST_ACCEL * Math.max(0, 1 - state.speed / THRUST_FALLOFF_SPEED_MPS)
	let accel = thrust - dragAccel(state.speed, cl, heightAboveGround, !onGround)
	if (!onGround && state.speed > SOFT_CAP_KNOTS * MPS_PER_KNOT) {
		accel -= SOFT_CAP_DRAG * (state.speed - SOFT_CAP_KNOTS * MPS_PER_KNOT)
	}
	if (onGround) {
		accel -= ROLLING_RESISTANCE_MPS2
		if (input.brake) {
			accel -= BRAKE_ACCEL_MPS2
		}
	}
	const speedUnclamped = Math.max(0, state.speed + accel * dt)
	let speed = onGround ? speedUnclamped : Math.min(speedUnclamped, HARD_CAP_KNOTS * MPS_PER_KNOT)
	let phase: FlightPhase = state.phase
	let ground = onGround
	let liftoff = false
	if (onGround && speed >= ROTATION_SPEED_MPS && input.pitch > 0.3) {
		ground = false
		liftoff = true
		phase = 'airborne'
		events.push({ type: 'liftoff' })
	} else if (onGround) {
		phase = groundPhase(speed)
	}
	let verticalSpeed = state.verticalSpeed
	if (liftoff) {
		verticalSpeed = speed * Math.sin(pitch)
	}
	if (!ground) {
		const liftBoost = 1 + GROUND_EFFECT_LIFT_BOOST * groundEffectProximity(state.position.y - terrainHeight(state.position.x, state.position.z))
		const liftRatio = (cl / clMaxFor(flapsDown)) * (speed / stallSpeedMps) ** 2 * liftBoost
		const verticalAccel = GRAVITY_MPS2 * (liftRatio * Math.cos(roll) - 1) - VERTICAL_DAMPING * verticalSpeed
		verticalSpeed = Math.max(-MAX_VERTICAL_SPEED_MPS, Math.min(MAX_VERTICAL_SPEED_MPS, verticalSpeed + verticalAccel * dt))
	}
	const gamma = flightPathAngle(verticalSpeed, speed)
	const cosGamma = Math.cos(gamma)
	const nextX = state.position.x + Math.sin(yaw) * speed * cosGamma * dt + (state.onGround ? 0 : wind.x * dt)
	const nextZ = state.position.z + -Math.cos(yaw) * speed * cosGamma * dt + (state.onGround ? 0 : wind.z * dt)
	let nextPosition = {
		x: nextX,
		y: ground ? terrainHeight(nextX, nextZ) : state.position.y + verticalSpeed * dt,
		z: nextZ,
	}
	if (liftoff) {
		const groundHeight = terrainHeight(nextPosition.x, nextPosition.z)
		if (nextPosition.y < groundHeight) {
			nextPosition = { ...nextPosition, y: groundHeight }
		}
	} else if (!ground) {
		const groundHeight = terrainHeight(nextPosition.x, nextPosition.z)
		if (verticalSpeed < 0 && nextPosition.y <= groundHeight) {
			if (groundHeight < -1) {
				return crash(terrainHeight, 'sea', challengeTarget)
			}
			if (stalled) {
				return crash(terrainHeight, 'stall', challengeTarget)
			}
			if (Math.abs(verticalSpeed) > HARD_IMPACT_SINK_MPS) {
				return crash(terrainHeight, 'hard-impact', challengeTarget)
			}
			const found = nearestStrip(nextPosition.x, nextPosition.z)
			const rating = rateLanding({
				sinkRateMps: verticalSpeed,
				pitch,
				pitchInput: input.pitch,
				stripDistanceM: found?.distanceM ?? null,
			})
			const lastLanding: LastLanding = {
				stripId: found?.strip.id ?? null,
				rating,
				sinkRateMps: verticalSpeed,
				speedKnots: speed / MPS_PER_KNOT,
			}
			ground = true
			phase = 'landed'
			nextPosition = { x: nextPosition.x, y: groundHeight, z: nextPosition.z }
			events.push({ type: 'landed', ...lastLanding })
			if (lastLanding.stripId !== null && isChallengeComplete(challengeTarget, lastLanding.stripId, lastLanding.rating)) {
				challengeCompleted = true
				events.push({ type: 'challenge-completed', stripId: lastLanding.stripId, rating: lastLanding.rating })
			}
			speed = 0
			verticalSpeed = 0
			return {
				state: { ...state, position: nextPosition, speed: 0, pitch: 0, roll: 0, phase, onGround: true, stalled: false, verticalSpeed: 0, lastLanding, landedElapsedS: 0, challengeTarget, challengeCompleted },
				events,
			}
		}
	}
	if (!ground) {
		phase = heightAboveGround <= APPROACH_ALTITUDE_M && verticalSpeed < 0 ? 'approach' : 'airborne'
	}
	return {
		state: {
			position: nextPosition,
			speed,
			pitch: ground ? 0 : pitch,
			roll: ground ? 0 : roll,
			yaw,
			throttle,
			phase,
			onGround: ground,
			flapsDown,
			stalled: ground ? false : stalled,
			stabilityAssist,
			verticalSpeed: ground ? 0 : verticalSpeed,
			lastLanding: state.lastLanding,
			landedElapsedS: state.landedElapsedS,
			challengeTarget,
			challengeCompleted,
		},
		events,
	}
}
