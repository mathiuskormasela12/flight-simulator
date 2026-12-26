import { describe, expect, it } from 'vitest'
import { MAX_PIXEL_RATIO } from './GameScene'

describe('render pixel ratio cap', () => {
	it('caps the pixel ratio at 2 so high-DPI displays do not blow up fill rate', () => {
		expect(MAX_PIXEL_RATIO).toBe(2)
		expect(MAX_PIXEL_RATIO).toBeLessThanOrEqual(2)
	})
})
