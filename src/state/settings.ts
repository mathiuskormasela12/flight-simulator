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

export function isSettings(value: unknown): value is Settings {
	return (
		typeof value === 'object' &&
		value !== null &&
		!Array.isArray(value) &&
		isPercent((value as Record<string, unknown>).sensitivity) &&
		isPercent((value as Record<string, unknown>).volume) &&
		typeof (value as Record<string, unknown>).hudVisible === 'boolean' &&
		typeof (value as Record<string, unknown>).stabilityAssist === 'boolean'
	)
}

export function sensitivityFactor(sensitivity: number): number {
	return 0.5 + (Math.min(100, Math.max(0, sensitivity)) / 100)
}
