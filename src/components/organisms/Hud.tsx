import { useAtomValue } from 'jotai'
import type { FlightPhase } from '../../sim/types'
import { cameraModeAtom, hudSnapshotAtom, settingsAtom } from '../../state/atoms'
import { cameraModeLabel } from '../../three/camera'
import { AttitudeIndicator } from '../atoms/AttitudeIndicator'
import { AirspeedTape } from '../molecules/AirspeedTape'
import { AltitudeTape } from '../molecules/AltitudeTape'
import { HeadingArc } from '../molecules/HeadingArc'
import { ThrottleGauge } from '../molecules/ThrottleGauge'
import { FirstFlightHints } from './FirstFlightHints'

function bearingDirection(relativeBearingDeg: number): 'left' | 'ahead' | 'right' {
	if (relativeBearingDeg < -15) {
		return 'left'
	}
	if (relativeBearingDeg > 15) {
		return 'right'
	}
	return 'ahead'
}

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
	const cameraMode = useAtomValue(cameraModeAtom)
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
			{snapshot.challenge && (
				<div className="absolute left-1/2 top-24 flex -translate-x-1/2 flex-col items-center gap-1.5">
					<p className="rounded-full border border-yellow-200/50 bg-slate-950/55 px-4 py-1 text-xs font-black tracking-[0.2em] text-yellow-200 backdrop-blur-md">
						🎯 {snapshot.challenge.label.toUpperCase()} · {snapshot.challenge.distanceM} M
					</p>
					<div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-yellow-200/60 bg-slate-950/55 backdrop-blur-md" aria-label={`Challenge target ${snapshot.challenge.label}, ${snapshot.challenge.relativeBearingDeg} degrees ${bearingDirection(snapshot.challenge.relativeBearingDeg)}`}>
						<span className="absolute h-1.5 w-1.5 rounded-full bg-yellow-200/70" />
						<span aria-hidden className="text-lg font-black text-yellow-200 transition-transform duration-100" style={{ transform: `rotate(${snapshot.challenge.relativeBearingDeg}deg)` }}>
							▲
						</span>
					</div>
					<p className="rounded-full border border-white/25 bg-slate-950/45 px-3 py-0.5 text-[11px] font-black tracking-[0.2em] backdrop-blur-md">
						{bearingDirection(snapshot.challenge.relativeBearingDeg) === 'left' ? '◀ TURN LEFT' : bearingDirection(snapshot.challenge.relativeBearingDeg) === 'right' ? 'TURN RIGHT ▶' : 'ON HEADING'}
					</p>
				</div>
			)}
			<div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
				<AttitudeIndicator pitchDeg={snapshot.pitchDeg} rollDeg={snapshot.rollDeg} />
			</div>
			{snapshot.phase === 'landed' && snapshot.lastLanding && (
				<div className="absolute left-1/2 top-[58%] flex -translate-x-1/2 flex-col items-center gap-2">
					<div className="rounded-full border border-emerald-200/40 bg-emerald-400/90 px-6 py-2 text-center text-sm font-black tracking-widest text-slate-900 shadow-lg">
						LANDED · {snapshot.lastLanding.stripLabel.toUpperCase()} · {snapshot.lastLanding.rating.toUpperCase()}
					</div>
					{snapshot.challengeCompleted && (
						<p className="animate-pulse rounded-full border border-yellow-200/60 bg-yellow-400 px-6 py-2 text-sm font-black tracking-widest text-slate-900 shadow-lg">
							🏆 CHALLENGE COMPLETE!
						</p>
					)}
				</div>
			)}
			<p className="absolute bottom-28 left-1/2 -translate-x-1/2 rounded-full border border-white/25 bg-slate-950/45 px-4 py-1 text-xs font-black tracking-[0.25em] backdrop-blur-md">
				📷 {cameraModeLabel(cameraMode)} · C TO SWITCH{cameraMode === 'orbit' ? ' · DRAG TO ORBIT' : ''}
			</p>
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
