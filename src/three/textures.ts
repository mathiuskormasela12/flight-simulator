import * as THREE from 'three'

export function seededRandom(seed: number): () => number {
	let value = seed >>> 0
	return () => {
		value = (value * 1664525 + 1013904223) >>> 0
		return value / 4294967296
	}
}

function makeCanvasTexture(
	size: number,
	draw: (context: CanvasRenderingContext2D, random: () => number) => void,
	repeat: [number, number],
	seed: number,
): THREE.CanvasTexture {
	const canvas = document.createElement('canvas')
	canvas.width = size
	canvas.height = size
	const context = canvas.getContext('2d')
	if (!context) {
		throw new Error('Canvas 2D context is unavailable')
	}
	draw(context, seededRandom(seed))
	const texture = new THREE.CanvasTexture(canvas)
	texture.wrapS = THREE.RepeatWrapping
	texture.wrapT = THREE.RepeatWrapping
	texture.repeat.set(repeat[0], repeat[1])
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 4
	return texture
}

export function grassTexture(repeat: [number, number] = [160, 160]): THREE.CanvasTexture {
	return makeCanvasTexture(
		256,
		(context, random) => {
			context.fillStyle = '#b8c69a'
			context.fillRect(0, 0, 256, 256)
			for (let i = 0; i < 2600; i += 1) {
				const shade = 150 + Math.floor(random() * 70)
				context.fillStyle = `rgb(${shade - 25}, ${shade + 20}, ${shade - 60})`
				context.fillRect(Math.floor(random() * 256), Math.floor(random() * 256), 2, 3 + Math.floor(random() * 3))
			}
		},
		repeat,
		11,
	)
}

export function grassStripTexture(stripLength: number, stripWidth: number): THREE.CanvasTexture {
	return makeCanvasTexture(
		256,
		(context, random) => {
			context.fillStyle = '#a9b98c'
			context.fillRect(0, 0, 256, 256)
			for (let i = 0; i < 3200; i += 1) {
				const shade = 140 + Math.floor(random() * 60)
				context.fillStyle = `rgb(${shade - 20}, ${shade + 25}, ${shade - 55})`
				context.fillRect(Math.floor(random() * 256), Math.floor(random() * 256), 1, 4 + Math.floor(random() * 4))
			}
			context.fillStyle = 'rgba(70, 90, 50, 0.35)'
			for (let i = 0; i < 24; i += 1) {
				context.beginPath()
				context.arc(random() * 256, random() * 256, 6 + random() * 14, 0, Math.PI * 2)
				context.fill()
			}
		},
		[Math.max(1, Math.round(stripWidth)), Math.max(1, Math.round(stripLength / 8))],
		23,
	)
}

export function asphaltTexture(stripLength: number): THREE.CanvasTexture {
	return makeCanvasTexture(
		256,
		(context, random) => {
			context.fillStyle = '#565b63'
			context.fillRect(0, 0, 256, 256)
			for (let i = 0; i < 3200; i += 1) {
				const shade = 70 + Math.floor(random() * 40)
				context.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 6})`
				context.fillRect(Math.floor(random() * 256), Math.floor(random() * 256), 2, 2)
			}
			for (let i = 0; i < 14; i += 1) {
				context.fillStyle = 'rgba(30, 32, 36, 0.25)'
				context.beginPath()
				context.ellipse(random() * 256, random() * 256, 12 + random() * 26, 8 + random() * 16, random() * Math.PI, 0, Math.PI * 2)
				context.fill()
			}
		},
		[1, Math.max(1, Math.round(stripLength / 24))],
		37,
	)
}

export function waterTexture(): THREE.CanvasTexture {
	return makeCanvasTexture(
		256,
		(context, random) => {
			context.fillStyle = '#2e7fa8'
			context.fillRect(0, 0, 256, 256)
			for (let i = 0; i < 46; i += 1) {
				context.strokeStyle = `rgba(190, 230, 245, ${0.25 + random() * 0.35})`
				context.lineWidth = 1 + random() * 2
				const y = random() * 256
				const x = random() * 256
				context.beginPath()
				context.moveTo(x, y)
				context.bezierCurveTo(x + 20, y - 3, x + 40, y + 3, x + 60 + random() * 30, y)
				context.stroke()
			}
			for (let i = 0; i < 900; i += 1) {
				const shade = 60 + Math.floor(random() * 40)
				context.fillStyle = `rgb(${shade}, ${shade + 60}, ${shade + 90})`
				context.fillRect(Math.floor(random() * 256), Math.floor(random() * 256), 2, 2)
			}
		},
		[28, 28],
		53,
	)
}

export function cloudTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas')
	canvas.width = 256
	canvas.height = 128
	const context = canvas.getContext('2d')
	if (!context) {
		throw new Error('Canvas 2D context is unavailable')
	}
	const puffs: Array<[number, number, number]> = [
		[64, 74, 34],
		[110, 60, 44],
		[160, 68, 38],
		[196, 78, 28],
		[128, 82, 30],
	]
	for (const [x, y, radius] of puffs) {
		const gradient = context.createRadialGradient(x, y, 0, x, y, radius)
		gradient.addColorStop(0, 'rgba(255, 240, 225, 0.9)')
		gradient.addColorStop(0.6, 'rgba(255, 220, 190, 0.55)')
		gradient.addColorStop(1, 'rgba(255, 200, 170, 0)')
		context.fillStyle = gradient
		context.beginPath()
		context.arc(x, y, radius, 0, Math.PI * 2)
		context.fill()
	}
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	return texture
}
