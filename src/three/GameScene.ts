import * as THREE from 'three'
import { islandTerrainHeight, MAIN_STRIP } from '../sim/terrain'
import type { SimState, TerrainHeight } from '../sim/types'

export type GameScene = {
	render(state: SimState, dt: number): void
	dispose(): void
}

function seededRandom(seed: number): () => number {
	let value = seed >>> 0
	return () => {
		value = (value * 1664525 + 1013904223) >>> 0
		return value / 4294967296
	}
}

function buildSkyDome(): THREE.Mesh {
	const material = new THREE.ShaderMaterial({
		side: THREE.BackSide,
		depthWrite: false,
		vertexShader: `
			varying vec3 vWorldPosition;
			void main() {
				vec4 worldPosition = modelMatrix * vec4(position, 1.0);
				vWorldPosition = worldPosition.xyz;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: `
			varying vec3 vWorldPosition;
			void main() {
				float h = normalize(vWorldPosition).y;
				vec3 horizon = vec3(0.98, 0.62, 0.38);
				vec3 zenith = vec3(0.18, 0.38, 0.68);
				vec3 color = mix(horizon, zenith, smoothstep(0.0, 0.55, h));
				gl_FragColor = vec4(color, 1.0);
			}
		`,
	})
	return new THREE.Mesh(new THREE.SphereGeometry(1800, 20, 12), material)
}

function buildTerrain(terrainHeight: TerrainHeight): THREE.Mesh {
	const geometry = new THREE.PlaneGeometry(2000, 2000, 96, 96)
	geometry.rotateX(-Math.PI / 2)
	const positions = geometry.getAttribute('position')
	const colors = new Float32Array(positions.count * 3)
	const sand = new THREE.Color(0xd9b878)
	const grass = new THREE.Color(0x5fae4e)
	const forest = new THREE.Color(0x2f7d46)
	const shore = new THREE.Color(0x8f9a6b)
	const color = new THREE.Color()
	for (let i = 0; i < positions.count; i += 1) {
		const x = positions.getX(i)
		const z = positions.getZ(i)
		const height = terrainHeight(x, z)
		positions.setY(i, height)
		if (height < 0) {
			color.copy(shore)
		} else if (height < 1.2) {
			color.copy(sand)
		} else if (height < 5.5 && Math.sin(x * 0.05) * Math.cos(z * 0.045) > 0.25) {
			color.copy(forest)
		} else {
			color.copy(grass)
		}
		colors[i * 3] = color.r
		colors[i * 3 + 1] = color.g
		colors[i * 3 + 2] = color.b
	}
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
	geometry.computeVertexNormals()
	return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }))
}

function buildMainStrip(): THREE.Group {
	const group = new THREE.Group()
	const asphalt = new THREE.Mesh(
		new THREE.PlaneGeometry(MAIN_STRIP.width, MAIN_STRIP.length),
		new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.95 }),
	)
	asphalt.rotation.x = -Math.PI / 2
	asphalt.position.set(MAIN_STRIP.x, 0.06, MAIN_STRIP.z)
	asphalt.receiveShadow = true
	group.add(asphalt)
	const marking = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 })
	for (const offsetX of [-MAIN_STRIP.width / 2 + 1, MAIN_STRIP.width / 2 - 1]) {
		const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, MAIN_STRIP.length), marking)
		line.rotation.x = -Math.PI / 2
		line.position.set(MAIN_STRIP.x + offsetX, 0.12, MAIN_STRIP.z)
		group.add(line)
	}
	for (let z = -MAIN_STRIP.length / 2 + 10; z < MAIN_STRIP.length / 2 - 4; z += 14) {
		const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 6), marking)
		dash.rotation.x = -Math.PI / 2
		dash.position.set(MAIN_STRIP.x, 0.12, MAIN_STRIP.z + z)
		group.add(dash)
	}
	return group
}

function buildSkyhopper(): { group: THREE.Group; propeller: THREE.Group } {
	const group = new THREE.Group()
	const body = new THREE.MeshStandardMaterial({ color: 0xd9503c, roughness: 0.6 })
	const cream = new THREE.MeshStandardMaterial({ color: 0xf5ead6, roughness: 0.6 })
	const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8e8, roughness: 0.15, metalness: 0.4 })
	const dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 })
	const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 6, 12), body)
	fuselage.rotation.x = Math.PI / 2
	fuselage.castShadow = true
	group.add(fuselage)
	const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 1, 12), cream)
	nose.rotation.x = Math.PI / 2
	nose.position.z = -3.4
	group.add(nose)
	const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), glass)
	canopy.scale.set(1, 0.8, 1.5)
	canopy.position.set(0, 0.45, -0.6)
	group.add(canopy)
	const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 1.6), cream)
	wing.position.set(0, 1.05, -0.3)
	wing.castShadow = true
	group.add(wing)
	const tailplane = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1), cream)
	tailplane.position.set(0, 0.5, 2.8)
	group.add(tailplane)
	const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 1.4), body)
	fin.position.set(0, 1.05, 2.8)
	group.add(fin)
	const propeller = new THREE.Group()
	const bladeMaterial = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.5 })
	const bladeA = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.08), bladeMaterial)
	const bladeB = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 0.08), bladeMaterial)
	propeller.add(bladeA, bladeB)
	propeller.position.z = -4.05
	group.add(propeller)
	const spinner = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), dark)
	spinner.position.z = -4.1
	group.add(spinner)
	for (const wheelX of [-0.9, 0.9]) {
		const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), dark)
		strut.position.set(wheelX, -0.85, -0.9)
		group.add(strut)
		const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), dark)
		wheel.rotation.z = Math.PI / 2
		wheel.position.set(wheelX, -1.3, -0.9)
		wheel.castShadow = true
		group.add(wheel)
	}
	const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 10), dark)
	tailWheel.rotation.z = Math.PI / 2
	tailWheel.position.set(0, -1.15, 2.6)
	group.add(tailWheel)
	group.rotation.order = 'YXZ'
	return { group, propeller }
}

function buildScenery(terrainHeight: TerrainHeight): THREE.Group {
	const group = new THREE.Group()
	const random = seededRandom(172)
	const trunkGeometry = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6)
	const canopyGeometry = new THREE.ConeGeometry(2.4, 7, 8)
	const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 1 })
	const canopyMaterial = new THREE.MeshStandardMaterial({ color: 0x2e7d43, roughness: 1, flatShading: true })
	const trees: Array<{ x: number; z: number; height: number; scale: number }> = []
	let attempts = 0
	while (trees.length < 160 && attempts < 1200) {
		attempts += 1
		const x = (random() - 0.5) * 1700
		const z = (random() - 0.5) * 1700
		const height = terrainHeight(x, z)
		const distanceFromStrip = Math.hypot(Math.max(Math.abs(x - MAIN_STRIP.x) - MAIN_STRIP.width / 2, 0), Math.max(Math.abs(z - MAIN_STRIP.z) - MAIN_STRIP.length / 2, 0))
		if (height > 3 && height < 13 && distanceFromStrip > 22 && Math.hypot(x, z) < 850) {
			trees.push({ x, z, height, scale: 0.8 + random() * 0.6 })
		}
	}
	const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, trees.length)
	const canopies = new THREE.InstancedMesh(canopyGeometry, canopyMaterial, trees.length)
	const matrix = new THREE.Matrix4()
	const quaternion = new THREE.Quaternion()
	const scale = new THREE.Vector3()
	const position = new THREE.Vector3()
	trees.forEach((tree, index) => {
		quaternion.setFromEuler(new THREE.Euler(0, random() * Math.PI * 2, 0))
		position.set(tree.x, tree.height + 0.8 * tree.scale, tree.z)
		scale.set(tree.scale, tree.scale, tree.scale)
		matrix.compose(position, quaternion, scale)
		trunks.setMatrixAt(index, matrix)
		position.set(tree.x, tree.height + (1.6 + 3.5) * tree.scale, tree.z)
		matrix.compose(position, quaternion, scale)
		canopies.setMatrixAt(index, matrix)
	})
	trunks.castShadow = true
	canopies.castShadow = true
	group.add(trunks, canopies)
	const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 1, flatShading: true })
	for (let i = 0; i < 24; i += 1) {
		const x = (random() - 0.5) * 1500
		const z = (random() - 0.5) * 1500
		const height = terrainHeight(x, z)
		if (height < 2 || height > 11) {
			continue
		}
		const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + random() * 1.6, 0), rockMaterial)
		rock.position.set(x, height + 0.4, z)
		rock.castShadow = true
		group.add(rock)
	}
	const cloudMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x444444 })
	for (let i = 0; i < 9; i += 1) {
		const cloud = new THREE.Group()
		for (let j = 0; j < 4; j += 1) {
			const puff = new THREE.Mesh(new THREE.SphereGeometry(8 + random() * 7, 10, 8), cloudMaterial)
			puff.scale.y = 0.45
			puff.position.set(j * 11 - 16, random() * 2, random() * 4 - 2)
			cloud.add(puff)
		}
		cloud.position.set((random() - 0.5) * 1600, 130 + random() * 70, (random() - 0.5) * 1600)
		group.add(cloud)
	}
	return group
}

export function createGameScene(canvas: HTMLCanvasElement, terrainHeight: TerrainHeight = islandTerrainHeight): GameScene {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
	renderer.shadowMap.enabled = true
	renderer.shadowMap.type = THREE.PCFShadowMap
	const scene = new THREE.Scene()
	scene.fog = new THREE.Fog(0xf2a65a, 250, 1600)
	const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 4000)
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
	scene.add(buildSkyDome())
	const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x2b7f9e, roughness: 0.35, metalness: 0.1 }))
	sea.rotation.x = -Math.PI / 2
	sea.position.y = -4.8
	scene.add(sea)
	const terrain = buildTerrain(terrainHeight)
	terrain.receiveShadow = true
	scene.add(terrain)
	scene.add(buildMainStrip())
	scene.add(buildScenery(terrainHeight))
	const { group: aircraft, propeller } = buildSkyhopper()
	scene.add(aircraft)
	const resize = () => {
		const width = canvas.clientWidth || window.innerWidth
		const height = canvas.clientHeight || window.innerHeight
		renderer.setSize(width, height, false)
		camera.aspect = width / height
		camera.updateProjectionMatrix()
	}
	resize()
	window.addEventListener('resize', resize)
	return {
		render(state, dt) {
			aircraft.position.set(state.position.x, state.position.y + 1.3, state.position.z)
			aircraft.rotation.set(state.pitch, state.yaw, -state.roll)
			propeller.rotation.z += dt * (4 + state.throttle * 28)
			sun.position.set(state.position.x + 140, state.position.y + 190, state.position.z + 70)
			sun.target.position.set(state.position.x, state.position.y, state.position.z)
			sun.target.updateMatrixWorld()
			const forward = new THREE.Vector3(Math.sin(state.yaw), 0, -Math.cos(state.yaw))
			const desired = new THREE.Vector3()
				.copy(aircraft.position)
				.addScaledVector(forward, -11)
			desired.y += 3.4
			if (camera.position.distanceTo(desired) > 40) {
				camera.position.copy(desired)
			} else {
				const factor = 1 - Math.exp(-dt * 4)
				camera.position.lerp(desired, factor)
			}
			const lookTarget = new THREE.Vector3().copy(aircraft.position).addScaledVector(forward, 12)
			lookTarget.y += 1
			camera.lookAt(lookTarget)
			renderer.render(scene, camera)
		},
		dispose() {
			window.removeEventListener('resize', resize)
			scene.traverse((object) => {
				if (object instanceof THREE.Mesh) {
					object.geometry.dispose()
					const material = object.material
					if (Array.isArray(material)) {
						material.forEach((entry) => entry.dispose())
					} else {
						material.dispose()
					}
				}
			})
			renderer.dispose()
		},
	}
}
