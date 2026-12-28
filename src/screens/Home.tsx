import TopBar from '@/components/home/TopBar'
import GameCard from '@/components/home/GameCard'
import Marquee from '@/components/home/Marquee'
import HowItWorks from '@/components/home/HowItWorks'
import GameDeepDive from '@/components/home/GameDeepDive'
import Occasions from '@/components/home/Occasions'
import Faq from '@/components/home/Faq'
import FinalCta from '@/components/home/FinalCta'
import Logo from '@/components/home/Logo'
import Button from '@/components/Button'
import { GAME_ORDER, type GameId } from '@/lib/games'

export default function Home({ onOpen }: { onOpen: (id: GameId) => void }) {
  return (
    <div className="mx-auto max-w-[1200px] px-5 md:px-6">
      <TopBar />
      <p className="pb-5 pt-2 text-[clamp(24px,2.6vw,30px)] font-bold leading-tight tracking-[-0.035em]">
        Games for the whole crew. <span className="text-fg-2">No sign-in needed.</span>
      </p>
      <div id="games" className="grid scroll-mt-4 grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-12">
        <GameCard id="who-likely" onOpen={onOpen} className="lg:col-span-7" />
        <GameCard id="deep-talk" onOpen={onOpen} className="lg:col-span-5" />
        <GameCard id="impostor" onOpen={onOpen} className="lg:col-span-5" />
        <GameCard id="last-sip" onOpen={onOpen} className="lg:col-span-7" />
      </div>

      <div className="mt-12 flex flex-col gap-12 md:mt-16 md:gap-16">
        <Marquee />
        <HowItWorks />
        <section aria-label="The games" className="flex flex-col gap-4 md:gap-10">
          {GAME_ORDER.map((id, i) => (
            <GameDeepDive key={id} id={id} flip={i % 2 === 1} onPlay={onOpen} />
          ))}
        </section>
        <Occasions />
        <Faq />
        <FinalCta />
      </div>

      <footer className="mt-12 flex flex-col items-start gap-3 border-t border-sep py-6 text-[14px] text-fg-2 sm:flex-row sm:items-center md:mt-16">
        <Logo small />
        <div className="flex flex-col gap-1 lg:flex-row lg:gap-3">
          <span>© {new Date().getFullYear()} Huddle. Play nice.</span>
          <span className="lg:border-l lg:border-sep lg:pl-3">Made by <span className="font-semibold text-fg">Mikhail Respicio</span></span>
        </div>
        <nav className="flex gap-4 sm:ml-auto" aria-label="Footer">
          {['Privacy', 'Support', 'About'].map((l) => (
            <Button key={l} href="#/" variant="ghost" size="sm" className="min-w-11 !px-0 text-[14px] font-medium">
              {l}
            </Button>
          ))}
        </nav>
      </footer>
    </div>
  )
}
