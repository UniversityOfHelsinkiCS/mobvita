import callBuilder from '../apiConnection'

const PREFIX = 'WRITING_CORRECTION_CHECK'
const DEFAULT_LANGUAGE = 'Finnish'
const WRITING_CORRECTION_CACHE_STORAGE_KEY = 'writing-correction-cache-v19'
const WRITING_CORRECTION_CACHE_MAX_ENTRIES = 200

// FNV-1a hash of a string, returned base-36.
const hashString = value => {
  let hash = 2166136261

  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  return (hash >>> 0).toString(36)
}

// Cache key for a sentence's correction: a hash of its context + text.
export const getWritingCorrectionKey = ({ text, context = '' }) =>
  `writing-correction-${hashString(`${context.trim()}\n${text.trim()}`)}`

// A sentence's correction: the one cached for its text + context, else its latest one if that was
// for the same text (an edit nearby changes the context, not the correction).
export const getWritingCorrectionEntry = (
  sentence,
  correctionsByKey = {},
  latestCorrectionKeyBySentenceId = {},
) => {
  const exact = correctionsByKey[getWritingCorrectionKey(sentence)]
  if (exact) return exact
  const latest = correctionsByKey[latestCorrectionKeyBySentenceId[sentence.sentenceId]]
  return latest && latest.text?.trim() === sentence.text.trim() ? latest : null
}

// Fetch a backend session id that groups this session's correction + chatbot calls.
export const getWritingCorrectionSession = (language = DEFAULT_LANGUAGE) =>
  callBuilder(`/writing/${language}/session`, 'WRITING_CORRECTION_SESSION', 'get')

const SAVE_PREFIX = 'WRITING_ESSAY_SAVE'

// One saved sentence: its text, the backend id of its current version, the ids of its earlier
// versions oldest first, and its cached corrections. Lineage comes from the sentence-id map rather
// than the correction cache, because a cache entry is keyed by text + context and is lost whenever
// a sentence around it changes, while the id survives.
const buildWritingEssaySentence = (sentence, entry, lineage) => {
  const beSentenceId = lineage?.beSentenceId ?? entry?.beSentenceId ?? null
  const history = lineage?.history ?? []
  // A correction is only requested once the caret leaves a sentence, so the text being saved can be
  // one edit ahead of the last corrected version. That version is an earlier version of what is
  // being saved, so it belongs in the history even though no newer correction has named it.
  const savedTextIsNewer =
    Boolean(beSentenceId) &&
    lineage?.isOriginal !== false &&
    lineage?.text !== sentence.text &&
    !history.includes(beSentenceId)

  return {
    original_text: sentence.text,
    ...(beSentenceId ? { sentence_id: beSentenceId } : {}),
    history: savedTextIsNewer ? [...history, beSentenceId] : history,
    corrections: entry?.responseCorrections ?? [],
  }
}

// Build the essay for saving: every written sentence in order, deleted ones spliced back in at
// their anchor and flagged removed, so the original version stays whole.
export const buildWritingEssaySentences = (
  sentences,
  correctionsByKey = {},
  sentenceHistoryBySentenceId = {},
  removedSentences = [],
  latestCorrectionKeyBySentenceId = {},
) => {
  const removedByAnchor = removedSentences.reduce(
    (byAnchor, removed) => ({
      ...byAnchor,
      [removed.anchorSentenceId ?? '']: (byAnchor[removed.anchorSentenceId ?? ''] ?? []).concat(
        removed,
      ),
    }),
    {},
  )
  const buildRemoved = removed => ({
    original_text: removed.text,
    ...(removed.beSentenceId ? { sentence_id: removed.beSentenceId } : {}),
    history: removed.history ?? [],
    corrections: [],
    removed: true,
  })

  const saved = sentences.flatMap(sentence => {
    const before = (removedByAnchor[sentence.sentenceId] ?? []).map(buildRemoved)
    const entry = getWritingCorrectionEntry(
      sentence,
      correctionsByKey,
      latestCorrectionKeyBySentenceId,
    )

    return before.concat({
      ...buildWritingEssaySentence(
        sentence,
        entry,
        sentenceHistoryBySentenceId[sentence.sentenceId],
      ),
      removed: false,
    })
  })

  // Anything deleted from the end of the essay has no sentence left to sit in front of.
  return saved.concat((removedByAnchor[''] ?? []).map(buildRemoved))
}

// Save the essay (sentences + per-sentence history + cached suggestions). With an essayId this
// updates that essay in place via POST /essays/{essay_id}; without one it creates a new essay. The
// update endpoint takes title + sentences only — session_id belongs to the original creation.
export const saveWritingEssay = ({
  language = DEFAULT_LANGUAGE,
  essayId = null,
  sessionId = '',
  sentences = [],
  title = '',
}) =>
  essayId
    ? callBuilder(
        `/writing/${language}/essays/${essayId}`,
        SAVE_PREFIX,
        'post',
        { sentences, ...(title ? { title } : {}) },
        { essayId },
      )
    : callBuilder(`/writing/${language}/essays`, SAVE_PREFIX, 'post', {
        session_id: sessionId,
        sentences,
        title,
      })

// Restore the sentence lineage of an essay opened to continue editing, keyed by the editor's local
// sentence ids. Without this the reopened sentences look brand new, and the next save would
// overwrite the essay's recorded original version with an empty history.
export const restoreWritingSentenceLineage = (lineageBySentenceId, removedSentences = []) => ({
  type: 'WRITING_CORRECTION_RESTORE_LINEAGE',
  lineageBySentenceId,
  removedSentences,
})

// Whether a failed essay save was actually a duplicate-title rejection. Anything else is a real
// failure and must not be reported to the user as a name collision.
export const writingEssaySaveFailedOnTitle = message =>
  typeof message === 'string' && /taken|already exist|duplicate/i.test(message)

// Hand the sentences that came out of a split or a merge the history of the sentence they replaced,
// so the essay's original still holds it. The halves of a split share one history and the reader
// emits it once; a merge keeps its first parent this way and the rest arrive as removed.
export const inheritWritingSentenceHistory = (sentenceIds, inheritedFromSentenceId) => ({
  type: 'WRITING_CORRECTION_SENTENCES_INHERIT_HISTORY',
  sentenceIds,
  inheritedFromSentenceId,
})

// Keep the sentences an edit deleted. They leave the editor but stay in the essay: the save sends
// them in place, flagged removed, so the original version still contains everything that was
// written. Each is anchored to the sentence that now stands after it, or to the end of the essay.
export const recordWritingRemovedSentences = removedSentences => ({
  type: 'WRITING_CORRECTION_SENTENCES_REMOVED',
  removedSentences,
})

// Fetch all the user's saved essays (backend limits these to the owner + assigned teachers).
export const getWritingEssays = (language = DEFAULT_LANGUAGE) =>
  callBuilder(`/writing/${language}/essays`, 'WRITING_GET_ESSAYS', 'get')

// Fetch a single saved essay by id — the backend returns its original and current versions.
export const getWritingEssay = (language = DEFAULT_LANGUAGE, essayId) =>
  callBuilder(`/writing/${language}/essays/${essayId}`, 'WRITING_GET_ESSAY', 'get')

// Close the currently opened essay detail.
export const clearWritingEssay = () => ({ type: 'WRITING_CLEAR_ESSAY' })

// Fetch a saved essay's review data (analytics + level) without touching the opened essay.
export const getWritingEssayReview = (language = DEFAULT_LANGUAGE, essayId) => ({
  ...callBuilder(`/writing/${language}/essays/${essayId}`, 'WRITING_GET_ESSAY_REVIEW', 'get'),
  meta: { essayId },
})

// The id used to fetch/delete a saved essay, across possible backend field names.
export const getWritingEssayId = essay => essay?.essay_id || essay?._id || essay?.id || null

// Parse a backend timestamp into a Date. Numbers (or all-digit strings) below ~1e12 are Unix
// seconds and are scaled to milliseconds; larger numbers are already milliseconds; anything else
// (ISO strings) is handed to Date directly.
const parseBackendDate = value => {
  if (value === null || value === undefined || value === '') return null
  const asNumber =
    typeof value === 'number' ? value : /^\d+$/.test(String(value)) ? Number(value) : null
  if (asNumber !== null) return new Date(asNumber < 1e12 ? asNumber * 1000 : asNumber)
  return new Date(value)
}

// The save date of an essay: an explicit date field if present, otherwise derived from the Mongo
// ObjectId (its first 4 bytes encode the creation timestamp — the moment the essay was saved).
// Returns a Date or null.
export const getWritingEssaySavedDate = essay => {
  const explicit = parseBackendDate(
    essay?.date ?? essay?.saved_at ?? essay?.created_at ?? essay?.createdAt ?? essay?.timestamp,
  )
  if (explicit && !Number.isNaN(explicit.getTime())) return explicit

  const id = getWritingEssayId(essay)
  if (typeof id === 'string' && /^[0-9a-f]{8}/i.test(id)) {
    const seconds = parseInt(id.slice(0, 8), 16)
    if (!Number.isNaN(seconds)) return new Date(seconds * 1000)
  }
  return null
}

// Delete one saved essay by id via GET /writing/{lang}/essays/{id}/remove (per the API — path params
// only, no query/body). Pair with removeEssayFromList to drop it from the list immediately.
export const removeWritingEssay = (language = DEFAULT_LANGUAGE, essayId) =>
  callBuilder(`/writing/${language}/essays/${essayId}/remove`, 'WRITING_DELETE_ESSAY', 'get')

// Remove an essay from the library list locally (optimistic, paired with removeWritingEssay).
export const removeEssayFromList = essayId => ({ type: 'WRITING_ESSAY_REMOVE_LOCAL', essayId })

// Move an essay into a library folder by setting its "/"-separated path. Mirrors updateStoryPath;
// the essayId is echoed in the query so the reducer can update the right item optimistically.
// BACKEND CONTRACT: POST /writing/{language}/essays/{essayId} with { path } persists essay.path,
// and GET /writing/{language}/essays must return `path` per essay.
export const updateWritingEssayPath = (language = DEFAULT_LANGUAGE, essayId, path = '') =>
  callBuilder(
    `/writing/${language}/essays/${essayId}`,
    'WRITING_ESSAY_UPDATE_PATH',
    'post',
    { path },
    { essayId, path },
  )

// An essay actually uploaded from essay-writing has content — a title and/or sentences. Used to hide
// empty placeholder essays from the library.
export const writingEssayHasContent = essay =>
  Boolean(essay && (essay.title || (Array.isArray(essay.sentences) && essay.sentences.length > 0)))

// A saved essay's current text per sentence.
const getEssaySentenceCurrentText = sentence => sentence?.original_text ?? sentence?.text ?? ''

// The essay's original version, as an ordered list of sentences. Each saved sentence names the
// roots it came from, and the backend expands them to the text it recorded, so walking the current
// sentences in order and emitting each root once rebuilds what the student first wrote — including
// across a moved sentence boundary, where the halves of a split share one root (emitted once) and a
// merged sentence carries both of its parents' (emitted in turn). A sentence with no roots was
// never corrected, so it stands as its own original.
// A saved essay's earliest recorded text per sentence: the backend expands each history id into
// the sentence it points at, so the first entry is the sentence as it was first written. A sentence
// with no history is its own original — it was never edited, or it came out of a split/merge.
const getEssaySentenceOriginalText = sentence => {
  const history = Array.isArray(sentence?.history) ? sentence.history : []
  const firstVersion = history[0]

  if (firstVersion && typeof firstVersion === 'object') {
    return firstVersion.original_text ?? firstVersion.text ?? getEssaySentenceCurrentText(sentence)
  }

  return getEssaySentenceCurrentText(sentence)
}

// A sentence the student deleted. It stays in the saved essay so the original version keeps it, but
// it is no longer part of the current one.
export const essaySentenceWasRemoved = sentence => sentence?.removed === true

const getEssaySentences = essay => (Array.isArray(essay?.sentences) ? essay.sentences : [])

// The id of the version a sentence was first written as, when the backend recorded one.
const getEssaySentenceOriginalId = sentence => {
  const first = (Array.isArray(sentence?.history) ? sentence.history : [])[0]

  return first && typeof first === 'object' ? first.sentence_id : first
}

// What pairs a sentence with the original it came from: the id of the version it was first written
// as, so both versions carry the same key for the same sentence — the two halves of a split
// included, since they share one root. A sentence with no recorded version was never corrected, so
// it stands alone and falls back to its own position, which both versions walk in the same order.
const getEssaySentenceAlignmentKey = (sentence, index) =>
  getEssaySentenceOriginalId(sentence) ?? `essay-sentence-index-${index}`

// The saved sentences with that key attached, in essay order — what both versions are built from.
const getKeyedEssaySentences = essay =>
  getEssaySentences(essay).map((sentence, index) => ({
    key: getEssaySentenceAlignmentKey(sentence, index),
    sentence,
  }))

// The essay's original version: every sentence that was written, deleted ones included, each shown
// as it was first written. The halves of a split share the sentence they came out of, so a first
// version already emitted is skipped rather than repeated once per half.
const getKeyedOriginalSentences = essay => {
  const emitted = new Set()

  return getKeyedEssaySentences(essay).reduce((originals, { key, sentence }) => {
    if (emitted.has(key)) return originals

    emitted.add(key)
    return originals.concat({ key, text: getEssaySentenceOriginalText(sentence) })
  }, [])
}

// The essay's current version: the sentences that have not been deleted.
const getKeyedCurrentSentences = essay =>
  getKeyedEssaySentences(essay)
    .filter(({ sentence }) => !essaySentenceWasRemoved(sentence))
    .map(({ key, sentence }) => ({ key, text: getEssaySentenceCurrentText(sentence) }))

export const getWritingEssayOriginalSentences = essay =>
  getKeyedOriginalSentences(essay).map(({ text }) => text)

export const getWritingEssayCurrentSentences = essay =>
  getKeyedCurrentSentences(essay).map(({ text }) => text)

// Extract the title + original/current version text from a fetched essay.
export const getWritingEssayVersions = essay => {
  const currentSentences = getWritingEssayCurrentSentences(essay)

  return {
    title: essay?.title || currentSentences[0] || '',
    original: getWritingEssayOriginalSentences(essay).join(' ').trim(),
    current: currentSentences.join(' ').trim(),
  }
}

// The two versions as per-sentence arrays, for a UI that shows them side by side. Each sentence
// comes through as { key, text }: the original holds every sentence that was written and the
// current one leaves out the deleted ones, so the two sides can differ in length — and in what sits
// at any given position. The key is what pairs them: a sentence and the original it came from carry
// the same one, both halves of a split carry their parent's, and a deleted sentence carries a key
// that only the original side has.
export const getWritingEssaySentenceVersions = essay => ({
  original: getKeyedOriginalSentences(essay),
  current: getKeyedCurrentSentences(essay),
})

// A saved essay's per-sentence lineage in essay order: the backend id and text of each sentence's
// current version plus the roots it descends from. GET expands each stored history entry to
// { sentence_id, original_text }, so map back down to the bare ids the editor tracks.
export const getWritingEssaySentenceLineage = essay =>
  getEssaySentences(essay)
    .filter(sentence => !essaySentenceWasRemoved(sentence))
    .map(sentence => ({
      beSentenceId: sentence?.sentence_id ?? null,
      text: getEssaySentenceCurrentText(sentence),
      history: getSentenceHistoryIds(sentence),
      isOriginal: true,
    }))

// The bare history ids of a saved sentence — GET expands each to { sentence_id, original_text }.
const getSentenceHistoryIds = sentence =>
  (Array.isArray(sentence?.history) ? sentence.history : [])
    .map(version => (version && typeof version === 'object' ? version.sentence_id : version))
    .filter(Boolean)

// The sentences a saved essay already has flagged removed, each with the position of the surviving
// sentence it sits in front of, so the editor can anchor them again to its own sentence ids.
export const getWritingEssayRemovedSentences = essay => {
  let survivingIndex = 0

  return getEssaySentences(essay).reduce((removed, sentence) => {
    if (!essaySentenceWasRemoved(sentence)) {
      survivingIndex += 1
      return removed
    }

    return removed.concat({
      text: getEssaySentenceCurrentText(sentence),
      beSentenceId: sentence?.sentence_id ?? null,
      history: getSentenceHistoryIds(sentence),
      followingIndex: survivingIndex,
    })
  }, [])
}

// Request a correction for a sentence (POST), carrying the session id that groups this writing
// session's requests. The response's sentence_id is what the sentence's edit history is built from.
export const checkWritingCorrection = ({
  language = DEFAULT_LANGUAGE,
  sentenceId,
  text,
  context = '',
  sessionId = '',
}) => {
  const normalizedText = text.trim()
  const normalizedContext = context.trim()
  const key = getWritingCorrectionKey({
    text: normalizedText,
    context: normalizedContext,
  })

  return callBuilder(
    `/writing/${language}/correction`,
    PREFIX,
    'post',
    {
      text: normalizedText,
      context: normalizedContext,
      session_id: sessionId || '',
    },
    {
      key,
      sentenceId: sentenceId || key,
      language,
      text: normalizedText,
      context: normalizedContext,
    },
  )
}

// Clear the whole writing-correction cache + session (Redux state and localStorage).
export const clearWritingCorrectionData = () => ({ type: 'WRITING_CORRECTION_CLEAR_ALL' })

// Clear the cached correction for a single sentence key.
export const clearWritingCorrection = key => ({
  type: 'WRITING_CORRECTION_CLEAR',
  key,
})

// Sync the correction suggestions to the current list of sentence ids.
export const syncWritingCorrectionSuggestions = sentenceIds => ({
  type: 'WRITING_CORRECTION_SYNC_SUGGESTIONS',
  sentenceIds,
})

// Reuse a sentence's already-cached correction without re-requesting it.
export const useCachedWritingCorrection = ({ key, sentence = '', sentenceId }) => ({
  type: 'WRITING_CORRECTION_USE_CACHED',
  key,
  sentence,
  sentenceId,
})

// Read the persisted corrections cache + sentence lineage map from localStorage. The lineage has to
// survive a reload too: without it every restored sentence would look brand new and start a fresh
// history, which would make the saved original version identical to the current one.
const getStoredWritingCorrectionState = () => {
  try {
    if (typeof window === 'undefined') return {}

    const cache = JSON.parse(
      window.localStorage.getItem(WRITING_CORRECTION_CACHE_STORAGE_KEY) || '{}',
    )

    return {
      correctionsByKey: cache.correctionsByKey || {},
      sentenceHistoryBySentenceId: cache.sentenceHistoryBySentenceId || {},
    }
  } catch {
    return {}
  }
}

// Persist the newest resolved corrections (capped) + the whole sentence lineage map to
// localStorage; storage errors are ignored. The lineage map is a few ids per sentence, so it isn't
// capped.
const saveStoredWritingCorrectionState = (correctionsByKey, sentenceHistoryBySentenceId) => {
  try {
    if (typeof window === 'undefined') return

    const cachedCorrectionsByKey = Object.values(correctionsByKey)
      .filter(entry => entry && !entry.pending && !entry.error)
      .sort((firstEntry, secondEntry) => (secondEntry.cachedAt || 0) - (firstEntry.cachedAt || 0))
      .slice(0, WRITING_CORRECTION_CACHE_MAX_ENTRIES)
      .reduce(
        (cache, entry) => ({
          ...cache,
          [entry.key]: entry,
        }),
        {},
      )

    window.localStorage.setItem(
      WRITING_CORRECTION_CACHE_STORAGE_KEY,
      JSON.stringify({
        correctionsByKey: cachedCorrectionsByKey,
        sentenceHistoryBySentenceId: sentenceHistoryBySentenceId || {},
      }),
    )
  } catch {
    return
  }
}

// Persist the parts of the state that must survive a reload and return it unchanged, so a reducer
// case can wrap the state it is about to return.
const persistWritingCorrectionState = state => {
  saveStoredWritingCorrectionState(state.correctionsByKey, state.sentenceHistoryBySentenceId)
  return state
}

// Remove the persisted corrections cache from localStorage; storage errors are ignored.
const clearStoredWritingCorrectionCache = () => {
  try {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(WRITING_CORRECTION_CACHE_STORAGE_KEY)
  } catch {
    return
  }
}

const storedWritingCorrectionState = getStoredWritingCorrectionState()

const EMPTY_ESSAY_REVIEW = {
  essayId: null,
  analytics: null,
  level: null,
  pending: false,
  error: false,
}

// The review slice for a fetched or saved essay.
const toEssayReview = essay => ({
  ...EMPTY_ESSAY_REVIEW,
  essayId: getWritingEssayId(essay),
  analytics: essay?.analytics ?? null,
  level: essay?.level ?? null,
})

const initialState = {
  correctionSuggestionSentenceIds: [],
  correctionSuggestionSentenceOrder: [],
  correctionSuggestionsBySentenceId: {},
  correctionsByKey: storedWritingCorrectionState.correctionsByKey || {},
  latestCorrectionKeyBySentenceId: {},
  sentenceHistoryBySentenceId: storedWritingCorrectionState.sentenceHistoryBySentenceId || {},
  removedSentences: storedWritingCorrectionState.removedSentences || [],
  sessionId: '',
  sessionPending: false,
  savePending: false,
  saveError: false,
  saveErrorMessage: null,
  savedEssayId: null,
  essays: [],
  essaysPending: false,
  essaysError: false,
  deletedEssayIds: [],
  openedEssay: null,
  openedEssayPending: false,
  openedEssayError: false,
  essayReview: EMPTY_ESSAY_REVIEW,
}

// Backend delete/insert placeholder is U+25AC (▬).
const CORRECTION_PLACEHOLDER_VALUES = new Set([String.fromCodePoint(0x25ac)])

// Whether original and corrected are the same word (NFC-normalized).
const wordValuesMatch = (original, corrected) =>
  String(original).normalize('NFC').trim() === String(corrected).normalize('NFC').trim()

// Drop a no-op correction (original === corrected) so it isn't shown as a change.
export const normalizeCorrectionWord = word =>
  word.original &&
  word.corrected &&
  !CORRECTION_PLACEHOLDER_VALUES.has(String(word.original).trim()) &&
  !CORRECTION_PLACEHOLDER_VALUES.has(String(word.corrected).trim()) &&
  wordValuesMatch(word.original, word.corrected)
    ? { ...word, corrected: null }
    : word

// Extract the normalized correction tokens from a response's several possible shapes.
export const getWritingCorrectionWords = res => {
  const corrections = Array.isArray(res?.[0]?.corrections)
    ? res[0].corrections
    : Array.isArray(res?.corrections?.[0]?.corrections)
      ? res.corrections[0].corrections
      : Array.isArray(res?.[0])
        ? res[0]
        : Array.isArray(res?.corrections)
          ? res.corrections
          : Array.isArray(res)
            ? res
            : []

  return corrections.map(normalizeCorrectionWord)
}

// The corrected full-sentence text from a correction response.
export const getWritingCorrectionCorrectedText = res => res?.corrections?.[0]?.corrected || ''

// Read the backend sentence id from a correction response (defensive; may be absent).
export const getCorrectionResponseSentenceId = res =>
  res?.corrections?.[0]?.sentence_id ?? res?.sentence_id ?? null

// Whether a correction actually changes anything.
export const writingCorrectionHasChanges = corrections =>
  getWritingCorrectionWords(corrections).some(word => Boolean(word.corrected))

// The FE metadata (key, sentenceId, language, ...) attached to a correction action.
const getActionQuery = action => action.query || action.requestSettings?.query || {}

// Build the in-flight (pending) correction entry from a request.
const createPendingEntry = action => {
  const { key, sentenceId, text, context, language } = getActionQuery(action)

  return {
    key,
    sentenceId,
    text,
    context,
    language,
    pending: true,
    error: false,
    errorDetails: null,
    corrections: [],
    requestId: action.requestId,
  }
}

// Build a resolved correction entry from a response (tokens, backend id, raw corrections).
const createSuccessEntry = action => {
  const { key, sentenceId, text, context, language } = getActionQuery(action)

  return {
    cachedAt: Date.now(),
    key,
    sentenceId,
    text,
    context,
    language,
    pending: false,
    error: false,
    errorDetails: null,
    corrections: getWritingCorrectionWords(action.response),
    correctedText: getWritingCorrectionCorrectedText(action.response),
    beSentenceId: getCorrectionResponseSentenceId(action.response),
    responseCorrections: action.response?.corrections ?? [],
    history: [],
    requestId: action.requestId,
  }
}

// Build a failed correction entry from an error response.
const createFailureEntry = action => {
  const { key, sentenceId, text, context, language } = getActionQuery(action)

  return {
    key,
    sentenceId,
    text,
    context,
    language,
    pending: false,
    error: true,
    errorDetails: action.response || true,
    requestId: action.requestId,
  }
}

// The entry's local sentence id (falls back to its cache key).
const getSentenceId = entry => entry.sentenceId || entry.key

// The sentence's lineage after a correction came back: the backend id and text of this version,
// plus the roots it descends from — the backend ids of the sentences it was first written as. Roots
// are what the essay's original version is rebuilt from, so the first correction a sentence ever
// gets sets them and everything after only inherits: an edit keeps them, a split gives both halves
// the same root, a merge gives the result both of its parents'.
const getNextSentenceLineage = (previousLineage, beSentenceId, text) => {
  if (!beSentenceId) {
    return previousLineage ?? { beSentenceId: null, text, history: [], isOriginal: true }
  }

  if (previousLineage?.isOriginal === false) {
    return { beSentenceId, text, history: [], isOriginal: false }
  }

  const previousBeSentenceId = previousLineage?.beSentenceId ?? null
  const previousHistory = previousLineage?.history ?? []
  // Only an actual rewrite is a new version. Re-correcting a sentence whose own text didn't change
  // (its context moved when a sentence around it was added or removed) mints a fresh backend id for
  // the same words, and recording that would fill the history with duplicates of one version.
  // A sentence that inherited its history from the one it replaced already names that version, so
  // correcting it afterwards must not record the same id a second time.
  const isNewVersion =
    Boolean(previousBeSentenceId) &&
    previousBeSentenceId !== beSentenceId &&
    previousLineage?.text !== text &&
    !previousHistory.includes(previousBeSentenceId)

  return {
    beSentenceId,
    text,
    history: isNewVersion ? [...previousHistory, previousBeSentenceId] : previousHistory,
    isOriginal: true,
  }
}

// Mark this entry's key as the sentence's latest correction.
const updateLatestCorrectionKey = (state, entry) => ({
  ...state,
  latestCorrectionKeyBySentenceId: {
    ...(state.latestCorrectionKeyBySentenceId || {}),
    [getSentenceId(entry)]: entry.key,
  },
})

// Whether this entry is still the sentence's latest correction (not a stale response).
const requestIsLatestForSentence = (state, entry) =>
  state.latestCorrectionKeyBySentenceId?.[getSentenceId(entry)] === entry.key

// Order suggestion sentence ids by their position in the essay (fall back to arrival order).
const orderCorrectionSuggestionSentenceIds = (state, sentenceIds) => {
  const sentenceOrder = state.correctionSuggestionSentenceOrder || []
  const fallbackOrderBySentenceId = sentenceIds.reduce(
    (orderBySentenceId, sentenceId, index) => ({
      ...orderBySentenceId,
      [sentenceId]: index,
    }),
    {},
  )
  const essayOrderBySentenceId = sentenceOrder.reduce(
    (orderBySentenceId, sentenceId, index) => ({
      ...orderBySentenceId,
      [sentenceId]: index,
    }),
    {},
  )

  return sentenceIds.slice().sort((firstSentenceId, secondSentenceId) => {
    const firstEssayIndex = essayOrderBySentenceId[firstSentenceId]
    const secondEssayIndex = essayOrderBySentenceId[secondSentenceId]

    if (firstEssayIndex === undefined && secondEssayIndex === undefined) {
      return (
        fallbackOrderBySentenceId[firstSentenceId] - fallbackOrderBySentenceId[secondSentenceId]
      )
    }

    if (firstEssayIndex === undefined) return 1
    if (secondEssayIndex === undefined) return -1

    return firstEssayIndex - secondEssayIndex
  })
}

// Add/update the suggestion for a sentence and keep the suggestion list ordered.
const upsertCorrectionSuggestion = (state, entry) => {
  const sentenceId = getSentenceId(entry)
  const correctionSuggestionSentenceIds = state.correctionSuggestionSentenceIds.includes(sentenceId)
    ? state.correctionSuggestionSentenceIds
    : state.correctionSuggestionSentenceIds.concat(sentenceId)

  return {
    ...state,
    correctionSuggestionSentenceIds: orderCorrectionSuggestionSentenceIds(
      state,
      correctionSuggestionSentenceIds,
    ),
    correctionSuggestionsBySentenceId: {
      ...state.correctionSuggestionsBySentenceId,
      [sentenceId]: {
        key: entry.key,
        sentence: entry.text,
        sentenceId,
      },
    },
  }
}

// Remove a sentence's suggestion from the list.
const removeCorrectionSuggestion = (state, sentenceId) => {
  if (!sentenceId || !state.correctionSuggestionsBySentenceId[sentenceId]) {
    return state
  }

  const nextCorrectionSuggestionsBySentenceId = {
    ...state.correctionSuggestionsBySentenceId,
  }

  delete nextCorrectionSuggestionsBySentenceId[sentenceId]

  return {
    ...state,
    correctionSuggestionSentenceIds: state.correctionSuggestionSentenceIds.filter(
      id => id !== sentenceId,
    ),
    correctionSuggestionsBySentenceId: nextCorrectionSuggestionsBySentenceId,
  }
}

// Restrict the suggestions + latest-keys to the current set of essay sentence ids.
const syncCorrectionSuggestions = (state, sentenceIds) => {
  const sentenceIdSet = new Set(sentenceIds)
  const correctionSuggestionSentenceIds = sentenceIds.filter(
    sentenceId => state.correctionSuggestionsBySentenceId[sentenceId],
  )

  const correctionSuggestionsBySentenceId = correctionSuggestionSentenceIds.reduce(
    (suggestions, sentenceId) => ({
      ...suggestions,
      [sentenceId]: state.correctionSuggestionsBySentenceId[sentenceId],
    }),
    {},
  )
  const latestCorrectionKeyBySentenceId = Object.entries(
    state.latestCorrectionKeyBySentenceId || {},
  ).reduce(
    (latestKeys, [sentenceId, key]) =>
      sentenceIdSet.has(sentenceId)
        ? {
            ...latestKeys,
            [sentenceId]: key,
          }
        : latestKeys,
    {},
  )

  return {
    ...state,
    correctionSuggestionSentenceOrder: sentenceIds,
    correctionSuggestionSentenceIds,
    correctionSuggestionsBySentenceId,
    latestCorrectionKeyBySentenceId,
  }
}

// Writing-correction reducer: corrections cache, suggestions, session, save state, and per-sentence
// backend-id edit history.
export default (state = initialState, action) => {
  switch (action.type) {
    case `${PREFIX}_ATTEMPT`: {
      const entry = createPendingEntry(action)

      return upsertCorrectionSuggestion(
        updateLatestCorrectionKey(
          {
            ...state,
            correctionsByKey: {
              ...state.correctionsByKey,
              [entry.key]: entry,
            },
          },
          entry,
        ),
        entry,
      )
    }

    case 'WRITING_CORRECTION_SESSION_ATTEMPT':
      return {
        ...state,
        sessionPending: true,
      }

    case 'WRITING_CORRECTION_SESSION_SUCCESS':
      return {
        ...state,
        sessionId: action.response?.session_id || state.sessionId,
        sessionPending: false,
      }

    case 'WRITING_CORRECTION_SESSION_FAILURE':
      return {
        ...state,
        sessionPending: false,
      }

    case `${SAVE_PREFIX}_ATTEMPT`:
      return {
        ...state,
        savePending: true,
        saveError: false,
        saveErrorMessage: null,
      }

    // Current backends nest the saved essay and its analytics under `essay`; older ones send a flat
    // { essay_id }. The top-level `level` is the user's, so analytics are only read from `essay`.
    case `${SAVE_PREFIX}_SUCCESS`: {
      const saved = action.response?.essay
      return {
        ...state,
        savePending: false,
        saveError: false,
        saveErrorMessage: null,
        savedEssayId:
          getWritingEssayId(saved ?? action.response) ?? getActionQuery(action).essayId ?? null,
        essayReview: saved?.analytics ? toEssayReview(saved) : EMPTY_ESSAY_REVIEW,
      }
    }

    case `${SAVE_PREFIX}_FAILURE`:
      return {
        ...state,
        savePending: false,
        saveError: true,
        saveErrorMessage: action.response?.message || null,
      }

    case 'WRITING_GET_ESSAYS_ATTEMPT':
      return {
        ...state,
        essaysPending: true,
        essaysError: false,
      }

    case 'WRITING_GET_ESSAYS_SUCCESS': {
      const fetched = Array.isArray(action.response)
        ? action.response
        : action.response?.essays ?? []
      return {
        ...state,
        essays: fetched.filter(essay => !state.deletedEssayIds.includes(getWritingEssayId(essay))),
        essaysPending: false,
        essaysError: false,
      }
    }

    case 'WRITING_GET_ESSAYS_FAILURE':
      return {
        ...state,
        essaysPending: false,
        essaysError: true,
      }

    case 'WRITING_GET_ESSAY_ATTEMPT':
      return {
        ...state,
        openedEssay: null,
        openedEssayPending: true,
        openedEssayError: false,
      }

    case 'WRITING_GET_ESSAY_SUCCESS':
      return {
        ...state,
        openedEssay: action.response?.essay ?? null,
        openedEssayPending: false,
        openedEssayError: false,
        essayReview: toEssayReview(action.response?.essay),
      }

    case 'WRITING_GET_ESSAY_REVIEW_ATTEMPT':
      return {
        ...state,
        essayReview: {
          ...EMPTY_ESSAY_REVIEW,
          essayId: action.meta?.essayId ?? null,
          pending: true,
        },
      }

    case 'WRITING_GET_ESSAY_REVIEW_SUCCESS': {
      const essay = action.response?.essay
      if (getWritingEssayId(essay) !== state.essayReview.essayId) return state
      return { ...state, essayReview: toEssayReview(essay) }
    }

    case 'WRITING_GET_ESSAY_REVIEW_FAILURE':
      if (action.meta?.essayId !== state.essayReview.essayId) return state
      return { ...state, essayReview: { ...state.essayReview, pending: false, error: true } }

    case 'WRITING_GET_ESSAY_FAILURE':
      return {
        ...state,
        openedEssayPending: false,
        openedEssayError: true,
      }

    case 'WRITING_CLEAR_ESSAY':
      return {
        ...state,
        openedEssay: null,
        openedEssayPending: false,
        openedEssayError: false,
      }

    case 'WRITING_ESSAY_REMOVE_LOCAL': {
      const { essayId } = action
      const openedWasDeleted = getWritingEssayId(state.openedEssay) === essayId
      return {
        ...state,
        essays: state.essays.filter(essay => getWritingEssayId(essay) !== essayId),
        deletedEssayIds: state.deletedEssayIds.includes(essayId)
          ? state.deletedEssayIds
          : [...state.deletedEssayIds, essayId],
        openedEssay: openedWasDeleted ? null : state.openedEssay,
      }
    }

    case 'WRITING_CORRECTION_RESTORE_LINEAGE': {
      const lineageBySentenceId = action.lineageBySentenceId || {}
      const hasRemoved = Boolean(action.removedSentences?.length)

      if (!Object.keys(lineageBySentenceId).length && !hasRemoved) return state

      return persistWritingCorrectionState({
        ...state,
        sentenceHistoryBySentenceId: {
          ...(state.sentenceHistoryBySentenceId || {}),
          ...lineageBySentenceId,
        },
        removedSentences: action.removedSentences?.length
          ? action.removedSentences
          : state.removedSentences,
      })
    }

    case 'WRITING_CORRECTION_SENTENCES_INHERIT_HISTORY': {
      const sentenceIds = (action.sentenceIds || []).filter(Boolean)
      const lineages = state.sentenceHistoryBySentenceId || {}
      const parent = lineages[action.inheritedFromSentenceId]
      // The version the replaced sentence was first written as: the start of its own history, or
      // the sentence itself when it was never edited.
      const inherited = parent?.history?.length
        ? parent.history
        : [parent?.beSentenceId].filter(Boolean)

      if (!sentenceIds.length || !inherited.length) return state

      const sentenceHistoryBySentenceId = sentenceIds.reduce(
        (next, sentenceId) => ({
          ...next,
          [sentenceId]: {
            beSentenceId: next[sentenceId]?.beSentenceId ?? null,
            text: next[sentenceId]?.text,
            history: inherited,
            isOriginal: true,
          },
        }),
        { ...lineages },
      )

      return persistWritingCorrectionState({ ...state, sentenceHistoryBySentenceId })
    }

    case 'WRITING_CORRECTION_SENTENCES_REMOVED': {
      const removed = (action.removedSentences || []).filter(entry => entry?.sentence?.sentenceId)

      if (!removed.length) return state

      const lineages = state.sentenceHistoryBySentenceId || {}
      const deletedIds = new Set(removed.map(entry => entry.sentence.sentenceId))
      // A sentence that was itself anchoring earlier deletions is now gone too, so those move on to
      // whatever this one was anchored to — otherwise they would have nothing to sit in front of.
      const inheritedAnchor = removed[removed.length - 1].anchorSentenceId ?? null

      return persistWritingCorrectionState({
        ...state,
        removedSentences: state.removedSentences
          .map(entry =>
            deletedIds.has(entry.anchorSentenceId)
              ? { ...entry, anchorSentenceId: inheritedAnchor }
              : entry,
          )
          .concat(
            removed.map(({ sentence, anchorSentenceId }) => ({
              sentenceId: sentence.sentenceId,
              text: sentence.text,
              anchorSentenceId: anchorSentenceId ?? null,
              beSentenceId: lineages[sentence.sentenceId]?.beSentenceId ?? null,
              history: lineages[sentence.sentenceId]?.history ?? [],
            })),
          ),
      })
    }

    case 'WRITING_ESSAY_UPDATE_PATH_ATTEMPT': {
      const { essayId, path } = getActionQuery(action)
      return {
        ...state,
        essays: state.essays.map(essay =>
          getWritingEssayId(essay) === essayId ? { ...essay, path } : essay,
        ),
      }
    }

    case `${PREFIX}_SUCCESS`: {
      const baseEntry = createSuccessEntry(action)
      const localSentenceId = getSentenceId(baseEntry)
      const isLatest = state.latestCorrectionKeyBySentenceId?.[localSentenceId] === baseEntry.key

      const lineage = getNextSentenceLineage(
        state.sentenceHistoryBySentenceId?.[localSentenceId],
        baseEntry.beSentenceId,
        baseEntry.text,
      )
      const entry = { ...baseEntry, history: lineage.history }

      const nextState = persistWritingCorrectionState({
        ...state,
        correctionsByKey: {
          ...state.correctionsByKey,
          [entry.key]: entry,
        },
        ...(isLatest && {
          sentenceHistoryBySentenceId: {
            ...(state.sentenceHistoryBySentenceId || {}),
            [localSentenceId]: lineage,
          },
        }),
      })

      if (!isLatest) {
        return nextState
      }

      return writingCorrectionHasChanges(entry.corrections)
        ? upsertCorrectionSuggestion(nextState, entry)
        : removeCorrectionSuggestion(nextState, entry.sentenceId)
    }

    case `${PREFIX}_FAILURE`: {
      const entry = createFailureEntry(action)
      const nextState = {
        ...state,
        correctionsByKey: {
          ...state.correctionsByKey,
          [entry.key]: entry,
        },
      }

      return requestIsLatestForSentence(nextState, entry)
        ? upsertCorrectionSuggestion(nextState, entry)
        : nextState
    }

    case 'WRITING_CORRECTION_CLEAR_ALL':
      clearStoredWritingCorrectionCache()
      return { ...initialState, correctionsByKey: {}, sentenceHistoryBySentenceId: {} }

    case 'WRITING_CORRECTION_CLEAR': {
      const nextCorrectionsByKey = { ...state.correctionsByKey }
      delete nextCorrectionsByKey[action.key]

      const nextState = persistWritingCorrectionState({
        ...state,
        correctionsByKey: nextCorrectionsByKey,
      })

      const suggestion = Object.values(state.correctionSuggestionsBySentenceId).find(
        correctionSuggestion => correctionSuggestion.key === action.key,
      )

      return suggestion ? removeCorrectionSuggestion(nextState, suggestion.sentenceId) : nextState
    }

    case 'WRITING_CORRECTION_SYNC_SUGGESTIONS':
      return syncCorrectionSuggestions(state, action.sentenceIds || [])

    case 'WRITING_CORRECTION_USE_CACHED': {
      const entry = state.correctionsByKey[action.key]

      if (!entry) return state

      const suggestionEntry = {
        ...entry,
        sentenceId: action.sentenceId || entry.sentenceId,
        text: action.sentence || entry.text,
      }
      const cachedLocalSentenceId = getSentenceId(suggestionEntry)
      const previousLineage = state.sentenceHistoryBySentenceId?.[cachedLocalSentenceId]
      const lineage = previousLineage
        ? getNextSentenceLineage(
            previousLineage,
            entry.beSentenceId ?? previousLineage.beSentenceId,
            entry.text,
          )
        : {
            beSentenceId: entry.beSentenceId ?? null,
            text: entry.text,
            history: entry.history || [],
            isOriginal: true,
          }

      const nextState = persistWritingCorrectionState({
        ...updateLatestCorrectionKey(state, suggestionEntry),
        sentenceHistoryBySentenceId: {
          ...(state.sentenceHistoryBySentenceId || {}),
          [cachedLocalSentenceId]: lineage,
        },
      })

      if (entry.pending || entry.error || writingCorrectionHasChanges(entry.corrections)) {
        return upsertCorrectionSuggestion(nextState, suggestionEntry)
      }

      return removeCorrectionSuggestion(nextState, suggestionEntry.sentenceId)
    }

    default:
      return state
  }
}
