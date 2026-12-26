import { createInitialState, stepSim } from '../sim/sim'
import { DEFAULT_SETTINGS } from './settings'
import type { ControlInput, SimEvent, SimState, TerrainHeight } from '../sim/types'

export type SimStore = {
	state: SimState
	input: ControlInput
	terrainHeight: TerrainHeight
}

export function createSimStore(terrainHeight: TerrainHeight, stabilityAssist = DEFAULT_SETTINGS.stabilityAssist): SimStore {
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
	}
}

export function stepSimStore(store: SimStore, dt: number): SimEvent[] {
	const result = stepSim(store.state, store.input, dt, store.terrainHeight)
	store.state = result.state
	return result.events
}
