import { useState } from 'react'
import { PrototypeSwitcher } from './PrototypeSwitcher'
import { VariantA } from './VariantA'
import { VariantB } from './VariantB'
import { VariantC } from './VariantC'
import { phaseLabel, useMockTelemetry } from './mockTelemetry'

const VARIANTS = [
  { key: 'A', name: 'Glass Cockpit', component: VariantA },
  { key: 'B', name: 'Minimal Pilot', component: VariantB },
  { key: 'C', name: 'Command Deck', component: VariantC },
] as const

export function PrototypeHud() {
  const telemetry = useMockTelemetry()
  const params = new URLSearchParams(window.location.search)
  const initial = VARIANTS.some((v) => v.key === params.get('variant')) ? (params.get('variant') as string) : 'A'
  const [variantKey, setVariantKey] = useState(initial)
  const changeVariant = (key: string) => {
    setVariantKey(key)
    const next = new URLSearchParams(window.location.search)
    next.set('variant', key)
    window.history.replaceState(null, '', `${window.location.pathname}?${next.toString()}`)
  }
  const Active = VARIANTS.find((v) => v.key === variantKey)?.component ?? VariantA
  return (
    <div className="h-screen w-full overflow-hidden bg-slate-900">
      <div className="relative h-full w-full">
        <Active telemetry={telemetry} />
        <div className={`pointer-events-none absolute left-1/2 top-[150px] z-30 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-black shadow-lg ${telemetry.phase === 'landed' ? 'bg-emerald-400 text-slate-900' : 'bg-yellow-400 text-slate-900'}`}>
          {phaseLabel(telemetry)}
          {telemetry.phase === 'ground' ? ' — hold Shift for Throttle · at 55 kt press W · L sets a Strip' : ''}
        </div>
        {!telemetry.onGround && telemetry.targetStrip && (
          <div className="pointer-events-none absolute left-1/2 top-[188px] z-30 -translate-x-1/2 rounded-full bg-sky-600/90 px-4 py-1 text-xs font-bold tracking-widest shadow-lg">
            CHALLENGE · LAND AT {telemetry.targetStrip.toUpperCase()} · L TO CHANGE
          </div>
        )}
        <div className="pointer-events-none absolute left-1/2 top-[118px] z-30 -translate-x-1/2 rounded-full bg-red-600/90 px-4 py-1 text-xs font-bold tracking-widest shadow-lg">
          PROTOTYPE — throwaway HUD variants · mock data · use ?variant=A|B|C or ←/→
        </div>
      </div>
      <PrototypeSwitcher variants={[...VARIANTS]} current={variantKey} onChange={changeVariant} />
    </div>
  )
}
