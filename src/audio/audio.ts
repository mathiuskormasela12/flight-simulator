import { DEFAULT_SETTINGS } from '../state/settings'
import type { LandingRating } from '../sim/types'

export type AudioParamLike = {
	value: number
	setTargetAtTime(value: number, startTime: number, timeConstant: number): void
	setValueAtTime(value: number, startTime: number): void
	exponentialRampToValueAtTime(value: number, endTime: number): void
	linearRampToValueAtTime(value: number, endTime: number): void
}

export type OscillatorNodeLike = {
	type: string
	frequency: AudioParamLike
	start(when?: number): void
	stop(when?: number): void
	connect(destination: unknown): unknown
	disconnect(): void
}

export type GainNodeLike = {
	gain: AudioParamLike
	connect(destination: unknown): unknown
	disconnect(): void
}

export type BiquadFilterNodeLike = {
	type: string
	frequency: AudioParamLike
	connect(destination: unknown): unknown
	disconnect(): void
}

export type AudioBufferLike = {
	getChannelData(channel: number): Float32Array
}

export type AudioBufferSourceNodeLike = {
	buffer: AudioBufferLike | null
	loop: boolean
	start(when?: number): void
	stop(when?: number): void
	connect(destination: unknown): unknown
	disconnect(): void
}

export type AudioContextLike = {
	currentTime: number
	sampleRate: number
	state: string
	destination: unknown
	resume(): Promise<void>
	close(): Promise<void>
	createOscillator(): OscillatorNodeLike
	createGain(): GainNodeLike
	createBiquadFilter(): BiquadFilterNodeLike
	createBufferSource(): AudioBufferSourceNodeLike
	createBuffer(channels: number, length: number, sampleRate: number): AudioBufferLike
}

const ENGINE_MIN_FREQUENCY_HZ = 55
const ENGINE_MAX_FREQUENCY_HZ = 220
const ENGINE_FILTER_MIN_HZ = 300
const ENGINE_FILTER_MAX_HZ = 2100
const WIND_MAX_SPEED_MPS = 85
const WIND_MAX_GAIN = 0.6
const ENGINE_GAIN = 0.12
const WIND_FILTER_FREQUENCY_HZ = 600
const WIND_BUFFER_SECONDS = 2
export const ENGINE_SMOOTHING_S = 0.08
export const WIND_SMOOTHING_S = 0.1
export const VOLUME_SMOOTHING_S = 0.03

const CHIME_NOTES_HZ: Record<'Good' | 'Perfect', number[]> = {
	Good: [523.25, 783.99],
	Perfect: [659.25, 987.77],
}
const CHIME_NOTE_OFFSET_S = 0.12
const CHIME_NOTE_DURATION_S = 0.6
const CHIME_GAIN = 0.25

const THUD_START_HZ = 80
const THUD_END_HZ = 35
const THUD_DURATION_S = 0.35
const THUD_GAIN = 0.7

function clamp(value: number, minimum: number, maximum: number): number {
	return Math.min(maximum, Math.max(minimum, value))
}

export function engineFrequencyForThrottle(throttle: number): number {
	return ENGINE_MIN_FREQUENCY_HZ + clamp(throttle, 0, 1) * (ENGINE_MAX_FREQUENCY_HZ - ENGINE_MIN_FREQUENCY_HZ)
}

export function engineFilterFrequencyForThrottle(throttle: number): number {
	return ENGINE_FILTER_MIN_HZ + clamp(throttle, 0, 1) * (ENGINE_FILTER_MAX_HZ - ENGINE_FILTER_MIN_HZ)
}

export function windGainForAirspeedMps(airspeedMps: number): number {
	return clamp(airspeedMps / WIND_MAX_SPEED_MPS, 0, 1) * WIND_MAX_GAIN
}

export function masterGainForVolume(volumePercent: number): number {
	return clamp(volumePercent, 0, 100) / 100
}

export class FlightAudio {
	private context: AudioContextLike | null
	private volumePercent: number
	private started = false
	private disposed = false
	private unlockPromise: Promise<void> | null = null
	private masterGain: GainNodeLike | null = null
	private engineOscillator: OscillatorNodeLike | null = null
	private engineFilter: BiquadFilterNodeLike | null = null
	private engineGain: GainNodeLike | null = null
	private windSource: AudioBufferSourceNodeLike | null = null
	private windGain: GainNodeLike | null = null
	private windFilter: BiquadFilterNodeLike | null = null

	constructor(context?: AudioContextLike) {
		this.context = context ?? null
		this.volumePercent = DEFAULT_SETTINGS.volume
	}

	isDisposed(): boolean {
		return this.disposed
	}

	async unlock(): Promise<void> {
		if (this.disposed || this.started) {
			return
		}
		if (this.unlockPromise) {
			return this.unlockPromise
		}
		this.unlockPromise = this.startNodes()
		try {
			await this.unlockPromise
		} finally {
			this.unlockPromise = null
		}
	}

	private async startNodes(): Promise<void> {
		this.context ??= new AudioContext()
		if (this.context.state === 'suspended') {
			await this.context.resume()
		}
		if (this.disposed) {
			return
		}
		const context = this.context
		const now = context.currentTime
		const masterGain = context.createGain()
		masterGain.connect(context.destination)
		const engineOscillator = context.createOscillator()
		engineOscillator.type = 'sawtooth'
		engineOscillator.frequency.setValueAtTime(engineFrequencyForThrottle(0), now)
		const engineFilter = context.createBiquadFilter()
		engineFilter.type = 'lowpass'
		engineFilter.frequency.setValueAtTime(engineFilterFrequencyForThrottle(0), now)
		const engineGain = context.createGain()
		engineGain.gain.setValueAtTime(ENGINE_GAIN, now)
		engineOscillator.connect(engineFilter)
		engineFilter.connect(engineGain)
		engineGain.connect(masterGain)
		const windSource = context.createBufferSource()
		const buffer = context.createBuffer(1, Math.floor(context.sampleRate * WIND_BUFFER_SECONDS), context.sampleRate)
		const channelData = buffer.getChannelData(0)
		for (let index = 0; index < channelData.length; index += 1) {
			channelData[index] = Math.random() * 2 - 1
		}
		windSource.buffer = buffer
		windSource.loop = true
		const windFilter = context.createBiquadFilter()
		windFilter.type = 'bandpass'
		windFilter.frequency.setValueAtTime(WIND_FILTER_FREQUENCY_HZ, now)
		const windGain = context.createGain()
		windGain.gain.setValueAtTime(0, now)
		windSource.connect(windFilter)
		windFilter.connect(windGain)
		windGain.connect(masterGain)
		this.masterGain = masterGain
		this.engineOscillator = engineOscillator
		this.engineFilter = engineFilter
		this.engineGain = engineGain
		this.windSource = windSource
		this.windFilter = windFilter
		this.windGain = windGain
		this.started = true
		this.applyMasterGain(now)
		engineOscillator.start()
		windSource.start()
	}

	update(throttle: number, airspeedMps: number): void {
		if (!this.started || !this.context || !this.engineOscillator || !this.engineFilter || !this.windGain) {
			return
		}
		const now = this.context.currentTime
		this.engineOscillator.frequency.setTargetAtTime(engineFrequencyForThrottle(throttle), now, ENGINE_SMOOTHING_S)
		this.engineFilter.frequency.setTargetAtTime(engineFilterFrequencyForThrottle(throttle), now, ENGINE_SMOOTHING_S)
		this.windGain.gain.setTargetAtTime(windGainForAirspeedMps(airspeedMps), now, WIND_SMOOTHING_S)
	}

	setVolume(volumePercent: number): void {
		this.volumePercent = volumePercent
		if (this.started && this.context && this.masterGain) {
			this.applyMasterGain(this.context.currentTime)
		}
	}

	playLandingChime(rating: LandingRating): boolean {
		if (!this.started || !this.context || !this.masterGain || rating === 'Hard') {
			return false
		}
		const context = this.context
		const notes = CHIME_NOTES_HZ[rating]
		notes.forEach((frequency, index) => {
			const startTime = context.currentTime + index * CHIME_NOTE_OFFSET_S
			const oscillator = context.createOscillator()
			oscillator.type = 'sine'
			oscillator.frequency.setValueAtTime(frequency, startTime)
			const gain = context.createGain()
			gain.gain.setValueAtTime(CHIME_GAIN, startTime)
			gain.gain.exponentialRampToValueAtTime(0.001, startTime + CHIME_NOTE_DURATION_S)
			oscillator.connect(gain)
			gain.connect(this.masterGain)
			oscillator.start(startTime)
			oscillator.stop(startTime + CHIME_NOTE_DURATION_S + 0.05)
		})
		return true
	}

	playCrashThud(): boolean {
		if (!this.started || !this.context || !this.masterGain) {
			return false
		}
		const now = this.context.currentTime
		const oscillator = this.context.createOscillator()
		oscillator.type = 'sine'
		oscillator.frequency.setValueAtTime(THUD_START_HZ, now)
		oscillator.frequency.exponentialRampToValueAtTime(THUD_END_HZ, now + 0.25)
		const gain = this.context.createGain()
		gain.gain.setValueAtTime(THUD_GAIN, now)
		gain.gain.exponentialRampToValueAtTime(0.001, now + THUD_DURATION_S)
		oscillator.connect(gain)
		gain.connect(this.masterGain)
		oscillator.start(now)
		oscillator.stop(now + THUD_DURATION_S + 0.05)
		return true
	}

	async dispose(): Promise<void> {
		if (!this.started && !this.unlockPromise) {
			return
		}
		this.disposed = true
		if (this.unlockPromise) {
			await this.unlockPromise
		}
		if (!this.started || !this.context) {
			return
		}
		const now = this.context.currentTime
		this.engineOscillator?.stop(now)
		this.windSource?.stop(now)
		this.engineOscillator?.disconnect()
		this.engineFilter?.disconnect()
		this.engineGain?.disconnect()
		this.windSource?.disconnect()
		this.windFilter?.disconnect()
		this.windGain?.disconnect()
		this.masterGain?.disconnect()
		this.masterGain = null
		this.engineOscillator = null
		this.engineFilter = null
		this.engineGain = null
		this.windSource = null
		this.windFilter = null
		this.windGain = null
		this.started = false
		await this.context.close()
	}

	private applyMasterGain(now: number): void {
		this.masterGain?.gain.setTargetAtTime(masterGainForVolume(this.volumePercent), now, VOLUME_SMOOTHING_S)
	}
}

let sharedAudio: FlightAudio | null = null

export function getSharedFlightAudio(): FlightAudio {
	if (sharedAudio === null || sharedAudio.isDisposed()) {
		sharedAudio = new FlightAudio()
	}
	return sharedAudio
}
