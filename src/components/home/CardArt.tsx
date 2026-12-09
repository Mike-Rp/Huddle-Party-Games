import { CircleHelp, EyeOff, Fingerprint, Gavel, MessageCircleHeart } from 'lucide-react'
import type { ReactNode } from 'react'
import CoinFlip from '../CoinFlip'
import { avatarGradient } from '@/lib/store'
import { GAMES, gradient, type GameId } from '@/lib/games'

function Bars({ n = 3, className = 'bg-white/80' }: { n?: number; className?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-2 rounded-full ${className}`} style={{ width: `${100 - i * 20}%` }} />
      ))}
    </div>
  )
}

function WhoArt() {
  const g = GAMES['who-likely']
  return (
    <div className="absolute -right-6 top-6 w-[200px] rotate-[14deg] rounded-[38px] bg-[#1c1d24] p-[7px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 transition-transform duration-500 group-hover:rotate-[10deg] sm:right-0 md:-right-4 lg:right-2">
      <div className="relative h-[380px] overflow-hidden rounded-[32px] bg-[#0b0c10] px-4 pt-10">
        <span className="absolute left-1/2 top-3 h-[22px] w-[74px] -translate-x-1/2 rounded-full bg-black" />
        <div className="flex justify-center gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="h-1 rounded-full" style={{ width: i === 1 ? 16 : 5, background: i <= 1 ? g.from : 'rgba(255,255,255,0.2)' }} />
          ))}
        </div>
        <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">Only Leo reads this</p>
        <div className="relative mt-2 rounded-[20px] bg-white/[0.06] p-4 ring-1 ring-white/10">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: g.to }}>
            Who's most likely to
          </p>
          <div className="mt-3 blur-[5px]">
            <Bars n={3} />
          </div>
        </div>
        <div className="mt-4 flex justify-between">
          {[0, 1, 2, 3].map((c) => (
            <span key={c} className="h-9 w-9 rounded-full ring-2 ring-[#0b0c10]" style={{ background: avatarGradient(c + 1) }} />
          ))}
        </div>
        <div className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full text-[13px] font-semibold text-white" style={{ background: gradient(g) }}>
          <Fingerprint size={16} /> Hold to reveal
        </div>
      </div>
    </div>
  )
}

function DeepArt() {
  const g = GAMES['deep-talk']
  return (
    <div className="absolute -right-10 bottom-[-40px] h-[300px] w-[230px] sm:right-0 lg:-right-6">
      <div className="absolute inset-0 translate-x-10 rotate-[18deg] rounded-[28px] bg-white/[0.06] ring-1 ring-white/10" />
      <div className="absolute inset-0 translate-x-4 rotate-[9deg] rounded-[28px] bg-white/[0.09] ring-1 ring-white/10" />
      <div className="absolute inset-0 flex flex-col rounded-[28px] p-5 text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] transition-transform duration-500 group-hover:-rotate-3" style={{ background: `linear-gradient(160deg, ${g.from}, #3b1d8f)` }}>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
          <MessageCircleHeart size={13} /> Deep thoughts
        </span>
        <p className="mt-4 text-[22px] font-bold leading-[1.1] tracking-[-0.03em]">What's a small moment that shaped who you are?</p>
        <span className="mt-auto text-[12px] font-semibold text-white/50">#19 · Closer</span>
      </div>
    </div>
  )
}

function ImpostorArt() {
  return (
    <div className="absolute -right-8 top-1/2 h-[280px] w-[250px] -translate-y-1/2 sm:right-0 lg:-right-6">
      <div className="absolute right-16 top-6 flex h-[170px] w-[124px] rotate-[-12deg] flex-col items-center justify-center gap-2 rounded-[22px] bg-white text-[#1D1D1F] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] transition-transform duration-500 group-hover:rotate-[-16deg]">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-black/40">Your word</span>
        <span className="text-[22px] font-extrabold tracking-[-0.03em]">Pancake</span>
      </div>
      <div className="absolute right-0 top-[70px] flex h-[170px] w-[124px] rotate-[10deg] flex-col items-center justify-center gap-2 rounded-[22px] text-[#1D1D1F] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] transition-transform duration-500 group-hover:rotate-[14deg]" style={{ background: gradient(GAMES.impostor) }}>
        <EyeOff size={28} strokeWidth={2.2} />
        <span className="px-3 text-center text-[14px] font-extrabold leading-tight tracking-[-0.02em]">You're the impostor</span>
      </div>
      <span className="absolute bottom-4 right-28 grid h-12 w-12 place-items-center rounded-full bg-[#1c1d24] text-amber-300 ring-1 ring-white/10">
        <CircleHelp size={22} />
      </span>
    </div>
  )
}

function SipArt() {
  const g = GAMES['last-sip']
  return (
    <div className="absolute -right-10 top-1/2 h-[300px] w-[300px] -translate-y-1/2 sm:right-0 lg:right-0">
      <div className="absolute right-2 top-0 flex h-[220px] w-[160px] rotate-[10deg] flex-col rounded-[26px] bg-[#1c1d24] p-4 text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 transition-transform duration-500 group-hover:rotate-[14deg]">
        <span className="inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-[#06281e]" style={{ background: gradient(g) }}>
          <Gavel size={12} /> Rule
        </span>
        <p className="mt-3 text-[18px] font-bold leading-[1.12] tracking-[-0.02em]">No first names until the next rule.</p>
        <span className="mt-auto text-[11px] font-semibold text-white/40">Card 12</span>
      </div>
      <div className="absolute bottom-6 left-6 rotate-[-18deg] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]">
        <CoinFlip size={112} from="#A7F3D0" to="#059669" />
      </div>
    </div>
  )
}

export default function CardArt({ id }: { id: GameId }) {
  if (id === 'who-likely') return <WhoArt />
  if (id === 'deep-talk') return <DeepArt />
  if (id === 'impostor') return <ImpostorArt />
  return <SipArt />
}

/* Compact artwork for phones: fits fully inside a 150px band, centered and anchored to the bottom. */
function Band({ id, children }: { id: GameId; children: ReactNode }) {
  const g = GAMES[id]
  return (
    <div className="relative h-[150px]">
      <div className="absolute bottom-[-70px] left-1/2 h-[170px] w-[260px] -translate-x-1/2 rounded-full opacity-45 blur-3xl dark:opacity-[0.14]" style={{ background: g.from }} />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-3">{children}</div>
    </div>
  )
}

function MiniPhone() {
  const g = GAMES['who-likely']
  return (
    <div className="mb-2 w-[96px] rotate-[-5deg] rounded-[22px] bg-[#1c1d24] p-[5px] shadow-[0_20px_40px_-14px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
      <div className="relative h-[126px] overflow-hidden rounded-[18px] bg-[#0b0c10] px-2 pt-4">
        <span className="absolute left-1/2 top-1 h-2 w-8 -translate-x-1/2 rounded-full bg-black" />
        <p className="text-[7px] font-bold uppercase tracking-[0.1em]" style={{ color: g.to }}>
          Who's most likely
        </p>
        <div className="mt-1 rounded-[8px] bg-white/[0.07] p-1.5 blur-[2px]">
          <Bars n={3} />
        </div>
        <div className="mt-1.5 flex justify-between">
          {[1, 2, 3, 4].map((c) => (
            <span key={c} className="h-3.5 w-3.5 rounded-full" style={{ background: avatarGradient(c) }} />
          ))}
        </div>
        <div className="mt-1.5 flex h-5 items-center justify-center gap-1 rounded-full text-[7px] font-semibold text-[#1D1D1F]" style={{ background: gradient(g) }}>
          <Fingerprint size={9} /> Hold to reveal
        </div>
      </div>
    </div>
  )
}

export function MobileArt({ id }: { id: GameId }) {
  if (id === 'who-likely')
    return (
      <Band id={id}>
        <div className="mb-5 flex -space-x-2">
          {[0, 2].map((c) => (
            <span key={c} className="h-9 w-9 rounded-full ring-2 ring-[#0E0F14]" style={{ background: avatarGradient(c) }} />
          ))}
        </div>
        <MiniPhone />
        <div className="mb-5 flex -space-x-2">
          {[3, 4].map((c) => (
            <span key={c} className="h-9 w-9 rounded-full ring-2 ring-[#0E0F14]" style={{ background: avatarGradient(c) }} />
          ))}
        </div>
      </Band>
    )
  if (id === 'deep-talk') {
    const g = GAMES['deep-talk']
    return (
      <Band id={id}>
        <div className="relative mb-4 h-[118px] w-[230px]">
          <div className="absolute inset-0 translate-x-5 rotate-[6deg] rounded-[20px] bg-white/[0.07] ring-1 ring-white/10" />
          <div className="absolute inset-0 flex -rotate-[3deg] flex-col rounded-[20px] p-3.5 text-white shadow-[0_20px_40px_-14px_rgba(0,0,0,0.8)]" style={{ background: `linear-gradient(160deg, ${g.from}, #3b1d8f)` }}>
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
              <MessageCircleHeart size={11} /> Closer
            </span>
            <p className="mt-2 text-[16px] font-bold leading-[1.15] tracking-[-0.02em]">What's a small moment that shaped you?</p>
          </div>
        </div>
      </Band>
    )
  }
  if (id === 'impostor')
    return (
      <Band id={id}>
        <div className="mb-3 flex h-[112px] w-[84px] rotate-[-8deg] flex-col items-center justify-center gap-1 rounded-[16px] bg-white text-[#1D1D1F] shadow-[0_20px_40px_-14px_rgba(0,0,0,0.8)]">
          <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-black/50">Your word</span>
          <span className="text-[16px] font-extrabold tracking-[-0.03em]">Pancake</span>
        </div>
        <div className="mb-3 flex h-[112px] w-[84px] rotate-[7deg] flex-col items-center justify-center gap-1.5 rounded-[16px] px-2 text-center text-[#1D1D1F] shadow-[0_20px_40px_-14px_rgba(0,0,0,0.8)]" style={{ background: gradient(GAMES.impostor) }}>
          <EyeOff size={20} strokeWidth={2.2} />
          <span className="text-[11px] font-extrabold leading-tight">You're the impostor</span>
        </div>
        <span className="mb-4 grid h-10 w-10 place-items-center rounded-full bg-[#1c1d24] text-amber-300 ring-1 ring-white/10">
          <CircleHelp size={18} />
        </span>
      </Band>
    )
  const g = GAMES['last-sip']
  return (
    <Band id={id}>
      <div className="mb-4 drop-shadow-[0_14px_20px_rgba(0,0,0,0.6)]">
        <CoinFlip size={84} from="#A7F3D0" to="#059669" />
      </div>
      <div className="mb-3 flex h-[112px] w-[132px] rotate-[6deg] flex-col rounded-[18px] bg-[#1c1d24] p-3 text-white shadow-[0_20px_40px_-14px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
        <span className="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-[#06281e]" style={{ background: gradient(g) }}>
          <Gavel size={10} /> Rule
        </span>
        <p className="mt-2 text-[14px] font-bold leading-[1.15] tracking-[-0.02em]">No first names until the next rule.</p>
      </div>
    </Band>
  )
}
