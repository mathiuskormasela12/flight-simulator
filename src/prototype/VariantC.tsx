import { useState } from 'react'
import { AttitudeIndicator } from './AttitudeIndicator'
import { PlaneSprite } from './PlaneSprite'
import { formatHeading, type Telemetry } from './mockTelemetry'

export function VariantC({ telemetry }: { telemetry: Telemetry }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const speedTicks = [40, 60, 80, 100, 120, 140, 160]
  const altTicks = [600, 900, 1200, 1500, 1800]
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-amber-100 via-sky-300 to-sky-600 text-white">
      <div className="absolute right-[18%] top-[16%] h-20 w-20 rounded-full bg-yellow-200 shadow-[0_0_90px_40px_rgba(253,224,71,0.55)]" />
      <svg className="absolute bottom-[26%] left-0 w-full" viewBox="0 0 1200 120" preserveAspectRatio="none">
        <path d="M0 70 Q260 20 520 55 T1200 60 V120 H0 Z" fill="#15803d" opacity="0.75" />
      </svg>
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-4">
        <span className="text-lg font-black tracking-[0.35em]">SKYBOUND</span>
        <div className="flex items-center gap-3 rounded-full border border-white/30 bg-slate-900/55 px-4 py-2 font-bold backdrop-blur-md">
          <span>HDG {formatHeading(telemetry.heading)}°</span>
          <span className="text-sky-300">|</span>
          <span>{telemetry.airspeed} KT</span>
          <span className="text-sky-300">|</span>
          <span>{telemetry.altitude.toLocaleString()} FT</span>
        </div>
        <button type="button" onClick={() => setMenuOpen(true)} className="rounded-full border border-white/40 bg-slate-900/55 px-5 py-2 font-bold backdrop-blur-md">
          ☰ Menu
        </button>
      </header>
      {telemetry.stallWarning && (
        <div className="absolute left-1/2 top-24 z-30 -translate-x-1/2 animate-pulse rounded-full bg-red-600 px-5 py-1.5 font-black tracking-widest shadow-xl">
          STALL WARNING
        </div>
      )}
      <div className="absolute bottom-[29%] left-1/2 z-10 -translate-x-1/2 drop-shadow-2xl">
        <PlaneSprite pitch={telemetry.pitch} roll={telemetry.roll} size={180} />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/30 bg-slate-900/70 px-6 pb-5 pt-4 backdrop-blur-xl">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr_auto] items-center gap-6">
          <div>
            <div className="mb-2 flex justify-between text-xs font-bold tracking-widest text-sky-200">
              <span>AIRSPEED</span>
              <span className="text-base text-white">{telemetry.airspeed} KT</span>
            </div>
            <div className="relative h-3 rounded-full bg-white/15">
              <div className="h-full rounded-full bg-sky-400 transition-all duration-100" style={{ width: `${Math.min(100, (telemetry.airspeed / 160) * 100)}%` }} />
              {speedTicks.map((v) => (
                <span key={v} className="absolute -top-5 -translate-x-1/2 text-[10px] text-sky-200" style={{ left: `${(v / 160) * 100}%` }}>{v}</span>
              ))}
            </div>
          </div>
          <AttitudeIndicator pitch={telemetry.pitch} roll={telemetry.roll} size={220} />
          <div>
            <div className="mb-2 flex justify-between text-xs font-bold tracking-widest text-sky-200">
              <span>ALTITUDE</span>
              <span className="text-base text-white">{telemetry.altitude.toLocaleString()} FT</span>
            </div>
            <div className="relative h-3 rounded-full bg-white/15">
              <div className="h-full rounded-full bg-emerald-400 transition-all duration-100" style={{ width: `${Math.min(100, (telemetry.altitude / 2100) * 100)}%` }} />
              {altTicks.map((v) => (
                <span key={v} className="absolute -top-5 -translate-x-1/2 text-[10px] text-sky-200" style={{ left: `${(v / 2100) * 100}%` }}>{v}</span>
              ))}
            </div>
            <div className="mt-3 text-sm font-bold text-sky-100">V/S {telemetry.verticalSpeed >= 0 ? '+' : ''}{telemetry.verticalSpeed} fpm · FLAPS {telemetry.flapsDown ? 'DOWN' : 'UP'}</div>
          </div>
          <div className="flex h-36 flex-col items-center gap-2">
            <span className="text-xs font-bold">{telemetry.throttle}%</span>
            <div className="relative flex h-full w-4 overflow-hidden rounded-full bg-white/15">
              <div className="absolute bottom-0 left-0 w-full bg-yellow-400 transition-all duration-100" style={{ height: `${telemetry.throttle}%` }} />
            </div>
            <span className="text-[11px] font-bold tracking-widest">THR</span>
          </div>
        </div>
      </div>
      {menuOpen && (
        <aside className="absolute right-0 top-0 z-40 flex h-full w-[320px] flex-col gap-3 border-l border-white/30 bg-slate-900/85 p-6 backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xl font-black tracking-widest">MENU</h2>
            <button type="button" onClick={() => setMenuOpen(false)} className="rounded-full bg-white/15 px-4 py-1 font-bold">✕</button>
          </div>
          <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-yellow-400 py-3 font-black text-slate-900">▶ Start flight</button>
          <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-white/15 py-3 font-bold">Resume</button>
          <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-white/15 py-3 font-bold">Settings</button>
          <button type="button" onClick={() => setMenuOpen(false)} className="rounded-2xl bg-white/15 py-3 font-bold">Challenges</button>
          <p className="mt-2 text-sm text-sky-200">Slide-in panel · state is in-memory only (prototype)</p>
        </aside>
      )}
    </div>
  )
}
