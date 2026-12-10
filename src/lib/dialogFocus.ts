const FOCUSABLE = 'a[href], area[href], button, input, select, textarea, iframe, [tabindex], [contenteditable="true"], audio[controls], video[controls], summary'

function focusableChildren(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
    .filter((element) => {
      const style = element.ownerDocument.defaultView?.getComputedStyle(element)
      return element.tabIndex >= 0 && !element.matches(':disabled') &&
        !element.closest('[hidden], [inert]') && style?.visibility !== 'hidden' &&
        style?.visibility !== 'collapse' && element.getClientRects().length > 0
    })
    // Positive tabindex values precede the normal DOM-order tab sequence.
    .sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity))
}

export function focusDialog(dialog: HTMLElement): void {
  const doc = dialog.ownerDocument
  if (!dialog.contains(doc.activeElement)) {
    (focusableChildren(dialog)[0] ?? dialog).focus({ preventScroll: true })
  }
}

/** Own focus for a single open lifetime; stacks can coordinate activation and restoration. */
export function manageDialogFocus(dialog: HTMLElement, options: {
  isActive?: () => boolean
  restoreFocus?: boolean
} = {}): () => void {
  const doc = dialog.ownerDocument
  const previous = doc.activeElement
  let active = true
  const focus = (element: HTMLElement) => element.focus({ preventScroll: true })
  focusDialog(dialog)

  const onKeyDown = (event: KeyboardEvent) => {
    if (options.isActive?.() === false || event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const elements = focusableChildren(dialog)
    const first = elements[0]
    const last = elements[elements.length - 1]
    const current = doc.activeElement
    if (!first || !last) {
      event.preventDefault()
      focus(dialog)
    } else if (!elements.some((element) => element === current)) {
      event.preventDefault()
      focus(event.shiftKey ? last : first)
    } else if (event.shiftKey && current === first) {
      event.preventDefault()
      focus(last)
    } else if (!event.shiftKey && current === last) {
      event.preventDefault()
      focus(first)
    }
  }
  doc.addEventListener('keydown', onKeyDown)
  return () => {
    if (!active) return
    active = false
    doc.removeEventListener('keydown', onKeyDown)
    if (options.restoreFocus !== false && previous instanceof HTMLElement && previous.isConnected) focus(previous)
  }
}
