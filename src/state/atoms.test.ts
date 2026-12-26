import { createStore } from 'jotai'
import { describe, expect, it } from 'vitest'
import {
	applyLandingToRecords,
	createRecordsAtom,
	createSettingsAtom,
	DEFAULT_RECORDS,
	DEFAULT_SETTINGS,
	hudSnapshotAtom,
	pausedAtom,
	recordsAtom,
	screenAtom,
	settingsAtom,
	sensitivityFactor,
} from './atoms'
import type { SyncStringStorage } from './atoms'

function memoryStorage(): SyncStringStorage {
	const data = new Map<string, string>()
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value)
		},
		removeItem: (key) => {
			data.delete(key)
		},
	}
}

describe('settingsAtom persistence', () => {
	it('starts at the defaults on empty storage', () => {
		const store = createStore()
		const settingsAtom = createSettingsAtom(memoryStorage())
		expect(store.get(settingsAtom)).toEqual(DEFAULT_SETTINGS)
	})

	it('persists changes under the versioned key and restores them in a new store', () => {
		const storage = memoryStorage()
		const first = createStore()
		first.set(createSettingsAtom(storage), { ...DEFAULT_SETTINGS, sensitivity: 80, volume: 30, hudVisible: false, stabilityAssist: false })
		expect(storage.getItem('skybound:settings:v1')).toContain('"sensitivity":80')
		const second = createStore()
		expect(second.get(createSettingsAtom(storage))).toEqual({ sensitivity: 80, volume: 30, hudVisible: false, stabilityAssist: false })
	})

	it('falls back to defaults when the stored shape is invalid', () => {
		const storage = memoryStorage()
		storage.setItem('skybound:settings:v1', JSON.stringify({ sensitivity: 'fast', volume: 50 }))
		const store = createStore()
		expect(store.get(createSettingsAtom(storage))).toEqual(DEFAULT_SETTINGS)
	})

	it('falls back to defaults when a key is extra or missing', () => {
		const extra = memoryStorage()
		extra.setItem('skybound:settings:v1', JSON.stringify({ ...DEFAULT_SETTINGS, theme: 'dark' }))
		expect(createStore().get(createSettingsAtom(extra))).toEqual(DEFAULT_SETTINGS)
		const missing = memoryStorage()
		missing.setItem('skybound:settings:v1', JSON.stringify({ sensitivity: 50, volume: 70, hudVisible: true }))
		expect(createStore().get(createSettingsAtom(missing))).toEqual(DEFAULT_SETTINGS)
	})

	it('falls back to defaults when the stored value is corrupt JSON', () => {
		const storage = memoryStorage()
		storage.setItem('skybound:settings:v1', '{not json')
		const store = createStore()
		expect(store.get(createSettingsAtom(storage))).toEqual(DEFAULT_SETTINGS)
	})
})

describe('recordsAtom persistence', () => {
	it('starts empty and persists a landing update in a new store', () => {
		const storage = memoryStorage()
		const first = createStore()
		const recordsAtom = createRecordsAtom(storage)
		expect(first.get(recordsAtom)).toEqual(DEFAULT_RECORDS)
		first.set(recordsAtom, applyLandingToRecords(first.get(recordsAtom), 'main', 'Good'))
		const second = createStore()
		const restored = second.get(createRecordsAtom(storage))
		expect(restored.totalLandings).toBe(1)
		expect(restored.bestRatingByStrip.main).toBe('Good')
	})

	it('falls back to defaults when the stored shape is invalid', () => {
		const storage = memoryStorage()
		storage.setItem('skybound:records:v1', JSON.stringify({ totalLandings: -3, bestRatingByStrip: { main: 'Amazing' } }))
		const store = createStore()
		expect(store.get(createRecordsAtom(storage))).toEqual(DEFAULT_RECORDS)
	})

	it('falls back to defaults when a top-level key is extra', () => {
		const storage = memoryStorage()
		storage.setItem('skybound:records:v1', JSON.stringify({ totalLandings: 2, bestRatingByStrip: { main: 'Good', 'grass-1': null, 'grass-2': null }, extra: true }))
		expect(createStore().get(createRecordsAtom(storage))).toEqual(DEFAULT_RECORDS)
	})

	it('falls back to defaults when a Strip key is missing or extra', () => {
		const missing = memoryStorage()
		missing.setItem('skybound:records:v1', JSON.stringify({ totalLandings: 2, bestRatingByStrip: { main: 'Good', 'grass-1': null } }))
		expect(createStore().get(createRecordsAtom(missing))).toEqual(DEFAULT_RECORDS)
		const extra = memoryStorage()
		extra.setItem('skybound:records:v1', JSON.stringify({ totalLandings: 2, bestRatingByStrip: { main: 'Good', 'grass-1': null, 'grass-2': null, 'grass-3': 'Good' } }))
		expect(createStore().get(createRecordsAtom(extra))).toEqual(DEFAULT_RECORDS)
	})
})

describe('applyLandingToRecords', () => {
	it('counts every landing and keeps the best rating per Strip', () => {
		let records = DEFAULT_RECORDS
		records = applyLandingToRecords(records, 'main', 'Hard')
		records = applyLandingToRecords(records, 'main', 'Perfect')
		records = applyLandingToRecords(records, 'main', 'Good')
		records = applyLandingToRecords(records, 'grass-1', 'Good')
		expect(records.totalLandings).toBe(4)
		expect(records.bestRatingByStrip).toEqual({ main: 'Perfect', 'grass-1': 'Good', 'grass-2': null })
	})

	it('counts an Open Field landing without touching Strip records', () => {
		const records = applyLandingToRecords(DEFAULT_RECORDS, null, 'Hard')
		expect(records.totalLandings).toBe(1)
		expect(records.bestRatingByStrip).toEqual(DEFAULT_RECORDS.bestRatingByStrip)
	})

	it('does not mutate the previous records', () => {
		applyLandingToRecords(DEFAULT_RECORDS, 'main', 'Perfect')
		expect(DEFAULT_RECORDS).toEqual({ totalLandings: 0, bestRatingByStrip: { main: null, 'grass-1': null, 'grass-2': null } })
	})
})

function stubWindowLocalStorage(): Map<string, string> {
	const data = new Map<string, string>()
	const localStorage = {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => {
			data.set(key, value)
		},
		removeItem: (key: string) => {
			data.delete(key)
		},
		clear: () => {
			data.clear()
		},
		key: () => null,
		length: 0,
	}
	;(globalThis as unknown as { window: unknown }).window = { localStorage }
	return data
}

describe('singleton atoms through the default storage', () => {
	it('persists settings in the shared atom across store recreation', () => {
		const data = stubWindowLocalStorage()
		const first = createStore()
		first.set(settingsAtom, { sensitivity: 80, volume: 30, hudVisible: false, stabilityAssist: false })
		expect(data.get('skybound:settings:v1')).toContain('"sensitivity":80')
		const second = createStore()
		second.sub(settingsAtom, () => {})
		expect(second.get(settingsAtom)).toEqual({ sensitivity: 80, volume: 30, hudVisible: false, stabilityAssist: false })
	})

	it('falls back to defaults when the shared settings entry is corrupt', () => {
		const data = stubWindowLocalStorage()
		data.set('skybound:settings:v1', '{not json')
		const store = createStore()
		store.sub(settingsAtom, () => {})
		expect(store.get(settingsAtom)).toEqual(DEFAULT_SETTINGS)
	})

	it('persists a landing in the shared records atom across store recreation', () => {
		stubWindowLocalStorage()
		const first = createStore()
		first.sub(recordsAtom, () => {})
		first.set(recordsAtom, (prev) => applyLandingToRecords(prev, 'main', 'Perfect'))
		const second = createStore()
		second.sub(recordsAtom, () => {})
		expect(second.get(recordsAtom).totalLandings).toBe(1)
		expect(second.get(recordsAtom).bestRatingByStrip.main).toBe('Perfect')
	})

	it('falls back to defaults when the shared records entry has an invalid shape', () => {
		const data = stubWindowLocalStorage()
		data.set('skybound:records:v1', JSON.stringify({ totalLandings: -1, bestRatingByStrip: {} }))
		const store = createStore()
		store.sub(recordsAtom, () => {})
		expect(store.get(recordsAtom)).toEqual(DEFAULT_RECORDS)
	})

	it('never persists live flight state and resets to a parked snapshot', () => {
		const data = stubWindowLocalStorage()
		const store = createStore()
		store.sub(hudSnapshotAtom, () => {})
		store.set(hudSnapshotAtom, { ...store.get(hudSnapshotAtom), airspeedKnots: 120, phase: 'airborne', onGround: false })
		store.set(pausedAtom, true)
		store.set(screenAtom, 'game')
		expect([...data.keys()]).toEqual([])
		const fresh = createStore()
		fresh.sub(hudSnapshotAtom, () => {})
		expect(fresh.get(hudSnapshotAtom).airspeedKnots).toBe(0)
		expect(fresh.get(hudSnapshotAtom).phase).toBe('ground')
		expect(fresh.get(hudSnapshotAtom).onGround).toBe(true)
		expect(fresh.get(hudSnapshotAtom).throttle).toBe(0.1)
		expect(fresh.get(pausedAtom)).toBe(false)
		expect(fresh.get(screenAtom)).toBe('menu')
	})
})

describe('sensitivityFactor', () => {
	it('maps the slider to a 0.5 to 1.5 control scale', () => {
		expect(sensitivityFactor(0)).toBe(0.5)
		expect(sensitivityFactor(50)).toBe(1)
		expect(sensitivityFactor(100)).toBe(1.5)
	})

	it('clamps out-of-range values', () => {
		expect(sensitivityFactor(-20)).toBe(0.5)
		expect(sensitivityFactor(140)).toBe(1.5)
	})
})
