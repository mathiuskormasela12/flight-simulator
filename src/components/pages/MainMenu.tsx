import { useAtomValue, useSetAtom } from 'jotai'
import { stripDisplayName } from '../../sim/landing'
import type { LandingRating, StripId } from '../../sim/types'
import { getSharedFlightAudio } from '../../audio/audio'
import { recordsAtom, screenAtom } from '../../state/atoms'
import { ChallengePicker } from '../organisms/ChallengePicker'
import { SettingsPanel } from '../organisms/SettingsPanel'

export function MainMenu() {
	const setScreen = useSetAtom(screenAtom)
	const startFlying = () => {
		void getSharedFlightAudio().unlock()
		setScreen('game')
	}
	const records = useAtomValue(recordsAtom)
	const bestRatings = Object.entries(records.bestRatingByStrip).filter((entry): entry is [StripId, LandingRating] => entry[1] !== null)
	return (
		<main className="flex h-screen flex-col items-center justify-center gap-6 overflow-y-auto bg-gradient-to-b from-sky-900 via-orange-400 to-amber-200 px-6 py-10 text-center text-white">
			<h1 className="text-6xl font-black tracking-[0.3em] drop-shadow-lg sm:text-7xl">SKYBOUND</h1>
			<p className="max-w-md text-lg font-semibold text-white/90 drop-shadow">
				Take the Skyhopper off the Main Strip, fly over the island, and bring her back down.
			</p>
			<button
				type="button"
				onClick={startFlying}
				className="rounded-full bg-yellow-400 px-8 py-4 text-lg font-black text-slate-900 shadow-xl transition hover:scale-105 hover:bg-yellow-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
			>
				Start Flying ✈
			</button>
			{records.totalLandings > 0 && (
				<p className="rounded-full border border-white/25 bg-slate-950/45 px-5 py-2 text-sm font-bold backdrop-blur-md">
					{records.totalLandings} Landings{bestRatings.length > 0 && ` · Best: ${bestRatings.map(([strip, rating]) => `${stripDisplayName(strip)}: ${rating}`).join(' · ')}`}
				</p>
			)}
			<div className="w-full max-w-md flex flex-col gap-4">
				<ChallengePicker />
				<SettingsPanel />
			</div>
			<p className="text-sm font-semibold text-white/85 drop-shadow">
				Hold Shift for throttle · W/S pitch · A/D roll · Space brake · R reset · Esc pause
			</p>
		</main>
	)
}
