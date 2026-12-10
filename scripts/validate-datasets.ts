export type DatasetBundle = {
  whoLikelyQuestions: unknown
  deepTalkCategories: unknown
  deepTalkQuestions: unknown
  IMPOSTOR_CATEGORIES: unknown
  ADULT_CATEGORIES: unknown
  impostorWords: unknown
  lastSipDeck: unknown
}
export type DataIssue = { file: string; record: string; field: string; message: string }
type Row = { value: Record<string, unknown>; record: string }
const files = {
  who: 'src/data/whoLikelyQuestions.ts', deep: 'src/data/deepTalkQuestions.ts',
  impostor: 'src/data/impostorWords.ts', sip: 'src/data/lastSipDeck.ts',
}
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const positiveId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0
const describe = (value: unknown): string => {
  try { return JSON.stringify(value) ?? String(value) } catch { return `<${typeof value}>` }
}

/** Validate content without rewriting it or requiring contiguous numeric IDs. */
export function validateDatasets(data: DatasetBundle, requiredClues: number): DataIssue[] {
  const issues: DataIssue[] = []
  const issue = (file: string, record: string, field: string, message: string) => issues.push({ file, record, field, message })
  const rows = (value: unknown, file: string, dataset: string): Row[] => {
    if (!Array.isArray(value)) { issue(file, dataset, dataset, 'expected an array'); return [] }
    if (value.length === 0) issue(file, dataset, dataset, 'must contain at least one record')
    return value.flatMap((item: unknown, index): Row[] => {
      const record = `${dataset}[index=${index}${isRecord(item) && item.id !== undefined ? `, id=${describe(item.id)}` : ''}]`
      if (!isRecord(item)) { issue(file, record, 'record', 'expected an object'); return [] }
      return [{ value: item, record }]
    })
  }
  const text = (row: Row, file: string, field: string): boolean => {
    if (nonempty(row.value[field])) return true
    issue(file, row.record, field, 'must be nonempty text')
    return false
  }
  const ids = (entries: Row[], file: string, numeric: boolean) => {
    const seen = new Map<unknown, string>()
    for (const row of entries) {
      const id = row.value.id
      if (!(numeric ? positiveId(id) : nonempty(id))) {
        issue(file, row.record, 'id', numeric ? 'must be a positive safe integer' : 'must be nonempty text')
      } else if (seen.has(id)) issue(file, row.record, 'id', `duplicate ID; first declared at ${seen.get(id)}`)
      else seen.set(id, row.record)
    }
  }
  const names = (value: unknown, dataset: string): Set<string> => {
    const seen = new Set<string>()
    if (!Array.isArray(value)) { issue(files.impostor, dataset, dataset, 'expected an array'); return seen }
    if (dataset === 'IMPOSTOR_CATEGORIES' && value.length === 0) issue(files.impostor, dataset, dataset, 'must contain at least one category')
    value.forEach((item: unknown, index) => {
      const record = `${dataset}[index=${index}, category=${describe(item)}]`
      if (!nonempty(item)) issue(files.impostor, record, 'category', 'must be nonempty text')
      else if (seen.has(item)) issue(files.impostor, record, 'category', 'duplicate category ID')
      else seen.add(item)
    })
    return seen
  }

  const who = rows(data.whoLikelyQuestions, files.who, 'whoLikelyQuestions')
  ids(who, files.who, true)
  for (const row of who) {
    text(row, files.who, 'stem')
    text(row, files.who, 'text')
    if (row.value.pack !== 'all' && row.value.pack !== 'friends') issue(files.who, row.record, 'pack', 'expected "all" or "friends"')
  }
  if (who.length && !who.some((row) => row.value.pack === 'all')) issue(files.who, 'whoLikelyQuestions', 'pack', 'Family mode requires at least one "all" question')

  const categories = rows(data.deepTalkCategories, files.deep, 'deepTalkCategories')
  ids(categories, files.deep, false)
  const categoryById = new Map(categories.map((row) => [row.value.id, row]))
  const validRange = (range: unknown): range is [number, number] => Array.isArray(range) && range.length === 2 &&
    positiveId(range[0]) && positiveId(range[1]) && range[0] <= range[1]
  for (const row of categories) {
    text(row, files.deep, 'name')
    text(row, files.deep, 'icon')
    if (!['warm-up', 'closer', 'deep'].some((level) => level === row.value.level)) issue(files.deep, row.record, 'level', 'expected "warm-up", "closer", or "deep"')
    if (!validRange(row.value.range)) issue(files.deep, row.record, 'range', 'expected an ordered pair of positive question IDs')
  }
  const questions = rows(data.deepTalkQuestions, files.deep, 'deepTalkQuestions')
  ids(questions, files.deep, true)
  for (const row of questions) {
    text(row, files.deep, 'text')
    if (!text(row, files.deep, 'categoryId')) continue
    const category = categoryById.get(row.value.categoryId)
    if (!category) issue(files.deep, row.record, 'categoryId', `unknown category ${JSON.stringify(row.value.categoryId)}`)
    else if (positiveId(row.value.id) && validRange(category.value.range) &&
      (row.value.id < category.value.range[0] || row.value.id > category.value.range[1])) {
      issue(files.deep, row.record, 'id', `outside the declared range of category ${JSON.stringify(row.value.categoryId)}`)
    }
  }

  const impostorCategories = names(data.IMPOSTOR_CATEGORIES, 'IMPOSTOR_CATEGORIES')
  const adults = names(data.ADULT_CATEGORIES, 'ADULT_CATEGORIES')
  for (const adult of adults) {
    if (!impostorCategories.has(adult)) issue(files.impostor, `ADULT_CATEGORIES[category=${JSON.stringify(adult)}]`, 'category', 'unknown Impostor category')
  }
  if (impostorCategories.size && [...impostorCategories].every((category) => adults.has(category))) {
    issue(files.impostor, 'IMPOSTOR_CATEGORIES', 'category', 'Family mode requires at least one non-adult category')
  }
  const words = rows(data.impostorWords, files.impostor, 'impostorWords')
  const identities = new Map<string, string>()
  const populated = new Set<string>()
  for (const row of words) {
    row.record += `[category=${describe(row.value.category)}, word=${describe(row.value.word)}]`
    const hasCategory = text(row, files.impostor, 'category')
    const hasWord = text(row, files.impostor, 'word')
    if (hasCategory && !impostorCategories.has(String(row.value.category))) issue(files.impostor, row.record, 'category', 'unknown Impostor category')
    if (hasCategory && hasWord) {
      // This dataset has no explicit ID: category + word is its natural record identity.
      const identity = JSON.stringify([row.value.category, row.value.word])
      if (identities.has(identity)) issue(files.impostor, row.record, 'word', `duplicate category/word identity; first declared at ${identities.get(identity)}`)
      else identities.set(identity, row.record)
      populated.add(String(row.value.category))
    }
    if (!Array.isArray(row.value.clues)) { issue(files.impostor, row.record, 'clues', 'expected an array of nonempty clues'); continue }
    const unique = new Set<string>()
    row.value.clues.forEach((clue: unknown, index: number) => {
      if (!nonempty(clue)) issue(files.impostor, row.record, `clues[${index}]`, 'must be nonempty text')
      else if (unique.has(clue.trim())) issue(files.impostor, row.record, `clues[${index}]`, 'duplicate clue')
      else unique.add(clue.trim())
    })
    if (unique.size < requiredClues) issue(files.impostor, row.record, 'clues', `requires at least ${requiredClues} distinct nonempty clues for the supported impostor count`)
  }
  for (const category of impostorCategories) {
    if (!populated.has(category)) issue(files.impostor, `IMPOSTOR_CATEGORIES[category=${JSON.stringify(category)}]`, 'category', 'has no playable word entries')
  }

  const cards = rows(data.lastSipDeck, files.sip, 'lastSipDeck')
  ids(cards, files.sip, false)
  for (const row of cards) {
    text(row, files.sip, 'prompt')
    text(row, files.sip, 'soberPrompt')
    if (!['trivia', 'dare', 'rule', 'wildcard', 'coin-flip'].some((type) => type === row.value.type)) issue(files.sip, row.record, 'type', 'unsupported card type')
    for (const field of ['answer', 'heads', 'tails']) {
      if (row.value[field] !== undefined || (row.value.type === 'trivia' && field === 'answer') ||
        (row.value.type === 'coin-flip' && (field === 'heads' || field === 'tails'))) text(row, files.sip, field)
    }
    if (row.value.twist !== null) {
      if (!isRecord(row.value.twist)) issue(files.sip, row.record, 'twist', 'expected null or a twist object')
      else for (const field of ['id', 'title', 'body']) {
        if (!nonempty(row.value.twist[field])) issue(files.sip, row.record, `twist.${field}`, 'must be nonempty text')
      }
    }
  }
  return issues
}

export function reportDataValidation(data: DatasetBundle, requiredClues: number, output: {
  log: (line: string) => void; error: (line: string) => void
} = console): number {
  const issues = validateDatasets(data, requiredClues)
  if (issues.length) {
    output.error(`Data validation failed: ${issues.length} issue(s).`)
    for (const issue of issues) output.error(`${issue.file} :: ${issue.record} :: ${issue.field}: ${issue.message}`)
    return 1
  }
  output.log(`Data validation passed: all four game datasets are valid; Impostor supports ${requiredClues} clues per round.`)
  return 0
}
