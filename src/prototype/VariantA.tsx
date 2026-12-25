import { useState } from 'react'
import { AttitudeIndicator } from './AttitudeIndicator'
import { PlaneSprite } from './PlaneSprite'
import { formatHeading, type Telemetry } from './mockTelemetry'

export function VariantA({ telemetry, bare = false }: { telemetry: Telemetry; bare?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [sensitivity, setSensitivity] = useState(50)
  const [volume, setVolume] = useState(70)
  const speeds = [60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160]
  const altitudes = [600, 900, 1200, 1500, 1800, 2100]
  return (
    <div className={bare ? 'relative h-full w-full overflow-hidden text-white' : 'relative h-full w-full overflow-hidden bg-gradient-to-b from-amber-200 via-sky-300 to-sky-500 text-white'}>
      {!bare && (
        <>
          <div className="absolute left-[62%] top-[18%] h-24 w-24 rounded-full bg-yellow-200 shadow-[0_0_90px_40px_rgba(253,224,71,0.55)]" />
          <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1200 180" preserveAspectRatio="none">
            <path d="M0 120 Q180 40 360 90 T720 70 T1200 110 V180 H0 Z" fill="#15803d" opacity="0.85" />
            <path d="M0 150 Q300 90 620 130 T1200 140 V180 H0 Z" fill="#166534" />
          </svg>
        </>
      )}
      <div className="absolute left-1/2 top-0 z-20 h-12 w-[560px] -translate-x-1/2 rounded-b-2xl border border-white/30 bg-slate-900/60 backdrop-blur-md">
        <div className="flex h-full items-center justify-center gap-6 text-sm font-bold tracking-widest">
          <span>◀</span>
          <span className="rounded bg-yellow-400 px-2 py-0.5 text-slate-900">{formatHeading(telemetry.heading)}°</span>
          <span>▶</span>
        </div>
      </div>
      <div className="absolute left-5 top-20 z-20 flex w-24 flex-col gap-1 rounded-2xl border border-white/30 bg-slate-900/60 p-2 text-center backdrop-blur-md">
        {speeds.map((v) => (
          <div key={v} className={v === Math.round(telemetry.airspeed / 10) * 10 ? 'rounded bg-yellow-400 font-black text-slate-900' : 'text-sky-100'}>
            {v}
          </div>
        ))}
        <div className="pt-1 text-xs tracking-widest text-sky-200">KIAS</div>
      </div>
      <div className="absolute right-5 top-20 z-20 flex w-24 flex-col gap-1 rounded-2xl border border-white/30 bg-slate-900/60 p-2 text-center backdrop-blur-md">
        {altitudes.map((v) => (
          <div key={v} className={v === Math.round(telemetry.altitude / 300) * 300 ? 'rounded bg-yellow-400 font-black text-slate-900' : 'text-sky-100'}>
            {v.toLocaleString()}
          </div>
        ))}
        <div className="pt-1 text-xs tracking-widest text-sky-200">FEET</div>
      </div>
      <div className="absolute left-1/2 top-[42%] z-20 -translate-x-1/2 -translate-y-1/2">
        <AttitudeIndicator pitch={telemetry.pitch} roll={telemetry.roll} size={250} />
      </div>
      {telemetry.stallWarning && (
        <div className="absolute left-1/2 top-[62%] z-30 -translate-x-1/2 animate-pulse rounded-full bg-red-600 px-5 py-1.5 font-black tracking-widest shadow-xl">
          STALL WARNING
        </div>
      )}
      {!bare && (
        <div className="absolute left-1/2 top-[70%] z-10 -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl">
          <PlaneSprite pitch={telemetry.pitch} roll={telemetry.roll} size={190} />
        </div>
      )}
      <div className="absolute bottom-6 left-1/2 z-20 w-[420px] -translate-x-1/2 rounded-2xl border border-white/30 bg-slate-900/60 p-3 backdrop-blur-md">
        <div className="mb-2 flex justify-between text-sm font-bold">
          <span>THROTTLE {telemetry.throttle}%</span>
          <span>V/S {telemetry.verticalSpeed >= 0 ? '+' : ''}{telemetry.verticalSpeed} fpm</span>
          <span className={telemetry.flapsDown ? 'text-yellow-300' : 'text-sky-200'}>FLAPS {telemetry.flapsDown ? 'DOWN' : 'UP'}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full bg-yellow-400 transition-all duration-100" style={{ width: `${telemetry.throttle}%` }} />
        </div>
      </div>
      <div className="absolute left-5 top-5 z-30 font-black tracking-[0.3em]">SKYBOUND</div>
      <button type="button" onClick={() => setMenuOpen(true)} className="absolute right-5 top-5 z-30 rounded-full border border-white/40 bg-slate-900/60 px-5 py-2 font-bold backdrop-blur-md">
        ☰ MENU
      </button>
      {menuOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div className="w-[380px] rounded-3xl border border-white/30 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-xl">
            <h2 className="mb-4 text-2xl font-black tracking-widest">SKYBOUND</h2>
            <button type="button" onClick={() => setMenuOpen(false)} className="mb-2 w-full rounded-xl bg-yellow-400 py-3 font-black text-slate-900">▶ Start flight</button>
            <button type="button" onClick={() => setMenuOpen(false)} className="mb-5 w-full rounded-xl border border-white/30 py-3 font-bold">Resume</button>
            <label className="mb-3 block text-sm font-bold">Sensitivity {sensitivity}%</label>
            <input type="range" value={sensitivity} onChange={(e) => setSensitivity(Number(e.target.value))} className="mb-4 w-full" />
            <label className="mb-3 block text-sm font-bold">Volume {volume}%</label>
            <input type="range" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="mb-5 w-full" />
            <button type="button" onClick={() => setMenuOpen(false)} className="w-full rounded-xl bg-white/15 py-2 font-bold">Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
