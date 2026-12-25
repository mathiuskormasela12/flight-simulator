import { useSetAtom } from 'jotai'
import { screenAtom } from '../../state/atoms'

export function MainMenu() {
	const setScreen = useSetAtom(screenAtom)
	return (
		<main className="flex h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-900 via-orange-400 to-amber-200 px-6 text-center text-white">
			<h1 className="text-6xl font-black tracking-[0.3em] drop-shadow-lg sm:text-7xl">SKYBOUND</h1>
			<p className="max-w-md text-lg font-semibold text-white/90 drop-shadow">
				Take the Skyhopper off the Main Strip, fly over the island, and bring her back down.
			</p>
			<button
				type="button"
				onClick={() => setScreen('game')}
				className="rounded-full bg-yellow-400 px-8 py-4 text-lg font-black text-slate-900 shadow-xl transition hover:scale-105 hover:bg-yellow-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
			>
				Start Flying ✈
			</button>
			<p className="text-sm font-semibold text-white/85 drop-shadow">
				Hold Shift for throttle · W/S pitch · A/D roll · Space brake · R reset
			</p>
		</main>
	)
}
