// eslint-disable-next-line no-unused-vars
import React from 'react'
import { useSelector } from 'react-redux'
import { learningLanguageSelector, dictionaryLanguageSelector } from 'Utilities/common'
import FlashcardInput from './FlashcardInput'
import HintBulbs from '../HintBulbs'
import { colors } from 'Assets/mui_theme/designTokens'
import Flashcard from '../Flashcard'
import useFittedTitle from '../useFittedTitle'

// Fill-in card front: the word, its hint bulbs and the answer field.
const FlashcardFront = ({
  answerChecked,
  checkAnswer,
  lemma,
  phonetics,
  focusedAndBigScreen,
  stage,
  hintTexts,
  ...props
}) => {
  const learningLanguage = useSelector(learningLanguageSelector)
  const dictionaryLanguage = useSelector(dictionaryLanguageSelector)
  const sameLanguage = learningLanguage === dictionaryLanguage
  const titleRef = useFittedTitle(lemma)
  // Shared with the assistant, which reveals the same hints — see revealFlashcardHint.
  const displayedHints = useSelector(({ flashcards }) => flashcards.revealedHints)
  // Only the card the assistant tracks has revealed hints; other slides show theirs unspent.
  const isCurrentCard = useSelector(({ flashcards }) => flashcards.currentCard?._id === props.id)

  return (
    <Flashcard stage={stage} {...props}>
      <div className="flashcard-text-container">
        <h2 data-cy="flashcard-title" className="flashcard-title" ref={titleRef}>
          {lemma}
        </h2>
        <h3 className="flashcard-phonetics">{phonetics && phonetics}</h3>
      </div>
      {!sameLanguage && !answerChecked && (
        <HintBulbs
          hints={hintTexts}
          active={isCurrentCard}
          spentColor={colors.surface}
          className="flashcard-hint-bulbs"
        />
      )}
      {!sameLanguage && (
        <div className="flashcard-input-and-result-container">
          <FlashcardInput
            answerChecked={answerChecked}
            checkAnswer={checkAnswer}
            focusedAndBigScreen={focusedAndBigScreen}
            displayedHints={displayedHints}
          />
        </div>
      )}
    </Flashcard>
  )
}

export default FlashcardFront
