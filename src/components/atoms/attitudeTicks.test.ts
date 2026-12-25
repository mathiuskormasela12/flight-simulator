import { describe, expect, it } from 'vitest'
import { pitchLadderTicks, ROLL_TICKS } from './attitudeTicks'

describe('pitchLadderTicks', () => {
	it('uses 10-degree majors, 5-degree minors and 2.5-degree ticks inside 20 degrees', () => {
		const ticks = pitchLadderTicks()
		expect(ticks).toContain(0)
		expect(ticks).toContain(10)
		expect(ticks).toContain(15)
		expect(ticks).toContain(2.5)
		expect(ticks).toContain(17.5)
		expect(ticks).not.toContain(22.5)
		expect(ticks).not.toContain(-22.5)
		expect(ticks).not.toContain(3.75)
		expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
		expect(ticks[0]).toBe(-60)
		expect(ticks.at(-1)).toBe(60)
		expect(ticks).toHaveLength(33)
	})
})

describe('ROLL_TICKS', () => {
	it('lists the G1000 roll tick angles', () => {
		expect(ROLL_TICKS).toEqual([10, 20, 30, 45, 60])
	})
})
