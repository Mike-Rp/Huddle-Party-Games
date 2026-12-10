import { focusDialog, manageDialogFocus } from './dialogFocus'

type Entry = {
  dialog: HTMLElement
  previous: Element | null
  getOnClose: () => (() => void) | undefined
}
type Stack = {
  entries: Entry[]
  overflow: string
  priority: string
  onKeyDown: (event: KeyboardEvent) => void
}

const stacks = new WeakMap<Document, Stack>()

export function registerSheet(dialog: HTMLElement, getOnClose: Entry['getOnClose']) {
  const doc = dialog.ownerDocument
  let stack = stacks.get(doc)
  if (!stack) {
    const entries: Entry[] = []
    stack = {
      entries,
      overflow: doc.body.style.getPropertyValue('overflow'),
      priority: doc.body.style.getPropertyPriority('overflow'),
      onKeyDown: (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        // Resolve exactly one callback before invoking it, even if it removes its own sheet.
        for (let i = entries.length - 1; i >= 0; i--) {
          const close = entries[i].getOnClose()
          if (close) {
            event.preventDefault()
            close()
            return
          }
        }
      },
    }
    stacks.set(doc, stack)
    doc.body.style.setProperty('overflow', 'hidden')
    doc.defaultView?.addEventListener('keydown', stack.onKeyDown)
  }

  const entry: Entry = { dialog, previous: doc.activeElement, getOnClose }
  const entries = stack.entries
  entries.push(entry)
  const isTop = () => entries[entries.length - 1] === entry
  const releaseFocus = manageDialogFocus(dialog, { isActive: isTop, restoreFocus: false })
  let active = true

  return {
    dismiss: () => { if (active && isTop()) getOnClose()?.() },
    cleanup: () => {
      if (!active) return
      active = false
      const wasTop = isTop()
      entries.splice(entries.indexOf(entry), 1)
      // A surviving sheet must not restore focus into a sheet that closed underneath it.
      for (const other of entries) {
        if (dialog.contains(other.previous)) other.previous = entry.previous
      }
      releaseFocus()
      if (entries.length === 0) {
        doc.body.style.setProperty('overflow', stack.overflow, stack.priority)
        doc.defaultView?.removeEventListener('keydown', stack.onKeyDown)
        stacks.delete(doc)
      }

      if (wasTop) {
        const next = entries[entries.length - 1]
        const previous = entry.previous
        if (previous instanceof HTMLElement && previous.isConnected && (!next || next.dialog.contains(previous))) {
          previous.focus({ preventScroll: true })
        } else if (next) {
          focusDialog(next.dialog)
        }
      }
    },
  }
}
