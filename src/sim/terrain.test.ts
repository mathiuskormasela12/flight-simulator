import { describe, expect, it } from 'vitest'
import { islandTerrainHeight, MAIN_STRIP } from './terrain'

describe('islandTerrainHeight', () => {
	it('is flat at zero across the Main Strip', () => {
		expect(islandTerrainHeight(MAIN_STRIP.x, MAIN_STRIP.startZ)).toBe(0)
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

	it('falls below sea level far from the island', () => {
		expect(islandTerrainHeight(1200, 0)).toBeLessThan(0)
		expect(islandTerrainHeight(0, -1200)).toBeLessThan(0)
	})
})
