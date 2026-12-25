import { atom } from 'jotai'
import { deriveHudSnapshot } from '../sim/hud'
import type { HudSnapshot } from '../sim/hud'
import { createInitialState } from '../sim/sim'

export type Screen = 'menu' | 'game'

export const screenAtom = atom<Screen>('menu')

export const hudSnapshotAtom = atom<HudSnapshot>(deriveHudSnapshot(createInitialState()))
