import { HEADING_HALF_ARC_DEG, headingTicks } from './tapeTicks'

type Props = {
	headingDeg: number
}

export function HeadingArc({ headingDeg }: Props) {
	const ticks = headingTicks(headingDeg)
	return (
		<div className="relative h-14 w-72 rounded-b-2xl border border-t-0 border-white/25 bg-slate-950/45 px-2 backdrop-blur-md sm:w-96">
			{ticks.map((tick) => (
				<div
					key={tick.offsetDeg}
					className="absolute top-1 flex flex-col items-center"
					style={{ left: `${50 + (tick.offsetDeg / (HEADING_HALF_ARC_DEG * 2)) * 100}%`, transform: 'translateX(-50%)' }}
				>
					<span className={`h-2 w-px bg-white ${tick.major ? 'bg-yellow-300' : 'opacity-60'}`} />
					{tick.label !== null && <span className={`mt-0.5 text-xs font-bold tabular-nums ${tick.major ? 'text-yellow-300' : 'text-sky-100'}`}>{tick.label}</span>}
				</div>
			))}
			<div className="absolute left-1/2 top-8 -translate-x-1/2 rounded bg-yellow-400 px-2 py-0.5 text-sm font-black tabular-nums text-slate-900">
				{String(headingDeg).padStart(3, '0')}°
			</div>
		</div>
	)
}
