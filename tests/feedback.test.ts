import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let initialState: AudioContextState
let failure: string | null
let failureNote: number
let resumeAction: (audio: MockAudioContext) => Promise<void>
let feedback: typeof import('../src/lib/feedback')
const contexts: MockAudioContext[] = []

function fail(phase: string, note = 1) {
  if (failure === phase && note === failureNote) throw new Error(`${phase} unavailable`)
}
class MockOscillator {
  type = ''
  frequency = { value: 0 }
  onended: (() => void) | null = null
  constructor(readonly note: number) {}
  connect = vi.fn((gain: MockGain) => { fail('connect', this.note); return gain })
  start = vi.fn((_time: number) => { fail('start', this.note) })
  stop = vi.fn((_time?: number) => { fail('stop', this.note) })
  disconnect = vi.fn(() => { fail('disconnect', this.note) })
}
class MockGain {
  constructor(readonly note: number) {}
  gain = {
    setValueAtTime: vi.fn((_value: number, _time: number) => { fail('automation', this.note) }),
    exponentialRampToValueAtTime: vi.fn((_value: number, _time: number) => { fail('ramp', this.note) }),
  }
  connect = vi.fn((_destination: object) => { fail('destination', this.note) })
  disconnect = vi.fn(() => { fail('disconnect', this.note) })
}
class MockAudioContext extends EventTarget {
  state: AudioContextState = initialState
  currentTime = 10
  destination = {}
  oscillators: MockOscillator[] = []
  gains: MockGain[] = []
  constructor() {
    super()
    fail('constructor')
    contexts.push(this)
  }
  resume = vi.fn(() => { fail('resume'); return resumeAction(this) })
  createOscillator = vi.fn(() => {
    fail('oscillator', this.oscillators.length + 1)
    const oscillator = new MockOscillator(this.oscillators.length + 1)
    this.oscillators.push(oscillator)
    return oscillator
  })
  createGain = vi.fn(() => {
    fail('gain', this.oscillators.length)
    const gain = new MockGain(this.oscillators.length)
    this.gains.push(gain)
    return gain
  })
  closeForTest() {
    this.state = 'closed'
    this.dispatchEvent(new Event('statechange'))
  }
}

beforeEach(async () => {
  vi.resetModules()
  contexts.length = 0
  initialState = 'running'
  failure = null
  failureNote = 1
  resumeAction = async (audio) => { audio.state = 'running' }
  vi.stubGlobal('AudioContext', MockAudioContext)
  vi.stubGlobal('webkitAudioContext', undefined)
  feedback = await import('../src/lib/feedback')
})
afterEach(() => {
  failure = null
  for (const audio of contexts) audio.closeForTest()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('optional sound feedback', () => {
  const tones = {
    tap: [[660, 0.04]], card: [[520, 0.05], [760, 0.06]],
    flip: [[880, 0.03], [990, 0.03], [1100, 0.03]],
    deal: [[1240, 0.04], [860, 0.055], [460, 0.09]],
    roll: [[210, 0.05], [340, 0.065], [180, 0.08], [290, 0.1], [145, 0.14]],
    reveal: [[740, 0.08]], success: [[660, 0.08], [880, 0.08], [1320, 0.14]],
    fail: [[320, 0.12], [220, 0.18]], thump: [[70, 0.18]],
  } satisfies Record<import('../src/lib/feedback').FeedbackKind, number[][]>

  for (const kind of Object.keys(tones) as (keyof typeof tones)[]) {
    it(`preserves ${kind} tone frequencies, envelopes, timing, and node cleanup`, () => {
      expect(feedback.playSound(kind)).toBeUndefined()
      const audio = contexts[0]
      let time = 10
      tones[kind].forEach(([freq, dur], index) => {
        const osc = audio.oscillators[index]
        const gain = audio.gains[index]
        expect(osc.type).toBe('sine')
        expect(osc.frequency.value).toBe(freq)
        expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.0001, time)
        expect(gain.gain.exponentialRampToValueAtTime.mock.calls).toEqual([[0.08, time + 0.01], [0.0001, time + dur]])
        expect(osc.start).toHaveBeenCalledWith(time)
        expect(osc.stop).toHaveBeenCalledExactlyOnceWith(time + dur + 0.02)
        expect(osc.connect).toHaveBeenCalledWith(gain)
        expect(gain.connect).toHaveBeenCalledWith(audio.destination)
        const ended = osc.onended!
        ended()
        ended()
        expect(osc.disconnect).toHaveBeenCalledTimes(1)
        expect(gain.disconnect).toHaveBeenCalledTimes(1)
        expect(osc.onended).toBeNull()
        time += dur * 0.9
      })
    })
  }

  it('reuses an open context across feedback requests', () => {
    feedback.playSound('tap')
    feedback.playSound('card')
    expect(contexts).toHaveLength(1)
    expect(contexts[0].oscillators).toHaveLength(3)
  })

  it('handles missing window, missing constructors, and non-callable APIs', () => {
    for (const unsupported of [undefined, null, true, {}]) {
      vi.stubGlobal('AudioContext', unsupported)
      expect(() => feedback.playSound('tap')).not.toThrow()
    }
    vi.stubGlobal('window', undefined)
    expect(() => feedback.playSound('tap')).not.toThrow()
    expect(contexts).toHaveLength(0)
  })

  it('supports the legacy webkit constructor', () => {
    vi.stubGlobal('AudioContext', undefined)
    vi.stubGlobal('webkitAudioContext', MockAudioContext)
    feedback.playSound('tap')
    expect(contexts[0].oscillators).toHaveLength(1)
  })

  it('waits for a suspended context to resume before scheduling tones', async () => {
    initialState = 'suspended'
    let finish!: () => void
    resumeAction = (audio) => new Promise((resolve) => { finish = () => { audio.state = 'running'; resolve() } })
    feedback.playSound('tap')
    const audio = contexts[0]
    expect(audio.resume).toHaveBeenCalledTimes(1)
    expect(audio.oscillators).toHaveLength(0)
    finish()
    await Promise.resolve()
    expect(audio.oscillators).toHaveLength(1)
  })

  it('contains rejected resume promises without unhandled rejections and can retry', async () => {
    initialState = 'suspended'
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    try {
      resumeAction = () => Promise.reject(new Error('Autoplay denied'))
      expect(() => feedback.playSound('tap')).not.toThrow()
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(unhandled).not.toHaveBeenCalled()
      expect(contexts[0].oscillators).toHaveLength(0)
      resumeAction = async (audio) => { audio.state = 'running' }
      feedback.playSound('tap')
      await Promise.resolve()
      expect(contexts[0].oscillators).toHaveLength(1)
    } finally {
      process.removeListener('unhandledRejection', unhandled)
    }
  })

  it('does not schedule audio after the context closes during resume', async () => {
    initialState = 'suspended'
    let finish!: () => void
    resumeAction = () => new Promise((resolve) => { finish = resolve })
    feedback.playSound('tap')
    contexts[0].closeForTest()
    finish()
    await Promise.resolve()
    expect(contexts[0].oscillators).toHaveLength(0)
  })

  it('replaces closed contexts and cleans up pending notes', () => {
    feedback.playSound('card')
    const previous = contexts[0]
    previous.closeForTest()
    for (const osc of previous.oscillators) {
      expect(osc.disconnect).toHaveBeenCalledTimes(1)
      expect(osc.onended).toBeNull()
    }
    feedback.playSound('tap')
    expect(contexts).toHaveLength(2)
    expect(contexts[1].oscillators).toHaveLength(1)
    expect(previous.gains.every((gain) => gain.disconnect.mock.calls.length === 1)).toBe(true)
  })

  it('replaces a closed context even if a statechange event was not delivered', () => {
    feedback.playSound('tap')
    contexts[0].state = 'closed'
    feedback.playSound('tap')
    expect(contexts).toHaveLength(2)
    expect(contexts[0].oscillators[0].disconnect).toHaveBeenCalledTimes(1)
  })

  for (const phase of ['constructor', 'resume', 'oscillator', 'gain', 'automation', 'ramp', 'connect', 'destination', 'start', 'stop']) {
    it(`contains ${phase} failures and releases any partially created nodes`, () => {
      failure = phase
      if (phase === 'resume') initialState = 'suspended'
      expect(() => feedback.playSound('tap')).not.toThrow()
      for (const audio of contexts) {
        for (const osc of audio.oscillators) {
          expect(osc.disconnect).toHaveBeenCalledTimes(1)
          expect(osc.onended).toBeNull()
        }
        for (const gain of audio.gains) expect(gain.disconnect).toHaveBeenCalledTimes(1)
      }
    })
  }

  it('cancels earlier scheduled notes when a later note fails to schedule', () => {
    failure = 'gain'
    failureNote = 2
    feedback.playSound('success')
    expect(contexts[0].oscillators).toHaveLength(2)
    for (const osc of contexts[0].oscillators) expect(osc.disconnect).toHaveBeenCalledTimes(1)
    expect(contexts[0].gains[0].disconnect).toHaveBeenCalledTimes(1)
    expect(contexts[0].oscillators[0].stop.mock.calls).toHaveLength(2)
  })

  it('contains disconnect errors from ended callbacks and still attempts both nodes', () => {
    feedback.playSound('tap')
    failure = 'disconnect'
    const audio = contexts[0]
    expect(() => audio.oscillators[0].onended?.()).not.toThrow()
    expect(audio.oscillators[0].disconnect).toHaveBeenCalledTimes(1)
    expect(audio.gains[0].disconnect).toHaveBeenCalledTimes(1)
  })
})

describe('optional haptic feedback', () => {
  it('preserves every vibration pattern', () => {
    const vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate })
    const patterns = { tap: 8, card: 12, flip: [6, 40, 6, 40, 6], deal: [10, 90, 22],
      roll: [12, 35, 10, 60, 12, 90, 20], reveal: 10, success: [16, 50, 24], fail: [40, 40, 40], thump: 14 }
    for (const kind of Object.keys(patterns) as (keyof typeof patterns)[]) {
      feedback.vibrate(kind)
      expect(vibrate).toHaveBeenLastCalledWith(patterns[kind])
    }
  })

  it('handles missing, non-callable, blocked, and throwing vibration APIs', () => {
    for (const navigator of [undefined, {}, { vibrate: null }, { vibrate: true }, { vibrate() { throw new Error('Blocked') } },
      { get vibrate() { throw new Error('Unavailable') } }]) {
      vi.stubGlobal('navigator', navigator)
      expect(() => feedback.vibrate('tap')).not.toThrow()
    }
  })
})
