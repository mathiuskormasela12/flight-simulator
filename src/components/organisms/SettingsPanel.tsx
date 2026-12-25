import { useAtom } from 'jotai'
import type { Settings } from '../../state/atoms'
import { settingsAtom } from '../../state/atoms'
import { SettingSlider } from '../atoms/SettingSlider'
import { SettingToggle } from '../atoms/SettingToggle'

export function SettingsPanel() {
	const [settings, setSettings] = useAtom(settingsAtom)
	const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }))
	return (
		<section className="pointer-events-auto w-full rounded-3xl border border-white/25 bg-slate-950/50 p-5 text-left text-white shadow-2xl backdrop-blur-xl" aria-label="Settings">
			<h2 className="mb-4 text-lg font-black tracking-[0.25em]">SETTINGS</h2>
			<div className="flex flex-col gap-4">
				<SettingSlider label="Sensitivity" value={settings.sensitivity} onChange={(sensitivity) => update({ sensitivity })} />
				<SettingSlider label="Volume" value={settings.volume} onChange={(volume) => update({ volume })} />
				<SettingToggle label="HUD visible" value={settings.hudVisible} onChange={(hudVisible) => update({ hudVisible })} />
				<SettingToggle label="Stability Assist" value={settings.stabilityAssist} onChange={(stabilityAssist) => update({ stabilityAssist })} />
			</div>
		</section>
	)
}
