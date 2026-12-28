export type FeedbackKind = 'tap' | 'card' | 'flip' | 'deal' | 'roll' | 'success' | 'fail' | 'reveal' | 'thump'

type SoundContext = { audio: AudioContext; cancelNotes: Set<() => void>; dispose: () => void }
let soundContext: SoundContext | null = null

const TONES: Record<FeedbackKind, [number, number][]> = {
  tap: [[660, 0.04]],
  deal: [[1240, 0.04], [860, 0.055], [460, 0.09]],
  roll: [[210, 0.05], [340, 0.065], [180, 0.08], [290, 0.1], [145, 0.14]],
  card: [
    [520, 0.05],
    [760, 0.06],
  ],
  flip: [
    [880, 0.03],
    [990, 0.03],
    [1100, 0.03],
  ],
  reveal: [[740, 0.08]],
  success: [
    [660, 0.08],
    [880, 0.08],
    [1320, 0.14],
  ],
  fail: [
    [320, 0.12],
    [220, 0.18],
  ],
  thump: [[70, 0.18]],
}

const HAPTICS: Record<FeedbackKind, number | number[]> = {
  tap: 8,
  deal: [10, 90, 22],
  roll: [12, 35, 10, 60, 12, 90, 20],
  card: 12,
  flip: [6, 40, 6, 40, 6],
  reveal: 10,
  success: [16, 50, 24],
  fail: [40, 40, 40],
  thump: 14,
}

function createSoundContext(AC: typeof AudioContext): SoundContext {
  const audio = new AC()
  const cancelNotes = new Set<() => void>()
  let disposed = false
  const dispose = () => {
    if (disposed) return
    disposed = true
    audio.removeEventListener('statechange', onStateChange)
    for (const cancel of cancelNotes) cancel()
    cancelNotes.clear()
  }
  const onStateChange = () => { if (audio.state === 'closed') dispose() }
  audio.addEventListener('statechange', onStateChange)
  return { audio, cancelNotes, dispose }
}

function playTone(context: SoundContext, freq: number, dur: number, t: number): () => void {
  let osc: OscillatorNode | null = null
  let gain: GainNode | null = null
  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    context.cancelNotes.delete(cancel)
    if (osc) {
      osc.onended = null
      try { osc.disconnect() } catch { /* Optional audio cleanup must not escape. */ }
    }
    try { gain?.disconnect() } catch { /* Optional audio cleanup must not escape. */ }
  }
  const cancel = () => {
    try { osc?.stop() } catch { /* The oscillator may already have stopped. */ }
    cleanup()
  }
  context.cancelNotes.add(cancel)
  try {
    osc = context.audio.createOscillator()
    gain = context.audio.createGain()
    osc.onended = cleanup
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain).connect(context.audio.destination)
    osc.start(t)
    osc.stop(t + dur + 0.02)
    return cancel
  } catch (error: unknown) {
    cancel()
    throw error
  }
}

function scheduleTones(context: SoundContext, kind: FeedbackKind): void {
  const scheduled: (() => void)[] = []
  try {
    if (context.audio.state !== 'running') return
    let t = context.audio.currentTime
    for (const [freq, dur] of TONES[kind]) {
      scheduled.push(playTone(context, freq, dur, t))
      t += dur * 0.9
    }
  } catch {
    for (const cancel of scheduled) cancel()
  }
}

export function playSound(kind: FeedbackKind): void {
  try {
    if (typeof window === 'undefined') return
    const AC = typeof window.AudioContext === 'function'
      ? window.AudioContext
      : (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (typeof AC !== 'function') return
    if (soundContext?.audio.state === 'closed') {
      soundContext.dispose()
      soundContext = null
    }
    soundContext ??= createSoundContext(AC)
    const context = soundContext
    if (context.audio.state === 'suspended') {
      void context.audio.resume().then(() => scheduleTones(context, kind)).catch(() => {})
    } else {
      scheduleTones(context, kind)
    }
  } catch {
    // Feedback is optional, including when audio construction or resume fails.
  }
}

export function vibrate(kind: FeedbackKind): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(HAPTICS[kind])
  } catch {
    // Unsupported or blocked vibration must not interrupt play.
  }
}
