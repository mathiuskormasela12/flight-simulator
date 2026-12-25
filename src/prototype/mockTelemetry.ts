import { useEffect, useRef, useState } from 'react'

export type Phase = 'ground' | 'takeoff-roll' | 'airborne' | 'landed'

export type Telemetry = {
  airspeed: number
  altitude: number
  pitch: number
  roll: number
  heading: number
  throttle: number
  verticalSpeed: number
  flapsDown: boolean
  stallWarning: boolean
  onGround: boolean
  phase: Phase
  targetStrip: string | null
  lastLanding: { strip: string; rating: string; sinkRate: number } | null
  challengeComplete: boolean
}

export const STRIPS = ['Main Strip', 'Grass Strip 1', 'Grass Strip 2']

const INITIAL: Telemetry = {
  airspeed: 0,
  altitude: 0,
  pitch: 0,
  roll: 0,
  heading: 285,
  throttle: 0,
  verticalSpeed: 0,
  flapsDown: false,
  stallWarning: false,
  onGround: true,
  phase: 'ground',
  targetStrip: null,
  lastLanding: null,
  challengeComplete: false,
}

export function useMockTelemetry(): Telemetry {
  const [telemetry, setTelemetry] = useState<Telemetry>(INITIAL)
  const keys = useRef({ shift: false, ctrl: false, w: false, s: false, a: false, d: false, space: false })
  const landedTicks = useRef(0)
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (event.key === 'Shift') keys.current.shift = true
      if (event.key === 'Control') keys.current.ctrl = true
      if (event.key === 'w' || event.key === 'W' || event.key === 'ArrowUp') keys.current.w = true
      if (event.key === 's' || event.key === 'S' || event.key === 'ArrowDown') keys.current.s = true
      if (event.key === 'a' || event.key === 'A' || event.key === 'ArrowLeft') keys.current.a = true
      if (event.key === 'd' || event.key === 'D' || event.key === 'ArrowRight') keys.current.d = true
      if (event.key === ' ') keys.current.space = true
      if ((event.key === 'f' || event.key === 'F') && !event.repeat) {
        setTelemetry((prev) => ({ ...prev, flapsDown: !prev.flapsDown }))
      }
      if ((event.key === 'l' || event.key === 'L') && !event.repeat) {
        setTelemetry((prev) => {
          const index = prev.targetStrip ? STRIPS.indexOf(prev.targetStrip) : -1
          return { ...prev, targetStrip: STRIPS[(index + 1) % STRIPS.length] }
        })
      }
      if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
        landedTicks.current = 0
        setTelemetry((prev) => ({ ...INITIAL, targetStrip: prev.targetStrip }))
      }
    }
    const up = (event: KeyboardEvent) => {
      if (event.key === 'Shift') keys.current.shift = false
      if (event.key === 'Control') keys.current.ctrl = false
      if (event.key === 'w' || event.key === 'W' || event.key === 'ArrowUp') keys.current.w = false
      if (event.key === 's' || event.key === 'S' || event.key === 'ArrowDown') keys.current.s = false
      if (event.key === 'a' || event.key === 'A' || event.key === 'ArrowLeft') keys.current.a = false
      if (event.key === 'd' || event.key === 'D' || event.key === 'ArrowRight') keys.current.d = false
      if (event.key === ' ') keys.current.space = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    const timer = window.setInterval(() => {
      setTelemetry((prev) => {
        const k = keys.current
        if (prev.phase === 'landed') {
          landedTicks.current += 1
          if (landedTicks.current > 80) {
            landedTicks.current = 0
            return { ...INITIAL, targetStrip: prev.targetStrip }
          }
          return prev
        }
        let throttle = prev.throttle
        if (k.shift) throttle += 1.4
        if (k.ctrl) throttle -= 1.4
        throttle = Math.max(0, Math.min(100, throttle))
        const targetSpeed = throttle * 1.6
        if (prev.onGround) {
          let airspeed = prev.airspeed
          if (k.space) airspeed = Math.max(0, airspeed - 3)
          else airspeed += Math.max(-0.6, Math.min(1.3, (targetSpeed - airspeed) * 0.06))
          const rotating = airspeed >= 55 && k.w
          return {
            ...prev,
            throttle,
            airspeed: Math.round(airspeed),
            pitch: rotating ? 6 : 0,
            roll: 0,
            altitude: 0,
            verticalSpeed: 0,
            phase: rotating ? 'airborne' : airspeed > 5 ? 'takeoff-roll' : 'ground',
            onGround: !rotating,
            challengeComplete: false,
          }
        }
        const speedDelta = Math.max(-0.8, Math.min(0.8, (targetSpeed - prev.airspeed) * 0.04))
        let airspeed = prev.airspeed + speedDelta
        let pitch = prev.pitch
        if (k.w) pitch += 1.6
        else if (k.s) pitch -= 1.6
        else pitch += pitch > 0 ? -0.6 : 0.6
        pitch = Math.max(-20, Math.min(25, pitch))
        let roll = prev.roll
        if (k.a) roll -= 2.4
        else if (k.d) roll += 2.4
        else roll += roll > 0 ? -1 : 1
        roll = Math.max(-40, Math.min(40, roll))
        const verticalSpeed = Math.round(Math.sin((pitch * Math.PI) / 180) * airspeed * 101)
        let altitude = prev.altitude + verticalSpeed / 1200
        if (altitude <= 0) {
          const sink = Math.abs(verticalSpeed)
          const rating = sink <= 300 && airspeed >= 55 && airspeed <= 75 && pitch >= 0 ? 'PERFECT' : sink <= 600 && airspeed >= 50 && airspeed <= 85 ? 'GOOD' : 'HARD'
          const strip = prev.targetStrip ?? 'Main Strip'
          landedTicks.current = 0
          return {
            ...prev,
            throttle,
            airspeed: Math.round(airspeed),
            pitch: 0,
            roll: 0,
            altitude: 0,
            verticalSpeed: 0,
            phase: 'landed',
            onGround: true,
            lastLanding: { strip, rating, sinkRate: sink },
            challengeComplete: prev.targetStrip !== null && rating !== 'HARD',
          }
        }
        return {
          ...prev,
          throttle,
          airspeed: Math.round(airspeed),
          pitch: Math.round(pitch),
          roll: Math.round(roll),
          altitude: Math.round(altitude),
          verticalSpeed,
          heading: Math.round((((prev.heading + roll * 0.04) % 360 + 360) % 360)),
          stallWarning: airspeed < 52,
        }
      })
    }, 50)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.clearInterval(timer)
    }
  }, [])
  return telemetry
}

export function formatHeading(heading: number): string {
  return String(heading).padStart(3, '0')
}

export function phaseLabel(telemetry: Telemetry): string {
  if (telemetry.phase === 'ground') return 'ON THE AIRPORT · Main Strip'
  if (telemetry.phase === 'takeoff-roll') return 'TAKEOFF ROLL'
  if (telemetry.phase === 'landed' && telemetry.lastLanding) {
    return `LANDED · ${telemetry.lastLanding.strip} · ${telemetry.lastLanding.rating}${telemetry.challengeComplete ? ' · CHALLENGE COMPLETE' : ''}`
  }
  if (telemetry.phase === 'airborne' && telemetry.altitude < 250 && telemetry.verticalSpeed < 0) return 'APPROACH · flare with W, aim 60–70 kt'
  return 'IN THE SKY'
}
