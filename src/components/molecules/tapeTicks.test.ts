import { describe, expect, it } from 'vitest'
import { airspeedTicks, altitudeTicks, headingTicks, pitchLadderTicks, ROLL_TICKS } from './tapeTicks'

describe('airspeedTicks', () => {
	it('shows a 60-knot window in 5-knot steps with 10-knot majors', () => {
		const ticks = airspeedTicks(100, 163)
		expect(ticks.map((tick) => tick.value)).toEqual([70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130])
		expect(ticks.filter((tick) => tick.major).map((tick) => tick.value)).toEqual([70, 80, 90, 100, 110, 120, 130])
		expect(ticks.every((tick) => !tick.red)).toBe(true)
	})

	it('never goes below zero knots', () => {
		expect(airspeedTicks(10, 163).map((tick) => tick.value)).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40])
	})

	it('marks ticks at or above the hard cap red', () => {
		const ticks = airspeedTicks(160, 163)
		expect(ticks.find((tick) => tick.value === 160)?.red).not.toBe(true)
		expect(ticks.find((tick) => tick.value === 165)?.red).toBe(true)
		expect(ticks.find((tick) => tick.value === 190)?.red).toBe(true)
	})
})

describe('altitudeTicks', () => {
	it('shows a 600-foot window in 20-foot steps with 100-foot majors', () => {
		const ticks = altitudeTicks(500)
		expect(ticks.map((tick) => tick.value)).toEqual([200, 220, 240, 260, 280, 300, 320, 340, 360, 380, 400, 420, 440, 460, 480, 500, 520, 540, 560, 580, 600, 620, 640, 660, 680, 700, 720, 740, 760, 780, 800])
		expect(ticks.filter((tick) => tick.major).map((tick) => tick.value)).toEqual([200, 300, 400, 500, 600, 700, 800])
	})

	it('keeps the window anchored when the value is not a tick', () => {
		const ticks = altitudeTicks(328)
		expect(ticks[0]?.value).toBe(40)
		expect(ticks.at(-1)?.value).toBe(620)
	})
})

describe('headingTicks', () => {
	it('spans a 140-degree arc in 10-degree steps centred on the heading', () => {
		const ticks = headingTicks(90)
		expect(ticks).toHaveLength(15)
		expect(ticks[0]).toMatchObject({ offsetDeg: -70, value: 20 })
		expect(ticks.at(-1)).toMatchObject({ offsetDeg: 70, value: 160 })
		expect(ticks.find((tick) => tick.offsetDeg === 0)).toMatchObject({ value: 90, label: 'E' })
	})

	it('wraps around north and labels the cardinals', () => {
		const ticks = headingTicks(0)
		expect(ticks.find((tick) => tick.offsetDeg === -70)?.value).toBe(290)
		expect(ticks.find((tick) => tick.offsetDeg === 0)).toMatchObject({ value: 0, label: 'N' })
		expect(ticks.find((tick) => tick.offsetDeg === 90)?.value).toBeUndefined()
		expect(ticks.find((tick) => tick.offsetDeg === 40)?.value).toBe(40)
		expect(headingTicks(270).find((tick) => tick.offsetDeg === 0)?.label).toBe('W')
	})

	it('labels east and south at their headings', () => {
		expect(headingTicks(90).find((tick) => tick.offsetDeg === 0)?.label).toBe('E')
		expect(headingTicks(180).find((tick) => tick.offsetDeg === 0)?.label).toBe('S')
	})
})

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
		expect(ticks).toHaveLength(33)
		expect(ticks).not.toContain(3.75)
		expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
		expect(ticks[0]).toBe(-60)
		expect(ticks.at(-1)).toBe(60)
	})
})

describe('ROLL_TICKS', () => {
	it('lists the G1000 roll tick angles', () => {
		expect(ROLL_TICKS).toEqual([10, 20, 30, 45, 60])
	})
})
