import { ALTITUDE_HALF_WINDOW_FEET, altitudeTicks } from './tapeTicks'
import { VerticalTape } from './VerticalTape'

type Props = {
	valueFeet: number
}

export function AltitudeTape({ valueFeet }: Props) {
	return (
		<VerticalTape
			ticks={altitudeTicks(valueFeet)}
			currentValue={valueFeet}
			halfWindow={ALTITUDE_HALF_WINDOW_FEET}
			title="FEET"
			unit="ALTITUDE"
			formatMajor={(value) => value.toLocaleString()}
			formatCurrent={(value) => value.toLocaleString()}
		/>
	)
}
