import { useState } from 'react'
import { PrototypeScene, type SceneTelemetry } from '../three/PrototypeScene'
import { VariantA } from './VariantA'

const FALLBACK: SceneTelemetry = {
  airspeed: 0,
  altitude: 0,
  pitch: 0,
  roll: 0,
  heading: 0,
  throttle: 0,
  verticalSpeed: 0,
  flapsDown: false,
  stallWarning: false,
  onGround: true,
  phase: 'ground',
  targetStrip: null,
  lastLanding: null,
  challengeComplete: false,
  x: 0,
  z: 180,
}

export function Prototype3D() {
  const [telemetry, setTelemetry] = useState<SceneTelemetry>(FALLBACK)
  return (
    <div className="relative h-screen w-full overflow-hidden bg-sky-300">
      <PrototypeScene onTelemetry={setTelemetry} />
      <div className="pointer-events-none absolute inset-0">
        <VariantA telemetry={telemetry} bare />
      </div>
      <div className="absolute left-1/2 top-[150px] z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-yellow-400 px-4 py-1.5 text-sm font-black text-slate-900 shadow-lg">
        {telemetry.phase === 'ground' && 'ON THE AIRPORT · Main Strip — hold Shift to roll down the runway'}
        {telemetry.phase === 'takeoff-roll' && `TAKEOFF ROLL · ${telemetry.airspeed} kt — at 55 kt press W to lift off`}
        {telemetry.phase === 'airborne' && telemetry.altitude < 250 && telemetry.verticalSpeed < 0 && 'APPROACH · flare with W, aim 60–70 kt'}
        {telemetry.phase === 'airborne' && !(telemetry.altitude < 250 && telemetry.verticalSpeed < 0) && 'IN THE SKY · W/S pitch · A/D roll · L sets a Strip'}
        {telemetry.phase === 'landed' && telemetry.lastLanding && `LANDED · ${telemetry.lastLanding.strip} · ${telemetry.lastLanding.rating}${telemetry.challengeComplete ? ' · CHALLENGE COMPLETE' : ''}`}
      </div>
      <div className="absolute bottom-4 left-4 z-40 rounded-full bg-red-600/90 px-4 py-1 text-xs font-bold tracking-widest text-white shadow-lg">
        3D PROTOTYPE — throwaway · Shift/Ctrl throttle · W/S pitch · A/D roll · L Strip · R reset
      </div>
    </div>
  )
}
