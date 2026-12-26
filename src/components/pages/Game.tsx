import { useEffect, useRef } from 'react'
import { useAtomValue, useStore } from 'jotai'
import { getSharedFlightAudio } from '../../audio/audio'
import { deriveHudSnapshot } from '../../sim/hud'
import { islandTerrainHeight } from '../../sim/terrain'
import { applyLandingToRecords, cameraModeAtom, hudSnapshotAtom, pausedAtom, pendingChallengeTargetAtom, recordsAtom, sensitivityFactor, settingsAtom } from '../../state/atoms'
import { createSimStore, stepSimStore } from '../../state/simStore'
import { DEFAULT_ORBIT, nextCameraMode, updateOrbitAngles } from '../../three/camera'
import type { OrbitAngles } from '../../three/camera'
import { createGameScene } from '../../three/GameScene'
import { Hud } from '../organisms/Hud'
import { PauseMenu } from '../organisms/PauseMenu'
import { GameScreen } from '../templates/GameScreen'

const SNAPSHOT_INTERVAL_S = 0.1

const KEY_GROUPS = {
	pitchUp: ['w', 'W', 'ArrowUp'],
	pitchDown: ['s', 'S', 'ArrowDown'],
	rollLeft: ['a', 'A', 'ArrowLeft'],
	rollRight: ['d', 'D', 'ArrowRight'],
}

function anyPressed(pressed: string[], keys: string[]): boolean {
	return keys.some((key) => pressed.includes(key))
}

export function Game() {
	const canvasRef = useRef<HTMLCanvasElement | null>(null)
	const store = useStore()
	const paused = useAtomValue(pausedAtom)
	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) {
			return
		}
		const sim = createSimStore(islandTerrainHeight, store.get(settingsAtom).stabilityAssist)
		const initialPendingTarget = store.get(pendingChallengeTargetAtom)
		if (initialPendingTarget !== null) {
			sim.state.challengeTarget = initialPendingTarget
			sim.state.challengeCompleted = false
		}
		const scene = createGameScene(canvas, islandTerrainHeight)
		const audio = getSharedFlightAudio()
		audio.setVolume(store.get(settingsAtom).volume)
		const pressed = new Set<string>()
		let pendingReset = false
		let pendingCycleChallengeTarget = false
		let flapsDown = false
		let orbit: OrbitAngles = { ...DEFAULT_ORBIT }
		let dragging = false
		let lastDragX = 0
		let lastDragY = 0
		const applyKeys = () => {
			const keys = Array.from(pressed)
			const settings = store.get(settingsAtom)
			const factor = sensitivityFactor(settings.sensitivity)
			const input = sim.input
			input.throttleUp = pressed.has('Shift')
			input.throttleDown = pressed.has('Control')
			input.brake = pressed.has(' ')
			input.pitch = (((anyPressed(keys, KEY_GROUPS.pitchUp) ? 1 : 0) - (anyPressed(keys, KEY_GROUPS.pitchDown) ? 1 : 0)) * factor)
			input.roll = (((anyPressed(keys, KEY_GROUPS.rollRight) ? 1 : 0) - (anyPressed(keys, KEY_GROUPS.rollLeft) ? 1 : 0)) * factor)
			input.stabilityAssist = settings.stabilityAssist
		}
		const resetFlaps = () => {
			flapsDown = false
			sim.input.flapsDown = false
		}
		const unlockAudio = () => {
			void audio.unlock()
		}
		const onKeyDown = (event: KeyboardEvent) => {
			unlockAudio()
			if (event.key === 'Escape' && !event.repeat) {
				store.set(pausedAtom, (prev) => !prev)
				pressed.clear()
				applyKeys()
				return
			}
			if (store.get(pausedAtom)) {
				return
			}
			if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
				event.preventDefault()
			}
			if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
				pendingReset = true
			}
			if ((event.key === 'f' || event.key === 'F') && !event.repeat) {
				flapsDown = !flapsDown
				sim.input.flapsDown = flapsDown
			}
			if ((event.key === 't' || event.key === 'T') && !event.repeat) {
				store.set(settingsAtom, (prev) => ({ ...prev, stabilityAssist: !prev.stabilityAssist }))
			}
			if ((event.key === 'l' || event.key === 'L') && !event.repeat) {
				pendingCycleChallengeTarget = true
			}
			if ((event.key === 'c' || event.key === 'C') && !event.repeat) {
				store.set(cameraModeAtom, (prev) => nextCameraMode(prev))
			}
			pressed.add(event.key)
			applyKeys()
		}
		const onKeyUp = (event: KeyboardEvent) => {
			pressed.delete(event.key)
			applyKeys()
		}
		const onBlur = () => {
			pressed.clear()
			applyKeys()
		}
		const onUnlockPointerDown = () => {
			unlockAudio()
		}
		const onPointerDown = (event: PointerEvent) => {
			if (store.get(pausedAtom) || store.get(cameraModeAtom) !== 'orbit') {
				return
			}
			dragging = true
			lastDragX = event.clientX
			lastDragY = event.clientY
		}
		const onPointerMove = (event: PointerEvent) => {
			if (!dragging) {
				return
			}
			orbit = updateOrbitAngles(orbit, event.clientX - lastDragX, event.clientY - lastDragY)
			lastDragX = event.clientX
			lastDragY = event.clientY
		}
		const onPointerUp = () => {
			dragging = false
		}
		canvas.addEventListener('pointerdown', onPointerDown)
		window.addEventListener('pointerdown', onUnlockPointerDown)
		window.addEventListener('pointermove', onPointerMove)
		window.addEventListener('pointerup', onPointerUp)
		window.addEventListener('keydown', onKeyDown)
		window.addEventListener('keyup', onKeyUp)
		window.addEventListener('blur', onBlur)
		let frameId = 0
		let lastTime = performance.now()
		let snapshotTimer = 0
		store.set(hudSnapshotAtom, deriveHudSnapshot(sim.state))
		const loop = (now: number) => {
			const dt = Math.min((now - lastTime) / 1000, 0.05)
			lastTime = now
			if (store.get(pausedAtom)) {
				audio.setVolume(store.get(settingsAtom).volume)
				frameId = requestAnimationFrame(loop)
				return
			}
			applyKeys()
			if (pendingReset) {
				sim.input.reset = true
				pendingReset = false
				resetFlaps()
			}
			if (pendingCycleChallengeTarget) {
				sim.input.cycleChallengeTarget = true
				pendingCycleChallengeTarget = false
			}
			const pendingTarget = store.get(pendingChallengeTargetAtom)
			if (pendingTarget !== null) {
				sim.input.selectChallengeTarget = pendingTarget
				store.set(pendingChallengeTargetAtom, null)
			}
			const events = stepSimStore(sim, dt)
			sim.input.reset = false
			sim.input.cycleChallengeTarget = false
			sim.input.selectChallengeTarget = null
			for (const event of events) {
				if (event.type === 'landed') {
					store.set(recordsAtom, (prev) => applyLandingToRecords(prev, event.stripId, event.rating))
					audio.playLandingChime(event.rating)
				}
				if (event.type === 'crashed') {
					audio.playCrashThud()
					resetFlaps()
				}
				if (event.type === 'reset') {
					resetFlaps()
				}
			}
			audio.setVolume(store.get(settingsAtom).volume)
			audio.update(sim.state.throttle, sim.state.speed)
			scene.render(sim.state, dt, store.get(cameraModeAtom), orbit)
			snapshotTimer += dt
			if (snapshotTimer >= SNAPSHOT_INTERVAL_S) {
				snapshotTimer = 0
				store.set(hudSnapshotAtom, deriveHudSnapshot(sim.state))
			}
			frameId = requestAnimationFrame(loop)
		}
		frameId = requestAnimationFrame(loop)
		return () => {
			cancelAnimationFrame(frameId)
			canvas.removeEventListener('pointerdown', onPointerDown)
			window.removeEventListener('pointerdown', onUnlockPointerDown)
			window.removeEventListener('pointermove', onPointerMove)
			window.removeEventListener('pointerup', onPointerUp)
			window.removeEventListener('keydown', onKeyDown)
			window.removeEventListener('keyup', onKeyUp)
			window.removeEventListener('blur', onBlur)
			void audio.dispose()
			scene.dispose()
		}
	}, [store])
	return (
		<GameScreen canvasRef={canvasRef}>
			<Hud />
			{paused && <PauseMenu />}
		</GameScreen>
	)
}
