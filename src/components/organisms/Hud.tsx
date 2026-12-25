import { useAtomValue } from 'jotai'
import type { FlightPhase } from '../../sim/types'
import { hudSnapshotAtom } from '../../state/atoms'
import { AttitudeIndicator } from '../atoms/AttitudeIndicator'

const PHASE_LABELS: Record<FlightPhase, string> = {
	ground: 'PARKED',
	'takeoff-roll': 'TAKEOFF ROLL',
	airborne: 'AIRBORNE',
	approach: 'APPROACH',
	landed: 'LANDED',
}

function TapeCard({ label, value, unit }: { label: string; value: number; unit: string }) {
	return (
		<div className="rounded-2xl border border-white/25 bg-slate-950/45 px-4 py-3 backdrop-blur-md">
			<p className="text-[10px] font-bold tracking-[0.25em] text-sky-200">{label}</p>
			<p className="text-3xl font-black tabular-nums">{value}</p>
			<p className="text-xs font-semibold text-sky-200">{unit}</p>
		</div>
	)
}

export function Hud() {
	const snapshot = useAtomValue(hudSnapshotAtom)
	const throttlePercent = Math.round(snapshot.throttle * 100)
	return (
		<div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 text-white sm:p-6">
			<div className="flex items-start justify-between gap-4">
				<div className="flex gap-3">
					<TapeCard label="AIRSPEED" value={snapshot.airspeedKnots} unit="knots" />
					<TapeCard label="ALTITUDE" value={snapshot.altitudeFeet} unit="feet" />
					<TapeCard label="HEADING" value={snapshot.headingDeg} unit="degrees" />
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
			{snapshot.phase === 'landed' && snapshot.lastLanding && (
				<div className="mx-auto rounded-full border border-emerald-200/40 bg-emerald-400/90 px-6 py-2 text-center text-sm font-black tracking-widest text-slate-900 shadow-lg">
					LANDED · {snapshot.lastLanding.stripLabel.toUpperCase()} · {snapshot.lastLanding.rating.toUpperCase()}
				</div>
			)}
			<div className="flex items-end justify-between gap-4">
				<AttitudeIndicator pitchDeg={snapshot.pitchDeg} rollDeg={snapshot.rollDeg} />
				<div className="flex flex-col items-end gap-2">
					{snapshot.stallWarning && (
						<p className="animate-pulse rounded-full bg-red-500/90 px-4 py-1 text-sm font-black tracking-widest">⚠ STALL</p>
					)}
					{snapshot.overspeedWarning && (
						<p className="animate-pulse rounded-full bg-amber-500/90 px-4 py-1 text-sm font-black tracking-widest">⚠ OVERSPEED</p>
					)}
					<p className="rounded-full border border-white/25 bg-slate-950/45 px-4 py-1.5 text-xs font-semibold backdrop-blur-md">
						Stability Assist {snapshot.stabilityAssist ? 'ON' : 'OFF'} · T toggle
					</p>
					<p className="rounded-full border border-white/25 bg-slate-950/45 px-4 py-1.5 text-xs font-semibold backdrop-blur-md">
						Shift / Ctrl throttle · W/S pitch · A/D roll · Space brake · R reset
					</p>
				</div>
			</div>
		</div>
	)
}
