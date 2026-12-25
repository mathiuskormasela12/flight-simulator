import { useAtomValue } from 'jotai'
import type { FlightPhase } from '../../sim/types'
import { hudSnapshotAtom, settingsAtom } from '../../state/atoms'
import { AttitudeIndicator } from '../atoms/AttitudeIndicator'
import { AirspeedTape } from '../molecules/AirspeedTape'
import { AltitudeTape } from '../molecules/AltitudeTape'
import { HeadingArc } from '../molecules/HeadingArc'
import { ThrottleGauge } from '../molecules/ThrottleGauge'
import { FirstFlightHints } from './FirstFlightHints'

const PHASE_LABELS: Record<FlightPhase, string> = {
	ground: 'PARKED',
	'takeoff-roll': 'TAKEOFF ROLL',
	airborne: 'AIRBORNE',
	approach: 'APPROACH',
	landed: 'LANDED',
}

export function Hud() {
	const snapshot = useAtomValue(hudSnapshotAtom)
	const settings = useAtomValue(settingsAtom)
	if (!settings.hudVisible) {
		return null
	}
	return (
		<div className="pointer-events-none absolute inset-0 text-white">
			<div className="absolute left-4 top-4 sm:left-6 sm:top-6">
				<AirspeedTape valueKnots={snapshot.airspeedKnots} hardCapKnots={snapshot.hardCapKnots} />
			</div>
			<div className="absolute right-4 top-4 sm:right-6 sm:top-6">
				<AltitudeTape valueFeet={snapshot.altitudeFeet} />
			</div>
			<div className="absolute left-1/2 top-0 -translate-x-1/2">
				<HeadingArc headingDeg={snapshot.headingDeg} />
			</div>
			<p className="absolute left-1/2 top-14 -translate-x-1/2 rounded-full border border-white/25 bg-slate-950/45 px-4 py-1 text-xs font-black tracking-[0.25em] backdrop-blur-md">
				{PHASE_LABELS[snapshot.phase]}
			</p>
			<div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
				<AttitudeIndicator pitchDeg={snapshot.pitchDeg} rollDeg={snapshot.rollDeg} />
			</div>
			{snapshot.phase === 'landed' && snapshot.lastLanding && (
				<div className="absolute left-1/2 top-[58%] -translate-x-1/2 rounded-full border border-emerald-200/40 bg-emerald-400/90 px-6 py-2 text-center text-sm font-black tracking-widest text-slate-900 shadow-lg">
					LANDED · {snapshot.lastLanding.stripLabel.toUpperCase()} · {snapshot.lastLanding.rating.toUpperCase()}
				</div>
			)}
			<div className="absolute bottom-6 left-1/2 -translate-x-1/2">
				<ThrottleGauge throttle={snapshot.throttle} flapsDown={snapshot.flapsDown} verticalSpeedFpm={snapshot.verticalSpeedFpm} />
			</div>
			<div className="absolute right-4 top-72 flex flex-col items-end gap-2 sm:right-6">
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
					Stall {snapshot.stallKnots} kt
				</p>
			</div>
			<FirstFlightHints />
		</div>
	)
}
