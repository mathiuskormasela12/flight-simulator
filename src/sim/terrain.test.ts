import { describe, expect, it } from 'vitest'
import { distanceFromStrip, GRASS_STRIPS, islandTerrainHeight, MAIN_STRIP, STRIPS } from './terrain'

describe('islandTerrainHeight', () => {
	it('is flat at zero across the Main Strip', () => {
		expect(islandTerrainHeight(MAIN_STRIP.x, MAIN_STRIP.startZ ?? 150)).toBe(0)
		expect(islandTerrainHeight(MAIN_STRIP.x, -MAIN_STRIP.length / 2)).toBe(0)
		expect(islandTerrainHeight(MAIN_STRIP.width / 2, 0)).toBe(0)
	})

	it('rises above sea level on the island', () => {
		let peak = -Infinity
		for (let x = -800; x <= 800; x += 50) {
			for (let z = -800; z <= 800; z += 50) {
				peak = Math.max(peak, islandTerrainHeight(x, z))
			}
		}
		expect(peak).toBeGreaterThan(2)
	})

	it('defines one Main Strip and two Grass Strips', () => {
		expect(STRIPS).toHaveLength(3)
		expect(GRASS_STRIPS).toHaveLength(2)
		expect(STRIPS[0]).toBe(MAIN_STRIP)
		expect(STRIPS.slice(1)).toEqual(GRASS_STRIPS)
	})

	it('keeps every Strip on a flattened pad', () => {
		for (const strip of STRIPS) {
			const padHeight = islandTerrainHeight(strip.x, strip.z)
			const localToWorld = (localX: number, localZ: number): [number, number] => [
				strip.x + localX * Math.cos(strip.rotation) - localZ * Math.sin(strip.rotation),
				strip.z + localX * Math.sin(strip.rotation) + localZ * Math.cos(strip.rotation),
			]
			const samples = [
				localToWorld(0, 0),
				localToWorld(0, strip.length / 2),
				localToWorld(0, -strip.length / 2),
				localToWorld(-strip.width / 2, 0),
				localToWorld(strip.width / 2, 0),
				localToWorld(0, strip.length / 4),
			]
			for (const [x, z] of samples) {
				expect(islandTerrainHeight(x, z)).toBe(padHeight)
			}
		}
	})

	it('is flat along a rotated Grass Strip', () => {
		const strip = GRASS_STRIPS[0]
		const padHeight = islandTerrainHeight(strip.x, strip.z)
		expect(islandTerrainHeight(strip.x + strip.length / 2, strip.z)).toBe(padHeight)
		expect(islandTerrainHeight(strip.x - strip.length / 2, strip.z)).toBe(padHeight)
	})

	it('rises off each flattened pad', () => {
		for (const strip of STRIPS) {
			const padHeight = islandTerrainHeight(strip.x, strip.z)
			let maxDeviation = 0
			for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
				const x = strip.x + Math.cos(angle) * (strip.length / 2 + 45)
				const z = strip.z + Math.sin(angle) * (strip.length / 2 + 45)
				maxDeviation = Math.max(maxDeviation, Math.abs(islandTerrainHeight(x, z) - padHeight))
			}
			expect(maxDeviation).toBeGreaterThan(0.5)
		}
	})

	it('measures distance from a Strip rectangle', () => {
		const strip = GRASS_STRIPS[0]
		expect(distanceFromStrip(strip.x, strip.z, strip)).toBe(0)
		const beyondEnd = strip.length / 2 + 10
		expect(
			distanceFromStrip(
				strip.x - beyondEnd * Math.sin(strip.rotation),
				strip.z + beyondEnd * Math.cos(strip.rotation),
				strip,
			),
		).toBe(10)
	})

	it('falls below sea level far from the island', () => {
		expect(islandTerrainHeight(1200, 0)).toBeLessThan(0)
		expect(islandTerrainHeight(0, -1200)).toBeLessThan(0)
	})
})
