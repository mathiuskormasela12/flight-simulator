import type { LandingRating, StripId } from '../sim/types'

export type Records = {
	totalLandings: number
	bestRatingByStrip: Record<StripId, LandingRating | null>
}

export const DEFAULT_RECORDS: Records = {
	totalLandings: 0,
	bestRatingByStrip: { main: null, 'grass-1': null, 'grass-2': null },
}

export const RECORDS_STORAGE_KEY = 'skybound:records:v1'

const RECORDS_KEYS = Object.keys(DEFAULT_RECORDS) as (keyof Records)[]

const RATING_RANK: Record<LandingRating, number> = { Hard: 0, Good: 1, Perfect: 2 }

export function isRecords(value: unknown): value is Records {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false
	}
	const candidate = value as Record<string, unknown>
	if (Object.keys(candidate).length !== RECORDS_KEYS.length || !RECORDS_KEYS.every((key) => key in candidate)) {
		return false
	}
	const byStrip = candidate.bestRatingByStrip
	if (typeof candidate.totalLandings !== 'number' || !Number.isInteger(candidate.totalLandings) || candidate.totalLandings < 0 || typeof byStrip !== 'object' || byStrip === null || Array.isArray(byStrip)) {
		return false
	}
	const stripKeys = Object.keys(DEFAULT_RECORDS.bestRatingByStrip) as StripId[]
	if (Object.keys(byStrip).length !== stripKeys.length) {
		return false
	}
	return stripKeys.every((stripId) => {
		const rating = (byStrip as Record<string, unknown>)[stripId]
		return rating === null || rating === 'Perfect' || rating === 'Good' || rating === 'Hard'
	})
}

export function applyLandingToRecords(records: Records, stripId: StripId | null, rating: LandingRating): Records {
	if (stripId === null) {
		return { ...records, totalLandings: records.totalLandings + 1 }
	}
	const current = records.bestRatingByStrip[stripId]
	const best = current === null || RATING_RANK[rating] > RATING_RANK[current] ? rating : current
	return { ...records, totalLandings: records.totalLandings + 1, bestRatingByStrip: { ...records.bestRatingByStrip, [stripId]: best } }
}
