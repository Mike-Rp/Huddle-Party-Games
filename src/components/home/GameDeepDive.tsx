import { motion, useReducedMotion } from 'motion/react'
import { ChevronsDown, Clock, Coins, EyeOff, Fingerprint, Flame, Gavel, Layers, MessageCircle, Play, Pointer, ShieldAlert, ShieldCheck, Tag, Users, Vote, type LucideIcon } from 'lucide-react'
import GameTile from '../GameTile'
import GameDemo from './GameDemo'
import { Item, Stagger, itemVariants, spring } from './landing'
import { GAMES, type GameId } from '@/lib/games'
import Button from '../Button'

type Info = { pitch: string; steps: [LucideIcon, string][]; players: string; time: string; pack: string }

const INFO: Record<GameId, Info> = {
  'who-likely': {
    pitch: 'Read it in secret, point at the culprit, and let a coin decide who finds out.',
    steps: [
      [Fingerprint, 'Hold to read the question in secret'],
      [Pointer, 'Point at whoever fits best'],
      [Coins, 'They call the flip to see it'],
    ],
    players: '3 to 12',
    time: '15 to 30 min',
    pack: 'Family / Friends',
  },
  'deep-talk': {
    pitch: '200 questions that skip the small talk, from warm up to deep.',
    steps: [
      [Layers, 'Draw a card from your categories'],
      [MessageCircle, 'Answer it, or open it to the table'],
      [ChevronsDown, 'Go deeper when the room is ready'],
    ],
    players: '2 to 12',
    time: '20 to 60 min',
    pack: 'Family / Friends',
  },
  impostor: {
    pitch: "Everyone knows the word except the impostors. Bluff, clue, and vote.",
    steps: [
      [EyeOff, 'Peek at your secret card'],
      [MessageCircle, 'Give one clue each, stay vague'],
      [Vote, 'Vote out who you think is faking'],
    ],
    players: '3 to 12',
    time: '10 to 20 min',
    pack: 'Family / Friends',
  },
  'last-sip': {
    pitch: 'Trivia, dares, rules, and coin flips, one card at a time.',
    steps: [
      [Layers, 'Tap or swipe to flip a card'],
      [Flame, 'Do what it says, or pay the forfeit'],
      [Gavel, 'Rule cards stick until the next one'],
    ],
    players: '3 to 12',
    time: '20 to 45 min',
    pack: '18+',
  },
}

function Chip({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-btn-2 px-3 py-1.5 text-[14px] font-semibold text-fg/80">
      <Icon size={14} strokeWidth={2.4} /> {children}
    </span>
  )
}

export default function GameDeepDive({ id, flip, onPlay }: { id: GameId; flip: boolean; onPlay: (id: GameId) => void }) {
  const g = GAMES[id]
  const info = INFO[id]
  const reduce = useReducedMotion()
  const adult = id === 'last-sip'
  return (
    <article id={`play-${id}`} className="grid scroll-mt-6 overflow-hidden rounded-[30px] bg-surface shadow-soft lg:gap-6 lg:overflow-visible lg:rounded-none lg:bg-transparent lg:shadow-none lg:grid-cols-2">
      <motion.div
        className={flip ? 'lg:order-2' : ''}
        initial={reduce ? false : { opacity: 0, x: flip ? 60 : -60 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={spring}
      >
        <GameDemo id={id} />
      </motion.div>
      <Stagger className="flex flex-col p-5 md:p-8 lg:rounded-[30px] lg:bg-surface lg:shadow-soft" delay={0.1}>
        <Item className="flex flex-wrap items-center gap-3">
          <GameTile game={g} size={52} />
          <h3 className="text-[clamp(30px,8vw,40px)] font-bold lg:text-[clamp(30px,3.4vw,40px)] leading-none tracking-[-0.045em]">{g.name}</h3>
          {adult && (
            <span className="inline-flex items-center gap-1 rounded-full bg-btn-2 px-3 py-1.5 text-[14px] font-semibold">
              <ShieldAlert size={14} strokeWidth={2.4} /> 18+
            </span>
          )}
        </Item>
        <Item>
          <p className="mt-3 text-[16px] leading-snug text-fg-2 md:text-[17px]">{info.pitch}</p>
        </Item>
        <ol className="mt-5 flex flex-col gap-2">
          {info.steps.map(([Icon, text], i) => (
            <motion.li key={text} variants={itemVariants} className="flex items-center gap-3 rounded-[18px] bg-surface-2 p-2.5 pr-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] text-white" style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}>
                  <Icon size={17} strokeWidth={2.3} />
                </span>
                <span className="text-[14px] font-bold tabular-nums text-fg/80">{i + 1}</span>
                <span className="text-[16px] font-semibold leading-snug tracking-[-0.01em]">{text}</span>
            </motion.li>
          ))}
        </ol>
        <Item className="mt-4 flex flex-wrap gap-2">
          <Chip icon={Users}>{`Players: ${info.players}`}</Chip>
          <Chip icon={Clock}>{`Time: ${info.time}`}</Chip>
          <Chip icon={adult ? ShieldAlert : Tag}>{info.pack}</Chip>
        </Item>
        {adult && (
          <Item>
            <p className="mt-3 flex items-start gap-1.5 text-[14px] font-medium text-fg-2">
              <ShieldCheck size={15} className="mt-0.5 shrink-0" /> Non-alcohol mode swaps sips for forfeits and dares.
            </p>
          </Item>
        )}
        <Item className="mt-auto pt-5">
          <Button variant="primary" size="lg" className="w-full lg:h-[50px] lg:w-auto lg:text-[16px]" onClick={() => onPlay(id)}>
            <Play size={15} fill="currentColor" /> {g.play}
          </Button>
        </Item>
      </Stagger>
    </article>
  )
}
