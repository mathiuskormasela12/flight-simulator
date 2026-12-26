import * as THREE from 'three'
import { Sky } from 'three/addons/objects/Sky.js'
import { challengeStrip } from '../sim/challenge'
import { islandTerrainHeight, STRIPS } from '../sim/terrain'
import type { TerrainHeight } from '../sim/types'
import type { SimState } from '../sim/types'
import { cameraPlacement, chaseCameraFactor, shouldSnapChaseCamera, skyhopperOrientation } from './camera'
import type { CameraMode, OrbitAngles } from './camera'
import { buildSkyhopper } from './Skyhopper'
import { waterTexture } from './textures'
import { buildAirportDressing, buildChallengeBeacon, buildScenery, buildStrip, buildTerrain } from './world'
import { WIND_SPEED_MPS } from '../sim/wind'

export type GameScene = {
	render(state: SimState, dt: number, cameraMode: CameraMode, orbit: OrbitAngles): void
	dispose(): void
}

export const MAX_PIXEL_RATIO = 2

const SUN_ELEVATION_DEG = 5
const SUN_AZIMUTH_DEG = 200

function sunsetSunDirection(): THREE.Vector3 {
	const elevation = THREE.MathUtils.degToRad(SUN_ELEVATION_DEG)
	const azimuth = THREE.MathUtils.degToRad(SUN_AZIMUTH_DEG)
	return new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - elevation, azimuth)
}

export function createGameScene(canvas: HTMLCanvasElement, terrainHeight: TerrainHeight = islandTerrainHeight): GameScene {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
	renderer.shadowMap.enabled = true
	renderer.shadowMap.type = THREE.PCFShadowMap
	renderer.toneMapping = THREE.ACESFilmicToneMapping
	renderer.toneMappingExposure = 0.55
	const scene = new THREE.Scene()
	scene.fog = new THREE.Fog(0xf7b267, 250, 1600)
	const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 6000)
	const sky = new Sky()
	sky.scale.setScalar(4000)
	const skyUniforms = sky.material.uniforms
	const sunDirection = sunsetSunDirection()
	skyUniforms.sunPosition.value.copy(sunDirection)
	skyUniforms.rayleigh.value = 2.2
	skyUniforms.mieCoefficient.value = 0.021
	skyUniforms.mieDirectionalG.value = 0.8
	scene.add(sky)
	const sun = new THREE.DirectionalLight(0xffd9a0, 2.6)
	sun.castShadow = true
	sun.shadow.mapSize.set(2048, 2048)
	sun.shadow.camera.left = -80
	sun.shadow.camera.right = 80
	sun.shadow.camera.top = 80
	sun.shadow.camera.bottom = -80
	sun.shadow.camera.far = 600
	scene.add(sun, sun.target)
	scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x8a7a5a, 0.9))
	const water = waterTexture()
	const sea = new THREE.Mesh(
		new THREE.PlaneGeometry(4000, 4000),
		new THREE.MeshStandardMaterial({ map: water, roughness: 0.25, metalness: 0.1 }),
	)
	sea.rotation.x = -Math.PI / 2
	sea.position.y = -4.8
	scene.add(sea)
	const terrain = buildTerrain(terrainHeight)
	scene.add(terrain)
	for (const strip of STRIPS) {
		scene.add(buildStrip(strip, terrainHeight))
	}
	scene.add(buildAirportDressing(terrainHeight))
	const { group: scenery, clouds } = buildScenery(terrainHeight)
	scene.add(scenery)
	const { group: aircraft, propeller, flapHinges } = buildSkyhopper()
	scene.add(aircraft)
	const { group: beacon, beam: beaconBeam, ring: beaconRing } = buildChallengeBeacon()
	scene.add(beacon)
	let elapsed = 0
	let flapAngle = 0
	const desired = new THREE.Vector3()
	const resize = () => {
		const width = canvas.clientWidth || window.innerWidth
		const height = canvas.clientHeight || window.innerHeight
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
		renderer.setSize(width, height, false)
		camera.aspect = width / height
		camera.updateProjectionMatrix()
	}
	resize()
	window.addEventListener('resize', resize)
	return {
		render(state, dt, cameraMode, orbit) {
			elapsed += dt
			const targetStrip = challengeStrip(state.challengeTarget)
			if (targetStrip !== null) {
				beacon.visible = true
				beacon.position.set(targetStrip.x, terrainHeight(targetStrip.x, targetStrip.z), targetStrip.z)
				const beamMaterial = beaconBeam.material as THREE.MeshBasicMaterial
				beamMaterial.opacity = 0.35 + 0.2 * (0.5 + 0.5 * Math.sin(elapsed * 3))
				beaconRing.rotation.z += dt * 1.2
				const pulse = 1 + 0.08 * Math.sin(elapsed * 3)
				beaconRing.scale.set(pulse, pulse, 1)
			} else {
				beacon.visible = false
			}
			aircraft.position.set(state.position.x, state.position.y + 1.3, state.position.z)
			const orientation = skyhopperOrientation({ pitch: state.pitch, roll: state.roll, yaw: state.yaw })
			aircraft.rotation.set(orientation.pitch, orientation.yaw, orientation.roll)
			propeller.rotation.z += dt * (4 + state.throttle * 28)
			const flapTarget = state.flapsDown ? 0.45 : 0
			flapAngle += (flapTarget - flapAngle) * (1 - Math.exp(-dt * 4))
			for (const hinge of flapHinges) {
				hinge.rotation.x = flapAngle
			}
			sun.position.set(
				state.position.x + sunDirection.x * 300,
				state.position.y + sunDirection.y * 300,
				state.position.z + sunDirection.z * 300,
			)
			sun.target.position.set(state.position.x, state.position.y, state.position.z)
			sun.target.updateMatrixWorld()
			water.offset.set(elapsed * 0.008, elapsed * 0.005)
			for (const cloud of clouds) {
				cloud.position.x += dt * WIND_SPEED_MPS
				if (cloud.position.x > 1800) {
					cloud.position.x = -1800
				}
			}
			const placement = cameraPlacement(cameraMode, { position: { x: aircraft.position.x, y: aircraft.position.y, z: aircraft.position.z }, yaw: state.yaw, pitch: state.pitch }, orbit)
			desired.set(placement.position.x, placement.position.y, placement.position.z)
			if (cameraMode === 'chase') {
				if (shouldSnapChaseCamera(camera.position, desired)) {
					camera.position.copy(desired)
				} else {
					camera.position.lerp(desired, chaseCameraFactor(dt))
				}
			} else {
				camera.position.copy(desired)
			}
			const minHeight = terrainHeight(camera.position.x, camera.position.z) + 0.5
			if (camera.position.y < minHeight) {
				camera.position.y = minHeight
			}
			camera.lookAt(placement.lookAt.x, placement.lookAt.y, placement.lookAt.z)
			renderer.render(scene, camera)
		},
		dispose() {
			window.removeEventListener('resize', resize)
			scene.traverse((object) => {
				if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
					const mesh = object as THREE.Mesh
					if (mesh.geometry) {
						mesh.geometry.dispose()
					}
					const material = mesh.material
					if (Array.isArray(material)) {
						material.forEach((entry) => entry.dispose())
					} else if (material) {
						const disposable = material as { dispose: () => void; map?: { dispose: () => void } }
						if (disposable.map) {
							disposable.map.dispose()
						}
						disposable.dispose()
					}
				}
			})
			renderer.dispose()
		},
	}
}
