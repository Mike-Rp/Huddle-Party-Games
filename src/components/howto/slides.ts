import type { GameId } from '@/lib/games'
import type { Slide } from './primitives'
import whoLikely from './whoLikely'
import deepTalk from './deepTalk'
import impostor from './impostor'
import lastSip from './lastSip'

export const HOWTO_SLIDES: Record<GameId, Slide[]> = {
  'who-likely': whoLikely,
  'deep-talk': deepTalk,
  impostor,
  'last-sip': lastSip,
}
