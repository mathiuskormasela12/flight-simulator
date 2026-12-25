import { useEffect } from 'react'

type Props = {
  variants: { key: string; name: string }[]
  current: string
  onChange: (key: string) => void
}

export function PrototypeSwitcher({ variants, current, onChange }: Props) {
  if (import.meta.env.PROD) return null
  const index = variants.findIndex((v) => v.key === current)
  const step = (delta: number) => {
    const next = variants[(index + delta + variants.length) % variants.length]
    onChange(next.key)
  }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (event.key === 'ArrowLeft') step(-1)
      if (event.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })
  const active = variants[index] ?? variants[0]
  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-neutral-900 px-2 py-1.5 text-sm font-semibold text-white shadow-2xl ring-1 ring-white/30">
      <button type="button" aria-label="Previous variant" onClick={() => step(-1)} className="rounded-full bg-white/15 px-3 py-1 hover:bg-white/30">
        ←
      </button>
      <span>
        {active.key} · {active.name}
      </span>
      <button type="button" aria-label="Next variant" onClick={() => step(1)} className="rounded-full bg-white/15 px-3 py-1 hover:bg-white/30">
        →
      </button>
    </div>
  )
}
