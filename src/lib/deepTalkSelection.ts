import type { DeepTalkQuestion } from '@/data/deepTalkQuestions'
import { shuffle } from './store'

/** Begin a new cycle only after all questions in this pool have been used. */
function available(pool: DeepTalkQuestion[], used: Set<number>, currentId?: number): DeepTalkQuestion[] {
  const unique = [...new Map(pool.map((question) => [question.id, question])).values()]
  let fresh = unique.filter((question) => !used.has(question.id))
  if (fresh.length === 0) {
    unique.forEach((question) => used.delete(question.id))
    fresh = unique
  }
  const different = fresh.filter((question) => question.id !== currentId)
  return different.length ? different : fresh
}

/** Empty pools return null; a single-question pool may repeat after exhaustion. */
export function drawDeepTalkQuestion(pool: DeepTalkQuestion[], deck: number[], used: Set<number>, currentId?: number): DeepTalkQuestion | null {
  const byId = new Map(pool.map((question) => [question.id, question]))
  while (deck.length > 0) {
    const id = deck.shift()!
    const question = byId.get(id)
    if (question && !used.has(id)) {
      used.add(id)
      return question
    }
  }
  const candidates = available(pool, used, currentId)
  if (candidates.length === 0) return null
  deck.push(...shuffle(candidates.map((question) => question.id)))
  const question = byId.get(deck.shift()!) ?? null
  if (question) used.add(question.id)
  return question
}

export function pickDeepTalkQuestion(pool: DeepTalkQuestion[], used: Set<number>, currentId?: number): DeepTalkQuestion | null {
  const candidates = available(pool, used, currentId)
  if (candidates.length === 0) return null
  const question = candidates[Math.floor(Math.random() * candidates.length)]
  used.add(question.id)
  return question
}
