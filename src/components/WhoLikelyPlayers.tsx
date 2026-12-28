import { useState } from 'react'
import { Plus } from 'lucide-react'
import { addNormalizedPlayer, MAX_PLAYER_NAME_LENGTH, MAX_PLAYERS, type Player } from '@/lib/players'
import Avatar from './Avatar'
import Button from './Button'
import Toggle from './Toggle'

type Props = {
  players: Player[]
  excluded: string[]
  readerId?: string
  pickedId: string | null
  onSave: (players: Player[], excluded: string[]) => void
  onCancel: () => void
}

export default function WhoLikelyPlayers({ players, excluded, readerId, pickedId, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState(players)
  const [out, setOut] = useState(excluded)
  const [name, setName] = useState('')
  const canAdd = !!name.trim() && draft.every((p) => p.name.trim())
  const updated = canAdd ? addNormalizedPlayer(draft, name) : draft
  const count = updated.length - out.length
  const valid = count >= 3 && updated.every((p) => p.name.trim())

  return (
    <div className="flex max-h-[90dvh] flex-col gap-4 p-5">
      <div>
        <h2 className="text-[24px] font-bold tracking-tight">Edit players</h2>
        <p className="text-[14px] text-fg-2">Tap a name to rename it. Switch players off to sit them out of this game.</p>
      </div>
      <div className="grid gap-3 overflow-y-auto overscroll-contain">
        {draft.map((p, index) => {
          const role = p.id === readerId ? 'Current reader' : p.id === pickedId ? 'Picked this round' : null
          return (
            <div key={p.id} className="flex items-center gap-3 rounded-[18px] bg-surface-2 p-3">
              <Avatar player={p} size={36} />
              <div className="min-w-0 flex-1">
                <input className="w-full rounded-lg bg-transparent p-1 text-[16px] font-semibold"
                  aria-label={`Rename ${players[index]?.name ?? 'new player'}`} maxLength={MAX_PLAYER_NAME_LENGTH}
                  value={p.name} onChange={(event) => setDraft(draft.map((row) =>
                    row.id === p.id ? { ...row, name: event.target.value } : row))} />
                {role && <p className="text-[13px] text-fg-2">{role}</p>}
              </div>
              <Toggle label={`Include ${p.name}`} showLabel={false} disabled={!!role} checked={!out.includes(p.id)}
                onChange={(include) => setOut(include ? out.filter((id) => id !== p.id) : [...out, p.id])} />
            </div>
          )
        })}
        {draft.length < MAX_PLAYERS && (
          <form className="flex items-center gap-2 rounded-full bg-surface-2 p-2 pl-4"
            onSubmit={(event) => {
              event.preventDefault()
              if (!canAdd) return
              setDraft(updated)
              setName('')
            }}>
            <input aria-label="New player name" placeholder="New player name" maxLength={MAX_PLAYER_NAME_LENGTH}
              value={name} onChange={(event) => setName(event.target.value)} className="min-w-0 flex-1 bg-transparent text-[16px]" />
            <Button type="submit" size="icon" icon={Plus} label="Add player" disabled={!canAdd} />
          </form>
        )}
      </div>
      <p aria-live="polite" className="text-[14px] text-fg-2">{count} selected · 3+ needed</p>
      <div className="flex gap-3">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button className="flex-1" disabled={!valid} onClick={() => onSave(updated, out)}>Save changes</Button>
      </div>
    </div>
  )
}
