import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl'
import { useNavigate, useLocation, useParams, Link } from 'react-router'
import { Box } from '@mui/material'
import ThumbUpIcon from '@mui/icons-material/ThumbUp'
import PracticeSettingsDialog, { SettingSwitch } from 'Components/PracticeSettingsDialog'
import CustomTooltip from 'Components/CustomTooltip'
import { colors } from 'Assets/mui_theme/designTokens'
import { getStoryAction } from 'Utilities/redux/storiesReducer'
import {
  clearFocusedSnippet,
  resetCachedSnippets,
  dropCachedSnippet,
  getNextSnippetFromCache,
  resetCurrentSnippet,
  resetSnippets,
} from 'Utilities/redux/snippetsReducer'
import { updateShowReviewDiff } from 'Utilities/redux/userReducer'
import {
  setTouchedIds,
  setAnswers,
  setWillPause,
  setIsPaused,
  clearPractice,
} from 'Utilities/redux/practiceReducer'
import { resetAnnotations } from 'Utilities/redux/annotationsReducer'
import { setHelperSidebarOpen } from 'Utilities/redux/helperSidebarReducer'
import { getStoriesBlueFlashcards } from 'Utilities/redux/flashcardReducer'
import { useTimer } from 'Utilities/reactTimerHookCompat'
import useWindowDimensions from 'Utilities/windowDimensions'
import {
  getTextStyle,
  learningLanguageSelector,
  getMode,
  hiddenFeatures,
  dictionaryLanguageSelector,
  images,
  ACCESS,
  useHasAccess,
} from 'Utilities/common'
import CurrentSnippet from 'Components/PracticeView/CurrentSnippet'
import StartModal from 'Components/TimedActivityStartModal'
import MessageDialog from 'Components/MessageDialog/MessageDialog'
import PreviousSnippets from '../CommonStoryTextComponents/PreviousSnippets'
import VirtualKeyboard from './VirtualKeyboard'
import FeedbackInfoModal from '../CommonStoryTextComponents/FeedbackInfoModal'
import { keyboardLayouts } from './KeyboardLayouts'
import ProgressBar from './CurrentSnippet/ProgressBar'
import PracticeTimer from './PracticeTimer'
import ScrollArrow from '../ScrollArrow'
import Spinner from 'Components/Spinner'
import HelperSidebar from './HelperSidebar'
import AppIconButton from 'Components/ui/AppIconButton'
import StoryInfoButton from 'Components/StoryInfoButton'
import CombinedChatbot from './CombinedChatbot'
import StoryTitleTranslate from './StoryTitleTranslate'
import './PracticeView.scss'

const PracticeView = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const mode = getMode()
  const intl = useIntl()

  const learningLanguage = useSelector(learningLanguageSelector)
  const dictionaryLanguage = useSelector(dictionaryLanguageSelector)
  const isSidebarOpen = useSelector(state => state.helperSidebar?.isOpen ?? false)

  const { id } = useParams()
  const canUseAssistant = useHasAccess(ACCESS.HIGH)
  const { width } = useWindowDimensions()
  const snippets = useSelector(({ snippets }) => snippets)
  const { focused: story, pending } = useSelector(({ stories }) => stories)
  // The library entry carries `percent_cov`; the single-story fetch above does not.
  const storyListEntry = useSelector(({ stories }) =>
    stories.data?.find(entry => String(entry._id) === String(id)),
  )
  // Back goes to the preview / review page practice was opened from; otherwise the library's rule
  // (review once the story has progress, preview before).
  const cameFrom = location.state?.from
  const hasProgress = (storyListEntry?.percent_cov ?? story?.percent_cov) > 0
  const backTo =
    typeof cameFrom === 'string' && cameFrom.startsWith(`/stories/${id}/`)
      ? cameFrom
      : `/stories/${id}/${hasProgress ? 'review' : 'preview'}`
  const { isPaused, willPause, practiceFinished, currentAnswers } = useSelector(
    ({ practice }) => practice,
  )
  const newVocabulary = useSelector(state => state.newVocabulary.newVocabulary)
  const { show_review_diff } = useSelector(({ user }) => user.data.user)
  const [startModalOpen, setStartModalOpen] = useState(false)
  const [showMessageDialog, setShowMessageDialog] = useState(false)

  // The prompt is a bubble in the assistant now, so a collapsed sidebar would swallow it.
  useEffect(() => {
    if (showMessageDialog && canUseAssistant) dispatch(setHelperSidebarOpen(true))
  }, [showMessageDialog])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const smallScreen = width < 700
  const snippetsTotalNum = snippets?.focused?.total_num
  const controlledPractice = mode === 'controlled-practice'
  const isLesson = location.pathname.includes('lesson')
  const timedExercise = story?.timed_exercise

  const currentSnippetId = (() => {
    if (!snippets.focused) return -1
    const { snippetid } = snippets.focused
    if (snippetid == null) return -1
    return snippetid[snippetid.length - 1]
  })()

  const currentSnippetNum = currentSnippetId + 1

  const [showDifficulty, setShowDifficulty] = useState(show_review_diff || false)
  const showPauseButton =
    (snippetsTotalNum - currentSnippetId > 1 && !practiceFinished) ||
    (snippetsTotalNum - currentSnippetId === 1 && isPaused)

  const { controls: timer } = useTimer({
    initialTime: null,
    direction: 'backward',
    startImmediately: false,
    timeToUpdate: 100,
  })

  useEffect(() => {
    if (!snippets.testTime || !snippets.focused) return

    timer.setTime(snippets.testTime * 1000)
    // timer.setTime(10000) // For testing with manual timer value

    if (startModalOpen) return

    if (!willPause && !isPaused) {
      timer.start()
    } else {
      dispatch(setWillPause(false))
      timer.stop()
    }
  }, [currentSnippetId])

  useEffect(() => {
    if (!story) {
      dispatch(getStoryAction(id, mode))
    }

    return () => {
      dispatch(resetSnippets())
      dispatch(resetCachedSnippets())
    }
  }, [])

  useEffect(() => {
    if (!isPaused && !startModalOpen) timer.start()
  }, [isPaused, startModalOpen])

  useEffect(() => {
    if (controlledPractice) {
      setStartModalOpen(true)
      dispatch(setIsPaused(true))
    }

    dispatch(resetAnnotations())
    timer.stop()
    timer.setTime(null)

    return () => {
      dispatch(clearFocusedSnippet())
    }
  }, [])

  useEffect(() => {
    if (!startModalOpen && !controlledPractice) timer.start()
  }, [startModalOpen, controlledPractice])

  useEffect(() => {
    if (!isLesson) {
      dispatch(getStoriesBlueFlashcards(learningLanguage, dictionaryLanguage))
    }
  }, [])

  if (!story) return null

  const handleAnswerChange = (value, word) => {
    const { surface, id: candidateId, ID, concept, sentence_id, snippet_id } = word
    const word_cue = currentAnswers[`${ID}-${candidateId}`]?.cue

    dispatch(setTouchedIds(ID))

    const newAnswer = {
      [`${ID}-${candidateId}`]: {
        correct: surface,
        users_answer: value,
        cue: word_cue,
        word_id: ID,
        id: candidateId,
        story_id: id,
        sentence_id,
        snippet_id,
        concept,
        hintsRequested: currentAnswers[`${ID}-${candidateId}`]?.hintsRequested,
        requestedHintsList: currentAnswers[`${ID}-${candidateId}`]?.requestedHintsList,
        penalties: currentAnswers[`${ID}-${candidateId}`]?.penalties,
      },
    }
    dispatch(setAnswers(newAnswer))
  }

  const handlePauseOrResumeClick = () => {
    if (isPaused) {
      dispatch(setIsPaused(false))
    } else {
      dispatch(setWillPause(true))
    }
  }

  const updateUserReviewDiff = () => {
    dispatch(updateShowReviewDiff(!showDifficulty))
    setShowDifficulty(!showDifficulty)
  }

  const getExerciseMode = () => {
    if (location.pathname.includes('listening')) return 'listening'
    if (location.pathname.includes('grammar')) return 'grammar'
    if (location.pathname.includes('speech')) return 'speech'
    return 'all'
  }

  const restartStory = () => {
    dispatch(clearPractice())
    dispatch(resetCachedSnippets())
    dispatch(resetAnnotations())
    const initSnippet = snippets.cachedSnippets[`${id}-0`]
    if (initSnippet) {
      dispatch(dropCachedSnippet(`${id}-0`))
      dispatch(getNextSnippetFromCache(`${id}-0`, initSnippet, true))
    } else dispatch(resetCurrentSnippet(id, controlledPractice, getExerciseMode()))
  }

  const showVirtualKeyboard = width > 500 && keyboardLayouts[learningLanguage]

  // Countdown shown in the practice header; floors at 0 so overtime never renders as a negative.
  const getTimerContent = () => {
    if (snippets.pending || !timer.getTime()) return <Spinner inline size={60} />
    if (practiceFinished) return <ThumbUpIcon sx={{ fontSize: '1.1em', color: colors.ink }} />

    return Math.max(0, Math.round(timer.getTime() / 1000))
  }

  return (
    <div className="cont-tall flex-col space-between">
      <div className="justify-center">
        {/* flex: 1 fills the centered row's definite width so the card stays full width even
            before content loads (rather than collapsing to its min-width). */}
        <div className={`cont ${isSidebarOpen ? 'sidebar-pushed' : ''}`} style={{ flex: 1 }}>
          <Box
            className="practice-card"
            sx={{
              position: 'relative',
              // Align the card's top with the assistant panel (HelperSidebar top: 4.5em; the
              // content starts at the 3em navbar, so 1.5em brings them to the same level).
              marginTop: '0',
              backgroundColor: colors.card,
              borderRadius: '30px',
              padding: '1.5em',
              boxShadow: '0 2px 12px rgba(0, 0, 0, 0.06)',
            }}
          >
            <div
              className="progress-bar-cont tour-practice-progress-bar"
              style={{
                top: smallScreen ? '.25em' : '3.25em',
                display: 'flex',
                alignItems: 'center',
                gap: '1em',
              }}
            >
              {/* Same 60px (row gap 1em + margin) on both sides of the count + progress bar. */}
              <AppIconButton
                as={Link}
                to={backTo}
                icon={images.arrowLeft}
                label={intl.formatMessage({ id: 'go-back' })}
                data-cy="practice-back"
                style={{ marginRight: 'calc(60px - 1em)' }}
              />
              {snippetsTotalNum ? (
                <span
                  data-cy="snippet-progress"
                  style={{
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                    fontWeight: 600,
                    fontSize: '0.95em',
                    color: colors.ink,
                  }}
                >
                  {currentSnippetNum} / {snippetsTotalNum}
                </span>
              ) : null}
              <div style={{ flex: 1, minWidth: 0, marginRight: 'calc(60px - 1em)' }}>
                <ProgressBar
                  hideLabel
                  height="10px"
                  snippetProgress={currentSnippetNum}
                  snippetsTotal={snippetsTotalNum}
                  progress={(currentSnippetNum / snippetsTotalNum).toFixed(2)}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <StoryInfoButton story={story} storyId={id} />
                {/* Always shown: it holds the pronunciation switch, which every user has. */}
                <CustomTooltip
                  title={intl.formatMessage({ id: 'customize-story-practice-EXPLAIN' })}
                >
                  <AppIconButton
                    icon={images.settings02}
                    label={intl.formatMessage({ id: 'practice-settings' })}
                    onClick={() => setSettingsOpen(true)}
                    data-cy="practice-settings"
                  />
                </CustomTooltip>
              </div>
            </div>
            {timedExercise && (
              <PracticeTimer
                controlledPractice={controlledPractice}
                timerContent={getTimerContent()}
                showPauseButton={showPauseButton}
                handlePauseOrResumeClick={handlePauseOrResumeClick}
              />
            )}

            <div
              className="story-title"
              style={{
                ...getTextStyle(learningLanguage, 'title'),
                width: `${controlledPractice ? '75%' : '100%'}`,
                display: 'flex',
                alignItems: 'baseline',
              }}
            >
              {!pending && <span>{story.title}</span>}
              {!pending && <StoryTitleTranslate title={story.title} size={36} />}
            </div>
            <PreviousSnippets showDifficulty={showDifficulty} />
            {/* Separates what has already been read from the snippet being answered. */}
            {snippets.previous?.length > 0 && (
              <hr
                style={{
                  border: 'none',
                  borderTop: `1px solid ${colors.cardBorder}`,
                  margin: '1.25em 0',
                }}
              />
            )}
            <CurrentSnippet
              storyId={id}
              handleInputChange={handleAnswerChange}
              timer={timer}
              numSnippets={story?.paragraph?.length}
              isLesson={isLesson}
              setShowMessageDialog={setShowMessageDialog}
              timedExercise={timedExercise}
            />
            <ScrollArrow />

            {willPause && !isPaused && (
              <div
                className="justify-center"
                style={{ color: 'rgb(81, 138, 248)', fontWeight: '500' }}
              >
                <FormattedMessage id="pausing-after-this-snippet" />
              </div>
            )}
          </Box>

          {showVirtualKeyboard && (
            <div>
              <VirtualKeyboard />
            </div>
          )}
        </div>
        {/* The story-completed prompt lives in the assistant now (see CombinedChatbot); without
            the assistant there is nowhere to show it, so the old floating dialog stands in. */}
        {showMessageDialog && !canUseAssistant && (
          <MessageDialog
            continueAction={restartStory}
            setShow={setShowMessageDialog}
            storyId={id}
            storyTitle={story?.title}
            blueCardCount={newVocabulary}
          />
        )}
        {timedExercise && (
          <StartModal
            open={startModalOpen}
            setOpen={setStartModalOpen}
            activity="control-story"
            onBackClick={() => navigate('/library')}
            onStart={() => dispatch(setIsPaused(false))}
          />
        )}
        {/* The assistant is the sidebar's only content here, so the whole panel goes with it —
            an empty sidebar would still show its toggle. */}
        {canUseAssistant && (
          <HelperSidebar>
            <CombinedChatbot
              practiceCompleted={showMessageDialog}
              onDismissPracticeCompleted={() => setShowMessageDialog(false)}
              onRestartPractice={restartStory}
              completedStory={{ id, title: story?.title, blueCardCount: newVocabulary }}
            />
          </HelperSidebar>
        )}
        <FeedbackInfoModal />
      </div>
      <PracticeSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)}>
        {hiddenFeatures && (
          <SettingSwitch
            translationId="show-difficulty-level"
            checked={showDifficulty}
            onChange={updateUserReviewDiff}
          />
        )}
      </PracticeSettingsDialog>
    </div>
  )
}

export default PracticeView
