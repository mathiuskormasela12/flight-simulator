import type { RefObject, ReactNode } from 'react'

type Props = {
	canvasRef: RefObject<HTMLCanvasElement | null>
	children: ReactNode
}

export function GameScreen({ canvasRef, children }: Props) {
	return (
		<div className="relative h-screen w-screen overflow-hidden bg-sky-300">
			<canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
			{children}
		</div>
	)
}
