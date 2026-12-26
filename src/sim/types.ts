export const MPS_PER_KNOT = 0.514444

export type FlightPhase = 'ground' | 'takeoff-roll' | 'airborne' | 'approach' | 'landed'

export type LandingRating = 'Perfect' | 'Good' | 'Hard'

export type StripId = 'main' | 'grass-1' | 'grass-2'

export type LastLanding = {
	stripId: StripId | null
	rating: LandingRating
	sinkRateMps: number
	speedKnots: number
}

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
	stalled: boolean
	stabilityAssist: boolean
	verticalSpeed: number
	lastLanding: LastLanding | null
	landedElapsedS: number
	challengeTarget: StripId | null
	challengeCompleted: boolean
}

export type ControlInput = {
	pitch: number
	roll: number
	throttleUp: boolean
	throttleDown: boolean
	brake: boolean
	reset: boolean
	flapsDown: boolean
	stabilityAssist: boolean
	cycleChallengeTarget: boolean
	selectChallengeTarget: StripId | null
}

export type TerrainHeight = (x: number, z: number) => number

export type Wind = {
	x: number
	z: number
}

export type SimEvent =
	| { type: 'liftoff' }
	| { type: 'stalled' }
	| { type: 'stall-recovered' }
	| { type: 'landed'; stripId: StripId | null; rating: LandingRating; sinkRateMps: number; speedKnots: number }
	| { type: 'crashed'; reason: 'sea' | 'hard-impact' | 'stall' }
	| { type: 'reset' }
	| { type: 'challenge-target'; stripId: StripId }
	| { type: 'challenge-completed'; stripId: StripId; rating: LandingRating }

export type SimResult = {
	state: SimState
	events: SimEvent[]
}
