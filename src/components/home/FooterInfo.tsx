import { useState } from 'react'
import { ArrowUpRight, CircleHelp, Info, ShieldCheck, X } from 'lucide-react'
import { GAMES, GAME_ORDER } from '@/lib/games'
import Button from '../Button'
import GameTile from '../GameTile'
import Sheet from '../Sheet'

const pages = [
  { title: 'Privacy', icon: ShieldCheck },
  { title: 'Support', icon: CircleHelp },
  { title: 'About', icon: Info },
] as const

function Privacy() {
  return (
    <>
      <p>Huddle works without an account. Anyone using this browser on this device may see your saved players and settings.</p>
      <h3>What stays on this device?</h3>
      <p>Your browser saves player names, any extra roster saved in Impostor, and preferences for theme, sound, haptics, instructions and content. It also remembers the 18+ acknowledgment and non-alcohol setting.</p>
      <h3>What happens when I refresh?</h3>
      <p>Impostor keeps the lineup, secret roles and round progress in this tab’s session. The timer comes back paused. Other games and the session recap reset on refresh.</p>
      <h3>How do I clear my data?</h3>
      <p>Open Players to remove a name from the shared list. To remove everything, including saved copies, close all Huddle tabs and clear this site’s data in your browser settings.</p>
      <h3>When you open Huddle</h3>
      <p>Vercel serves the site and Google Fonts provides the typeface. Your browser contacts these services to load the page.</p>
    </>
  )
}

function Support() {
  return (
    <>
      <h3>How do we get started?</h3>
      <p>Open Players at the top of the homepage and add your group. Deep Talk needs at least two players. Who’s Likely and Impostor need three. Tap the question mark in a game to see the rules.</p>
      <h3>Someone joined late?</h3>
      <p>In Who’s Likely, tap the back arrow and choose Edit players. Add their name and save changes to keep the current round.</p>
      <h3>No sound or vibration?</h3>
      <p>Check the speaker button and your device’s media volume. Open Players to turn on Haptics. Some browsers and devices don’t support vibration.</p>
      <h3>Still need help?</h3>
      <p>Report a bug or ask a question on GitHub. Include the game, device, browser and what happened. Reports are public, so leave out personal details and secret roles.</p>
      <Button href="https://github.com/Mike-Rp/Huddle-Party-Games/issues/new" external full className="mt-4">
        Open a GitHub issue <ArrowUpRight size={18} />
      </Button>
    </>
  )
}

function About() {
  return (
    <>
      <p>Huddle brings four party games to one shared phone. Pick a game, pass the phone around and keep the conversation going. No downloads or sign-in needed.</p>
      <ul className="mt-5 grid gap-4">
        {GAME_ORDER.map((id) => (
          <li key={id} className="flex items-start gap-3">
            <GameTile game={GAMES[id]} size={40} />
            <div>
              <h3 className="font-semibold text-fg">{GAMES[id].navLabel}</h3>
              <p>{GAMES[id].description}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 border-t border-sep pt-4">
        <p className="dark:text-white">Made by <strong className="font-semibold text-fg dark:text-white">Mikhail Respicio</strong></p>
        <p className="mt-1 text-[14px]">Started in Figma and built with React and TypeScript.</p>
      </div>
    </>
  )
}

export default function FooterInfo() {
  const [page, setPage] = useState<typeof pages[number] | null>(null)
  const close = () => setPage(null)
  return (
    <>
      <nav className="flex gap-4 sm:ml-auto" aria-label="Footer">
        {pages.map((item) => (
          <Button key={item.title} aria-haspopup="dialog" onClick={() => setPage(item)} variant="ghost" size="sm" className="min-w-11 !px-0 text-[14px] font-medium">
            {item.title}
          </Button>
        ))}
      </nav>
      <Sheet open={!!page} onClose={close} label={page?.title ?? 'Huddle'}>
        {page && (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center gap-3 border-b border-sep p-4 sm:px-6">
              <page.icon size={24} />
              <h2 className="flex-1 text-[24px] font-bold tracking-tight">{page.title}</h2>
              <Button size="icon" variant="secondary" icon={X} label="Close" onClick={close} />
            </div>
            <div tabIndex={0} className="overflow-y-auto overscroll-contain p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[16px] leading-relaxed text-fg-2 sm:px-6 [&>h3]:mb-1 [&>h3]:mt-5 [&>h3]:font-semibold [&>h3]:text-fg [&>h3:first-child]:mt-0">
              {page.title === 'Privacy' ? <Privacy /> : page.title === 'Support' ? <Support /> : <About />}
            </div>
          </div>
        )}
      </Sheet>
    </>
  )
}
