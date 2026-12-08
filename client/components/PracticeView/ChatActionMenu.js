import React, { useState, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import CloseIcon from '@mui/icons-material/Close'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import { FormattedMessage } from 'react-intl'
import {
  getContextTranslation,
  hasContextTranslationFor,
} from 'Utilities/redux/contextTranslationReducer'
import {
  addAnnotationCandidates,
  resetAnnotationCandidates,
  setAnnotationsVisibility,
} from 'Utilities/redux/annotationsReducer'
import {
  useLearningLanguage,
  useDictionaryLanguage,
  learningLanguageLocaleCodes,
  useMTAvailableLanguage,
  hiddenFeatures,
  images
} from 'Utilities/common'
import AppIcon from 'Components/ui/AppIcon'
import ChatActionMenuSuggestions from './ChatActionMenuSuggestions'

// Per-word action popup in the chatbot: hint, word nest, sentence translation and add-note.
const ChatActionMenu = ({
  handleShowHint,
  hasHints,
  showAllHintsUsed,
  mode = 'chatbot',
  handleShowWordNest,
  showWordNestOption,
  lemma,
  wordNestChosenWord,
  setWordNestChosenWord,
  wordNestModalOpen,
  setWordNestModalOpen,
  storyWord,
  popupMessageId = 'explain-wordnest-modal',
  buttonStyle = { background: 'none' },
  dataCy = 'nest-button',
  showContextTranslation,
  setShowContextTranslation,
  predefinedChatbotRequests,
  validToChat,
  onAddNote
}) => {
  const dispatch = useDispatch()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const [currentAnswer, setCurrentAnswer] = useState("")
  const { currentAnswers, focusedWord: currentWord } = useSelector(({ practice }) => practice)
  const { messages, exerciseContext, isWaitingForResponse, isLoadingHistory } = useSelector(({ chatbot }) => chatbot)
    
  const focused = useSelector(state => state.snippets.focused)
  // Reading pages have no practice snippet, so the surrounding sentence has to come from the story
  // itself — without this the menu silently found nothing to translate and sent no request.
  const storyParagraphs = useSelector(({ stories }) => stories.focused?.paragraph)
  const session_id = useSelector(state => state.snippets.focused?.session_id)
  const storyid = useSelector(state => state.snippets.focused?.storyid)
  const chat_history = useSelector(state => state.snippets.focused_snippet_chat_history)

  const translationState = useSelector(({ translation }) => translation)
  const contextTranslationState = useSelector(({ contextTranslation }) => contextTranslation)
  const learningLanguage = useLearningLanguage()
  const dictionaryLanguage = useDictionaryLanguage()
  // Machine translation only has models for some pairs; the row is hidden rather than failing.
  const mtLanguages = useMTAvailableLanguage()
  const canTranslateSentence = mtLanguages.includes(
    [learningLanguage, dictionaryLanguage].join('-'),
  )
  const { 
    message: hintMessage, // not in use! keep for compatibility
    hints, 
    listen,
    speak,
    requested_hints: requestedBEHints,
    ID: wordId,
    sentence_id,
    snippet_id, 
    surface,
  } = currentWord || {}

  // Shows the sentence translation; reuses the word-click prefetch when it covers this sentence.
  const handleSentenceTranslation = () => {
        setShowContextTranslation(true)
        let sentence = ''
        // Practice reads the snippet being answered; preview / review / the dictionary panel fall
        // back to the story's own words, which carry the same `sentence_id`.
        const safeSnippet = focused?.practice_snippet?.length
          ? focused.practice_snippet
          : storyParagraphs?.flat(1) || []
        // Outside practice the focused word is whatever was last practised, so its sentence_id
        // means nothing here: the clicked word is what the branch below locates instead.
        const inPractice = Boolean(focused?.practice_snippet?.length)
        // `!= null` rather than a truthiness check: sentence_id is 0 for the first sentence, so a
        // plain `&& currentWord.sentence_id` skipped this branch for every word in it and fell
        // through to the surface-match fallback, which returns just the selected word.
        if (inPractice && currentWord && currentWord.sentence_id != null) {
          sentence = safeSnippet
            .filter(s => currentWord.sentence_id - 1 <= s.sentence_id && s.sentence_id <= currentWord.sentence_id + 1)
            .map(t => t.surface)
            .join('')
            .replaceAll('\n', ' ')
            .trim()
        } else if (translationState.surfaceWord) {
                // Find the snippet entry with surface exactly matching surfaceWord
                const matchingSnippet = safeSnippet.find(s => s.surface.trim() === translationState.surfaceWord.trim())
                if (matchingSnippet) {
                  const sentenceId = matchingSnippet.sentence_id
                  sentence = safeSnippet
                    .filter(s => s.sentence_id === sentenceId)
                    .map(t => t.surface)
                    .join('')
                    .replaceAll('\n', ' ')
                    .trim()
                } else {
                  // fallback to simple include filter
                  sentence = safeSnippet
                    .filter(s => s.surface.includes(translationState.surfaceWord))
                    .map(t => t.surface)
                    .join('')
                    .replaceAll('\n', ' ')
                    .trim()
                }
              }

        if (sentence && hasContextTranslationFor(contextTranslationState, sentence)) {
          // Prefetched on the word click (done, running or failed): just show it.
        } else if (sentence) {
          dispatch(getContextTranslation(
            sentence,
            learningLanguageLocaleCodes[learningLanguage],
            learningLanguageLocaleCodes[dictionaryLanguage]
          ))
        } else if (hiddenFeatures) {
          // Dev/staging: no sentence means no request at all, which looks identical to a broken
          // endpoint in the network tab. Say which of the two inputs was missing.
          console.log(
            '[ctx-translate] nothing to translate ·',
            `words: ${safeSnippet.length} ·`,
            `clicked: ${translationState.surfaceWord || '—'} ·`,
            `focused sentence: ${currentWord?.sentence_id ?? '—'}`,
          )
        }

        setOpen(false)
      }

  const handleHintClick = () => {
    if (handleShowHint) handleShowHint()
    setOpen(false)
  }

  const handleAddAnnotation = () => {
    if (currentWord) {
      dispatch(resetAnnotationCandidates())
      dispatch(addAnnotationCandidates(currentWord))
      dispatch(setAnnotationsVisibility(true))
    }
    setOpen(false)
  }

    const handleFabClick = () => {
    setOpen(!open)
  }

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const handleWordNestClick = () => {
    if (lemma && typeof setWordNestChosenWord === 'function') {
      setWordNestChosenWord(lemma)
    }

    if (typeof setWordNestModalOpen === 'function') {
      setWordNestModalOpen(true)
    } else if (typeof handleShowWordNest === 'function') {
      handleShowWordNest()
    }

    setOpen(false)
  }

  if (!currentWord) return null

    return (
    <div className="chat-action-menu" ref={rootRef}>
      {/* Trigger Button */}
      <button type="button" className="chat-action-trigger" onClick={handleFabClick} data-cy="chat-action-menu-popup">
        {open ? <CloseIcon /> : <MoreVertIcon />}
      </button>

      {open && (
        <div className="chat-action-options">
          {mode === 'chatbot' && !showAllHintsUsed && currentWord?.hints?.length > 0 && (currentWord.requested_hints?.length || 0) < currentWord.hints.length && (
            <button
              type="button"
              className="chat-action-item"
              data-cy="chat-action-hint-button"
              onClick={handleHintClick}
            >
              <div className="chat-action-icon">
                <img src={images.bulb} alt="" width="24" height="24" style={{ display: 'block' }} />
              </div>
              <span className="chat-action-text">
                <FormattedMessage id="ask-for-a-hint" defaultMessage="Show Hint" />
              </span>
            </button>
          )}          

          {showWordNestOption && (             
            <button
              type="button"
              className="chat-action-item"
              data-cy="nest-button"
              onClick={handleWordNestClick}>
              <div className="chat-action-icon">
                <AppIcon src={images.wordnest} size={24} style={{ display: 'block' }} />
              </div>
              <span className="chat-action-text">
                <FormattedMessage id="display-word-nest" defaultMessage="Word Nest" />
              </span>
            </button>              
          )}
                
          {canTranslateSentence && (
            <button
              type="button"
              className="chat-action-item"
              data-cy="chat-action-translate-sentence-button"
              onClick={handleSentenceTranslation}
            >
              <div className="chat-action-icon">
                <AppIcon src={images.translate01} size={24} style={{ display: 'block' }} />
              </div>
              <span className="chat-action-text">
                <FormattedMessage id="dictionaryhelp-show-context-translation" defaultMessage="Translate Sentence" />
              </span>
            </button>
          )}
          {onAddNote && (
            <button
              type="button"
              className="chat-action-item"
              data-cy="add-note-button"
              onClick={() => { onAddNote(); setOpen(false) }}
            >
              <div className="chat-action-icon">
                <AppIcon src={images.paste} size={24} style={{ display: 'block' }} />
              </div>
              <span className="chat-action-text">
                <FormattedMessage id="create-a-note" defaultMessage="Add a note" />
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default ChatActionMenu