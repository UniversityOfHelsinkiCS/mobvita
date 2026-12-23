import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useLocation } from 'react-router'
import { Box, Divider, Paper, Typography } from '@mui/material'
import { FormattedMessage, useIntl } from 'react-intl'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppIcon from 'Components/ui/AppIcon'
import AppTabs from 'Components/ui/AppTabs'
import AppTextField from 'Components/ui/AppTextField'
import {
  capitalize,
  hiddenFeatures,
  images,
  useLearningLanguage,
  ACCESS,
  useHasAccess,
} from 'Utilities/common'
import {
  buildWritingEssaySentences,
  clearWritingCorrectionData,
  clearWritingEssay,
  getWritingCorrectionEntry,
  getWritingEssayId,
  getWritingEssayReview,
  getWritingEssayVersions,
  getWritingEssayRemovedSentences,
  getWritingEssaySentenceLineage,
  getWritingEssaySentenceVersions,
  saveWritingEssay,
  writingEssaySaveFailedOnTitle,
} from 'Utilities/redux/writingCorrectionReducer'
import { setHelperSidebarOpen } from 'Utilities/redux/helperSidebarReducer'
import { saveSelfIntermediate, updateLibrarySelect } from 'Utilities/redux/userReducer'
import FeedbackInfoModal from 'Components/CommonStoryTextComponents/FeedbackInfoModal'
import Spinner from 'Components/Spinner'
import EssayChatbot from 'Components/ChatBot/EssayChatbot'
import HelperSidebar from 'Components/PracticeView/HelperSidebar'
import EssayTextInput from './EssayTextInput'
import EssayVersionText from './EssayVersionText'
import EssayReview from './EssayReview'
import {
  clearEssayDraft,
  getStoredEssayId,
  getStoredEssayTitle,
  saveEssayId,
  saveEssayText,
  saveEssayTitle,
} from './utils/essayDraftStorage'
import { colors } from 'Assets/mui_theme/designTokens'

import './EssayWritingStyles.scss'

// Essay writing page: the editor (or a teacher's read-only versions) and the essay's Review tab.
const EssayWritingView = () => {
  const intl = useIntl()
  const canUseAssistant = useHasAccess(ACCESS.HIGH)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  // DEMO ONLY — belt and braces for the public route: DemoPublicRoute sets the same language
  // on the anonymous account, and `capitalize()` throws on null. REVERT BEFORE RELEASE.
  const learningLanguage = useLearningLanguage() ?? 'Finnish'
  const [essayFocus, setEssayFocus] = useState(null)
  const [essayText, setEssayText] = useState('')
  const [essaySentences, setEssaySentences] = useState([])
  const [continuedEssayId, setContinuedEssayId] = useState(getStoredEssayId)
  const [restoredSentenceLineage, setRestoredSentenceLineage] = useState(null)
  const [restoredRemovedSentences, setRestoredRemovedSentences] = useState(null)
  const [hoveredSentence, setHoveredSentence] = useState(null)
  const [selectedWord, setSelectedWord] = useState(null)
  const [sentenceSelectionRequest, setSentenceSelectionRequest] = useState(null)
  const [essayResetKey, setEssayResetKey] = useState(0)
  const [topicDialogOpen, setTopicDialogOpen] = useState(false)
  const [topic, setTopic] = useState(getStoredEssayTitle)
  const [topicTaken, setTopicTaken] = useState(false)
  const [uploadFailed, setUploadFailed] = useState(false)
  const [activeTab, setActiveTab] = useState('write')
  const [saveQueued, setSaveQueued] = useState(false)
  const [correctionRequest, setCorrectionRequest] = useState(null)
  const selectedSelectionRef = useRef(null)
  const uploadInFlightRef = useRef(false)
  const handledLoadIdRef = useRef(null)

  const loadEssayId = location.state?.loadEssayId
  const openedEssay = useSelector(state => state.writingCorrection.openedEssay)
  const openedEssayPending = useSelector(state => state.writingCorrection.openedEssayPending)
  const openedEssayError = useSelector(state => state.writingCorrection.openedEssayError)
  const teacherView = useSelector(({ user }) => user.data?.teacherView)
  const isTeacherEssayView = Boolean(teacherView && loadEssayId)
  const isHelperSidebarOpen = useSelector(state => state.helperSidebar?.isOpen ?? false)
  const correctionsByKey = useSelector(state => state.writingCorrection.correctionsByKey)
  const latestCorrectionKeyBySentenceId = useSelector(
    state => state.writingCorrection.latestCorrectionKeyBySentenceId,
  )
  const sentenceHistoryBySentenceId = useSelector(
    state => state.writingCorrection.sentenceHistoryBySentenceId,
  )
  const removedSentences = useSelector(state => state.writingCorrection.removedSentences)
  const writingSessionId = useSelector(state => state.writingCorrection.sessionId)
  const savePending = useSelector(state => state.writingCorrection.savePending)
  const saveError = useSelector(state => state.writingCorrection.saveError)
  const saveErrorMessage = useSelector(state => state.writingCorrection.saveErrorMessage)
  const savedEssayId = useSelector(state => state.writingCorrection.savedEssayId)
  const essayReview = useSelector(state => state.writingCorrection.essayReview)
  const reviewEssayId = isTeacherEssayView ? loadEssayId : continuedEssayId

  // Each sentence's correction entry, falling back to its latest one when only the context moved.
  const sentenceCorrections = useMemo(
    () =>
      essaySentences.map(sentence =>
        getWritingCorrectionEntry(sentence, correctionsByKey, latestCorrectionKeyBySentenceId),
      ),
    [essaySentences, correctionsByKey, latestCorrectionKeyBySentenceId],
  )
  // A save waits for corrections in flight, or its payload entries would be empty.
  const hasPendingCorrection = sentenceCorrections.some(entry => entry?.pending)
  // Sentences never sent for correction; they are sent before a save so it carries their errors.
  const uncorrectedSentenceIds = essaySentences
    .filter((sentence, index) => !sentenceCorrections[index])
    .map(sentence => sentence.sentenceId)
    .join(' ')

  const handleEssayTextChange = (nextText, nextSentences = []) => {
    setEssayText(nextText)
    setEssaySentences(nextSentences)
  }

  // Clear the focus — or, given the focus the caller meant, only if it is still the current one: a
  // clear decided against a focus that a click has since replaced must not take the new one down.
  const clearEssaySelection = staleFocus => {
    selectedSelectionRef.current = null
    setEssayFocus(current => (staleFocus && current !== staleFocus ? current : null))
    setSentenceSelectionRequest({
      action: 'clear',
      requestId: Date.now(),
    })
  }

  // Selecting a word/correction in the essay text drives the chatbot focus; open the sidebar so the
  // chatbot (and its feedback) is visible when the user does so with it collapsed.
  const handleEssayTextFocusChange = focus => {
    setEssayFocus(focus)

    if (focus?.selection && !isHelperSidebarOpen) {
      dispatch(setHelperSidebarOpen(true))
    }
  }

  // Drop the saved draft and remount the editor so it starts empty (after upload / clear cache).
  const resetEssayDraft = () => {
    clearEssayDraft()
    setTopic('')
    setEssayText('')
    setEssaySentences([])
    setContinuedEssayId(null)
    setRestoredSentenceLineage(null)
    setRestoredRemovedSentences(null)
    setEssayFocus(null)
    setSentenceSelectionRequest(null)
    selectedSelectionRef.current = null
    setEssayResetKey(key => key + 1)
  }

  // "Write new essay" in the library: also drop the corrections and session left from the last one.
  useEffect(() => {
    if (!location.state?.newEssay) return
    dispatch(clearWritingCorrectionData())
    resetEssayDraft()
    setActiveTab('write')
    navigate(location.pathname, { replace: true, state: null })
  }, [location.state])

  // When a STUDENT arrives from "My Essays" to continue an essay, replace the editor's text with that
  // essay's current version once it's fetched into Redux (the editor reads the draft on remount).
  // Teachers don't load into the editor — they get the read-only split view instead.
  useEffect(() => {
    if (isTeacherEssayView) return
    if (!loadEssayId || handledLoadIdRef.current === loadEssayId) return
    if (!openedEssay || getWritingEssayId(openedEssay) !== loadEssayId) return

    handledLoadIdRef.current = loadEssayId
    const nextText = getWritingEssayVersions(openedEssay).current || ''
    saveEssayText(nextText)
    setEssayText(nextText)
    setEssaySentences([])
    setContinuedEssayId(loadEssayId)
    saveEssayId(loadEssayId)
    setRestoredSentenceLineage(getWritingEssaySentenceLineage(openedEssay))
    setRestoredRemovedSentences(getWritingEssayRemovedSentences(openedEssay))
    setTopic(openedEssay.title || '')
    saveEssayTitle(openedEssay.title || '')
    setEssayFocus(null)
    setSentenceSelectionRequest(null)
    selectedSelectionRef.current = null
    setEssayResetKey(key => key + 1)
    dispatch(clearWritingEssay())
  }, [openedEssay, loadEssayId, isTeacherEssayView])

  // Clear the opened essay when the teacher leaves the split view so it doesn't linger in Redux.
  useEffect(() => {
    if (!isTeacherEssayView) return undefined
    return () => dispatch(clearWritingEssay())
  }, [isTeacherEssayView])

  // Fetch the review of the essay on screen when the store holds none for it (reload, save).
  useEffect(() => {
    if (!reviewEssayId || openedEssayPending || savePending) return
    if (essayReview.essayId === reviewEssayId) return
    dispatch(getWritingEssayReview(capitalize(learningLanguage), reviewEssayId))
  }, [reviewEssayId, essayReview.essayId, openedEssayPending, savePending])

  const hideEditor = activeTab === 'review'
  const reviewStatus = (() => {
    if (!reviewEssayId) return 'unsaved'
    if (essayReview.essayId !== reviewEssayId || essayReview.pending) return 'pending'
    if (essayReview.error) return 'error'
    return essayReview.analytics ? 'ready' : 'missing'
  })()

  const essayTabs = [
    {
      value: 'write',
      label: <FormattedMessage id="essay-writing" defaultMessage="Essay writing" />,
      icon: <AppIcon src={images.edit03} size={20} />,
    },
    {
      value: 'review',
      label: <FormattedMessage id="review" defaultMessage="Review" />,
      icon: <AppIcon src={images.analytics} size={20} />,
    },
  ]

  const tabBar = (
    <Box className="essay-writing-tabs" data-cy="essay-writing-tabs">
      <AppTabs tabs={essayTabs} value={activeTab} onChange={setActiveTab} fullWidth iconOnlyXs />
    </Box>
  )

  const review = (
    <EssayReview
      key={reviewEssayId || 'unsaved'}
      status={reviewStatus}
      analytics={essayReview.analytics}
      level={essayReview.level}
    />
  )

  const handleTitleChange = nextTitle => {
    setTopic(nextTitle)
    saveEssayTitle(nextTitle)
    setTopicTaken(false)
    setUploadFailed(false)
  }

  // Save the essay's sentences with their edit history and corrections, under the entered topic.
  const saveEssay = () => {
    if (!essaySentences.length) {
      setUploadFailed(true)
      return
    }

    setTopicTaken(false)
    setUploadFailed(false)
    uploadInFlightRef.current = true
    dispatch(
      saveWritingEssay({
        language: capitalize(learningLanguage),
        essayId: continuedEssayId,
        sessionId: writingSessionId,
        sentences: buildWritingEssaySentences(
          essaySentences,
          correctionsByKey,
          sentenceHistoryBySentenceId,
          removedSentences,
          latestCorrectionKeyBySentenceId,
        ),
        title: topic.trim(),
      }),
    )
  }

  // Queue the save; it runs once every sentence has a settled correction.
  const handleConfirmUpload = () => setSaveQueued(true)

  // While a save is queued, send the sentences that were never corrected (again if new ones appear).
  useEffect(() => {
    if (saveQueued && uncorrectedSentenceIds) setCorrectionRequest({ requestId: Date.now() })
  }, [saveQueued, uncorrectedSentenceIds])

  // Run the queued save once no correction is missing or in flight.
  useEffect(() => {
    if (!saveQueued || uncorrectedSentenceIds || hasPendingCorrection) return
    setSaveQueued(false)
    saveEssay()
  }, [saveQueued, uncorrectedSentenceIds, hasPendingCorrection])

  // Dev/staging only: wipe the cached corrections + session and the draft.
  const handleClearCache = () => {
    dispatch(clearWritingCorrectionData())
    resetEssayDraft()
  }

  // The essay exists on the backend once it has an id — either it was opened from the library, or
  // this session's first upload created it. From then on the button saves into that essay directly.
  const essayIsSaved = Boolean(continuedEssayId)

  const handleUploadClick = () => {
    if (topic.trim()) handleConfirmUpload()
    else setTopicDialogOpen(true)
  }

  // When the save settles: on failure keep the dialog open with a message so the user can retry.
  // On success the first upload opens the new essay's review; a continued essay keeps writing.
  useEffect(() => {
    if (!uploadInFlightRef.current || savePending) return

    uploadInFlightRef.current = false

    if (saveError) {
      const isTopicTaken = writingEssaySaveFailedOnTitle(saveErrorMessage)
      setTopicTaken(isTopicTaken)
      setUploadFailed(!isTopicTaken)
      if (!essayIsSaved) setTopicDialogOpen(true)
      return
    }

    setTopicDialogOpen(false)
    setTopicTaken(false)
    setUploadFailed(false)

    if (continuedEssayId) return

    if (savedEssayId) {
      setContinuedEssayId(savedEssayId)
      saveEssayId(savedEssayId)
      setActiveTab('review')
      return
    }

    // No id came back, so the essay can't be continued here: hand over to the library instead.
    dispatch(clearWritingCorrectionData())
    resetEssayDraft()
    dispatch(saveSelfIntermediate({ last_selected_library: 'essays' }))
    dispatch(updateLibrarySelect('essays'))
    navigate('/library')
  }, [savePending, saveError])

  const isSameSelection = (first, second) =>
    first &&
    second &&
    first.sentenceId === second.sentenceId &&
    first.startOffset === second.startOffset &&
    first.endOffset === second.endOffset

  const requestSentenceSelection = selectionRequest => {
    if (selectionRequest?.interactionType === 'leave') {
      setSentenceSelectionRequest(
        selectedSelectionRef.current
          ? { ...selectedSelectionRef.current, requestId: Date.now() }
          : { action: 'clear', requestId: Date.now() },
      )
      return
    }

    if (selectionRequest?.interactionType === 'click') {
      if (isSameSelection(selectedSelectionRef.current, selectionRequest)) {
        clearEssaySelection()
        return
      }

      selectedSelectionRef.current = selectionRequest
      setSentenceSelectionRequest(selectionRequest)

      setEssayFocus(
        selectionRequest?.sentence
          ? {
              correctedText: selectionRequest.correctedText || null,
              feedbackText: selectionRequest.feedbackText || null,
              focusedSentence: selectionRequest.sentence,
              focusedWord: selectionRequest.focusedWord || null,
              focusedWordId: selectionRequest.focusedWordId ?? null,
              focusedWordIds: selectionRequest.focusedWordIds || [],
              originalText: selectionRequest.originalText || selectionRequest.sentence,
              sentenceId: selectionRequest.sentenceId,
              selection: {
                endOffset: selectionRequest.endOffset,
                isDeletion: selectionRequest.isDeletion,
                isInsertion: selectionRequest.isInsertion,
                sentenceId: selectionRequest.sentenceId,
                startOffset: selectionRequest.startOffset,
              },
            }
          : null,
      )
      return
    }

    setSentenceSelectionRequest(selectionRequest)
  }

  // Both carry the sentence's alignment key as well as its position: the key is what finds the same
  // sentence on the other side, while the position is what picks out the word on this one.
  const handleHoverSentence = (index, key, side) => setHoveredSentence({ index, key, side })
  const handleLeaveSentence = () => setHoveredSentence(null)
  const handleSelectWord = (index, key, word, side) =>
    setSelectedWord(previous =>
      previous && previous.index === index && previous.word === word && previous.side === side
        ? null
        : { index, key, word, side },
    )

  // Teacher view: the same page split into two read-only panels — the essay's original and current
  // versions side by side — instead of the writing editor + chatbot. Hovering a word highlights the
  // sentence it is paired with on the other side; clicking a word also highlights that word here.
  // The pairing is by lineage key, not by position: a deleted sentence is in the original only, and
  // a split puts two current sentences against one original, so the sides do not line up by index.
  if (isTeacherEssayView) {
    const essayLoaded = openedEssay && getWritingEssayId(openedEssay) === loadEssayId
    const { original: originalSentences, current: currentSentences } =
      getWritingEssaySentenceVersions(essayLoaded ? openedEssay : null)
    const { current } = getWritingEssayVersions(essayLoaded ? openedEssay : null)
    const pointer = hoveredSentence || selectedWord

    return (
      <Box className="essay-writing-page">
        <Box className="essay-writing-main">
          <Box
            className={`essay-writing-container ${
              isHelperSidebarOpen ? 'essay-writing-container-sidebar-pushed' : ''
            }`}
          >
            {tabBar}
            {activeTab === 'review' ? (
              review
            ) : openedEssayError && !openedEssayPending ? (
              <Typography color="error" sx={{ mt: 4 }}>
                <FormattedMessage
                  id="something-went-wrong"
                  defaultMessage="Something went wrong."
                />
              </Typography>
            ) : !essayLoaded || openedEssayPending ? (
              <Spinner size={60} spinnerColor={colors.ink} />
            ) : (
              <Box className="essay-teacher-split">
                <Paper className="essay-teacher-panel" elevation={1}>
                  <Typography component="h2" className="essay-writing-title">
                    <FormattedMessage id="essay-original-version" />
                  </Typography>
                  <Divider sx={{ mt: 1, mb: 1 }} />
                  <Box className="essay-teacher-text">
                    <EssayVersionText
                      sentences={originalSentences}
                      side="original"
                      pointer={pointer}
                      selection={selectedWord}
                      onHover={(index, key) => handleHoverSentence(index, key, 'original')}
                      onLeave={handleLeaveSentence}
                      onSelect={(index, key, word) =>
                        handleSelectWord(index, key, word, 'original')
                      }
                    />
                  </Box>
                </Paper>
                <Paper className="essay-teacher-panel" elevation={1}>
                  <Typography component="h2" className="essay-writing-title">
                    <FormattedMessage id="essay-current-version" />
                  </Typography>
                  <Divider sx={{ mt: 1, mb: 1 }} />
                  <Box className="essay-teacher-text">
                    <EssayVersionText
                      sentences={currentSentences}
                      side="current"
                      pointer={pointer}
                      selection={selectedWord}
                      onHover={(index, key) => handleHoverSentence(index, key, 'current')}
                      onLeave={handleLeaveSentence}
                      onSelect={(index, key, word) => handleSelectWord(index, key, word, 'current')}
                    />
                  </Box>
                </Paper>
              </Box>
            )}

            {/* {canUseAssistant && (
              <HelperSidebar>
                <EssayChatbot
                  essayFocus={essayFocus}
                  essayText={current}
                  onClearFocus={clearEssaySelection}
                  onSentenceSelect={requestSentenceSelection}
                  hideCorrectionSuggestions
                />
              </HelperSidebar>
            )} */}
            <HelperSidebar>
                <EssayChatbot
                  essayFocus={essayFocus}
                  essayText={current}
                  onClearFocus={clearEssaySelection}
                  onSentenceSelect={requestSentenceSelection}
                  hideCorrectionSuggestions
                />
              </HelperSidebar>
          </Box>
        </Box>
      </Box>
    )
  }

  return (
    <Box className="essay-writing-page">
      <Box className="essay-writing-main">
        <Box
          className={`essay-writing-container ${
            isHelperSidebarOpen ? 'essay-writing-container-sidebar-pushed' : ''
          }`}
        >
          {tabBar}
          {activeTab === 'review' && review}
          <Paper
            data-cy="essay-writing-text"
            className={`essay-writing-panel ${hideEditor ? 'essay-writing-hidden' : ''}`}
            elevation={1}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              {/* The heading is the essay's title, edited in place; empty reads as "Untitled". */}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <AppTextField
                  className="essay-writing-title essay-writing-title-input"
                  seamless
                  value={topic}
                  onChange={event => handleTitleChange(event.target.value)}
                  placeholder={"<"+ intl.formatMessage({ id: 'essay-untitled' }) + ">"}
                  inputProps={{
                    'data-cy': 'essay-title-input',
                    'aria-label': intl.formatMessage({ id: 'topic-singular' }),
                    spellCheck: false,
                    autoCorrect: 'off',
                  }}
                />
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                {hiddenFeatures && (
                  <AppButton
                    variant="contrast-outline"
                    onClick={handleClearCache}
                    data-cy="essay-clear-cache"
                  >
                    {intl.formatMessage({ id: 'Clear' })}
                  </AppButton>
                )}
                <AppButton
                  onClick={handleUploadClick}
                  disabled={
                    savePending ||
                    saveQueued ||
                    hasPendingCorrection ||
                    !essaySentences.length ||
                    !essayText.trim() ||
                    !writingSessionId
                  }
                  data-cy="submit-essay"
                >
                  <FormattedMessage id={essayIsSaved ? 'Save' : 'upload-to-my-essays'} />
                </AppButton>
              </Box>
            </Box>
            <Divider sx={{ mt: 2 }} />
            <EssayTextInput
              key={essayResetKey}
              focusLocked={Boolean(essayFocus?.selection)}
              onEssayFocusChange={handleEssayTextFocusChange}
              onEssayTextChange={handleEssayTextChange}
              restoredRemovedSentences={restoredRemovedSentences}
              restoredSentenceLineage={restoredSentenceLineage}
              sentenceSelectionRequest={sentenceSelectionRequest}
              correctionRequest={correctionRequest}
            />
          </Paper>

          {/* {canUseAssistant && (
            <HelperSidebar>
              <EssayChatbot
                essayFocus={essayFocus}
                essayText={essayText}
                onClearFocus={clearEssaySelection}
                onSentenceSelect={requestSentenceSelection}
              />
            </HelperSidebar>
          )} */}
          <HelperSidebar>
              <EssayChatbot
                essayFocus={essayFocus}
                essayText={essayText}
                onClearFocus={clearEssaySelection}
                onSentenceSelect={requestSentenceSelection}
              />
            </HelperSidebar>

          <FeedbackInfoModal />
        </Box>
      </Box>

      <AppDialog
        open={topicDialogOpen}
        onClose={() => setTopicDialogOpen(false)}
        maxWidth="sm"
        title={intl.formatMessage({ id: 'upload-to-my-essays' })}
      >
        <AppTextField
          autoFocus
          value={topic}
          error={topicTaken || uploadFailed}
          onChange={event => handleTitleChange(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && topic.trim() && !savePending && !saveQueued) {
              event.preventDefault()
              handleConfirmUpload()
            }
          }}
          placeholder={intl.formatMessage({ id: 'topic-singular' })}
          inputProps={{ 'data-cy': 'essay-topic-input', spellCheck: false, autoCorrect: 'off' }}
        />
        {topicTaken && (
          <Typography color="error" variant="body2" sx={{ mt: 1 }} data-cy="essay-topic-taken">
            <FormattedMessage id="essay-upload-topic-taken" />
          </Typography>
        )}
        {uploadFailed && (
          <Typography color="error" variant="body2" sx={{ mt: 1 }} data-cy="essay-upload-failed">
            <FormattedMessage id="something-went-wrong" defaultMessage="Something went wrong." />
            {hiddenFeatures && saveErrorMessage ? ` (${saveErrorMessage})` : ''}
          </Typography>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
          <AppButton
            variant="contrast-outline"
            onClick={() => {
              setTopicDialogOpen(false)
              setTopicTaken(false)
              setUploadFailed(false)
            }}
          >
            <FormattedMessage id="cancel" defaultMessage="Cancel" />
          </AppButton>
          <AppButton
            onClick={handleConfirmUpload}
            disabled={!topic.trim() || savePending || saveQueued}
            data-cy="essay-topic-confirm"
          >
            <FormattedMessage id="upload-to-my-essays" />
          </AppButton>
        </Box>
      </AppDialog>
    </Box>
  )
}

export default EssayWritingView
