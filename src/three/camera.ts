import type { Vec3 } from '../sim/types'

export type CameraMode = 'chase' | 'hood' | 'orbit'

export const DEFAULT_CAMERA_MODE: CameraMode = 'chase'

const CAMERA_MODE_ORDER: readonly CameraMode[] = ['chase', 'hood', 'orbit']

const CAMERA_MODE_LABELS: Record<CameraMode, string> = {
	chase: 'CHASE',
	hood: 'HOOD',
	orbit: 'ORBIT',
}

export function nextCameraMode(mode: CameraMode): CameraMode {
	return CAMERA_MODE_ORDER[(CAMERA_MODE_ORDER.indexOf(mode) + 1) % CAMERA_MODE_ORDER.length]
}

export function cameraModeLabel(mode: CameraMode): string {
	return CAMERA_MODE_LABELS[mode]
}

export type OrbitAngles = {
	azimuth: number
	elevation: number
}

export const ORBIT_MIN_ELEVATION = -0.25
export const ORBIT_MAX_ELEVATION = 1.25
const ORBIT_RADIUS_M = 14
const ORBIT_DRAG_RADIANS_PER_PX = 0.005

export const DEFAULT_ORBIT: OrbitAngles = { azimuth: Math.PI, elevation: 0.18 }

export function updateOrbitAngles(current: OrbitAngles, deltaX: number, deltaY: number): OrbitAngles {
	return {
		azimuth: current.azimuth + deltaX * ORBIT_DRAG_RADIANS_PER_PX,
		elevation: Math.min(ORBIT_MAX_ELEVATION, Math.max(ORBIT_MIN_ELEVATION, current.elevation - deltaY * ORBIT_DRAG_RADIANS_PER_PX)),
	}
}

export type CameraPose = {
	position: Vec3
	yaw: number
	pitch: number
}

export type CameraPlacement = {
	position: Vec3
	lookAt: Vec3
}

const CHASE_DISTANCE_M = 11
const CHASE_HEIGHT_M = 3.4
const CHASE_LOOK_AHEAD_M = 12
const CHASE_LOOK_HEIGHT_M = 1
export const CHASE_SMOOTHING_RATE = 5
const CHASE_SNAP_DISTANCE_M = 40

export function chaseCameraFactor(dt: number): number {
	return 1 - Math.exp(-dt * CHASE_SMOOTHING_RATE)
}

export function shouldSnapChaseCamera(currentPosition: Vec3, desiredPosition: Vec3): boolean {
	return Math.hypot(desiredPosition.x - currentPosition.x, desiredPosition.y - currentPosition.y, desiredPosition.z - currentPosition.z) > CHASE_SNAP_DISTANCE_M
}

const HOOD_FORWARD_M = 1
const HOOD_HEIGHT_M = 1.8
const HOOD_LOOK_AHEAD_M = 25

function horizontalForward(yaw: number): Vec3 {
	return { x: Math.sin(yaw), y: 0, z: -Math.cos(yaw) }
}

function forward(yaw: number, pitch: number): Vec3 {
	const horizontal = Math.cos(pitch)
	return { x: Math.sin(yaw) * horizontal, y: Math.sin(pitch), z: -Math.cos(yaw) * horizontal }
}

export type SkyhopperOrientation = {
	pitch: number
	yaw: number
	roll: number
}

export type SkyhopperAttitude = {
	pitch: number
	roll: number
	yaw: number
}

export function skyhopperOrientation(attitude: SkyhopperAttitude): SkyhopperOrientation {
	return { pitch: attitude.pitch, yaw: -attitude.yaw, roll: -attitude.roll }
}

function addScaled(origin: Vec3, direction: Vec3, distance: number): Vec3 {
	return { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance, z: origin.z + direction.z * distance }
}

function chasePlacement(pose: CameraPose): CameraPlacement {
	const forwardHorizontal = horizontalForward(pose.yaw)
	const position = addScaled(pose.position, forwardHorizontal, -CHASE_DISTANCE_M)
	position.y += CHASE_HEIGHT_M
	const lookAt = addScaled(pose.position, forwardHorizontal, CHASE_LOOK_AHEAD_M)
	lookAt.y += CHASE_LOOK_HEIGHT_M
	return { position, lookAt }
}

function hoodPlacement(pose: CameraPose): CameraPlacement {
	const direction = forward(pose.yaw, pose.pitch)
	const position = addScaled(pose.position, direction, HOOD_FORWARD_M)
	position.y += HOOD_HEIGHT_M
	const lookAt = addScaled(pose.position, direction, HOOD_LOOK_AHEAD_M)
	return { position, lookAt }
}

function orbitPlacement(pose: CameraPose, orbit: OrbitAngles): CameraPlacement {
	const angle = orbit.azimuth
	const horizontal = Math.cos(orbit.elevation)
	return {
		position: {
			x: pose.position.x + Math.sin(angle) * horizontal * ORBIT_RADIUS_M,
			y: pose.position.y + Math.sin(orbit.elevation) * ORBIT_RADIUS_M,
			z: pose.position.z - Math.cos(angle) * horizontal * ORBIT_RADIUS_M,
		},
		lookAt: { ...pose.position },
	}
}

export function cameraPlacement(mode: CameraMode, pose: CameraPose, orbit: OrbitAngles): CameraPlacement {
	switch (mode) {
		case 'hood':
			return hoodPlacement(pose)
		case 'orbit':
			return orbitPlacement(pose, orbit)
		case 'chase':
			return chasePlacement(pose)
	}
}
