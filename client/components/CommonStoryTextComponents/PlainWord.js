import React, { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useParams, useLocation } from 'react-router'
import useWindowDimensions from 'Utilities/windowDimensions'
import {
  learningLanguageSelector,
  dictionaryLanguageSelector,
  speak,
  voiceLanguages,
  getWordColor,
  skillLevels,
  getMode,
  learningLanguageLocaleCodes,
  useMTAvailableLanguage,
  hiddenFeatures
} from 'Utilities/common'
import {
  getTranslationAction,
  getMweTranslationAction,
  setWords,
} from 'Utilities/redux/translationReducer'
import { getContextTranslation } from 'Utilities/redux/contextTranslationReducer'
import {
  setFocusedSpan,
  setHighlightRange,
  setAnnotationvisibilityMobile,
  addAnnotationCandidates,
  resetAnnotationCandidates,
  setAnnotationFormVisibility,
} from 'Utilities/redux/annotationsReducer'
import { setHelperSidebarTab, setHelperSidebarOpen } from 'Utilities/redux/helperSidebarReducer'
import { clearNotes } from 'Utilities/redux/notesReducer'
import { autoSpeakOn } from 'Utilities/practiceSpeech'

// A story word outside exercises: click pronounces, translates and annotates it.
const PlainWord = ({ word, snippet, annotatingAllowed, focusedConcept, hideDifficulty, ...props }) => {
  const location = useLocation()

  const dispatch = useDispatch()
    const { width } = useWindowDimensions()
  const { id: storyId } = useParams()
  const session_id = useSelector(({ snippets }) => snippets.focused?.session_id || snippets.session_id || snippets.sessionId)
  const [allowTranslating, setAllowTranslating] = useState(true)

  const mode = getMode()
  const { resource_usage, auto_click_speak: autoClickSpeak } = useSelector(
    state => state.user.data.user,
  )
  const learningLanguage = useSelector(learningLanguageSelector)
  const dictionaryLanguage = useSelector(dictionaryLanguageSelector)
  const mtLanguages = useMTAvailableLanguage()
  const { spanAnnotations, highlightRange, showAnnotationForm } = useSelector(
    ({ annotations }) => annotations
  )

  const { show_review_diff, show_preview_exer, grade } = useSelector(state => state.user.data.user)
  const { focusedWord } = useSelector(({ practice }) => practice)
  const { 
    translation_lemmas, 
    bases,
    lemmas, 
    ID: wordId, 
    surface, 
    inflection_ref: inflectionRef, 
    name_token: isName,
    sentence_id,
    snippet_id,
  } = word
  const isCompeteMode = location.pathname.includes('compete')
  const bigScreen = width >= 1024
  const voice = voiceLanguages[learningLanguage]
  const conceptHighlighting = word.concepts?.map(x=>x.concept).includes(focusedConcept) || word.analytic_concepts?.includes(focusedConcept)
  const listeningHighlighting = focusedWord.audio_wids?.start <= wordId && wordId <= focusedWord.audio_wids?.end

  if (surface === '\n\n') {
    return (
      <div style={{ lineHeight: '50%' }}>
        <br />
      </div>
    )
  }

  const wordStartsSpan = word => !!word?.annotation

  const getSuperscript = word => {
    return spanAnnotations.findIndex(a => a.startId === word.ID) + 1
  }

  const getSpanthatIncludesWord = word => {
    return spanAnnotations.find(span => word.ID >= span.startId && word.ID <= span.endId)
  }

  const wordShouldBeHighlighted = (word, conceptHighlighting, listeningHighlighting) => {
    if (
      word.ID >= highlightRange?.start &&
      word.ID <= highlightRange?.end &&
      highlightRange.start !== null
    ) return 'notes-highlighted-word'
    else if (conceptHighlighting) return 'concept-highlighted-word'
    else if (listeningHighlighting) return 'listening-highlighted-word'
    else return ''
  }
  
  const consistsOfOnlyWhitespace = word => !!word.match(/^\s+$/g)

  const handleNonRecognizedWordClick = word => {
    dispatch(clearNotes())
    if (showAnnotationForm) dispatch(setAnnotationFormVisibility(false))
    if (!bigScreen) dispatch(setAnnotationvisibilityMobile(false))
    if (annotatingAllowed && !consistsOfOnlyWhitespace(word.surface)) {
      const spanThatIncludesWord = getSpanthatIncludesWord(word)
      if (spanThatIncludesWord) {
        dispatch(setFocusedSpan(spanThatIncludesWord))
        dispatch(setHighlightRange(spanThatIncludesWord.startId, spanThatIncludesWord.endId))
      } else {
        dispatch(setFocusedSpan(null))
        dispatch(setHighlightRange(null, null))
        dispatch(resetAnnotationCandidates())
        dispatch(setHighlightRange(word.ID, word.ID))
        dispatch(addAnnotationCandidates(word))
      }
    }
  }

  if ((!lemmas || isName) & !word.level)
    return (
      <>
        {wordStartsSpan(word) && annotatingAllowed && !isCompeteMode && (
          <sup className="notes-superscript">{getSuperscript(word)}</sup>
        )}
        <span
          className={`word-interactive ${wordShouldBeHighlighted(word, conceptHighlighting, listeningHighlighting)}`}
          role={annotatingAllowed && 'button'}
          tabIndex="-1"
          onClick={() => handleNonRecognizedWordClick(word)}
          onKeyDown={() => handleNonRecognizedWordClick(word)}
          {...props}
        >
          {surface}
        </span>
      </>
    )

  // Pronounces the word (if auto_click_speak is on) and looks up its translation.
  const handleWordClick = () => {
    dispatch(clearNotes())
    dispatch(setFocusedSpan(null))
    if (showAnnotationForm) dispatch(setAnnotationFormVisibility(false))
    if (autoSpeakOn(autoClickSpeak) && voice) speak(surface, voice, 'dictionary', resource_usage)
    if (lemmas) {      
      dispatch(setWords({ surface, lemmas, snippet_id, sentence_id, word_id: wordId, session_id, storyid: storyId }))
    if (annotatingAllowed && !consistsOfOnlyWhitespace(word.surface)) {

        const spanThatIncludesWord = getSpanthatIncludesWord(word)
        if (spanThatIncludesWord) {
          dispatch(setFocusedSpan(spanThatIncludesWord))
          dispatch(setHighlightRange(spanThatIncludesWord.startId, spanThatIncludesWord.endId))
        } else {
          dispatch(setFocusedSpan(null))
          dispatch(setHighlightRange(null, null))
          dispatch(resetAnnotationCandidates())
          dispatch(setHighlightRange(word.ID, word.ID))
          dispatch(addAnnotationCandidates(word))
        }
      }

      if (allowTranslating) {
        const prefLemma = word.pref_lemma
        dispatch(
          getTranslationAction({
            learningLanguage,
            wordLemmas: translation_lemmas || lemmas,
            bases,
            dictionaryLanguage,
            storyId,
            wordId,
            inflectionRef,
            prefLemma })
        )
        if (typeof word.mwe === 'string' && word.mwe) {
          dispatch(
            getMweTranslationAction({
              mwe: word.mwe,
              learningLanguage,
              dictionaryLanguage,
              storyId,
              wordId,
            })
          )
        }
        dispatch(setHelperSidebarTab('translation'))
        dispatch(setHelperSidebarOpen(true))
        if (mtLanguages.includes([learningLanguage, dictionaryLanguage].join('-'))) {
          const safeSnippet = Array.isArray(snippet) ? snippet : []
          const sentence = safeSnippet.filter(
            s => sentence_id - 1 <= s.sentence_id && s.sentence_id <= sentence_id + 1).map(t=>t.surface).join('').replaceAll('\n', ' ').trim()
          // No snippet (the crossword's story text, Compete with feedback hidden) means no sentence:
          // skip the prefetch — an empty `source` makes /ctxTranslate answer 500.
          if (sentence) {
            dispatch(
              getContextTranslation(sentence,
                learningLanguageLocaleCodes[learningLanguage],
                learningLanguageLocaleCodes[dictionaryLanguage])
            )
          }
        }
        setAllowTranslating(false)
        setTimeout(() => {
          setAllowTranslating(true)
        }, 1000)
      }
    }
  }

  const wordColorStyle = hideDifficulty
    ? {}
    : {
        backgroundColor: getWordColor(
          word.level,
          grade,
          skillLevels,
          show_review_diff,
          show_preview_exer,
          mode
        ) }

  return (
    <>
      {wordStartsSpan(word) && annotatingAllowed && !isCompeteMode && (
        <sup className="notes-superscript">{getSuperscript(word)}</sup>
      )}
      <span
        role="button"
        style={wordColorStyle}
        tabIndex={-1}
        onKeyDown={() => handleWordClick()}
        onClick={() => handleWordClick()}
        className={`word-interactive tour-practice-translations-mobile ${
          wordShouldBeHighlighted(word, conceptHighlighting, listeningHighlighting)}` }
        {...props}
      >
        {surface}
      </span>
    </>
  )
}

export default PlainWord
