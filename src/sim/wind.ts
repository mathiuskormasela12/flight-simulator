import type { Wind } from './types'

export const WIND_SPEED_MPS = 4

export const DEFAULT_WIND: Wind = { x: WIND_SPEED_MPS, z: 0 }

export function windsockYaw(wind: Wind): number {
	return Math.atan2(-wind.z, wind.x)
}
