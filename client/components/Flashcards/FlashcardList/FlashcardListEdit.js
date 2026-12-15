import React, { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { updateFlashcard } from 'Utilities/redux/flashcardReducer'
import Template from 'Components/Flashcards/Template'
import { FLASHCARD_ACTIONS_SLOT_ID } from 'Components/Flashcards/Template/TemplateActions'

const FlashcardListEdit = ({
  id,
  originalWord,
  originalHints,
  originalTranslations,
  setEditableCard,
}) => {
  const [hints, setHints] = useState(originalHints.map(h => h.hint))
  const [translations, setTranslations] = useState(originalTranslations)

  const dispatch = useDispatch()

  // Block body (not a concise arrow) so the effect returns undefined — window.scrollTo may be
  // patched by a smooth-scroll polyfill to return a value, which React would mistake for a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const getRemovedHints = () => originalHints.filter(h => !hints.includes(h.hint))
  const getNewHints = unSavedHint => {
    const newSavedHints = hints.filter(h => !originalHints.some(oh => oh.hint === h))
    return unSavedHint ? newSavedHints.concat(unSavedHint) : newSavedHints
  }

  const saveAction = unSavedHint => {
    dispatch(updateFlashcard(id, getRemovedHints(), getNewHints(unSavedHint), translations))
    setHints([])
    setTranslations([])
    setEditableCard(null)
  }

  const clearAction = () => {
    setHints([])
    setTranslations([])
    setEditableCard(null)
  }

  return (
    <Template
      word={originalWord}
      translations={translations}
      hints={hints}
      setTranslations={setTranslations}
      setHints={setHints}
      saveAction={saveAction}
      clearAction={clearAction}
      actionsSlotId={FLASHCARD_ACTIONS_SLOT_ID}
      editing
    />
  )
}

export default FlashcardListEdit
