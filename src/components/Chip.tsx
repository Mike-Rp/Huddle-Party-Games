import { Check, type LucideIcon } from 'lucide-react'
import Button from './Button'

/** Filter chip: icon + label, with a check when selected. */
export default function Chip({ on, onClick, icon, label }: { on: boolean; onClick: () => void; icon?: LucideIcon; label: string }) {
  return (
    <Button variant="chip" size="sm" selected={on} icon={on ? Check : icon} onClick={onClick} className="px-3.5">
      {label}
    </Button>
  )
}
