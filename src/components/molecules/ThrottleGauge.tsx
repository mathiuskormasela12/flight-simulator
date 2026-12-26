type Props = {
	throttle: number
	flapsDown: boolean
	verticalSpeedFpm: number
}

export function ThrottleGauge({ throttle, flapsDown, verticalSpeedFpm }: Props) {
	const percent = Math.round(throttle * 100)
	return (
		<div className="w-96 max-w-[90vw] rounded-2xl border border-white/25 bg-slate-950/45 px-4 py-3 text-white backdrop-blur-md">
			<div className="flex items-baseline justify-between gap-3 whitespace-nowrap text-sm font-bold">
				<span>
					THROTTLE <span className="text-lg font-black tabular-nums">{percent}%</span>
				</span>
				<span className="tabular-nums">
					V/S <span className={verticalSpeedFpm >= 0 ? 'text-emerald-300' : 'text-sky-200'}>{verticalSpeedFpm >= 0 ? '+' : ''}{verticalSpeedFpm} fpm</span>
				</span>
				<span className={flapsDown ? 'text-yellow-300' : 'text-sky-200'}>FLAPS {flapsDown ? 'DOWN' : 'UP'}</span>
			</div>
			<div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20">
				<div className="h-full rounded-full bg-yellow-400 transition-[width] duration-100" style={{ width: `${percent}%` }} />
			</div>
		</div>
	)
}
