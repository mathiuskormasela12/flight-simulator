type Props = {
  pitch: number
  roll: number
  size: number
}

export function PlaneSprite({ pitch, roll, size }: Props) {
  return (
    <svg
      width={size}
      height={size * 0.62}
      viewBox="0 0 200 124"
      style={{ transform: `rotate(${roll}deg) translateY(${-pitch * 1.1}px)` }}
      aria-label={`Skyhopper rear view, pitch ${pitch} degrees, roll ${roll} degrees`}
    >
      <ellipse cx="100" cy="62" rx="52" ry="58" fill="#94a3b8" opacity="0.35" />
      <rect x="94" y="6" width="12" height="46" rx="6" fill="#e2e8f0" />
      <path d="M88 30 Q100 14 112 30 L108 44 Q100 34 92 44 Z" fill="#38bdf8" />
      <rect x="70" y="46" width="60" height="14" rx="7" fill="#cbd5e1" />
      <rect x="20" y="58" width="160" height="10" rx="5" fill="#e2e8f0" />
      <rect x="62" y="52" width="76" height="12" rx="6" fill="#f59e0b" />
      <rect x="34" y="56" width="132" height="4" rx="2" fill="#f59e0b" />
      <rect x="78" y="92" width="44" height="7" rx="3.5" fill="#e2e8f0" />
      <rect x="96" y="94" width="8" height="22" rx="4" fill="#cbd5e1" />
      <circle cx="100" cy="62" r="9" fill="#475569" />
    </svg>
  )
}
