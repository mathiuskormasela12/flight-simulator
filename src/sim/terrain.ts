import type { TerrainHeight } from './types'

export const MAIN_STRIP = {
	x: 0,
	z: 0,
	length: 400,
	width: 24,
	startZ: 150,
} as const

export const ISLAND_RADIUS = 900

function hillHeight(x: number, z: number): number {
	return (
		8 +
		3.5 * Math.sin(x * 0.008 + 1.3) * Math.cos(z * 0.007 - 0.6) +
		1.8 * Math.sin(x * 0.021 - 0.4) * Math.sin(z * 0.017 + 2.1)
	)
}

export function distanceFromMainStrip(x: number, z: number): number {
	const dx = Math.max(Math.abs(x - MAIN_STRIP.x) - MAIN_STRIP.width / 2, 0)
	const dz = Math.max(Math.abs(z - MAIN_STRIP.z) - MAIN_STRIP.length / 2, 0)
	return Math.hypot(dx, dz)
}

function onMainStrip(x: number, z: number, margin: number): boolean {
	return Math.abs(x - MAIN_STRIP.x) <= MAIN_STRIP.width / 2 + margin && Math.abs(z - MAIN_STRIP.z) <= MAIN_STRIP.length / 2 + margin
}

export const islandTerrainHeight: TerrainHeight = (x, z) => {
	if (onMainStrip(x, z, 0)) {
		return 0
	}
	const distanceFromStrip = distanceFromMainStrip(x, z)
	if (distanceFromStrip < 30) {
		const t = distanceFromStrip / 30
		const smooth = t * t * (3 - 2 * t)
		return hillHeight(x, z) * smooth * 0.5
	}
	const distance = Math.hypot(x, z)
	if (distance >= ISLAND_RADIUS) {
		return -6
	}
	const falloff = Math.max(0, 1 - Math.max(0, distance - ISLAND_RADIUS * 0.6) / (ISLAND_RADIUS * 0.4))
	return hillHeight(x, z) * falloff + -6 * (1 - falloff)
}
