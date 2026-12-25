import { islandTerrainHeight, MAIN_STRIP } from './terrain'
import type { ControlInput, SimEvent, SimResult, SimState, TerrainHeight } from './types'

const IDLE_THROTTLE = 0.1
const THROTTLE_UP_RATE = 1.5
const THROTTLE_DOWN_RATE = 0.8
const ROTATION_SPEED_MPS = 28.3
const STALL_SPEED_MPS = 25.7
const MAX_THRUST_ACCEL = 22
const THRUST_FALLOFF_SPEED_MPS = 110
const MAX_PITCH_RAD = 0.55
const MAX_ROLL_RAD = 0.9
const PITCH_RATE_RAD_S = 1.5
const ROLL_RATE_RAD_S = 2
const LEVEL_RATE_RAD_S = 0.9
const TURN_RATE_RAD_S = 1.5
const GROUND_STEER_RATE_RAD_S = 0.5
const ROLLING_RESISTANCE_MPS2 = 2.5
const BRAKE_ACCEL_MPS2 = 12
const MAX_DT_S = 0.05

export function createInitialState(terrainHeight: TerrainHeight = islandTerrainHeight): SimState {
	const x = MAIN_STRIP.x
	const z = MAIN_STRIP.startZ
	return {
		position: { x, y: terrainHeight(x, z), z },
		speed: 0,
		pitch: 0,
		roll: 0,
		yaw: 0,
		throttle: IDLE_THROTTLE,
		phase: 'ground',
		onGround: true,
	}
}

function moveTowards(current: number, target: number, maxDelta: number): number {
	if (current < target) {
		return Math.min(target, current + maxDelta)
	}
	return Math.max(target, current - maxDelta)
}

function dragAccel(speed: number): number {
	return 0.002 * speed * speed + 0.01 * speed
}

export function stepSim(state: SimState, input: ControlInput, dtRaw: number, terrainHeight: TerrainHeight): SimResult {
	if (input.reset) {
		return { state: createInitialState(terrainHeight), events: [{ type: 'reset' }] }
	}
	const dt = Math.min(Math.max(dtRaw, 0), MAX_DT_S)
	if (dt === 0) {
		return { state, events: [] }
	}
	const events: SimEvent[] = []
	let throttle = state.throttle
	if (input.throttleUp) {
		throttle = Math.min(1, throttle + THROTTLE_UP_RATE * dt)
	} else if (input.throttleDown) {
		throttle = Math.max(IDLE_THROTTLE, throttle - THROTTLE_DOWN_RATE * dt)
	}
	const onGround = state.onGround
	const pitchTarget = onGround && state.speed < ROTATION_SPEED_MPS ? 0 : input.pitch * MAX_PITCH_RAD
	const rollTarget = onGround ? 0 : input.roll * MAX_ROLL_RAD
	const pitch = moveTowards(state.pitch, pitchTarget, PITCH_RATE_RAD_S * dt)
	const roll = moveTowards(state.roll, rollTarget, ROLL_RATE_RAD_S * dt)
	let pitchAdjusted = pitch
	let rollAdjusted = roll
	if (!onGround && input.pitch === 0) {
		pitchAdjusted = moveTowards(pitch, 0, LEVEL_RATE_RAD_S * dt * 0.5)
	}
	if (!onGround && input.roll === 0) {
		rollAdjusted = moveTowards(roll, 0, LEVEL_RATE_RAD_S * dt * 0.5)
	}
	let yaw = state.yaw
	if (onGround) {
		if (input.roll !== 0 && state.speed > 0.5) {
			yaw += input.roll * GROUND_STEER_RATE_RAD_S * Math.min(1, state.speed / 8) * dt
		}
	} else {
		yaw += Math.sin(rollAdjusted) * TURN_RATE_RAD_S * dt
	}
	const thrust = throttle * MAX_THRUST_ACCEL * Math.max(0, 1 - state.speed / THRUST_FALLOFF_SPEED_MPS)
	let accel = thrust - dragAccel(state.speed)
	if (onGround) {
		accel -= ROLLING_RESISTANCE_MPS2
		if (input.brake) {
			accel -= BRAKE_ACCEL_MPS2
		}
	}
	let speed = Math.max(0, state.speed + accel * dt)
	let phase: SimState['phase'] = state.phase
	let ground = onGround
	if (onGround && speed >= ROTATION_SPEED_MPS && input.pitch > 0.3) {
		ground = false
		phase = 'airborne'
		events.push({ type: 'liftoff' })
	} else if (onGround) {
		phase = state.phase === 'landed' && speed < 1 ? 'ground' : state.phase === 'landed' ? 'landed' : speed > 0.5 ? 'takeoff-roll' : 'ground'
	}
	let verticalSpeed = 0
	if (!ground) {
		verticalSpeed = speed * Math.sin(pitchAdjusted)
		if (speed < STALL_SPEED_MPS) {
			verticalSpeed -= (STALL_SPEED_MPS - speed) * 0.5
		}
	}
	const cosPitch = Math.cos(pitchAdjusted)
	const forwardX = Math.sin(yaw) * cosPitch
	const forwardZ = -Math.cos(yaw) * cosPitch
	const nextX = state.position.x + forwardX * speed * dt
	const nextZ = state.position.z + forwardZ * speed * dt
	let nextPosition = {
		x: nextX,
		y: ground ? terrainHeight(nextX, nextZ) : state.position.y + verticalSpeed * dt,
		z: nextZ,
	}
	if (!ground) {
		const groundHeight = terrainHeight(nextPosition.x, nextPosition.z)
		if (nextPosition.y <= groundHeight) {
			if (groundHeight < -1) {
				return { state: createInitialState(terrainHeight), events: [{ type: 'crashed', reason: 'sea' }] }
			}
			ground = true
			phase = 'landed'
			nextPosition = { x: nextPosition.x, y: groundHeight, z: nextPosition.z }
			events.push({ type: 'landed', sinkRateMps: verticalSpeed, speedKnots: speed / 0.514444 })
		}
	}
	return {
		state: {
			position: nextPosition,
			speed,
			pitch: ground ? 0 : pitchAdjusted,
			roll: ground ? 0 : rollAdjusted,
			yaw,
			throttle,
			phase,
			onGround: ground,
		},
		events,
	}
}
