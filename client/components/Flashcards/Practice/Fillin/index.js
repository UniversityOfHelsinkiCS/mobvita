import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import FlipCard from '../FlipCard'
import {
  updateFlashcard,
  addToCorrectAnswers,
  setFlashcardAnswered,
} from 'Utilities/redux/flashcardReducer'
import { getTranslationAction } from 'Utilities/redux/translationReducer'
import {
  levenshteinDistance,
  normalizeDiacritics,
  confettiRain,
  finalConfettiRain,
  learningLanguageSelector,
} from 'Utilities/common'
import { useIntl } from 'react-intl'
import FlashcardFront from './FlashcardFront'
import FlashcardBack from './FlashcardBack'
import Template from '../../Template'

const Fillin = ({
  card,
  cardNumbering,
  setSwipeIndex,
  focusedAndBigScreen,
  swipeIndex,
  editing,
  setEditing,
  handleIndexChange,
  answerCard,
  deckSize,
}) => {
  const [flipped, setFlipped] = useState(false)
  const [answerChecked, setAnswerCheckedLocally] = useState(false)
  const [answerCorrect, setAnswerCorrect] = useState(null)
  const [hints, setHints] = useState(card.hint.map(h => h.hint))
  const [translations, setTranslations] = useState(card.glosses)
  const [infoMessage, setInfoMessage] = useState('')
  const dispatch = useDispatch()
  const intl = useIntl()

  // The assistant's word nest opens only once the card has been answered, so the flag is shared.
  const setAnswerChecked = value => {
    setAnswerCheckedLocally(value)
    dispatch(setFlashcardAnswered(value))
  }

  const { glosses, format, _id: id, stage, lemma, phonetics, cardBackground } = card

  const getRemovedHints = () => card.hint.filter(h => !hints.includes(h.hint))
  const getNewHints = unsavedHint => {
    const newSavedHints = hints.filter(h => !card.hint.some(oh => oh.hint === h))
    return unsavedHint ? newSavedHints.concat(unsavedHint) : newSavedHints
  }

  useEffect(() => {
    card.correct = answerCorrect
    
    if (answerCorrect === true) {
      dispatch(addToCorrectAnswers())
    }
  }, [answerCorrect])

  const saveCard = unsavedHint => {
    dispatch(updateFlashcard(id, getRemovedHints(), getNewHints(unsavedHint), translations))
    setAnswerChecked(true)
    setEditing(false)
    if (unsavedHint) setHints(hints.concat(unsavedHint))
  }

  const clearEdit = () => {
    setHints(card.hint.map(h => h.hint))
    setTranslations(card.glosses)
    setAnswerChecked(true)
    setEditing(false)
  }

  const flipCard = () => {
    setFlipped(!flipped)
    setAnswerChecked(true)
  }

  const handleEdit = () => {
    setEditing(true)
  }

  // Grades the typed answer against the glosses, which can arrive as one string, not an array.
  const checkAnswer = (answer, displayedHints) => {
    const glossList = Array.isArray(glosses) ? glosses : [glosses].filter(Boolean)
    if (answer !== '') {
      let correct = glossList.some(
        gloss => gloss.toLowerCase().trim() === answer.toLowerCase().trim()
      )

      const normalizedAnswer = normalizeDiacritics(answer)

      const normalizedCorrect = glossList.find(
        gloss =>
          normalizeDiacritics(gloss).toLowerCase().trim() === normalizedAnswer.toLowerCase().trim()
      )

      const levenshteinCorrect = glossList.find(
        gloss =>
          levenshteinDistance(gloss.toLowerCase().trim(), normalizedAnswer.toLowerCase().trim()) ===
          1
      )

      // Accept if error just in diacritics
      if (!correct && normalizedCorrect) {
        correct = true
        const msg = intl.formatMessage(
          { id: 'pay-attention-to-diacritics' },
          { answer, normalizedCorrect }
        )
        setInfoMessage(msg)
      }

      // Or edit distance is 1
      if (!correct && !normalizedCorrect && levenshteinCorrect) {
        correct = true
        const msg = intl.formatMessage(
          { id: 'pay-attention-to-spelling' },
          { answer, levenshteinCorrect }
        )
        setInfoMessage(msg)
      }

      answerCard(answer, correct, 'fillin', displayedHints)
      setAnswerCorrect(correct)

      if (correct && swipeIndex === deckSize - 1) {
        const endDate = Date.now() + 2 * 1000
        const colors = ['#bb0000', '#ffffff']
        finalConfettiRain(colors, endDate)
      } else if (correct) {
        confettiRain()
      }
    }

    setAnswerChecked(true)
    setTimeout(() => setFlipped(!flipped), 50)
  }

  // The card's unique hint texts: the list (and indices) the assistant reveals from.
  const hintTexts = [...new Set((card.hint || []).map(h => h.hint).filter(Boolean))]

  const cardProps = {
    flipCard,
    cardNumbering,
    setSwipeIndex,
    stage,
    format,
    id,
    answerCorrect,
    handleEdit,
    focusedAndBigScreen,
    lemma,
    phonetics,
    cardBackground,
  }

  if (editing) {
    return (
      <Template
        word={card.lemma}
        translations={translations}
        hints={hints}
        setTranslations={setTranslations}
        setHints={setHints}
        saveAction={saveCard}
        clearAction={clearEdit}
        editing
      />
    )
  }

  return (
    <FlipCard isFlipped={flipped}>
      <FlashcardFront
        answerChecked={answerChecked}
        checkAnswer={checkAnswer}
        hintTexts={hintTexts}
        {...cardProps}
      />
      <FlashcardBack
        glosses={translations}
        flipped={flipped}
        swipeIndex={swipeIndex}
        handleIndexChange={handleIndexChange}
        infoMessage={infoMessage}
        {...cardProps}
      />
    </FlipCard>
  )
}

export default Fillin
