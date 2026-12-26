type Props = {
	label: string
	value: number
	onChange: (value: number) => void
}

export function SettingSlider({ label, value, onChange }: Props) {
	return (
		<label className="block">
			<span className="mb-1 flex items-baseline justify-between text-sm font-bold">
				{label} <span className="tabular-nums">{value}%</span>
			</span>
			<input type="range" min={0} max={100} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full" />
		</label>
	)
}
