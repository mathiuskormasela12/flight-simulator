import { describe, expect, it } from 'vitest'
import {
	engineFilterFrequencyForThrottle,
	engineFrequencyForThrottle,
	FlightAudio,
	masterGainForVolume,
	windGainForAirspeedMps,
} from './audio'

type ParamCall = [string, number, number, number?]

class FakeParam {
	value = 0
	calls: ParamCall[] = []

	setTargetAtTime(value: number, startTime: number, timeConstant: number): void {
		this.calls.push(['setTargetAtTime', value, startTime, timeConstant])
		this.value = value
	}

	setValueAtTime(value: number, startTime: number): void {
		this.calls.push(['setValueAtTime', value, startTime])
		this.value = value
	}

	exponentialRampToValueAtTime(value: number, endTime: number): void {
		this.calls.push(['exponentialRampToValueAtTime', value, endTime])
	}

	linearRampToValueAtTime(value: number, endTime: number): void {
		this.calls.push(['linearRampToValueAtTime', value, endTime])
	}
}

class FakeOscillator {
	type = ''
	frequency = new FakeParam()
	startCalls: number[] = []
	stopCalls: number[] = []
	connectCalls = 0
	disconnectCalls = 0

	start(when = 0): void {
		this.startCalls.push(when)
	}

	stop(when = 0): void {
		this.stopCalls.push(when)
	}

	connect(): unknown {
		this.connectCalls += 1
		return {}
	}

	disconnect(): void {
		this.disconnectCalls += 1
	}
}

class FakeGain {
	gain = new FakeParam()
	connectCalls = 0
	disconnectCalls = 0

	connect(): unknown {
		this.connectCalls += 1
		return {}
	}

	disconnect(): void {
		this.disconnectCalls += 1
	}
}

class FakeFilter {
	type = ''
	frequency = new FakeParam()
	connectCalls = 0
	disconnectCalls = 0

	connect(): unknown {
		this.connectCalls += 1
		return {}
	}

	disconnect(): void {
		this.disconnectCalls += 1
	}
}

class FakeBufferSource {
	buffer: { getChannelData: (channel: number) => Float32Array } | null = null
	loop = false
	startCalls: number[] = []
	stopCalls: number[] = []
	connectCalls = 0
	disconnectCalls = 0

	start(when = 0): void {
		this.startCalls.push(when)
	}

	stop(when = 0): void {
		this.stopCalls.push(when)
	}

	connect(): unknown {
		this.connectCalls += 1
		return {}
	}

	disconnect(): void {
		this.disconnectCalls += 1
	}
}

class FakeContext {
	currentTime = 10
	sampleRate = 44100
	state = 'suspended'
	resumeCalls = 0
	closeCalls = 0
	destination = {}
	oscillators: FakeOscillator[] = []
	gains: FakeGain[] = []
	filters: FakeFilter[] = []
	bufferSources: FakeBufferSource[] = []
	bufferLengths: number[] = []

	async resume(): Promise<void> {
		this.resumeCalls += 1
		this.state = 'running'
	}

	async close(): Promise<void> {
		this.closeCalls += 1
		this.state = 'closed'
	}

	createOscillator(): FakeOscillator {
		const oscillator = new FakeOscillator()
		this.oscillators.push(oscillator)
		return oscillator
	}

	createGain(): FakeGain {
		const gain = new FakeGain()
		this.gains.push(gain)
		return gain
	}

	createBiquadFilter(): FakeFilter {
		const filter = new FakeFilter()
		this.filters.push(filter)
		return filter
	}

	createBufferSource(): FakeBufferSource {
		const source = new FakeBufferSource()
		this.bufferSources.push(source)
		return source
	}

	createBuffer(_channels: number, length: number, _sampleRate: number): { getChannelData: (channel: number) => Float32Array } {
		this.bufferLengths.push(length)
		const data = new Float32Array(length)
		return {
			getChannelData: () => data,
		}
	}
}

function makeAudio(): { audio: FlightAudio; context: FakeContext } {
	const context = new FakeContext()
	return { audio: new FlightAudio(context as never), context }
}

describe('engineFrequencyForThrottle', () => {
	it('maps idle to the low end and full Throttle to the high end', () => {
		expect(engineFrequencyForThrottle(0)).toBe(55)
		expect(engineFrequencyForThrottle(1)).toBe(220)
		expect(engineFrequencyForThrottle(0.5)).toBe(137.5)
	})

	it('clamps Throttle outside 0 to 1', () => {
		expect(engineFrequencyForThrottle(-0.5)).toBe(55)
		expect(engineFrequencyForThrottle(1.5)).toBe(220)
	})
})

describe('engineFilterFrequencyForThrottle', () => {
	it('opens the filter as Throttle rises', () => {
		expect(engineFilterFrequencyForThrottle(0)).toBe(300)
		expect(engineFilterFrequencyForThrottle(1)).toBe(2100)
		expect(engineFilterFrequencyForThrottle(0.5)).toBe(1200)
	})

	it('clamps Throttle outside 0 to 1', () => {
		expect(engineFilterFrequencyForThrottle(-1)).toBe(300)
		expect(engineFilterFrequencyForThrottle(2)).toBe(2100)
	})
})

describe('windGainForAirspeedMps', () => {
	it('grows with airspeed and tops out at high speed', () => {
		expect(windGainForAirspeedMps(0)).toBe(0)
		expect(windGainForAirspeedMps(42.5)).toBe(0.3)
		expect(windGainForAirspeedMps(85)).toBe(0.6)
	})

	it('clamps negative and excessive airspeed', () => {
		expect(windGainForAirspeedMps(-5)).toBe(0)
		expect(windGainForAirspeedMps(200)).toBe(0.6)
	})
})

describe('masterGainForVolume', () => {
	it('maps a volume percentage onto a 0 to 1 gain', () => {
		expect(masterGainForVolume(0)).toBe(0)
		expect(masterGainForVolume(70)).toBe(0.7)
		expect(masterGainForVolume(100)).toBe(1)
	})

	it('clamps volume outside 0 to 100', () => {
		expect(masterGainForVolume(-10)).toBe(0)
		expect(masterGainForVolume(150)).toBe(1)
	})
})

describe('FlightAudio unlock', () => {
	it('creates no nodes before a user gesture unlocks it', () => {
		const { context } = makeAudio()
		expect(context.oscillators).toHaveLength(0)
		expect(context.bufferSources).toHaveLength(0)
		expect(context.resumeCalls).toBe(0)
	})

	it('resumes the context and only then starts the engine and wind', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		expect(context.resumeCalls).toBe(1)
		expect(context.state).toBe('running')
		expect(context.oscillators).toHaveLength(1)
		expect(context.oscillators[0].type).toBe('sawtooth')
		expect(context.oscillators[0].startCalls).toHaveLength(1)
		expect(context.bufferSources).toHaveLength(1)
		expect(context.bufferSources[0].loop).toBe(true)
		expect(context.bufferSources[0].startCalls).toHaveLength(1)
	})

	it('generates a two second looped noise buffer for the wind', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		expect(context.bufferLengths).toEqual([88200])
	})

	it('does not start the nodes again on a second unlock', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		await audio.unlock()
		expect(context.oscillators).toHaveLength(1)
		expect(context.oscillators[0].startCalls).toHaveLength(1)
	})

	it('starts one node set when two unlocks arrive before resume resolves', async () => {
		const { audio, context } = makeAudio()
		const first = audio.unlock()
		const second = audio.unlock()
		await Promise.all([first, second])
		expect(context.oscillators).toHaveLength(1)
		expect(context.oscillators[0].startCalls).toHaveLength(1)
		expect(context.bufferSources).toHaveLength(1)
	})

	it('starts no nodes when disposed while unlock is pending', async () => {
		const { audio, context } = makeAudio()
		const pending = audio.unlock()
		await audio.dispose()
		await pending
		expect(context.oscillators).toHaveLength(0)
		expect(context.closeCalls).toBe(0)
	})
})

describe('FlightAudio update', () => {
	it('is a no-op before unlock', () => {
		const { audio, context } = makeAudio()
		audio.update(1, 85)
		expect(context.oscillators).toHaveLength(0)
	})

	it('tracks Throttle in engine pitch and filter with smoothing', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		audio.update(1, 0)
		const oscillator = context.oscillators[0]
		const filter = context.filters.find((candidate) => candidate.type === 'lowpass')
		expect(filter).toBeDefined()
		expect(oscillator.frequency.calls).toContainEqual(['setTargetAtTime', 220, 10, expect.any(Number)])
		const timeConstant = oscillator.frequency.calls.at(-1)?.[3]
		expect(timeConstant).toBeGreaterThan(0)
		expect(timeConstant).toBeLessThanOrEqual(0.2)
		expect(filter?.frequency.calls).toContainEqual(['setTargetAtTime', 2100, 10, expect.any(Number)])
	})

	it('tracks airspeed in wind gain with smoothing', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		const callsBefore = context.gains.map((gain) => gain.gain.calls.length)
		audio.update(0, 85)
		const windGain = context.gains.find((gain, index) => gain.gain.calls.length > callsBefore[index])
		expect(windGain?.gain.calls).toContainEqual(['setTargetAtTime', 0.6, 10, expect.any(Number)])
	})
})

describe('FlightAudio setVolume', () => {
	it('stores volume set before unlock and applies it on unlock', async () => {
		const { audio, context } = makeAudio()
		audio.setVolume(70)
		await audio.unlock()
		const master = context.gains[0]
		expect(master.gain.calls).toContainEqual(['setTargetAtTime', 0.7, 10, expect.any(Number)])
	})

	it('applies a later volume change to the master gain immediately', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		audio.setVolume(30)
		expect(context.gains[0].gain.calls).toContainEqual(['setTargetAtTime', 0.3, 10, expect.any(Number)])
		const timeConstant = context.gains[0].gain.calls.at(-1)?.[3]
		expect(timeConstant).toBeLessThanOrEqual(0.05)
	})
})

describe('FlightAudio landing chime', () => {
	it('does not play before unlock', () => {
		const { audio, context } = makeAudio()
		expect(audio.playLandingChime('Good')).toBe(false)
		expect(context.oscillators).toHaveLength(0)
	})

	it('plays a two note chime on a Good Landing', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		expect(audio.playLandingChime('Good')).toBe(true)
		const chimeNotes = context.oscillators.slice(1)
		expect(chimeNotes).toHaveLength(2)
		expect(chimeNotes.every((note) => note.type === 'sine')).toBe(true)
		expect(chimeNotes[0].frequency.calls).toContainEqual(['setValueAtTime', 523.25, 10])
		expect(chimeNotes[1].frequency.calls).toContainEqual(['setValueAtTime', 783.99, 10.12])
		expect(chimeNotes.every((note) => note.startCalls.length === 1)).toBe(true)
	})

	it('plays a brighter two note chime on a Perfect Landing', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		expect(audio.playLandingChime('Perfect')).toBe(true)
		const chimeNotes = context.oscillators.slice(1)
		expect(chimeNotes).toHaveLength(2)
		expect(chimeNotes[0].frequency.calls).toContainEqual(['setValueAtTime', 659.25, 10])
		expect(chimeNotes[1].frequency.calls).toContainEqual(['setValueAtTime', 987.77, 10.12])
	})

	it('stays silent on a Hard Landing', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		expect(audio.playLandingChime('Hard')).toBe(false)
		expect(context.oscillators).toHaveLength(1)
	})
})

describe('FlightAudio crash thud', () => {
	it('does not play before unlock', () => {
		const { audio, context } = makeAudio()
		expect(audio.playCrashThud()).toBe(false)
		expect(context.oscillators).toHaveLength(0)
	})

	it('plays a low pitch drop on a Crash', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		expect(audio.playCrashThud()).toBe(true)
		const thud = context.oscillators[1]
		expect(thud.type).toBe('sine')
		expect(thud.frequency.calls).toContainEqual(['setValueAtTime', 80, 10])
		expect(thud.frequency.calls).toContainEqual(['exponentialRampToValueAtTime', 35, expect.any(Number)])
		expect(thud.startCalls).toHaveLength(1)
		expect(thud.stopCalls).toHaveLength(1)
	})
})

describe('FlightAudio dispose', () => {
	it('stops the engine and wind, disconnects, and closes the context', async () => {
		const { audio, context } = makeAudio()
		await audio.unlock()
		await audio.dispose()
		expect(context.oscillators[0].stopCalls).toHaveLength(1)
		expect(context.bufferSources[0].stopCalls).toHaveLength(1)
		expect(context.gains[0].disconnectCalls).toBeGreaterThan(0)
		expect(context.closeCalls).toBe(1)
		expect(context.state).toBe('closed')
	})

	it('is safe before unlock', async () => {
		const { audio, context } = makeAudio()
		await audio.dispose()
		expect(context.closeCalls).toBe(0)
	})
})
