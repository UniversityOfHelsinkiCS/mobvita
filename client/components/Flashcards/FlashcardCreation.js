import React, { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch, shallowEqual } from 'react-redux'
import { learningLanguageSelector, dictionaryLanguageSelector } from 'Utilities/common'
import { createFlashcard, setNewFlashcardWord } from 'Utilities/redux/flashcardReducer'
import { getTranslationAction, clearTranslationAction } from 'Utilities/redux/translationReducer'
import Template from './Template'
import { FLASHCARD_ACTIONS_SLOT_ID } from './Template/TemplateActions'

// Add flashcard page: word, looked-up translations and hints for a new card.
const FlashcardCreation = () => {
  const [word, setWord] = useState('')
  const [hints, setHints] = useState([])

  const { glosses, pending } = useSelector(({ translation }) => {
    const glosses = translation.data && translation.data[0] && translation.data[0].glosses
    const { pending } = translation
    return { glosses, pending }
  }, shallowEqual)
  const [translations, setTranslations] = useState([])

  const learningLanguage = useSelector(learningLanguageSelector)
  const dictionaryLanguage = useSelector(dictionaryLanguageSelector)

  const dispatch = useDispatch()

  const wordRef = useRef()
  const requestedWordRef = useRef(null)

  useEffect(() => {
    if (!glosses) {
      setTranslations([])
    } else if (word && requestedWordRef.current === word) {
      setTranslations(glosses)
    }
  }, [glosses])

  useEffect(() => {
    dispatch(clearTranslationAction())
    return () => {
      dispatch(clearTranslationAction())
      dispatch(setNewFlashcardWord(null))
    }
  }, [])

  // Shows the word in the assistant only while its own looked-up translations are on the card.
  useEffect(() => {
    const shown = word && requestedWordRef.current === word && translations.length > 0
    dispatch(setNewFlashcardWord(shown ? word.trim() : null))
  }, [word, translations])

  const getTranslations = () => {
    dispatch(clearTranslationAction())
    requestedWordRef.current = word || null
    if (word) {
      const prefLemma = word.pref_lemma
      dispatch(
        getTranslationAction({ learningLanguage, wordLemmas: word, dictionaryLanguage, prefLemma, record: 0})
      )
    }
  }

  const saveAction = hint => {
    const cardObject = {
      word,
      glosses: translations,
      hints: hint ? hints.concat(hint) : hints,
    }
    dispatch(createFlashcard(learningLanguage, dictionaryLanguage, cardObject))
    requestedWordRef.current = null
    setWord('')
    setHints([])
    setTranslations([])
    wordRef.current.focus()
  }

  const clearAction = () => {
    requestedWordRef.current = null
    setWord('')
    setHints([])
    setTranslations([])
  }

  return (
    <Template
      word={word}
      translations={translations}
      hints={hints}
      setWord={setWord}
      setTranslations={setTranslations}
      setHints={setHints}
      saveAction={saveAction}
      clearAction={clearAction}
      getTranslations={getTranslations}
      pending={pending}
      wordRef={wordRef}
      actionsSlotId={FLASHCARD_ACTIONS_SLOT_ID}
    />
  )
}

export default FlashcardCreation
