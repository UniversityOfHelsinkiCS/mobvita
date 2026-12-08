import callBuilder from '../apiConnection'
import { learningLanguageLocaleCodes } from '../common'
/**
 * Actions and reducers are in the same file for readability
 */

// "Learning-Dictionary" language-name pairs from the /mtStatus reply; a reply without
// `languages` (MT error object) gives an empty list instead of throwing in the reducer.
const loadAvailableLanguage = response => {
  const languages = response?.languages
  if (!languages || typeof languages !== 'object') return []
  const availableLanguage = []
  const langCode2Language = {}
  Object.entries(learningLanguageLocaleCodes).forEach(([from, to]) => {
    langCode2Language[to] = from
  })
  Object.entries(languages).forEach(([from, to]) => {
    if (!Array.isArray(to)) return
    to.forEach(lang => {
      availableLanguage.push([langCode2Language[from], langCode2Language[lang]].join('-'))
    })
  })
  return availableLanguage
}

export const getMTAvailableLanguage = () => {
  const route = '/mtStatus'
  const prefix = 'GET_CONTEXT_TRANSLATION_STATUS'
  return callBuilder(route, prefix, 'get')
}

// `kind` says what was sent for translation ('title' for the story title, null for a sentence in
// the text). The bubble reads it to caption itself; it does not reach the request.
export const getContextTranslation = (
  sentence,
  learningLanguage,
  dictionaryLanguage,
  kind = null,
) => {
  const data = {
    source: sentence,
    from: learningLanguage,
    to: dictionaryLanguage,
  }

  const route = '/ctxTranslate'
  const prefix = 'GET_CONTEXT_TRANSLATION'
  return { ...callBuilder(route, prefix, 'post', data), kind }
}

// True when the stored request (done, running or failed) already covers `sentence`: the word-click
// prefetch sends the sentence with its neighbours, so a button for that sentence can reuse it.
export const hasContextTranslationFor = (state, sentence) =>
  Boolean(
    sentence &&
    state?.kind !== 'title' &&
    state?.lastTrans?.includes(sentence) &&
    (state.pending || state.data || state.error),
  )

export const clearContextTranslation = () => ({ type: 'CLEAR_CONTEXT_TRANSLATION' })

export const setContextTranslationVisible = visible => ({
  type: 'SET_CONTEXT_TRANSLATION_VISIBLE',
  visible,
})


export default (
  state = { data: null, avail: [], lastTrans: null, visible: false, kind: null },
  action,
) => {
  switch (action.type) {
    case 'GET_CONTEXT_TRANSLATION_ATTEMPT':
      return {
        ...state,
        lastTrans: action.requestSettings.data.source,
        kind: action.kind ?? null,
        data: null,
        pending: true,
        error: false,
        requestId: action.requestId,
      }
    // Replies to an older request (another word clicked during retries) are ignored.
    case 'GET_CONTEXT_TRANSLATION_SUCCESS':
      if (action.requestId !== state.requestId) return state
      return {
        ...state,
        data: action.response,
        pending: false,
        error: false,
      }
    case 'GET_CONTEXT_TRANSLATION_FAILURE':
      if (action.requestId !== state.requestId) return state
      return {
        ...state,
        focused: action.response,
        pending: false,
        error: true,
      }
    case 'CLEAR_CONTEXT_TRANSLATION': {
      return {
        ...state,
        data: null,
        lastTrans: null,
        visible: false,
        error: false,
        requestId: null,
      }
    }
    case 'SET_CONTEXT_TRANSLATION_VISIBLE':
      return {
        ...state,
        visible: action.visible,
      }
    case 'GET_CONTEXT_TRANSLATION_STATUS_ATTEMPT':
      return {
        ...state,
      }
    case 'GET_CONTEXT_TRANSLATION_STATUS_SUCCESS':
      return {
        ...state,
        avail: loadAvailableLanguage(action.response),
      }
    // Keep the last good list on failure; useMTAvailability retries while it is empty.
    case 'GET_CONTEXT_TRANSLATION_STATUS_FAILURE':
      return state
    default:
      return state
  }
}
