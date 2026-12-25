export type TapeTick = {
	value: number
	major: boolean
	red?: boolean
}

export type HeadingTick = {
	value: number
	offsetDeg: number
	major: boolean
	label: string | null
}

export const ROLL_TICKS: readonly number[] = [10, 20, 30, 45, 60]

const HEADING_LABELS: Record<number, string> = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }

function windowedTicks(current: number, halfWindow: number, step: number, majorStep: number, isRed: (value: number) => boolean): TapeTick[] {
	const first = Math.ceil((current - halfWindow) / step) * step
	const last = Math.floor((current + halfWindow) / step) * step
	const ticks: TapeTick[] = []
	for (let value = first; value <= last; value += step) {
		const tick: TapeTick = { value, major: value % majorStep === 0 }
		if (isRed(value)) {
			tick.red = true
		}
		ticks.push(tick)
	}
	return ticks
}

export function airspeedTicks(currentKnots: number, hardCapKnots: number): TapeTick[] {
	const ticks = windowedTicks(currentKnots, 30, 5, 10, (value) => value >= hardCapKnots)
	return ticks.filter((tick) => tick.value >= 0)
}

export function altitudeTicks(currentFeet: number): TapeTick[] {
	return windowedTicks(currentFeet, 300, 20, 100, () => false)
}

export function headingTicks(currentHeadingDeg: number): HeadingTick[] {
	const ticks: HeadingTick[] = []
	for (let offsetDeg = -70; offsetDeg <= 70; offsetDeg += 10) {
		const value = ((currentHeadingDeg + offsetDeg) % 360 + 360) % 360
		ticks.push({
			value,
			offsetDeg,
			major: value % 30 === 0,
			label: HEADING_LABELS[value] ?? (value % 30 === 0 ? String(value) : null),
		})
	}
	return ticks
}

export function pitchLadderTicks(): number[] {
	const ticks = new Set<number>()
	for (let deg = -60; deg <= 60; deg += 10) {
		ticks.add(deg)
	}
	for (let deg = -55; deg <= 55; deg += 5) {
		ticks.add(deg)
	}
	for (const deg of [-17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5]) {
		ticks.add(deg)
	}
	return [...ticks].sort((a, b) => a - b)
}
