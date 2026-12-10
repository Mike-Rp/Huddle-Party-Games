import { whoLikelyQuestions } from '../src/data/whoLikelyQuestions.ts'
import { deepTalkCategories, deepTalkQuestions } from '../src/data/deepTalkQuestions.ts'
import { IMPOSTOR_CATEGORIES, ADULT_CATEGORIES, impostorWords } from '../src/data/impostorWords.ts'
import { lastSipDeck } from '../src/data/lastSipDeck.ts'
import { maxImpostors } from '../src/lib/impostorLimits.ts'
import { MAX_PLAYERS } from '../src/lib/players.ts'
import { reportDataValidation } from './validate-datasets.ts'

const requiredClues = Math.max(...Array.from({ length: MAX_PLAYERS }, (_, index) => maxImpostors(index + 1)))
process.exitCode = reportDataValidation({ whoLikelyQuestions, deepTalkCategories, deepTalkQuestions,
  IMPOSTOR_CATEGORIES, ADULT_CATEGORIES, impostorWords, lastSipDeck }, requiredClues)
