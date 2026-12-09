export type FeedbackKind = 'tap' | 'card' | 'flip' | 'success' | 'fail' | 'reveal' | 'thump'

let ctx: AudioContext | null = null

const TONES: Record<FeedbackKind, [number, number][]> = {
  tap: [[660, 0.04]],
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
  card: 12,
  flip: [6, 40, 6, 40, 6],
  reveal: 10,
  success: [16, 50, 24],
  fail: [40, 40, 40],
  thump: 14,
}

export function playSound(kind: FeedbackKind) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    let t = ctx.currentTime
    for (const [freq, dur] of TONES[kind]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.08, t + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + dur + 0.02)
      t += dur * 0.9
    }
  } catch {
    // Audio is a nicety; ignore failures.
  }
}

export function vibrate(kind: FeedbackKind) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(HAPTICS[kind])
    } catch {
      // ignore
    }
  }
}
