function getMediaQuery(query: string): MediaQueryList | null {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null
    return window.matchMedia(query) ?? null
  } catch {
    return null
  }
}

export function readMediaQuery(query: string): boolean {
  return getMediaQuery(query)?.matches ?? false
}

/** Subscribe for one effect lifetime, including its initial snapshot. */
export function subscribeMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  const mq = getMediaQuery(query)
  if (!mq) {
    onChange(false)
    return () => {}
  }

  let active = true
  const update = () => { if (active) onChange(mq.matches) }
  let unsubscribe = () => {}
  if (typeof mq.addEventListener === 'function' && typeof mq.removeEventListener === 'function') {
    mq.addEventListener('change', update)
    unsubscribe = () => mq.removeEventListener('change', update)
  } else if (typeof mq.addListener === 'function' && typeof mq.removeListener === 'function') {
    mq.addListener(update)
    unsubscribe = () => mq.removeListener(update)
  }
  update()
  return () => {
    if (!active) return
    active = false
    unsubscribe()
  }
}
