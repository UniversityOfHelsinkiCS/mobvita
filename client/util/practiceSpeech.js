// What to pronounce after a check on the practice page: the whole snippet, once it is all correct,
// on the last attempt, or when the learner moves on with Next.
import { hiddenFeatures } from 'Utilities/common'

// Audio is only available on the staging server, so dev and staging print the decision instead —
// including the silent case, which is otherwise indistinguishable from the code never running.
const log = message => {
  if (hiddenFeatures) console.log(`[practice-tts] ${message}`)
}

// Whitespace is a word of its own in a snippet, so the surfaces join with no separator.
const textOf = words =>
  words
    .map(word => word.surface)
    .join('')
    .replaceAll('\n', ' ')
    .trim()

// True when the snippet has exercises (words with an `id`) and every one is answered right.
const allExercisesCorrect = snippet => {
  const exercises = snippet.filter(word => word.id)
  return exercises.length > 0 && exercises.every(word => word.tested && !word.isWrong)
}

// The answers as the learner just left them, so the context can be spoken on the click rather than
// a request later: `tested` / `isWrong` only arrive with the check response. A word answered this
// round wins over what the backend last said about it; anything else keeps its existing flags.
export const withLocalAnswers = (snippet, { currentAnswers = {}, correctAnswerIDs = [] } = {}) => {
  const normalise = value =>
    String(value ?? '')
      .trim()
      .toLowerCase()
  const alreadyCorrect = new Set(correctAnswerIDs.map(String))
  const wrongByWord = new Map()

  // Keys are `<word ID>-<candidate id>`, and an untouched exercise still carries its cue as the
  // answer, so it reads as wrong — which is what the check would say about it too.
  Object.entries(currentAnswers).forEach(([key, answer]) => {
    const [wordId] = key.split('-')
    wrongByWord.set(wordId, normalise(answer?.users_answer) !== normalise(answer?.correct))
  })

  return snippet.map(word => {
    const wordId = String(word.ID)

    if (alreadyCorrect.has(wordId)) return { ...word, tested: true, isWrong: false }
    if (wrongByWord.has(wordId)) return { ...word, tested: true, isWrong: wrongByWord.get(wordId) }
    return word
  })
}

// The whole snippet's text when it should be read now (last check or all correct), else null.
export const pickSnippetToSpeak = (snippet, { lastCheck = false } = {}) => {
  if (!snippet?.length) {
    log('nothing · no snippet')
    return null
  }

  const allCorrect = allExercisesCorrect(snippet)
  if (!lastCheck && !allCorrect) {
    log('nothing · exercises still open')
    return null
  }

  const text = textOf(snippet)
  log(`snippet · ${lastCheck ? 'last check' : 'all correct'} · "${text}"`)
  return text
}

// Driven by the account's `auto_speak`, the same field as the radio in the profile's Audio
// settings, so it follows the learner between devices and every switch for it stays in step.
export const AUTO_SPEAK_ON = 'always'
export const AUTO_SPEAK_OFF = 'demand'

// On by default: only an explicit 'demand' silences it, so an account that has never touched the
// setting still hears pronunciation.
export const autoSpeakOn = autoSpeak => autoSpeak !== AUTO_SPEAK_OFF

// The value to save for a switch in either position.
export const autoSpeakValue = enabled => (enabled ? AUTO_SPEAK_ON : AUTO_SPEAK_OFF)

export const logSpeechSwitchedOff = () => log('not spoken · auto_speak is "demand"')

// Logged rather than silent: a missing voice for the language looks exactly like a logic failure.
export const logMissingVoice = learningLanguage =>
  log(`not spoken · no voice configured for ${learningLanguage}`)
