import { spawnSync } from 'node:child_process'
import { describe, expect, it, vi } from 'vitest'
import { validateDatasets, reportDataValidation, type DatasetBundle } from '../scripts/validate-datasets'
import { whoLikelyQuestions } from '../src/data/whoLikelyQuestions'
import { deepTalkCategories, deepTalkQuestions } from '../src/data/deepTalkQuestions'
import { ADULT_CATEGORIES, IMPOSTOR_CATEGORIES, impostorWords } from '../src/data/impostorWords'
import { lastSipDeck } from '../src/data/lastSipDeck'
import { maxImpostors } from '../src/lib/impostorLimits'
import { MAX_PLAYERS } from '../src/lib/players'

const requiredClues = Math.max(...Array.from({ length: MAX_PLAYERS }, (_, index) => maxImpostors(index + 1)))
type Fixture = {
  whoLikelyQuestions: Record<string, unknown>[]; deepTalkCategories: Record<string, unknown>[]
  deepTalkQuestions: Record<string, unknown>[]; IMPOSTOR_CATEGORIES: unknown[]; ADULT_CATEGORIES: unknown[]
  impostorWords: Record<string, unknown>[]; lastSipDeck: Record<string, unknown>[]
}
function fixture(): Fixture {
  return {
    whoLikelyQuestions: [{ id: 1, stem: 'try something new', text: 'Who is likely to try something new?', pack: 'all' }],
    deepTalkCategories: [{ id: 'warm', name: 'Warm up', icon: 'coffee', level: 'warm-up', range: [1, 20] }],
    deepTalkQuestions: [{ id: 1, categoryId: 'warm', text: 'What made you smile?' }],
    IMPOSTOR_CATEGORIES: ['Everyday'], ADULT_CATEGORIES: [],
    impostorWords: [{ category: 'Everyday', word: 'Library', clues: ['Quiet', 'Shelves', 'Borrow', 'Stories'] }],
    lastSipDeck: [
      { id: 't1', type: 'trivia', prompt: 'Question?', soberPrompt: 'Question?', answer: 'Answer', twist: null },
      { id: 'c1', type: 'coin-flip', prompt: 'Flip.', soberPrompt: 'Flip.', heads: 'Left', tails: 'Right', twist: null },
      ...['dare', 'rule', 'wildcard'].map((type) => ({ id: type, type, prompt: 'Prompt.', soberPrompt: 'Sober prompt.', twist: null })),
    ],
  }
}
const check = (data: DatasetBundle) => validateDatasets(data, requiredClues)

describe('game dataset validation', () => {
  it('accepts every current record without changing content', () => {
    const data = { whoLikelyQuestions, deepTalkCategories, deepTalkQuestions, ADULT_CATEGORIES, IMPOSTOR_CATEGORIES, impostorWords, lastSipDeck }
    const before = JSON.stringify(data)
    expect(check(data)).toEqual([])
    expect(JSON.stringify(data)).toBe(before)
    expect(requiredClues).toBe(4)
  })

  it('accepts all five supported Last Sip types', () => {
    expect(check(fixture())).toEqual([])
  })

  it.each(['whoLikelyQuestions', 'deepTalkCategories', 'deepTalkQuestions', 'lastSipDeck'] as const)
    ('finds duplicate IDs in %s with the failing and original record identifiers', (dataset) => {
      const data = fixture()
      data[dataset].push({ ...data[dataset][0] })
      const duplicate = check(data).find((issue) => issue.field === 'id' && issue.message.includes('duplicate'))!
      expect(duplicate.file).toMatch(/^src\/data\/.+\.ts$/)
      expect(duplicate.record).toContain(dataset)
      expect(duplicate.record).toContain('id=')
      expect(duplicate.message).toContain('index=0')
    })

  it.each([0, -1, 1.5, NaN, Infinity, '1', null])('rejects invalid numeric question IDs: %s', (id) => {
    const data = fixture()
    data.whoLikelyQuestions[0].id = id
    data.deepTalkQuestions[0].id = id
    expect(check(data).filter((issue) => issue.field === 'id' && issue.message.includes('positive safe integer'))).toHaveLength(2)
  })

  it.each([
    ['whoLikelyQuestions', 'stem'], ['whoLikelyQuestions', 'text'], ['deepTalkCategories', 'id'],
    ['deepTalkCategories', 'name'], ['deepTalkCategories', 'icon'], ['deepTalkQuestions', 'text'],
    ['deepTalkQuestions', 'categoryId'], ['impostorWords', 'word'], ['lastSipDeck', 'prompt'], ['lastSipDeck', 'soberPrompt'],
  ] as const)('requires nonempty %s.%s', (dataset, field) => {
    const data = fixture()
    data[dataset][0][field] = ' \t '
    expect(check(data).some((issue) => issue.field === field && issue.message.includes('nonempty'))).toBe(true)
  })

  it('rejects unsupported packs, levels, and card types without coercing arrays into strings', () => {
    const data = fixture()
    data.whoLikelyQuestions[0].pack = 'adult'
    data.deepTalkCategories[0].level = ['warm-up']
    data.lastSipDeck[0].type = ['trivia']
    const issues = check(data)
    for (const field of ['pack', 'level', 'type']) expect(issues.some((issue) => issue.field === field)).toBe(true)
  })

  it('rejects unknown category references and invalid category ranges', () => {
    const data = fixture()
    data.deepTalkQuestions[0].categoryId = 'missing'
    data.deepTalkCategories[0].range = [10, 1]
    data.impostorWords[0].category = 'Missing'
    data.ADULT_CATEGORIES = ['Missing']
    const issues = check(data)
    for (const field of ['categoryId', 'range', 'category']) expect(issues.some((issue) => issue.field === field)).toBe(true)
  })

  it('rejects questions outside their category range while allowing sparse IDs within it', () => {
    const data = fixture()
    data.deepTalkQuestions = [{ id: 5, categoryId: 'warm', text: 'First' }, { id: 19, categoryId: 'warm', text: 'Second' }]
    expect(check(data)).toEqual([])
    data.deepTalkQuestions[1].id = 21
    expect(check(data).some((issue) => issue.message.includes('outside the declared range'))).toBe(true)
  })

  it('uses category plus word as the Impostor identity without inventing IDs', () => {
    const data = fixture()
    data.impostorWords.push({ ...data.impostorWords[0] })
    const duplicate = check(data).find((issue) => issue.message.includes('duplicate category/word'))!
    expect(duplicate.record).toContain('category="Everyday"')
    expect(duplicate.record).toContain('word="Library"')
    data.IMPOSTOR_CATEGORIES.push('Places')
    data.impostorWords[1].category = 'Places'
    expect(check(data)).toEqual([])
  })

  it('requires enough distinct, nonempty clues for the actual supported role count', () => {
    const data = fixture()
    data.impostorWords[0].clues = ['Quiet', 'Shelves', ' Quiet ', '']
    const issues = check(data)
    expect(issues.some((issue) => issue.field === 'clues[2]' && issue.message.includes('duplicate'))).toBe(true)
    expect(issues.some((issue) => issue.field === 'clues[3]' && issue.message.includes('nonempty'))).toBe(true)
    expect(issues.some((issue) => issue.field === 'clues' && issue.message.includes(`at least ${requiredClues}`))).toBe(true)
    data.impostorWords[0].clues = ['Quiet', 'Shelves', 'Borrow', 'Stories']
    expect(check(data)).toEqual([])
    expect(validateDatasets(data, 5).some((issue) => issue.field === 'clues' && issue.message.includes('at least 5'))).toBe(true)
  })

  it('requires word availability for every Impostor category and a playable Family pool', () => {
    const data = fixture()
    data.IMPOSTOR_CATEGORIES.push('Empty')
    expect(check(data).some((issue) => issue.record.includes('Empty') && issue.message.includes('no playable word'))).toBe(true)
    data.IMPOSTOR_CATEGORIES.pop()
    data.ADULT_CATEGORIES.push('Everyday')
    data.whoLikelyQuestions[0].pack = 'friends'
    expect(check(data).filter((issue) => issue.message.includes('Family mode'))).toHaveLength(2)
  })

  it('detects duplicate category IDs in both category catalogs', () => {
    const data = fixture()
    data.deepTalkCategories.push({ ...data.deepTalkCategories[0] })
    data.IMPOSTOR_CATEGORIES.push('Everyday')
    data.ADULT_CATEGORIES = ['Everyday', 'Everyday']
    expect(check(data).filter((issue) => issue.message.includes('duplicate'))).toHaveLength(3)
  })

  it.each([[0, 'answer'], [1, 'heads'], [1, 'tails']] as const)('requires type-specific Last Sip field at card %s: %s', (index, field) => {
    const data = fixture()
    delete data.lastSipDeck[index][field]
    const missing = check(data).find((issue) => issue.field === field)!
    expect(missing.file).toBe('src/data/lastSipDeck.ts')
    expect(missing.record).toContain(`index=${index}`)
    expect(missing.record).toContain('id=')
  })

  it('validates optional twist objects while preserving valid reserved content', () => {
    const data = fixture()
    data.lastSipDeck[2].twist = { id: 'twist', title: 'Title', body: 'Body' }
    expect(check(data)).toEqual([])
    data.lastSipDeck[2].twist = { id: 'twist', title: '', body: ' ' }
    expect(check(data).filter((issue) => issue.field.startsWith('twist.'))).toHaveLength(2)
    delete data.lastSipDeck[2].twist
    expect(check(data).some((issue) => issue.field === 'twist')).toBe(true)
  })

  it('reports empty datasets, wrong container types, and non-object records without crashing', () => {
    const data = { ...fixture(), whoLikelyQuestions: [], deepTalkQuestions: null, lastSipDeck: [null] }
    const issues = check(data)
    expect(issues.some((issue) => issue.record === 'whoLikelyQuestions')).toBe(true)
    expect(issues.some((issue) => issue.record === 'deepTalkQuestions')).toBe(true)
    expect(issues.some((issue) => issue.record === 'lastSipDeck[index=0]')).toBe(true)
  })

  it('prints actionable file, record, and field details and returns a failure exit code', () => {
    const data = fixture()
    data.whoLikelyQuestions[0].text = ''
    const output = { log: vi.fn(), error: vi.fn() }
    expect(reportDataValidation(data, requiredClues, output)).toBe(1)
    expect(output.log).not.toHaveBeenCalled()
    expect(output.error.mock.calls[1][0]).toContain('src/data/whoLikelyQuestions.ts :: whoLikelyQuestions[index=0, id=1] :: text:')
    expect(reportDataValidation(fixture(), requiredClues, output)).toBe(0)
    expect(output.log).toHaveBeenCalledTimes(1)
  })

  it('runs the real local CLI successfully and exits nonzero for malformed fixture content', () => {
    const cwd = process.cwd()
    const valid = spawnSync(process.execPath, ['scripts/validate-data.ts'], { cwd, encoding: 'utf8' })
    expect(valid.status).toBe(0)
    expect(valid.stdout).toContain('Data validation passed')
    const data = fixture()
    data.lastSipDeck[0].answer = ''
    const code = `import { reportDataValidation } from './scripts/validate-datasets.ts'; process.exitCode = reportDataValidation(${JSON.stringify(data)}, ${requiredClues});`
    const invalid = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd, encoding: 'utf8' })
    expect(invalid.status).toBe(1)
    expect(invalid.stderr).toContain('src/data/lastSipDeck.ts')
    expect(invalid.stderr).toContain('id="t1"')
    expect(invalid.stderr).toContain('answer: must be nonempty text')
  })
})
