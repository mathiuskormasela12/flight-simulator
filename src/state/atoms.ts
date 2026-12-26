import { atom } from 'jotai'
import { atomWithStorage, createJSONStorage, unstable_withStorageValidator } from 'jotai/vanilla/utils'
import { deriveHudSnapshot } from '../sim/hud'
import type { HudSnapshot } from '../sim/hud'
import { createInitialState } from '../sim/sim'
import type { StripId } from '../sim/types'
import { DEFAULT_CAMERA_MODE } from '../three/camera'
import type { CameraMode } from '../three/camera'
import { isRecords, RECORDS_STORAGE_KEY, DEFAULT_RECORDS } from './records'
import { isSettings, SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS } from './settings'

export type { Records } from './records'
export { DEFAULT_RECORDS, RECORDS_STORAGE_KEY, applyLandingToRecords } from './records'
export type { Settings } from './settings'
export { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, sensitivityFactor } from './settings'

export type SyncStringStorage = {
	getItem: (key: string) => string | null
	setItem: (key: string, value: string) => void
	removeItem: (key: string) => void
}

export type Screen = 'menu' | 'game'

export const screenAtom = atom<Screen>('menu')

export const pausedAtom = atom(false)

export const pendingChallengeTargetAtom = atom<StripId | null>(null)

export const cameraModeAtom = atom<CameraMode>(DEFAULT_CAMERA_MODE)

export const hudSnapshotAtom = atom<HudSnapshot>(deriveHudSnapshot(createInitialState()))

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
