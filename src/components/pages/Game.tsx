import { useEffect, useRef } from 'react'
import { useSetAtom } from 'jotai'
import { deriveHudSnapshot } from '../../sim/hud'
import { islandTerrainHeight } from '../../sim/terrain'
import { createSimStore, stepSimStore } from '../../state/simStore'
import { hudSnapshotAtom } from '../../state/atoms'
import { createGameScene } from '../../three/GameScene'
import { Hud } from '../organisms/Hud'

const SNAPSHOT_INTERVAL_S = 0.1

function isPitchKey(key: string, direction: 'up' | 'down'): boolean {
	if (direction === 'up') {
		return key === 'w' || key === 'W' || key === 'ArrowUp'
	}
	return key === 's' || key === 'S' || key === 'ArrowDown'
}

function isRollKey(key: string, direction: 'left' | 'right'): boolean {
	if (direction === 'left') {
		return key === 'a' || key === 'A' || key === 'ArrowLeft'
	}
	return key === 'd' || key === 'D' || key === 'ArrowRight'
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
		const pendingReset = { current: false }
		const applyKeys = () => {
			const input = store.input
			input.throttleUp = pressed.has('Shift')
			input.throttleDown = pressed.has('Control')
			input.brake = pressed.has(' ')
			input.pitch = (Array.from(pressed).some((key) => isPitchKey(key, 'up')) ? 1 : 0) - (Array.from(pressed).some((key) => isPitchKey(key, 'down')) ? 1 : 0)
			input.roll = (Array.from(pressed).some((key) => isRollKey(key, 'right')) ? 1 : 0) - (Array.from(pressed).some((key) => isRollKey(key, 'left')) ? 1 : 0)
		}
		const onKeyDown = (event: KeyboardEvent) => {
			if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
				event.preventDefault()
			}
			if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
				pendingReset.current = true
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
			if (pendingReset.current) {
				store.input.reset = true
				pendingReset.current = false
			}
			stepSimStore(store, dt)
			store.input.reset = false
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
