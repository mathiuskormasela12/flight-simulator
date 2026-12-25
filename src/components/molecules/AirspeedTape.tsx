import { AIRSPEED_HALF_WINDOW_KNOTS, airspeedTicks } from './tapeTicks'
import { VerticalTape } from './VerticalTape'

type Props = {
	valueKnots: number
	hardCapKnots: number
}

export function AirspeedTape({ valueKnots, hardCapKnots }: Props) {
	return (
		<VerticalTape
			ticks={airspeedTicks(valueKnots, hardCapKnots)}
			currentValue={valueKnots}
			halfWindow={AIRSPEED_HALF_WINDOW_KNOTS}
			title="KIAS"
			unit="KNOTS"
			formatMajor={(value) => String(value)}
			formatCurrent={(value) => String(value)}
		/>
	)
}
