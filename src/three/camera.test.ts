import { describe, expect, it } from 'vitest'
import { cameraModeLabel, cameraPlacement, chaseCameraFactor, DEFAULT_CAMERA_MODE, DEFAULT_ORBIT, nextCameraMode, ORBIT_MAX_ELEVATION, ORBIT_MIN_ELEVATION, shouldSnapChaseCamera, updateOrbitAngles } from './camera'
import type { CameraPose, OrbitAngles } from './camera'

function pose(patch: Partial<CameraPose> = {}): CameraPose {
	return { position: { x: 100, y: 50, z: 200 }, yaw: 0, pitch: 0, ...patch }
}

describe('camera mode cycling', () => {
	it('starts on Chase by default', () => {
		expect(DEFAULT_CAMERA_MODE).toBe('chase')
	})

	it('cycles Chase to Hood to Orbit and back to Chase', () => {
		expect(nextCameraMode('chase')).toBe('hood')
		expect(nextCameraMode('hood')).toBe('orbit')
		expect(nextCameraMode('orbit')).toBe('chase')
	})

	it('labels each mode for the HUD', () => {
		expect(cameraModeLabel('chase')).toBe('CHASE')
		expect(cameraModeLabel('hood')).toBe('HOOD')
		expect(cameraModeLabel('orbit')).toBe('ORBIT')
	})
})

describe('orbit angles', () => {
	it('starts behind and slightly above the Skyhopper', () => {
		expect(DEFAULT_ORBIT.azimuth).toBeCloseTo(Math.PI)
		expect(DEFAULT_ORBIT.elevation).toBeGreaterThan(0)
	})

	it('rotates the azimuth when dragged horizontally', () => {
		const moved = updateOrbitAngles(DEFAULT_ORBIT, 100, 0)
		expect(moved.azimuth).toBeGreaterThan(DEFAULT_ORBIT.azimuth)
		expect(updateOrbitAngles(DEFAULT_ORBIT, -100, 0).azimuth).toBeLessThan(DEFAULT_ORBIT.azimuth)
		expect(moved.elevation).toBe(DEFAULT_ORBIT.elevation)
	})

	it('raises the elevation when dragged up and lowers it when dragged down', () => {
		expect(updateOrbitAngles(DEFAULT_ORBIT, 0, -100).elevation).toBeGreaterThan(DEFAULT_ORBIT.elevation)
		expect(updateOrbitAngles(DEFAULT_ORBIT, 0, 100).elevation).toBeLessThan(DEFAULT_ORBIT.elevation)
	})

	it('clamps the elevation so the camera never goes far below or above the Skyhopper', () => {
		expect(updateOrbitAngles(DEFAULT_ORBIT, 0, 100000).elevation).toBe(ORBIT_MIN_ELEVATION)
		expect(updateOrbitAngles(DEFAULT_ORBIT, 0, -100000).elevation).toBe(ORBIT_MAX_ELEVATION)
	})

	it('does not mutate the current angles', () => {
		const current: OrbitAngles = { azimuth: 1, elevation: 0.2 }
		updateOrbitAngles(current, 50, 50)
		expect(current).toEqual({ azimuth: 1, elevation: 0.2 })
	})
})

describe('chase camera smoothing', () => {
	it('applies no movement for a zero frame time', () => {
		expect(chaseCameraFactor(0)).toBe(0)
	})

	it('moves a small fraction each frame at 60 fps so the camera lags smoothly', () => {
		expect(chaseCameraFactor(1 / 60)).toBeCloseTo(0.0645, 3)
		expect(chaseCameraFactor(1 / 30)).toBeGreaterThan(chaseCameraFactor(1 / 60))
	})

	it('settles onto the target after a long frame', () => {
		expect(chaseCameraFactor(5)).toBeCloseTo(1, 5)
	})

	it('snaps only when the camera is far from its target', () => {
		expect(shouldSnapChaseCamera({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 })).toBe(false)
		expect(shouldSnapChaseCamera({ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 })).toBe(true)
	})
})

describe('cameraPlacement', () => {
	it('places Chase behind and slightly above, looking ahead', () => {
		const placement = cameraPlacement('chase', pose(), DEFAULT_ORBIT)
		expect(placement.position).toEqual({ x: 100, y: 53.4, z: 211 })
		expect(placement.lookAt).toEqual({ x: 100, y: 51, z: 188 })
	})

	it('follows the heading in Chase', () => {
		const placement = cameraPlacement('chase', pose({ yaw: Math.PI / 2 }), DEFAULT_ORBIT)
		expect(placement.position.x).toBeCloseTo(89)
		expect(placement.position.z).toBeCloseTo(200)
		expect(placement.lookAt.x).toBeCloseTo(112)
	})

	it('places Hood over the nose, looking forward along the pitch', () => {
		const level = cameraPlacement('hood', pose(), DEFAULT_ORBIT)
		expect(level.position).toEqual({ x: 100, y: 51.8, z: 199 })
		expect(level.lookAt).toEqual({ x: 100, y: 50, z: 175 })
		const pitched = cameraPlacement('hood', pose({ pitch: 0.3 }), DEFAULT_ORBIT)
		expect(pitched.lookAt.y).toBeGreaterThan(pitched.position.y)
	})

	it('places Orbit on a circle around the Skyhopper looking at it', () => {
		const placement = cameraPlacement('orbit', pose(), DEFAULT_ORBIT)
		expect(placement.position.z).toBeGreaterThan(200)
		expect(placement.position.y).toBeGreaterThan(50)
		expect(placement.position.x).toBeCloseTo(100)
		expect(placement.lookAt).toEqual({ x: 100, y: 50, z: 200 })
	})

	it('keeps the Orbit circle fixed to the drag angles regardless of heading', () => {
		expect(cameraPlacement('orbit', pose({ yaw: Math.PI / 2 }), DEFAULT_ORBIT)).toEqual(cameraPlacement('orbit', pose({ yaw: 0 }), DEFAULT_ORBIT))
	})

	it('moves the Orbit camera around when the angles change', () => {
		const behind = cameraPlacement('orbit', pose(), DEFAULT_ORBIT)
		const front = cameraPlacement('orbit', pose(), { azimuth: 0, elevation: 0.18 })
		expect(front.position.z).toBeLessThan(200)
		expect(behind.position.z).toBeGreaterThan(front.position.z)
	})

	it('keeps the Chase position independent of the orbit angles', () => {
		expect(cameraPlacement('chase', pose(), DEFAULT_ORBIT)).toEqual(cameraPlacement('chase', pose(), { azimuth: 0, elevation: 1 }))
	})
})
