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

export const AIRSPEED_HALF_WINDOW_KNOTS = 30
export const ALTITUDE_HALF_WINDOW_FEET = 300
export const HEADING_HALF_ARC_DEG = 70

const HEADING_LABELS: Record<number, string> = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }

function windowedTicks(current: number, halfWindow: number, step: number, majorStep: number, isRed: (value: number) => boolean): TapeTick[] {
	const first = Math.floor((current - halfWindow) / step) * step
	const last = Math.ceil((current + halfWindow) / step) * step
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
	return windowedTicks(currentKnots, AIRSPEED_HALF_WINDOW_KNOTS, 5, 10, (value) => value >= hardCapKnots).filter((tick) => tick.value >= 0)
}

export function altitudeTicks(currentFeet: number): TapeTick[] {
	return windowedTicks(currentFeet, ALTITUDE_HALF_WINDOW_FEET, 20, 100, () => false)
}

export function headingTicks(currentHeadingDeg: number): HeadingTick[] {
	const ticks: HeadingTick[] = []
	for (let offsetDeg = -HEADING_HALF_ARC_DEG; offsetDeg <= HEADING_HALF_ARC_DEG; offsetDeg += 10) {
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
