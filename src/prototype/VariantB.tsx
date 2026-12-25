import { useState } from 'react'
import { AttitudeIndicator } from './AttitudeIndicator'
import { PlaneSprite } from './PlaneSprite'
import { formatHeading, type Telemetry } from './mockTelemetry'

export function VariantB({ telemetry }: { telemetry: Telemetry }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-orange-200 via-sky-300 to-sky-500 text-white">
      <div className="absolute left-[30%] top-[14%] h-20 w-20 rounded-full bg-yellow-200 shadow-[0_0_80px_36px_rgba(253,224,71,0.5)]" />
      <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1200 160" preserveAspectRatio="none">
        <path d="M0 110 Q240 50 480 95 T1200 100 V160 H0 Z" fill="#15803d" opacity="0.8" />
      </svg>
      <div className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/25 bg-slate-900/45 px-5 py-1.5 text-sm font-bold backdrop-blur-md">
        <span className="text-sky-200">N</span>
        <span className="text-lg">{formatHeading(telemetry.heading)}°</span>
        <span className="text-sky-200">E</span>
      </div>
      <div className="absolute left-5 top-1/3 z-20 flex flex-col gap-3">
        <div className="rounded-2xl border border-white/25 bg-slate-900/45 px-4 py-3 backdrop-blur-md">
          <div className="text-3xl font-black">{telemetry.airspeed}</div>
          <div className="text-[11px] tracking-widest text-sky-200">KNOTS</div>
        </div>
        <div className="rounded-2xl border border-white/25 bg-slate-900/45 px-4 py-3 backdrop-blur-md">
          <div className="text-3xl font-black">{telemetry.altitude.toLocaleString()}</div>
          <div className="text-[11px] tracking-widest text-sky-200">FEET · {telemetry.verticalSpeed >= 0 ? '+' : ''}{telemetry.verticalSpeed}</div>
        </div>
      </div>
      <div className="absolute left-1/2 top-[54%] z-10 -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl">
        <PlaneSprite pitch={telemetry.pitch} roll={telemetry.roll} size={180} />
      </div>
      <div className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2">
        <AttitudeIndicator pitch={telemetry.pitch} roll={telemetry.roll} size={150} />
      </div>
      <div className="absolute bottom-8 right-6 z-20 flex h-44 flex-col items-center gap-2 rounded-2xl border border-white/25 bg-slate-900/45 px-3 py-3 backdrop-blur-md">
        <span className="text-[11px] font-bold tracking-widest">{telemetry.throttle}%</span>
        <div className="relative flex h-full w-3 overflow-hidden rounded-full bg-white/20">
          <div className="absolute bottom-0 left-0 w-full bg-yellow-400 transition-all duration-100" style={{ height: `${telemetry.throttle}%` }} />
        </div>
        <span className="text-[11px] font-bold tracking-widest">THR</span>
      </div>
      <div className="absolute left-5 top-5 z-30 text-lg font-black tracking-[0.35em]">SKYBOUND</div>
      {telemetry.stallWarning && (
        <div className="absolute left-1/2 top-20 z-30 -translate-x-1/2 animate-pulse rounded-full bg-red-600 px-4 py-1 font-black tracking-widest">STALL</div>
      )}
      <button type="button" onClick={() => setMenuOpen(true)} className="absolute bottom-6 left-6 z-30 flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-slate-900/55 text-xl backdrop-blur-md">
        ☰
      </button>
      {menuOpen && (
        <div className="absolute inset-x-4 bottom-4 z-40 rounded-3xl border border-white/30 bg-slate-900/85 p-5 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-black tracking-widest">MENU</h2>
            <button type="button" onClick={() => setMenuOpen(false)} className="rounded-full bg-white/15 px-4 py-1 font-bold">✕</button>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center font-bold">
            <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-yellow-400 py-3 text-slate-900">▶ Fly</button>
            <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-white/15 py-3">Pause</button>
            <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-white/15 py-3">Settings</button>
          </div>
          <p className="mt-3 text-sm text-sky-200">Bottom-sheet menu · state is in-memory only (prototype)</p>
        </div>
      )}
    </div>
  )
}
