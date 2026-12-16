import React, { useState, useLayoutEffect, useEffect, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useParams } from 'react-router'
import { debounce } from '@mui/material/utils'
import { FormattedMessage } from 'react-intl'
import AppPagination from 'Components/ui/AppPagination'
import useWindowDimensions from 'Utilities/windowDimensions'
import SettingButton from 'Components/SettingsButton'
import { useLearningLanguage, useDictionaryLanguage } from 'Utilities/common'
import { getFlashcardListPage, clearFlashcardList } from 'Utilities/redux/flashcardListReducer'
import Spinner from 'Components/Spinner'
import WordNestModal from 'Components/WordNestModal'
import FlashcardListEdit from './FlashcardListEdit'
import FlashcardListItem from './FlashcardListItem'
import { FLASHCARD_ACTIONS_SLOT_ID } from 'Components/Flashcards/Template/TemplateActions'
import { colors } from 'Assets/mui_theme/designTokens'

const FlashcardList = () => {
  const [editableCard, setEditableCard] = useState(null)
  const [scrollYPosition, setScrollYPosition] = useState(0)
  const [activePage, setActivePage] = useState(1)
  const [nestWord, setNestWord] = useState('')
  const [nestOpen, setNestOpen] = useState(false)

  const { cardsInCurrentPage, numberOfCards, numberOfPages, pending } = useSelector(
    ({ flashcardList }) => flashcardList
  )
  const learningLanguage = useLearningLanguage()
  const dictionaryLanguage = useDictionaryLanguage()
  const { width } = useWindowDimensions()

  const dispatch = useDispatch()
  const { storyId } = useParams()

  const debouncedPageFetch = useCallback(
    debounce(page => {
      setScrollYPosition(0)
      dispatch(getFlashcardListPage(learningLanguage, dictionaryLanguage, page, storyId))
    }, 250),
    [dictionaryLanguage, storyId]
  )

  useLayoutEffect(() => {
    if (!editableCard) window.scrollTo(0, scrollYPosition)
  }, [editableCard, pending])

  useEffect(() => {
    dispatch(clearFlashcardList())
    dispatch(getFlashcardListPage(learningLanguage, dictionaryLanguage, 0, storyId))
    setActivePage(1)
  }, [dictionaryLanguage, storyId])

  // One modal for the whole page; a row's nest icon just says which word to open it on.
  const openWordNest = lemma => {
    setNestWord(lemma)
    setNestOpen(true)
  }

  const handleEdit = card => {
    setScrollYPosition(window.scrollY)
    setEditableCard(card)
  }

  const handlePageChange = (e, page) => {
    setActivePage(page)
    debouncedPageFetch(page - 1)
  }

  const isSomePageLoaded = cardsInCurrentPage.length !== 0
  const nextPagePending = cardsInCurrentPage.length !== 0 && pending

  if (!isSomePageLoaded && pending) return <Spinner fullHeight size={60} spinnerColor={colors.ink} />

  // Card editor laid out like Add flashcard: top bar with Cancel / Save centred and the gear right.
  if (editableCard) {
    return (
      <div className="flashcard-list-edit">
        {width >= 840 && (
          <div className="flashcard-top-bar">
            <div className="flashcard-top-bar-menu">
              <div className="flashcard-top-bar-actions" id={FLASHCARD_ACTIONS_SLOT_ID} />
            </div>
            <SettingButton style={{ position: 'static', margin: 0 }} />
          </div>
        )}
        <FlashcardListEdit
          id={editableCard._id}
          originalWord={editableCard.lemma}
          originalHints={editableCard.hint}
          originalTranslations={editableCard.glosses}
          setEditableCard={setEditableCard}
        />
      </div>
    )
  }

  const pagination = (
    <AppPagination
      page={activePage}
      count={numberOfPages || 1}
      onChange={page => handlePageChange(null, page)}
      showSteps={false}
    />
  )

  return (
    <div className="flashcard-list-view">
      <div className="flashcard-list-header">
        <span className="flashcard-list-count">
          <FormattedMessage id="cards total" values={{ numberOfCards }} />
        </span>
        <div className="flashcard-list-header-pages">{pagination}</div>
        <div className="flashcard-list-header-settings">
          {width >= 840 && <SettingButton style={{ position: 'static', margin: 0 }} />}
        </div>
      </div>
      {nextPagePending ? (
        <Spinner fullHeight size={60} spinnerColor={colors.ink} />
      ) : (
        <div>
          <div className="flashcard-list-rows">
            {cardsInCurrentPage.map(card => (
              <FlashcardListItem
                key={card._id}
                card={card}
                handleEdit={handleEdit}
                openWordNest={openWordNest}
              />
            ))}
          </div>
          <div className="flashcard-list-footer">{pagination}</div>
        </div>
      )}
      <WordNestModal
        wordToCheck={nestWord}
        setWordToCheck={setNestWord}
        open={nestOpen}
        setOpen={setNestOpen}
      />
    </div>
  )
}

export default FlashcardList
