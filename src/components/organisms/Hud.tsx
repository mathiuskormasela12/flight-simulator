import { useAtomValue } from 'jotai'
import { hudSnapshotAtom } from '../../state/atoms'
import { AttitudeIndicator } from '../atoms/AttitudeIndicator'

const PHASE_LABELS: Record<string, string> = {
	ground: 'PARKED',
	'takeoff-roll': 'TAKEOFF ROLL',
	airborne: 'AIRBORNE',
	landed: 'LANDED',
}

export function Hud() {
	const snapshot = useAtomValue(hudSnapshotAtom)
	const throttlePercent = Math.round(snapshot.throttle * 100)
	return (
		<div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 text-white sm:p-6">
			<div className="flex items-start justify-between gap-4">
				<div className="flex gap-3">
					<div className="rounded-2xl border border-white/25 bg-slate-950/45 px-4 py-3 backdrop-blur-md">
						<p className="text-[10px] font-bold tracking-[0.25em] text-sky-200">AIRSPEED</p>
						<p className="text-3xl font-black tabular-nums">{snapshot.airspeedKnots}</p>
						<p className="text-xs font-semibold text-sky-200">knots</p>
					</div>
					<div className="rounded-2xl border border-white/25 bg-slate-950/45 px-4 py-3 backdrop-blur-md">
						<p className="text-[10px] font-bold tracking-[0.25em] text-sky-200">ALTITUDE</p>
						<p className="text-3xl font-black tabular-nums">{snapshot.altitudeFeet}</p>
						<p className="text-xs font-semibold text-sky-200">feet</p>
					</div>
				</div>
				<div className="rounded-2xl border border-white/25 bg-slate-950/45 px-4 py-3 text-right backdrop-blur-md">
					<p className="text-[10px] font-bold tracking-[0.25em] text-sky-200">THROTTLE</p>
					<p className="text-3xl font-black tabular-nums">{throttlePercent}%</p>
					<div className="mt-2 h-2 w-28 overflow-hidden rounded-full bg-white/20">
						<div className="h-full rounded-full bg-yellow-400" style={{ width: `${throttlePercent}%` }} />
					</div>
					<p className="mt-2 text-[10px] font-bold tracking-[0.25em]">{PHASE_LABELS[snapshot.phase]}</p>
				</div>
			</div>
			<div className="flex items-end justify-between gap-4">
				<AttitudeIndicator pitchDeg={snapshot.pitchDeg} rollDeg={snapshot.rollDeg} />
				<div className="flex flex-col items-end gap-2">
					{snapshot.stallWarning && (
						<p className="animate-pulse rounded-full bg-red-500/90 px-4 py-1 text-sm font-black tracking-widest">⚠ STALL</p>
					)}
					<p className="rounded-full border border-white/25 bg-slate-950/45 px-4 py-1.5 text-xs font-semibold backdrop-blur-md">
						Shift / Ctrl throttle · W/S pitch · A/D roll · Space brake · R reset
					</p>
				</div>
			</div>
		</div>
	)
}
