import { useParams } from 'react-router'
import { useLearningLanguage, useDictionaryLanguage } from 'Utilities/common'

// Route `type` for a story's terminology deck: same-language word : explanation cards (fin2fin).
export const TERMINOLOGY = 'terminology'
export const TERMINOLOGY_DEFAULT_MODE = 'match'
// Same-language (X -> X) cards only work as reversed or matching; the other modes are hidden.
export const SAME_LANGUAGE_MODES = ['learn', 'match']

// True for X -> X cards: a terminology deck, or translations into the learning language itself.
export const useSameLanguageDeck = () => {
  const { type } = useParams()
  const learningLanguage = useLearningLanguage()
  const dictionaryLanguage = useDictionaryLanguage()
  return type === TERMINOLOGY || (Boolean(learningLanguage) && learningLanguage === dictionaryLanguage)
}

// Path for a practice mode: keeps a story or terminology deck, leaves the blue-cards test.
export const flashcardModePath = (mode, type, storyId) => {
  if (!storyId || type === 'test') return `/flashcards/${mode}`
  const keepTerminology = type === TERMINOLOGY && SAME_LANGUAGE_MODES.includes(mode)
  return `/flashcards/${mode}/${keepTerminology ? TERMINOLOGY : 'story'}/${storyId}`
}
