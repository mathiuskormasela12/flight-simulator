type Props = {
	label: string
	value: boolean
	onChange: (value: boolean) => void
}

export function SettingToggle({ label, value, onChange }: Props) {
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
