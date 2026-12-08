import React, { useEffect, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { FormattedMessage } from 'react-intl'
import { Skeleton } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import useLemmatizer from 'Utilities/useLemmatizer'
import {
  flashcardColors,
  useLearningLanguage,
  useDictionaryLanguage,
  learningLanguageLocaleCodes,
  images,
} from 'Utilities/common'
import {
  getContextTranslation,
  hasContextTranslationFor,
} from 'Utilities/redux/contextTranslationReducer'
import { changeTranslationStageAction } from 'Utilities/redux/translationReducer'
import { recordFlashcardAnswer } from 'Utilities/redux/flashcardReducer'
import { getWordNestAction } from 'Utilities/redux/wordNestReducer'
import CustomTooltip from 'Components/CustomTooltip'
import Spinner from 'Components/Spinner'
import ChatBubble from 'Components/ui/ChatBubble'
import AppIcon from 'Components/ui/AppIcon'
import WordNestModal from 'Components/WordNestModal'
import { Speaker } from 'Components/DictionaryHelp/dictComponents'
import AppLemma from 'Components/ui/AppLemma'
import useScrollIntoView from 'Utilities/useScrollIntoView'
import 'Components/PracticeView/CombinedChatbot.scss'

const glossCheckLanguage = ['English']

// Chatbot dictionary panel: the clicked word's lemma cards, sentence translation and word nest.
const WordTranslationPanel = () => {
  const dispatch = useDispatch()
  const learningLanguage = useLearningLanguage()
  const dictionaryLanguage = useDictionaryLanguage()

  const translationState = useSelector(({ translation }) => translation) || {}
  const { data, surfaceWord, pending, maskSymbol } = translationState
  const entries = Array.isArray(data) ? data : []
  const lemmatizer = useLemmatizer(
    glossCheckLanguage.includes(dictionaryLanguage) && entries.length > 0,
  )
  const wordId = translationState.word_id ?? translationState.wordId

  const contextTranslationState = useSelector(({ contextTranslation }) => contextTranslation) || {}
  const paragraphs = useSelector(({ stories }) => stories.focused?.paragraph)
  const words = useSelector(({ wordNest }) => wordNest?.data)

  const [menuOpen, setMenuOpen] = useState(false)
  const [showContextTranslation, setShowContextTranslation] = useState(false)
  // Changes when the context bubble shows or its content does (spinner → result / error).
  const {
    kind: ctxKind,
    pending: ctxPending,
    data: ctxData,
    error: ctxError,
  } = contextTranslationState
  const ctxStatus = ctxPending ? 'pending' : ctxError ? 'error' : ctxData ? 'data' : 'none'
  const contextBoxKey = showContextTranslation ? `${ctxKind}-${ctxStatus}` : null
  const contextBoxRef = useScrollIntoView(contextBoxKey)
  const [wordNestModalOpen, setWordNestModalOpen] = useState(false)
  const [wordNestChosenWord, setWordNestChosenWord] = useState('')
  const [wordNestRestoreWord, setWordNestRestoreWord] = useState('')
  const menuRef = useRef(null)

  useEffect(() => {
    setShowContextTranslation(false)
    setMenuOpen(false)
  }, [wordId, surfaceWord])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onOutside = e => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    const onEsc = e => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onEsc)
    }
  }, [menuOpen])

  const findSentenceText = () => {
    if (!Array.isArray(paragraphs) || wordId == null) return ''
    for (const para of paragraphs) {
      if (!Array.isArray(para)) continue
      const token = para.find(t => t.ID === wordId)
      if (token) {
        return para
          .filter(t => t.sentence_id === token.sentence_id)
          .map(t => t.surface)
          .join('')
          .replaceAll('\n', ' ')
          .trim()
      }
    }
    return ''
  }

  // Shows the sentence translation; reuses the word-click prefetch when it covers this sentence.
  const handleSentenceTranslation = () => {
    setMenuOpen(false)
    const sentence = findSentenceText()
    if (!sentence) return
    setShowContextTranslation(true)
    if (hasContextTranslationFor(contextTranslationState, sentence)) return
    dispatch(
      getContextTranslation(
        sentence,
        learningLanguageLocaleCodes[learningLanguage],
        learningLanguageLocaleCodes[dictionaryLanguage]
      )
    )
  }

  const handleKnowningClick = lemma => {
    dispatch(recordFlashcardAnswer(learningLanguage, dictionaryLanguage, {
      correct: true, answer: null, exercise: 'knowing', hints_shown: 0, mode: 'trans', lemma,
    }))
    dispatch(changeTranslationStageAction(lemma, learningLanguage, dictionaryLanguage, 4))
  }

  const handleNotKnowningClick = lemma => {
    dispatch(recordFlashcardAnswer(learningLanguage, dictionaryLanguage, {
      correct: false, answer: null, exercise: 'knowing', hints_shown: 0, mode: 'trans', lemma,
    }))
    dispatch(changeTranslationStageAction(lemma, learningLanguage, dictionaryLanguage, 0))
  }

  const getLemmaCandidates = lemmaOrLemmas => {
    if (!lemmaOrLemmas || typeof lemmaOrLemmas !== 'string') return []
    const raw = lemmaOrLemmas.trim()
    const split = raw.split('|').map(l => l.trim()).filter(Boolean)
    return [...new Set([raw, ...split])]
  }

  const getNestListForLemma = lemma => {
    if (!lemma) return []
    if (Array.isArray(words)) return words
    return words?.[lemma] || []
  }

  const isWordNestAvailableForLemma = lemmaOrLemmas => {
    if (!(learningLanguage === 'Russian' || learningLanguage === 'Finnish')) return false
    const candidates = getLemmaCandidates(lemmaOrLemmas)
    if (!candidates.length) return false
    return candidates.some(lemma => getNestListForLemma(lemma).length > 0)
  }

  const computeWordNestRestoreWord = () => {
    if (Array.isArray(data) && data.length > 0) {
      const joined = data.map(t => t?.lemma).filter(Boolean).join('+')
      if (joined) return joined
    }
    return translationState?.lemmas || surfaceWord || ''
  }

  const openWordNest = lemma => {
    setWordNestRestoreWord(computeWordNestRestoreWord())
    setWordNestChosenWord(lemma)
    setWordNestModalOpen(true)
  }

  useEffect(() => {
    if (wordNestModalOpen) return
    const lemmasForNest = Array.isArray(data) ? data.map(t => t?.lemma).filter(Boolean).join('+') : null
    if (lemmasForNest && learningLanguage) {
      dispatch(getWordNestAction({ words: lemmasForNest, language: learningLanguage }))
    }
  }, [data, dispatch, learningLanguage, wordNestModalOpen])

  // Highlights the clicked word and its glosses in the sentence translation.
  const highlightTarget = translation => {
    if (!translation || !translation['source-segments'] || !translation['target-segments'] || !translation['alignment']) return ''
    const surface = surfaceWord || ''

    const translated_glosses = entries.map(t => t.glosses || []).flat().map(g => g.toLowerCase())
    const glosses = glossCheckLanguage.includes(dictionaryLanguage) ? [
      ...translated_glosses,
      ...translated_glosses.map(gloss => gloss.includes(' ') && [gloss, ...gloss.split(' '), ...gloss.split(' ').map(g => lemmatizer(g))] || [lemmatizer(gloss)]).flat(),
    ] : [
      ...translated_glosses,
      ...translated_glosses.filter(gloss => gloss.includes(' ')).map(gloss => gloss.split(' ')).flat(),
    ]

    const glossCheck = p => (
      !glossCheckLanguage.includes(dictionaryLanguage) ||
      glosses.includes(p.trim().toLowerCase()) || glosses.includes(lemmatizer(p.trim().toLowerCase()))
    )

    const targetSents = []
    const targetSentIds = new Set()

    for (let sentId in translation['source-segments']) {
      const sourceIds = []
      let target = ''
      let p = ''
      let q = []

      const srcSegments = translation['source-segments'][sentId]
      for (let s in srcSegments) {
        const segment = srcSegments[s]
        if (!segment) continue
        const first = segment[0]
        if (first === '▁' || (typeof first === 'string' && first.toLowerCase() === first.toUpperCase())) {
          if (p.length && p === surface) sourceIds.push(...q)
          p = segment.replace('▁', '')
          q = [s]
        } else {
          p += segment
          q.push(s)
        }
      }
      if (p.length && p === surface) sourceIds.push(...q)

      let targetIds = []
      try {
        targetIds = sourceIds.map(s => translation['alignment'][sentId] && translation['alignment'][sentId][s]).flat().filter(x => typeof x !== 'undefined')
      } catch (e) {
        targetIds = []
      }

      p = ''
      q = []
      const tgtSegments = translation['target-segments'][sentId]
      for (let s in tgtSegments) {
        const segment = tgtSegments[s]
        if (!segment) continue
        const first = segment[0]
        if (first === '▁' || (typeof first === 'string' && first.toLowerCase() === first.toUpperCase())) {
          if (p.trim().length && targetIds.filter(x => q.includes(x)).length && glossCheck(p)) {
            target += '<b>' + p + '</b>'
            targetSentIds.add(sentId)
          } else
            target += p
          p = segment.replace('▁', ' ')
          q = [s]
        } else {
          p += segment
          q.push(s)
        }
      }

      if (p.length && targetIds.filter(x => q.includes(x)).length && glossCheck(p)) {
        target += '<b>' + p + '</b>'
        targetSentIds.add(sentId)
      } else target += p

      targetSents.push(target.trim())
    }

    if (targetSentIds.size) {
      return [...targetSentIds].sort().map(sentId => targetSents[sentId]).join(' ')
    }
    return targetSents.join(' ')
  }

  // Same presentation as the assistant's own context translation: the design-system note bubble,
  // captioned when the source was the story title. This panel used to render a bare grey div, so
  // the two looked like different features depending on which tab the translation landed in.
  const renderContextTranslationContent = () => {
    const d = contextTranslationState.data
    if (!d) return null

    const caption =
      contextTranslationState.kind === 'title' ? (
        <div className="context-translation-caption">
          <FormattedMessage id="title-translation" />
        </div>
      ) : null

    const renderHtml = html => (
      <ChatBubble variant="note">
        {caption}
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </ChatBubble>
    )

    if (typeof d === 'string') return renderHtml(d)
    if (d['alignment'] && d['source-segments'] && d['target-segments']) {
      return renderHtml(highlightTarget(d))
    }
    if (d.translation) return renderHtml(d.translation)
    if (d['target-sentences'])
      return (
        <ChatBubble variant="note">
          {caption}
          {d['target-sentences'].map((s, i) => (
            <p key={i} dangerouslySetInnerHTML={{ __html: s }} />
          ))}
        </ChatBubble>
      )
    return (
      <ChatBubble variant="note">
        <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(d, null, 2)}</pre>
      </ChatBubble>
    )
  }

  return (
    <div className="dictionary-content" data-cy="dictionary-help">
      {(learningLanguage === 'Russian' || learningLanguage === 'Finnish') && (
        <WordNestModal
          wordToCheck={wordNestChosenWord}
          setWordToCheck={setWordNestChosenWord}
          open={wordNestModalOpen}
          setOpen={setWordNestModalOpen}
          storyWord={wordNestRestoreWord || translationState.lemmas || surfaceWord}
        />
      )}
      {pending ? (
        <div style={{ padding: '1em' }}>
          {[1, 2, 3].map(line => (
            <div key={line} style={{ marginBottom: '1em' }}>
              <Skeleton variant="text" />
              <Skeleton variant="text" width="50%" />
            </div>
          ))}
        </div>
      ) : !surfaceWord ? (
        <div style={{ padding: '1em', opacity: 0.75 }}>
          <FormattedMessage
            id="reading-practice-tap-word-hint"
            defaultMessage="Tap a word in the text to see its translation."
          />
        </div>
      ) : (
        <>
          <div
            className="chatbot-header"
            style={{
              marginBottom: '1em',
              paddingBottom: 0,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <h4
              className="current-word"
              data-cy="word-translation-current-word"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flex: 1,
                minWidth: 0,
                width: 'auto',
              }}
            >
              {surfaceWord && surfaceWord !== data?.[0]?.lemma && (
                <CustomTooltip permanent keyId="explain-speaker-surface">
                  <span style={{ display: 'inline-flex', flexShrink: 0 }}>
                    <Speaker word={surfaceWord} />
                  </span>
                </CustomTooltip>
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {maskSymbol || surfaceWord}
              </span>
            </h4>

            <div className="chat-action-menu" ref={menuRef} style={{ flexShrink: 0 }}>
              <button
                type="button"
                className="chat-action-trigger"
                onClick={() => setMenuOpen(prev => !prev)}
                data-cy="chat-action-menu-popup"
              >
                {menuOpen ? <CloseIcon /> : <MoreVertIcon />}
              </button>

              {menuOpen && (
                <div className="chat-action-options">
                  <button
                    type="button"
                    className="chat-action-item"
                    onClick={handleSentenceTranslation}
                    data-cy="word-translation-translate-sentence-button"
                  >
                    <div className="chat-action-icon">
                      <AppIcon src={images.translate01} size={24} style={{ display: 'block' }} />
                    </div>
                    <span className="chat-action-text">
                      <FormattedMessage id="dictionaryhelp-show-context-translation" defaultMessage="Translate Sentence" />
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="inline-translation" data-cy="translations">
            {entries.length > 0 ? (
              entries.map((translated, idx) => (
                <AppLemma
                  key={translated.URL || translated.lemma || idx}
                  lemma={translated.lemma}
                  lemmaHref={translated.user_URL}
                  translations={translated.glosses}
                  speaker={<Speaker word={translated.lemma} />}
                  onKnow={
                    translated.preferred ? () => handleKnowningClick(translated.lemma) : undefined
                  }
                  onDontKnow={
                    translated.preferred
                      ? () => handleNotKnowningClick(translated.lemma)
                      : undefined
                  }
                  dictionaryHref={translated.ref?.url || translated.user_URL}
                  onWordNest={
                    isWordNestAvailableForLemma(translated.lemma)
                      ? () => openWordNest(translated.lemma)
                      : undefined
                  }
                  background={
                    translated.stage !== undefined
                      ? `${flashcardColors.background[translated.stage]}4D`
                      : undefined
                  }
                  style={{ marginBottom: '8px' }}
                />
              ))
            ) : (
              <p className="no-translation-text" data-cy="word-translation-no-translation-text">
                <FormattedMessage id="no-translation-found" defaultMessage="No translation found." />
              </p>
            )}
          </div>

          {showContextTranslation && (
            <div
              className="context-translation-box"
              data-cy="word-translation-context-translation"
              ref={contextBoxRef}
            >
              {contextTranslationState.pending ? (
                <Spinner inline />
              ) : contextTranslationState.data ? (
                renderContextTranslationContent()
              ) : contextTranslationState.error ? (
                // Failed /ctxTranslate (MT service down or off its network).
                <ChatBubble variant="note">
                  <p data-cy="context-translation-error">
                    <FormattedMessage id="context-translation-server-unreachable" />
                  </p>
                </ChatBubble>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default WordTranslationPanel
