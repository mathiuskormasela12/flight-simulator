import { createInitialState, stepSim } from '../sim/sim'
import { DEFAULT_WIND } from '../sim/wind'
import { DEFAULT_SETTINGS } from './settings'
import type { ControlInput, SimEvent, SimState, TerrainHeight, Wind } from '../sim/types'

export type SimStore = {
	state: SimState
	input: ControlInput
	terrainHeight: TerrainHeight
	wind: Wind
}

export function createSimStore(terrainHeight: TerrainHeight, stabilityAssist = DEFAULT_SETTINGS.stabilityAssist, wind: Wind = DEFAULT_WIND): SimStore {
	return {
		state: { ...createInitialState(terrainHeight), stabilityAssist },
		input: {
			pitch: 0,
			roll: 0,
			throttleUp: false,
			throttleDown: false,
			brake: false,
			reset: false,
			flapsDown: false,
			stabilityAssist,
			cycleChallengeTarget: false,
			selectChallengeTarget: null,
		},
		terrainHeight,
		wind,
	}
}

export function stepSimStore(store: SimStore, dt: number): SimEvent[] {
	const result = stepSim(store.state, store.input, dt, store.terrainHeight, store.wind)
	store.state = result.state
	return result.events
}
