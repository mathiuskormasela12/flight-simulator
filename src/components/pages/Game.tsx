import { useEffect, useRef } from 'react'
import { useSetAtom } from 'jotai'
import { deriveHudSnapshot } from '../../sim/hud'
import { islandTerrainHeight } from '../../sim/terrain'
import { createSimStore, stepSimStore } from '../../state/simStore'
import { hudSnapshotAtom } from '../../state/atoms'
import { createGameScene } from '../../three/GameScene'
import { Hud } from '../organisms/Hud'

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
	const setHudSnapshot = useSetAtom(hudSnapshotAtom)
	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) {
			return
		}
		const store = createSimStore(islandTerrainHeight)
		const scene = createGameScene(canvas, islandTerrainHeight)
		const pressed = new Set<string>()
		let pendingReset = false
		let flapsDown = false
		let stabilityAssist = true
		const applyKeys = () => {
			const keys = Array.from(pressed)
			const input = store.input
			input.throttleUp = pressed.has('Shift')
			input.throttleDown = pressed.has('Control')
			input.brake = pressed.has(' ')
			input.pitch = (anyPressed(keys, KEY_GROUPS.pitchUp) ? 1 : 0) - (anyPressed(keys, KEY_GROUPS.pitchDown) ? 1 : 0)
			input.roll = (anyPressed(keys, KEY_GROUPS.rollRight) ? 1 : 0) - (anyPressed(keys, KEY_GROUPS.rollLeft) ? 1 : 0)
		}
		const onKeyDown = (event: KeyboardEvent) => {
			if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
				event.preventDefault()
			}
			if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
				pendingReset = true
			}
			if ((event.key === 'f' || event.key === 'F') && !event.repeat) {
				flapsDown = !flapsDown
				store.input.flapsDown = flapsDown
			}
			if ((event.key === 't' || event.key === 'T') && !event.repeat) {
				stabilityAssist = !stabilityAssist
				store.input.stabilityAssist = stabilityAssist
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
		window.addEventListener('keydown', onKeyDown)
		window.addEventListener('keyup', onKeyUp)
		window.addEventListener('blur', onBlur)
		let frameId = 0
		let lastTime = performance.now()
		let snapshotTimer = 0
		setHudSnapshot(deriveHudSnapshot(store.state))
		const loop = (now: number) => {
			const dt = Math.min((now - lastTime) / 1000, 0.05)
			lastTime = now
			if (pendingReset) {
				store.input.reset = true
				pendingReset = false
				flapsDown = false
				store.input.flapsDown = false
				stabilityAssist = true
				store.input.stabilityAssist = true
			}
			const events = stepSimStore(store, dt)
			store.input.reset = false
			if (events.some((event) => event.type === 'crashed')) {
				flapsDown = false
				store.input.flapsDown = false
				stabilityAssist = true
				store.input.stabilityAssist = true
			}
			scene.render(store.state, dt)
			snapshotTimer += dt
			if (snapshotTimer >= SNAPSHOT_INTERVAL_S) {
				snapshotTimer = 0
				setHudSnapshot(deriveHudSnapshot(store.state))
			}
			frameId = requestAnimationFrame(loop)
		}
		frameId = requestAnimationFrame(loop)
		return () => {
			cancelAnimationFrame(frameId)
			window.removeEventListener('keydown', onKeyDown)
			window.removeEventListener('keyup', onKeyUp)
			window.removeEventListener('blur', onBlur)
			scene.dispose()
		}
	}, [setHudSnapshot])
	return (
		<div className="relative h-screen w-screen overflow-hidden bg-sky-300">
			<canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
			<Hud />
		</div>
	)
}
