import { useAtom } from 'jotai'
import type { Settings } from '../../state/atoms'
import { settingsAtom } from '../../state/atoms'

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
	return (
		<div className="flex items-center justify-between gap-4">
			<span className="text-sm font-bold">{label}</span>
			<button
				type="button"
				aria-pressed={value}
				onClick={() => onChange(!value)}
				className={`rounded-full px-4 py-1.5 text-sm font-black transition ${value ? 'bg-yellow-400 text-slate-900' : 'border border-white/40 bg-white/10 text-white'}`}
			>
				{value ? 'ON' : 'OFF'}
			</button>
		</div>
	)
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
	return (
		<label className="block">
			<span className="mb-1 flex items-baseline justify-between text-sm font-bold">
				{label} <span className="tabular-nums">{value}%</span>
			</span>
			<input type="range" min={0} max={100} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full" />
		</label>
	)
}

export function SettingsPanel() {
	const [settings, setSettings] = useAtom(settingsAtom)
	const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }))
	return (
		<section className="pointer-events-auto w-full rounded-3xl border border-white/25 bg-slate-950/50 p-5 text-left text-white shadow-2xl backdrop-blur-xl" aria-label="Settings">
			<h2 className="mb-4 text-lg font-black tracking-[0.25em]">SETTINGS</h2>
			<div className="flex flex-col gap-4">
				<Slider label="Sensitivity" value={settings.sensitivity} onChange={(sensitivity) => update({ sensitivity })} />
				<Slider label="Volume" value={settings.volume} onChange={(volume) => update({ volume })} />
				<Toggle label="HUD visible" value={settings.hudVisible} onChange={(hudVisible) => update({ hudVisible })} />
				<Toggle label="Stability Assist" value={settings.stabilityAssist} onChange={(stabilityAssist) => update({ stabilityAssist })} />
			</div>
		</section>
	)
}
