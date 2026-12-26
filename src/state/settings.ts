export type Settings = {
	sensitivity: number
	volume: number
	hudVisible: boolean
	stabilityAssist: boolean
}

export const DEFAULT_SETTINGS: Settings = {
	sensitivity: 50,
	volume: 70,
	hudVisible: true,
	stabilityAssist: true,
}

export const SETTINGS_STORAGE_KEY = 'skybound:settings:v1'

function isPercent(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

const SETTINGS_KEYS = ['sensitivity', 'volume', 'hudVisible', 'stabilityAssist'] as const

export function isSettings(value: unknown): value is Settings {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false
	}
	const candidate = value as Record<string, unknown>
	if (Object.keys(candidate).length !== SETTINGS_KEYS.length || !SETTINGS_KEYS.every((key) => key in candidate)) {
		return false
	}
	return (
		isPercent(candidate.sensitivity) &&
		isPercent(candidate.volume) &&
		typeof candidate.hudVisible === 'boolean' &&
		typeof candidate.stabilityAssist === 'boolean'
	)
}

export function sensitivityFactor(sensitivity: number): number {
	return 0.5 + (Math.min(100, Math.max(0, sensitivity)) / 100)
}
