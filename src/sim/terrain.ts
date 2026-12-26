import type { StripId, TerrainHeight } from './types'

export type StripDefinition = {
	id: StripId
	name: 'Main Strip' | 'Grass Strip'
	paved: boolean
	x: number
	z: number
	length: number
	width: number
	rotation: number
	startZ?: number
}

export const MAIN_STRIP: StripDefinition = {
	id: 'main',
	name: 'Main Strip',
	paved: true,
	x: 0,
	z: 0,
	length: 400,
	width: 24,
	rotation: 0,
	startZ: 150,
}

export const GRASS_STRIPS: readonly StripDefinition[] = [
	{ id: 'grass-1', name: 'Grass Strip', paved: false, x: -450, z: -350, length: 260, width: 18, rotation: Math.PI / 2 },
	{ id: 'grass-2', name: 'Grass Strip', paved: false, x: 520, z: 380, length: 260, width: 18, rotation: -0.5 },
]

export const STRIPS: readonly StripDefinition[] = [MAIN_STRIP, ...GRASS_STRIPS]

export const ISLAND_RADIUS = 900

function hillHeight(x: number, z: number): number {
	return (
		8 +
		3.5 * Math.sin(x * 0.008 + 1.3) * Math.cos(z * 0.007 - 0.6) +
		1.8 * Math.sin(x * 0.021 - 0.4) * Math.sin(z * 0.017 + 2.1)
	)
}

function stripPadHeight(strip: StripDefinition): number {
	return strip.paved ? 0 : hillHeight(strip.x, strip.z)
}

function stripLocalCoordinates(strip: StripDefinition, x: number, z: number): { localX: number; localZ: number } {
	const dx = x - strip.x
	const dz = z - strip.z
	const cos = Math.cos(strip.rotation)
	const sin = Math.sin(strip.rotation)
	return {
		localX: dx * cos - dz * sin,
		localZ: dx * sin + dz * cos,
	}
}

export function distanceFromStrip(x: number, z: number, strip: StripDefinition): number {
	const { localX, localZ } = stripLocalCoordinates(strip, x, z)
	const dx = Math.max(Math.abs(localX) - strip.width / 2, 0)
	const dz = Math.max(Math.abs(localZ) - strip.length / 2, 0)
	return Math.hypot(dx, dz)
}

export function distanceFromMainStrip(x: number, z: number): number {
	return distanceFromStrip(x, z, MAIN_STRIP)
}

function smoothstep(t: number): number {
	return t * t * (3 - 2 * t)
}

export const islandTerrainHeight: TerrainHeight = (x, z) => {
	for (const strip of STRIPS) {
		const distanceFromPad = distanceFromStrip(x, z, strip)
		if (distanceFromPad === 0) {
			return stripPadHeight(strip)
		}
		if (distanceFromPad < 30) {
			const padHeight = stripPadHeight(strip)
			return padHeight + (hillHeight(x, z) - padHeight) * smoothstep(distanceFromPad / 30)
		}
	}
	const distance = Math.hypot(x, z)
	if (distance >= ISLAND_RADIUS) {
		return -6
	}
	const falloff = Math.max(0, 1 - Math.max(0, distance - ISLAND_RADIUS * 0.6) / (ISLAND_RADIUS * 0.4))
	return hillHeight(x, z) * falloff + -6 * (1 - falloff)
}
