import * as THREE from 'three'
import { distanceFromStrip, MAIN_STRIP, STRIPS } from '../sim/terrain'
import { DEFAULT_WIND, windsockYaw } from '../sim/wind'
import type { StripDefinition } from '../sim/terrain'
import type { TerrainHeight } from '../sim/types'
import { asphaltTexture, cloudTexture, grassStripTexture, grassTexture, seededRandom } from './textures'

export function buildTerrain(terrainHeight: TerrainHeight): THREE.Mesh {
	const geometry = new THREE.PlaneGeometry(2000, 2000, 128, 128)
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
		const variation = 0.92 + 0.08 * Math.sin(x * 0.13 + 3.1) * Math.cos(z * 0.11 - 1.7)
		if (height < 0) {
			color.copy(shore)
		} else if (height < 1.2) {
			color.copy(sand)
		} else if (height < 5.5 && Math.sin(x * 0.05) * Math.cos(z * 0.045) > 0.25) {
			color.copy(forest)
		} else {
			color.copy(grass)
		}
		colors[i * 3] = color.r * variation
		colors[i * 3 + 1] = color.g * variation
		colors[i * 3 + 2] = color.b * variation
	}
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
	geometry.computeVertexNormals()
	const terrain = new THREE.Mesh(
		geometry,
		new THREE.MeshStandardMaterial({ map: grassTexture(), vertexColors: true, flatShading: true, roughness: 1 }),
	)
	terrain.receiveShadow = true
	return terrain
}

function buildStripMarkings(strip: StripDefinition, group: THREE.Group): void {
	const marking = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 })
	for (const offsetX of [-strip.width / 2 + 1, strip.width / 2 - 1]) {
		const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, strip.length), marking)
		line.rotation.x = -Math.PI / 2
		line.position.set(offsetX, 0.06, 0)
		group.add(line)
	}
	const dashPositions: number[] = []
	for (let localZ = -strip.length / 2 + 10; localZ < strip.length / 2 - 4; localZ += 14) {
		dashPositions.push(localZ)
	}
	const dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.6, 6), marking, dashPositions.length)
	const dashMatrix = new THREE.Matrix4()
	const dashQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
	const dashScale = new THREE.Vector3(1, 1, 1)
	dashPositions.forEach((localZ, index) => {
		dashMatrix.compose(new THREE.Vector3(0, 0.06, localZ), dashQuaternion, dashScale)
		dashes.setMatrixAt(index, dashMatrix)
	})
	group.add(dashes)
}

function beaconMaterial(opacity: number): THREE.MeshBasicMaterial {
	return new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
}

export function buildChallengeBeacon(): { group: THREE.Group; beam: THREE.Mesh; ring: THREE.Mesh } {
	const group = new THREE.Group()
	const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 90, 20, 1, true), beaconMaterial(0.45))
	beam.position.y = 45
	group.add(beam)
	const ring = new THREE.Mesh(new THREE.RingGeometry(5.5, 8, 40), beaconMaterial(0.9))
	ring.rotation.x = -Math.PI / 2
	ring.position.y = 0.3
	group.add(ring)
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5, 10), new THREE.MeshBasicMaterial({ color: 0xffd34d }))
	pole.position.y = 2.5
	group.add(pole)
	group.visible = false
	return { group, beam, ring }
}

export function buildStrip(strip: StripDefinition, terrainHeight: TerrainHeight): THREE.Group {
	const group = new THREE.Group()
	const padHeight = terrainHeight(strip.x, strip.z)
	const texture = strip.paved ? asphaltTexture(strip.length) : grassStripTexture(strip.length, strip.width)
	const surface = new THREE.Mesh(
		new THREE.PlaneGeometry(strip.width, strip.length),
		new THREE.MeshStandardMaterial({ map: texture, roughness: strip.paved ? 0.95 : 1 }),
	)
	surface.rotation.x = -Math.PI / 2
	surface.position.y = padHeight + 0.06
	surface.receiveShadow = true
	group.add(surface)
	if (strip.paved) {
		const markings = new THREE.Group()
		markings.position.y = padHeight + 0.06
		buildStripMarkings(strip, markings)
		group.add(markings)
	}
	group.position.set(strip.x, 0, strip.z)
	group.rotation.y = strip.rotation
	return group
}

function prismRoof(width: number, height: number, depth: number, material: THREE.Material): THREE.Mesh {
	const shape = new THREE.Shape()
	shape.moveTo(-width / 2, 0)
	shape.lineTo(width / 2, 0)
	shape.lineTo(0, height)
	shape.closePath()
	const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
	geometry.translate(0, 0, -depth / 2)
	const roof = new THREE.Mesh(geometry, material)
	roof.castShadow = true
	return roof
}

function buildHangar(x: number, z: number, terrainHeight: TerrainHeight, wallMaterial: THREE.Material, roofMaterial: THREE.Material): THREE.Group {
	const group = new THREE.Group()
	const wall = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 14), wallMaterial)
	wall.position.y = 2.5
	wall.castShadow = true
	wall.receiveShadow = true
	group.add(wall)
	const roof = prismRoof(13, 3, 15, roofMaterial)
	roof.position.y = 5
	group.add(roof)
	const door = new THREE.Mesh(new THREE.BoxGeometry(8, 3.4, 0.2), new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8 }))
	door.position.set(0, 1.7, 7.05)
	group.add(door)
	const baseHeight = Math.min(
		terrainHeight(x - 7, z - 6),
		terrainHeight(x - 7, z + 6),
		terrainHeight(x + 7, z - 6),
		terrainHeight(x + 7, z + 6),
	)
	group.position.set(x, baseHeight - 0.3, z)
	group.rotation.y = Math.PI / 2
	return group
}

function buildControlTower(x: number, z: number, terrainHeight: TerrainHeight): THREE.Group {
	const group = new THREE.Group()
	const shaftMaterial = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.9 })
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 14, 10), shaftMaterial)
	shaft.position.y = 7
	shaft.castShadow = true
	group.add(shaft)
	const cab = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2, 10), new THREE.MeshStandardMaterial({ color: 0x9fd8e8, roughness: 0.15, metalness: 0.4 }))
	cab.position.y = 15
	cab.castShadow = true
	group.add(cab)
	const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0xd9503c, roughness: 0.7 }))
	roof.position.y = 16.6
	roof.castShadow = true
	group.add(roof)
	group.position.set(x, terrainHeight(x, z), z)
	return group
}

export function buildWindsock(x: number, z: number, terrainHeight: TerrainHeight): THREE.Group {
	const group = new THREE.Group()
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6, 8), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.5, metalness: 0.6 }))
	pole.position.y = 3
	pole.castShadow = true
	group.add(pole)
	const sock = new THREE.Group()
	const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 })
	const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
	for (let i = 0; i < 3; i += 1) {
		const segment = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.08, 0.32 - (i + 1) * 0.08, 0.75, 10, 1, true), i % 2 === 0 ? orange : white)
		segment.rotation.z = Math.PI / 2
		segment.position.x = 0.4 + i * 0.75
		sock.add(segment)
	}
	sock.position.set(0.1, 5.8, 0)
	group.add(sock)
	group.position.set(x, terrainHeight(x, z), z)
	group.rotation.y = windsockYaw(DEFAULT_WIND)
	return group
}

export function buildAirportDressing(terrainHeight: TerrainHeight): THREE.Group {
	const group = new THREE.Group()
	const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.9 })
	const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x7a4a32, roughness: 0.9 })
	const sideX = MAIN_STRIP.x + MAIN_STRIP.width / 2 + 36
	group.add(buildHangar(sideX, -60, terrainHeight, wallMaterial, roofMaterial))
	group.add(buildHangar(sideX, 40, terrainHeight, wallMaterial, roofMaterial))
	group.add(buildControlTower(sideX + 8, -10, terrainHeight))
	group.add(buildWindsock(MAIN_STRIP.x + MAIN_STRIP.width / 2 + 6, -140, terrainHeight))
	const crateMaterial = new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 1 })
	const cratePositions: Array<[number, number]> = [
		[sideX - 6, -34],
		[sideX - 4.4, -34],
		[sideX - 5.2, -33.2],
		[sideX - 5.2, 58],
	]
	const crates = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), crateMaterial, cratePositions.length)
	const crateMatrix = new THREE.Matrix4()
	const crateQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3, 0))
	const crateScale = new THREE.Vector3(1, 1, 1)
	cratePositions.forEach(([x, z], index) => {
		crateMatrix.compose(new THREE.Vector3(x, terrainHeight(x, z) + 0.8, z), crateQuaternion, crateScale)
		crates.setMatrixAt(index, crateMatrix)
	})
	crates.castShadow = true
	group.add(crates)
	return group
}

export function buildScenery(terrainHeight: TerrainHeight): { group: THREE.Group; clouds: THREE.Sprite[] } {
	const group = new THREE.Group()
	const random = seededRandom(172)
	const awayFromStrips = (x: number, z: number): boolean => STRIPS.every((strip) => distanceFromStrip(x, z, strip) > 22)
	const trunkGeometry = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6)
	const canopyGeometry = new THREE.ConeGeometry(2.4, 7, 8)
	const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 1 })
	const canopyMaterial = new THREE.MeshStandardMaterial({ color: 0x2e7d43, roughness: 1, flatShading: true })
	const trees: Array<{ x: number; z: number; height: number; scale: number }> = []
	let attempts = 0
	while (trees.length < 240 && attempts < 3000) {
		attempts += 1
		const x = (random() - 0.5) * 1700
		const z = (random() - 0.5) * 1700
		const height = terrainHeight(x, z)
		if (height > 3 && height < 13 && awayFromStrips(x, z) && Math.hypot(x, z) < 850) {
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
	const rocks: Array<{ x: number; z: number; height: number; scale: number }> = []
	for (let i = 0; i < 24; i += 1) {
		const x = (random() - 0.5) * 1500
		const z = (random() - 0.5) * 1500
		const height = terrainHeight(x, z)
		if (height < 2 || height > 11 || !awayFromStrips(x, z)) {
			continue
		}
		rocks.push({ x, z, height, scale: 1 + random() * 1.6 })
	}
	const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMaterial, rocks.length)
	const rockMatrix = new THREE.Matrix4()
	const rockPosition = new THREE.Vector3()
	const rockScale = new THREE.Vector3()
	const rockQuaternion = new THREE.Quaternion()
	rocks.forEach((rock, index) => {
		rockPosition.set(rock.x, rock.height + 0.4 * rock.scale, rock.z)
		rockScale.setScalar(rock.scale)
		rockMatrix.compose(rockPosition, rockQuaternion, rockScale)
		rockMesh.setMatrixAt(index, rockMatrix)
	})
	rockMesh.castShadow = true
	group.add(rockMesh)
	const clouds: THREE.Sprite[] = []
	const cloudMaterial = new THREE.SpriteMaterial({ map: cloudTexture(), transparent: true, depthWrite: false, opacity: 0.85 })
	for (let i = 0; i < 12; i += 1) {
		const sprite = new THREE.Sprite(cloudMaterial)
		const cloudScale = 70 + random() * 50
		sprite.scale.set(cloudScale, cloudScale * 0.45, 1)
		sprite.position.set((random() - 0.5) * 1600, 130 + random() * 70, (random() - 0.5) * 1600)
		clouds.push(sprite)
		group.add(sprite)
	}
	return { group, clouds }
}
