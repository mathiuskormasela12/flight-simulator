import { atom } from 'jotai'
import { atomWithStorage, createJSONStorage, unstable_withStorageValidator } from 'jotai/vanilla/utils'

export type SyncStringStorage = {
	getItem: (key: string) => string | null
	setItem: (key: string, value: string) => void
	removeItem: (key: string) => void
}
import { deriveHudSnapshot } from '../sim/hud'
import type { HudSnapshot } from '../sim/hud'
import { createInitialState } from '../sim/sim'
import type { LandingRating, StripId } from '../sim/types'

export type Screen = 'menu' | 'game'

export const screenAtom = atom<Screen>('menu')

export const pausedAtom = atom(false)

export const hudSnapshotAtom = atom<HudSnapshot>(deriveHudSnapshot(createInitialState()))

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
export const RECORDS_STORAGE_KEY = 'skybound:records:v1'

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPercent(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

function isSettings(value: unknown): value is Settings {
	return isPlainRecord(value) && isPercent(value.sensitivity) && isPercent(value.volume) && typeof value.hudVisible === 'boolean' && typeof value.stabilityAssist === 'boolean'
}

export type Records = {
	totalLandings: number
	bestRatingByStrip: Record<StripId, LandingRating | null>
}

export const DEFAULT_RECORDS: Records = {
	totalLandings: 0,
	bestRatingByStrip: { main: null, 'grass-1': null, 'grass-2': null },
}

const RATING_RANK: Record<LandingRating, number> = { Hard: 0, Good: 1, Perfect: 2 }

function isRecords(value: unknown): value is Records {
	if (!isPlainRecord(value) || typeof value.totalLandings !== 'number' || !Number.isInteger(value.totalLandings) || value.totalLandings < 0 || !isPlainRecord(value.bestRatingByStrip)) {
		return false
	}
	const byStrip: Record<string, unknown> = value.bestRatingByStrip
	return (Object.keys(DEFAULT_RECORDS.bestRatingByStrip) as StripId[]).every((stripId) => {
		const rating = byStrip[stripId]
		return rating === null || rating === 'Perfect' || rating === 'Good' || rating === 'Hard'
	})
}

function persistedAtom<Value>(key: string, initialValue: Value, validate: (value: unknown) => value is Value, storage?: SyncStringStorage) {
	return atomWithStorage(key, initialValue, unstable_withStorageValidator(validate)(storage ? createJSONStorage(() => storage) : createJSONStorage()), { getOnInit: true })
}

export function createSettingsAtom(storage?: SyncStringStorage) {
	return persistedAtom(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS, isSettings, storage)
}

export function createRecordsAtom(storage?: SyncStringStorage) {
	return persistedAtom(RECORDS_STORAGE_KEY, DEFAULT_RECORDS, isRecords, storage)
}

export const settingsAtom = createSettingsAtom()

export const recordsAtom = createRecordsAtom()

export function sensitivityFactor(sensitivity: number): number {
	return 0.5 + (Math.min(100, Math.max(0, sensitivity)) / 100) * 1
}

export function applyLandingToRecords(records: Records, stripId: StripId | null, rating: LandingRating): Records {
	if (stripId === null) {
		return { ...records, totalLandings: records.totalLandings + 1 }
	}
	const current = records.bestRatingByStrip[stripId]
	const best = current === null || RATING_RANK[rating] > RATING_RANK[current] ? rating : current
	return { ...records, totalLandings: records.totalLandings + 1, bestRatingByStrip: { ...records.bestRatingByStrip, [stripId]: best } }
}
