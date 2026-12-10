/** Wait for fonts and page load, releasing listeners on completion or cancellation. */
export function waitForReady(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    let finished = false
    let loaded = document.readyState === 'complete'
    let fontsReady = false
    const finish = () => {
      if (finished) return
      finished = true
      window.removeEventListener('load', onLoad)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const check = () => { if (loaded && fontsReady) finish() }
    const onLoad = () => {
      loaded = true
      window.removeEventListener('load', onLoad)
      check()
    }
    if (signal.aborted) { finish(); return }
    signal.addEventListener('abort', finish, { once: true })
    if (!loaded) {
      window.addEventListener('load', onLoad, { once: true })
      // Avoid missing load if the document completed during setup.
      if (document.readyState === 'complete') onLoad()
    }
    const onFontsReady = () => {
      if (finished) return
      fontsReady = true
      check()
    }
    try {
      // Font failures should not keep the loading screen open.
      void Promise.resolve(document.fonts?.ready).then(onFontsReady, onFontsReady)
    } catch {
      onFontsReady()
    }
  })
}
