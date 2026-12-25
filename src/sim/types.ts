export const MPS_PER_KNOT = 0.514444

export type FlightPhase = 'ground' | 'takeoff-roll' | 'airborne' | 'landed'

export type Vec3 = {
	x: number
	y: number
	z: number
}

export type SimState = {
	position: Vec3
	speed: number
	pitch: number
	roll: number
	yaw: number
	throttle: number
	phase: FlightPhase
	onGround: boolean
	flapsDown: boolean
}

export type ControlInput = {
	pitch: number
	roll: number
	throttleUp: boolean
	throttleDown: boolean
	brake: boolean
	reset: boolean
	flapsDown: boolean
}

export type TerrainHeight = (x: number, z: number) => number

export type SimEvent =
	| { type: 'liftoff' }
	| { type: 'landed'; sinkRateMps: number; speedKnots: number }
	| { type: 'crashed'; reason: 'sea' }
	| { type: 'reset' }

export type SimResult = {
	state: SimState
	events: SimEvent[]
}
