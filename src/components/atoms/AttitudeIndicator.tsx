import { pitchLadderTicks, ROLL_TICKS } from './attitudeTicks'

type Props = {
	pitchDeg: number
	rollDeg: number
	size?: number
}

const PX_PER_DEG = 2.2

function rollTickPosition(half: number, radius: number, angleDeg: number): { x1: number; y1: number; x2: number; y2: number } {
	const rad = (angleDeg * Math.PI) / 180
	return {
		x1: half + Math.sin(rad) * (radius - 10),
		y1: half - Math.cos(rad) * (radius - 10),
		x2: half + Math.sin(rad) * radius,
		y2: half - Math.cos(rad) * radius,
	}
}

export function AttitudeIndicator({ pitchDeg, rollDeg, size = 180 }: Props) {
	const half = size / 2
	const horizonY = half + pitchDeg * PX_PER_DEG
	const radius = half - 8
	return (
		<svg
			width={size}
			height={size}
			viewBox={`0 0 ${size} ${size}`}
			className="overflow-hidden rounded-full border border-white/40 bg-sky-900/70 shadow-2xl backdrop-blur-md"
			aria-label={`Attitude indicator pitch ${pitchDeg} degrees roll ${rollDeg} degrees`}
		>
			<g transform={`rotate(${-rollDeg} ${half} ${half})`}>
				<rect x={0} y={0} width={size} height={horizonY} fill="#38bdf8" />
				<rect x={0} y={horizonY} width={size} height={size} fill="#166534" />
				<line x1={0} y1={horizonY} x2={size} y2={horizonY} stroke="#f8fafc" strokeWidth={2.5} />
				{pitchLadderTicks().map((deg) => {
					const y = horizonY - deg * PX_PER_DEG
					const major = deg % 10 === 0
					const minor = deg % 5 === 0
					const halfWidth = major ? 30 : minor ? 20 : 13
					return (
						<g key={deg}>
							<line x1={half - halfWidth} y1={y} x2={half + halfWidth} y2={y} stroke="#f8fafc" strokeWidth={major ? 2.5 : 1.5} />
							{major && deg !== 0 && (
								<text x={half + halfWidth + 6} y={y + 4} fill="#f8fafc" fontSize={11} fontWeight={700}>
									{Math.abs(deg)}
								</text>
							)}
						</g>
					)
				})}
			</g>
			{ROLL_TICKS.flatMap((deg) => [-deg, deg].map((signed) => ({ signed, ...rollTickPosition(half, radius, signed) }))).map((tick) => (
				<line key={tick.signed} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} stroke="#f8fafc" strokeWidth={2} />
			))}
			<g transform={`translate(${half} ${half})`}>
				<line x1={-36} y1={0} x2={-12} y2={0} stroke="#facc15" strokeWidth={3.5} />
				<line x1={12} y1={0} x2={36} y2={0} stroke="#facc15" strokeWidth={3.5} />
				<rect x={-7} y={-3.5} width={14} height={7} fill="#facc15" />
			</g>
		</svg>
	)
}
