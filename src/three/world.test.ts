import * as THREE from 'three'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const noop = (): void => undefined
const fakeContext = {
	fillStyle: '',
	strokeStyle: '',
	lineWidth: 0,
	fillRect: noop,
	beginPath: noop,
	arc: noop,
	ellipse: noop,
	fill: noop,
	stroke: noop,
	moveTo: noop,
	bezierCurveTo: noop,
	createRadialGradient: (): { addColorStop: () => void } => ({ addColorStop: noop }),
}
const originalDocument = (globalThis as unknown as { document?: unknown }).document
beforeAll(() => {
	;(globalThis as unknown as { document: unknown }).document = {
		createElement: (): Record<string, unknown> => ({ getContext: () => fakeContext }),
	}
})
afterAll(() => {
	if (originalDocument === undefined) {
		delete (globalThis as unknown as { document?: unknown }).document
	} else {
		;(globalThis as unknown as { document: unknown }).document = originalDocument
	}
})
import { MAIN_STRIP } from '../sim/terrain'
import { buildScenery, buildStrip, buildWindsock } from './world'

const flatTerrain = (): number => 0

function instancedMeshes(root: THREE.Object3D): THREE.InstancedMesh[] {
	const found: THREE.InstancedMesh[] = []
	root.traverse((child) => {
		if (child instanceof THREE.InstancedMesh) {
			found.push(child)
		}
	})
	return found
}

describe('buildWindsock', () => {
	it('points downwind for the default wind', () => {
		expect(buildWindsock(0, 0, flatTerrain).rotation.y).toBeCloseTo(0, 5)
	})
})

describe('buildStrip', () => {
	it('instances the centre-line dashes on the paved Main Strip', () => {
		const strip = buildStrip(MAIN_STRIP, flatTerrain)
		const dashes = instancedMeshes(strip)
		expect(dashes).toHaveLength(1)
		expect(dashes[0]?.count).toBeGreaterThan(10)
	})

	it('adds no markings to a Grass Strip', () => {
		const grass = { ...MAIN_STRIP, id: 'grass-1' as const, paved: false }
		expect(instancedMeshes(buildStrip(grass, flatTerrain))).toHaveLength(0)
	})
})

describe('buildScenery', () => {
	it('instances trees and rocks instead of building one mesh per item', () => {
		const { group } = buildScenery(() => 6)
		const instanced = instancedMeshes(group)
		expect(instanced.length).toBeGreaterThanOrEqual(3)
		expect(instanced.every((mesh) => mesh.count > 0)).toBe(true)
	})

	it('shares one material across all clouds', () => {
		const { clouds } = buildScenery(() => 6)
		expect(clouds).toHaveLength(12)
		expect(new Set(clouds.map((cloud) => cloud.material)).size).toBe(1)
	})
})
