import * as THREE from 'three'

export type SkyhopperParts = {
	group: THREE.Group
	propeller: THREE.Group
	flapHinges: THREE.Group[]
}

function cylinderBetween(start: THREE.Vector3, end: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh {
	const direction = new THREE.Vector3().subVectors(end, start)
	const length = direction.length()
	const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), material)
	mesh.position.copy(start).addScaledVector(direction, 0.5)
	mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
	mesh.castShadow = true
	return mesh
}

function buildFlap(side: number, material: THREE.Material): THREE.Group {
	const hinge = new THREE.Group()
	hinge.position.set(side * 3.4, 1.05, 0.42)
	const flap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.72), material)
	flap.position.z = 0.36
	flap.castShadow = true
	hinge.add(flap)
	return hinge
}

export function buildSkyhopper(): SkyhopperParts {
	const group = new THREE.Group()
	const body = new THREE.MeshStandardMaterial({ color: 0xd9503c, roughness: 0.6 })
	const cream = new THREE.MeshStandardMaterial({ color: 0xf5ead6, roughness: 0.6 })
	const door = new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.6 })
	const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8e8, roughness: 0.15, metalness: 0.4 })
	const dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 })
	const metal = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.4, metalness: 0.7 })

	const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 6, 12), body)
	fuselage.rotation.x = Math.PI / 2
	fuselage.castShadow = true
	group.add(fuselage)
	const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 1, 12), cream)
	nose.rotation.x = Math.PI / 2
	nose.position.z = -3.4
	group.add(nose)
	const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.14, 1.2, 10), body)
	tail.rotation.x = Math.PI / 2
	tail.position.z = 3.5
	group.add(tail)
	const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), glass)
	canopy.scale.set(1, 0.8, 1.5)
	canopy.position.set(0, 0.45, -0.6)
	group.add(canopy)
	const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 1.6), cream)
	wing.position.set(0, 1.05, -0.3)
	wing.castShadow = true
	group.add(wing)
	const flapHinges = [buildFlap(-1, cream), buildFlap(1, cream)]
	group.add(...flapHinges)
	const tailplane = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1), cream)
	tailplane.position.set(0, 0.5, 2.8)
	tailplane.castShadow = true
	group.add(tailplane)
	const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 1.4), body)
	fin.position.set(0, 1.05, 2.8)
	fin.castShadow = true
	group.add(fin)

	for (const side of [-1, 1]) {
		group.add(
			cylinderBetween(new THREE.Vector3(side * 0.45, -0.15, -0.25), new THREE.Vector3(side * 4.3, 1.02, -0.35), 0.05, dark),
		)
		const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 1.15), door)
		doorMesh.position.set(side * 0.54, 0.12, -0.15)
		group.add(doorMesh)
		const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.3), dark)
		handle.position.set(side * 0.58, 0.12, 0.28)
		group.add(handle)
		const wheelX = side * 0.9
		const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), dark)
		strut.position.set(wheelX, -0.85, -0.9)
		group.add(strut)
		const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), dark)
		wheel.rotation.z = Math.PI / 2
		wheel.position.set(wheelX, -1.3, -0.9)
		wheel.castShadow = true
		group.add(wheel)
		const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 8), metal)
		hub.rotation.z = Math.PI / 2
		hub.position.copy(wheel.position)
		group.add(hub)
	}
	group.add(cylinderBetween(new THREE.Vector3(0, -0.35, 2.6), new THREE.Vector3(0, -1.15, 2.6), 0.05, dark))
	const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 10), dark)
	tailWheel.rotation.z = Math.PI / 2
	tailWheel.position.set(0, -1.3, 2.6)
	tailWheel.castShadow = true
	group.add(tailWheel)

	const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.6, 8), metal)
	exhaust.rotation.x = Math.PI / 2
	exhaust.position.set(0.42, -0.22, -3.35)
	group.add(exhaust)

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
	group.rotation.order = 'YXZ'
	return { group, propeller, flapHinges }
}
