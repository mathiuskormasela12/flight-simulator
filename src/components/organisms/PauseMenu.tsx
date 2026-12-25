import { useState } from 'react'
import { useSetAtom } from 'jotai'
import { pausedAtom, screenAtom } from '../../state/atoms'
import { SettingsPanel } from './SettingsPanel'

export function PauseMenu() {
	const setPaused = useSetAtom(pausedAtom)
	const setScreen = useSetAtom(screenAtom)
	const [showSettings, setShowSettings] = useState(false)
	return (
		<div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
			<div className="flex w-full max-w-md flex-col gap-4">
				<h2 className="text-center text-3xl font-black tracking-[0.3em] text-white drop-shadow">PAUSED</h2>
				<button
					type="button"
					onClick={() => setPaused(false)}
					className="rounded-full bg-yellow-400 px-8 py-4 text-lg font-black text-slate-900 shadow-xl transition hover:scale-105 hover:bg-yellow-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
				>
					Resume
				</button>
				<button
					type="button"
					onClick={() => setShowSettings((prev) => !prev)}
					aria-expanded={showSettings}
					className="rounded-full border border-white/40 bg-slate-950/50 px-8 py-3 font-bold text-white backdrop-blur-md transition hover:bg-slate-900/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
				>
					Settings
				</button>
				{showSettings && <SettingsPanel />}
				<button
					type="button"
					onClick={() => {
						setPaused(false)
						setScreen('menu')
					}}
					className="rounded-full border border-white/40 bg-slate-950/50 px-8 py-3 font-bold text-white backdrop-blur-md transition hover:bg-slate-900/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
				>
					Quit to Main Menu
				</button>
				<p className="text-center text-sm font-semibold text-white/85 drop-shadow">Press Esc to resume</p>
			</div>
		</div>
	)
}
