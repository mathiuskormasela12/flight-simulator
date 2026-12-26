import { useState } from 'react'
import { useSetAtom } from 'jotai'
import { CHALLENGE_STRIP_ORDER } from '../../sim/challenge'
import { stripDisplayName } from '../../sim/landing'
import type { StripId } from '../../sim/types'
import { pendingChallengeTargetAtom } from '../../state/atoms'

export function ChallengePicker() {
	const setPendingChallengeTarget = useSetAtom(pendingChallengeTargetAtom)
	const [selected, setSelected] = useState<StripId | null>(null)
	return (
		<section className="pointer-events-auto w-full rounded-3xl border border-white/25 bg-slate-950/50 p-5 text-left text-white shadow-2xl backdrop-blur-xl" aria-label="Challenge target Strip">
			<h2 className="mb-1 text-lg font-black tracking-[0.25em]">CHALLENGE</h2>
			<p className="mb-4 text-sm font-semibold text-white/85">Pick a target Strip, then land there with a Good or Perfect rating. Press L in flight to cycle.</p>
			<div className="flex flex-col gap-2 sm:flex-row">
				{CHALLENGE_STRIP_ORDER.map((stripId) => (
					<button
						key={stripId}
						type="button"
						aria-pressed={selected === stripId}
						onClick={() => {
							setSelected(stripId)
							setPendingChallengeTarget(stripId)
						}}
						className={`rounded-full px-5 py-2.5 font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-white ${selected === stripId ? 'bg-yellow-400 text-slate-900 hover:bg-yellow-300' : 'border border-white/40 bg-slate-950/50 hover:bg-slate-900/70'}`}
					>
						🎯 {stripDisplayName(stripId)}
					</button>
				))}
			</div>
		</section>
	)
}
