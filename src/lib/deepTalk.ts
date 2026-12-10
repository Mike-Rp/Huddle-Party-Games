import { Angry, Brain, Coffee, HeartHandshake, History, Rocket, Scale, Shuffle, Sparkles, Sprout, type LucideIcon } from 'lucide-react'
import { deepTalkCategories, deepTalkQuestions, type DeepTalkCategory, type DeepTalkQuestion } from '@/data/deepTalkQuestions'

export type Level = DeepTalkCategory['level']

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  history: History,
  sparkles: Sparkles,
  angry: Angry,
  brain: Brain,
  'heart-handshake': HeartHandshake,
  rocket: Rocket,
  coffee: Coffee,
  sprout: Sprout,
  shuffle: Shuffle,
  scale: Scale,
}

export const LEVELS: { value: Level; label: string }[] = [
  { value: 'warm-up', label: 'Warm up' },
  { value: 'closer', label: 'Closer' },
  { value: 'deep', label: 'Deep' },
]

export const LEVEL_LABEL: Record<Level, string> = { 'warm-up': 'Warm up', closer: 'Closer', deep: 'Deep' }

/** Per-level palette so the card subtly shifts as the conversation deepens. */
export const LEVEL_STYLE: Record<Level, { bg: string; glowA: string; glowB: string }> = {
  'warm-up': { bg: '#15131F', glowA: '#8B5CF6', glowB: '#F0ABFC' },
  closer: { bg: '#16111F', glowA: '#A855F7', glowB: '#EC4899' },
  deep: { bg: '#0C0B1A', glowA: '#4338CA', glowB: '#7C3AED' },
}

export const NEXT_LEVEL: Record<Level, Level> = { 'warm-up': 'closer', closer: 'deep', deep: 'warm-up' }

export const categoryById = Object.fromEntries(deepTalkCategories.map((c) => [c.id, c])) as Record<string, DeepTalkCategory>
export const questionById: Partial<Record<number, DeepTalkQuestion>> = Object.fromEntries(deepTalkQuestions.map((q) => [q.id, q]))
