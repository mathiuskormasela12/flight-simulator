import { airspeedTicks } from './tapeTicks'

type Props = {
	valueKnots: number
	hardCapKnots: number
}

export function AirspeedTape({ valueKnots, hardCapKnots }: Props) {
	const ticks = airspeedTicks(valueKnots, hardCapKnots)
	return (
		<div className="relative h-64 w-20 rounded-2xl border border-white/25 bg-slate-950/45 px-1 py-2 backdrop-blur-md">
			<p className="text-center text-[10px] font-bold tracking-[0.25em] text-sky-200">KIAS</p>
			<div className="relative h-48">
				{ticks.map((tick) => (
					<div
						key={tick.value}
						className={`absolute left-0 flex w-full items-center gap-1 pr-1 ${tick.red ? 'text-red-400' : 'text-white'} ${tick.major ? 'font-black' : 'text-xs font-semibold'}`}
						style={{ top: `${Math.min(90, Math.max(10, 50 + ((tick.value - valueKnots) / 60) * 100))}%`, transform: 'translateY(-50%)' }}
					>
						<span className={`h-px shrink-0 bg-current ${tick.major ? 'w-4' : 'w-2'}`} />
						{tick.major && <span className="text-sm tabular-nums">{tick.value}</span>}
					</div>
				))}
				<div className="absolute left-0 right-0 top-1/2 flex -translate-y-1/2 items-center">
					<span className="h-3 w-3 rounded-l bg-yellow-400" />
					<span className="rounded-r bg-yellow-400 px-1.5 py-0.5 text-base font-black tabular-nums text-slate-900">{valueKnots}</span>
				</div>
			</div>
			<p className="text-center text-[10px] font-bold tracking-[0.25em] text-sky-200">KNOTS</p>
		</div>
	)
}
