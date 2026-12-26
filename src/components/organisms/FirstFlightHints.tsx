import { useEffect, useState } from 'react'
import { useAtomValue } from 'jotai'
import { recordsAtom } from '../../state/atoms'

const HINTS_DURATION_MS = 15000

export function FirstFlightHints() {
	const records = useAtomValue(recordsAtom)
	const [timedOut, setTimedOut] = useState(false)
	const [dismissed, setDismissed] = useState(false)
	const fading = records.totalLandings > 0 || timedOut
	useEffect(() => {
		const timer = window.setTimeout(() => setTimedOut(true), HINTS_DURATION_MS)
		return () => window.clearTimeout(timer)
	}, [])
	useEffect(() => {
		if (!fading || dismissed) {
			return
		}
		const timer = window.setTimeout(() => setDismissed(true), 600)
		return () => window.clearTimeout(timer)
	}, [fading, dismissed])
	if (dismissed) {
		return null
	}
	return (
		<aside
			aria-label="First-flight hints"
			className={`pointer-events-auto absolute bottom-6 left-6 max-w-xs rounded-2xl border border-white/25 bg-slate-950/45 p-4 text-sm font-semibold text-white backdrop-blur-md transition-opacity duration-500 ${fading ? 'opacity-0' : 'opacity-100'}`}
		>
			<div className="mb-2 flex items-center justify-between gap-3">
				<p className="text-[10px] font-bold tracking-[0.25em] text-sky-200">FIRST FLIGHT</p>
				<button type="button" aria-label="Dismiss hints" onClick={() => setDismissed(true)} className="rounded-full border border-white/30 px-2 py-0.5 text-xs font-black hover:bg-white/10">
					✕
				</button>
			</div>
			<ul className="flex flex-col gap-1">
				<li>Hold Shift for Throttle — rotate with W at 55 kt</li>
				<li>W/S pitch · A/D roll · Space brake</li>
				<li>F flaps · T Stability Assist</li>
				<li>R resets to the Main Strip · Esc pauses</li>
				<li>L cycles the Challenge target Strip</li>
				<li>C cycles Chase · Hood · Orbit — drag to orbit</li>
			</ul>
		</aside>
	)
}
