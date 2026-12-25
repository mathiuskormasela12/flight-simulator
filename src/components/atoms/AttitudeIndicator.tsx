type Props = {
	pitchDeg: number
	rollDeg: number
	size?: number
}

const PX_PER_DEG = 2.2
const TICKS = [-40, -30, -20, -10, 0, 10, 20, 30, 40]

export function AttitudeIndicator({ pitchDeg, rollDeg, size = 160 }: Props) {
	const half = size / 2
	const horizonY = half + pitchDeg * PX_PER_DEG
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
				{TICKS.map((deg) => (
					<g key={deg}>
						<line
							x1={half - 26}
							y1={horizonY - deg * PX_PER_DEG}
							x2={half + 26}
							y2={horizonY - deg * PX_PER_DEG}
							stroke="#f8fafc"
							strokeWidth={2}
						/>
						{deg !== 0 && (
							<text x={half + 32} y={horizonY - deg * PX_PER_DEG + 4} fill="#f8fafc" fontSize={11} fontWeight={700}>
								{Math.abs(deg)}
							</text>
						)}
					</g>
				))}
			</g>
			<g transform={`translate(${half} ${half})`}>
				<line x1={-34} y1={0} x2={-10} y2={0} stroke="#facc15" strokeWidth={3.5} />
				<line x1={10} y1={0} x2={34} y2={0} stroke="#facc15" strokeWidth={3.5} />
				<rect x={-7} y={-3.5} width={14} height={7} fill="#facc15" />
			</g>
		</svg>
	)
}
