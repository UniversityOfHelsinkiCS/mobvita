// eslint-disable-next-line no-unused-vars
import React, { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import IconButton from '@mui/material/IconButton'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown'
import { FormattedMessage, useIntl } from 'react-intl'
import { cefrNumberToLevel } from 'Utilities/common'
import { colors, breakpoints } from 'Assets/mui_theme/designTokens'
import useWindowDimensions from 'Utilities/windowDimensions'
import AppDialog from 'Components/ui/AppDialog'
import AppTabs from 'Components/ui/AppTabs'
import CustomTooltip from 'Components/CustomTooltip'
import Topics from 'Components/Topics'
import ListeningExerciseSettings from 'Components/ListeningExerciseSettings'
import ToggleButton from '../ToggleButton'
import { grammarLevelsOf, recommendedGrammarLevel, topicIdsByGrammarLevel } from '../grammarLevels'
import AppSwitch from 'Components/ui/AppSwitch'

import './SelectGrammarLevelStyles.css'

// Lesson setup step 2: grammar level buttons and the topic picker dialog.
const SelectGrammarLevel = ({
  currentStepIndex,
  lessons,
  selectedTopicIds,
  setSelectedTopics,
  topicInstance,
  editable,
  showPerf,
  showListeningSettings,
}) => {
  const [modal, setModal] = useState(false)
  const [activeTab, setActiveTab] = useState('grammar')
  const [showExamples, setShowExamples] = useState(true)
  const intl = useIntl()
  const { width: windowWidth } = useWindowDimensions()
  // Phones: the Grammar / Listening tabs become a compact dropdown.
  const mobileScreen = windowWidth <= breakpoints.sheet
  const { grade, current_cefr: currentCefr } = useSelector(state => state.user.data.user)
  const recommendedBaseLevel = cefrNumberToLevel(currentCefr) || cefrNumberToLevel(grade) || 1
  // One button per level of this language's lesson groups (Finnish 7, Russian 4).
  const grammarLevels = useMemo(() => grammarLevelsOf(lessons), [lessons])
  const recommendedLevel = recommendedGrammarLevel(grammarLevels, recommendedBaseLevel)
  const selectedTopics = selectedTopicIds || []
  const selectedTopicSet = useMemo(() => new Set(selectedTopics), [selectedTopics])

  // Lists which topic ids belong to each level button.
  const topicIdsByLevel = useMemo(() => topicIdsByGrammarLevel(lessons), [lessons])

  // Returns true when every topic under this level is checked.
  const areAllLevelTopicsSelected = (level, topicSet = selectedTopicSet) => {
    const levelTopicIds = topicIdsByLevel[level] || []

    return levelTopicIds.length > 0 && levelTopicIds.every(topicId => topicSet.has(topicId))
  }

  const activeLevels = useMemo(
    () => grammarLevels.filter(level => areAllLevelTopicsSelected(level)),
    [grammarLevels, selectedTopicSet, topicIdsByLevel],
  )

  const activeLevelSet = useMemo(() => new Set(activeLevels), [activeLevels])

  // Gets all topic ids that come from these level buttons.
  const getTopicIdSetByLevels = levels => {
    const topicIds = new Set()

    levels.forEach(level => {
      ;(topicIdsByLevel[level] || []).forEach(topicId => topicIds.add(topicId))
    })

    return topicIds
  }

  const activeLevelTopicIdSet = useMemo(
    () => getTopicIdSetByLevels(activeLevels),
    [activeLevels, topicIdsByLevel],
  )

  // Custom is active when the checked topics are not exactly full selected levels.
  const customButtonActive = useMemo(() => {
    if (selectedTopicSet.size === 0) return false
    if (selectedTopicSet.size !== activeLevelTopicIdSet.size) return true

    return selectedTopics.some(topicId => !activeLevelTopicIdSet.has(topicId))
  }, [activeLevelTopicIdSet, selectedTopicSet, selectedTopics])

  // Selects or unselects every topic under one level button.
  const handleLevelClick = level => {
    const levelTopicIds = topicIdsByLevel[level] || []
    const newTopicIds = new Set(selectedTopics)

    if (activeLevelSet.has(level)) {
      const topicIdsInOtherActiveLevels = getTopicIdSetByLevels(
        activeLevels.filter(activeLevel => activeLevel !== level),
      )

      levelTopicIds.forEach(topicId => {
        if (!topicIdsInOtherActiveLevels.has(topicId)) {
          newTopicIds.delete(topicId)
        }
      })
    } else {
      levelTopicIds.forEach(topicId => newTopicIds.add(topicId))
    }

    setSelectedTopics(Array.from(newTopicIds))
  }

  // Receives checkbox changes from Custom and saves the selected topic ids.
  const handleCustomTopicsChange = topics => {
    setSelectedTopics(topics)
  }

  if (currentStepIndex !== 2) {
    return null
  }

  const topicsPane = (
    <Topics
      topicInstance={topicInstance}
      editable={editable}
      setSelectedTopics={handleCustomTopicsChange}
      showPerf={showPerf}
      showExamples={showExamples}
    />
  )

  const tabItems = [
    { value: 'grammar', label: intl.formatMessage({ id: 'Grammar topics' }) },
    { value: 'listening', label: intl.formatMessage({ id: 'listening-exercises' }) },
  ]

  // "Show examples" toggle; a <label> so tapping the text flips it too.
  const examplesSwitch = (
    <label className="grammar-level-show-examples-switch">
      <AppSwitch
        size={mobileScreen ? 'sm' : 'md'}
        checked={showExamples}
        onChange={e => setShowExamples(e.target.checked)}
      />
      <FormattedMessage id="Show examples" />
    </label>
  )

  // The tabs variant ("Customize learning settings") and the plain variant share one AppDialog;
  // only the title and body differ.
  const dialogTitle = showListeningSettings ? (
    <span style={{ display: 'block' }}>
      <span
        style={{
          display: 'block',
          fontWeight: 700,
          fontSize: 30,
          lineHeight: 1.2,
          color: colors.ink,
        }}
      >
        <div className="grammar-level-title">
          <FormattedMessage id="customise" defaultMessage="Customise" />
          {/* Phones: no room beside the title and close button; it moves to the subtitle row. */}
          {!mobileScreen && examplesSwitch}
        </div>
      </span>
      <span
        style={{
          display: 'flex',
          fontWeight: 400,
          fontSize: 15,
          color: colors.ink,
          marginTop: 4,
        }}
        className="grammar-level-subtitle"
      >
        <FormattedMessage id="learning-settings" />
        {mobileScreen && examplesSwitch}
      </span>
    </span>
  ) : (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
      <IconButton
        onClick={() => setModal(false)}
        aria-label="back"
        size="small"
        sx={{ color: colors.ink }}
      >
        <ArrowBackIcon />
      </IconButton>
      <FormattedMessage id="select-lesson-grammar" />
    </span>
  )

  return (
    <>
      <AppDialog open={modal} onClose={() => setModal(false)} maxWidth="md" title={dialogTitle}>
        {showListeningSettings ? (
          <>
            <div style={{ marginBottom: 24 }}>
              {mobileScreen ? (
                <AppTabs
                  tabs={tabItems}
                  value={activeTab}
                  onChange={setActiveTab}
                  variant="dropdown"
                  size="sm"
                  fullWidth
                />
              ) : (
                <AppTabs
                  tabs={tabItems}
                  value={activeTab}
                  onChange={setActiveTab}
                  fullWidth
                  bordered
                />
              )}
            </div>
            {activeTab === 'grammar' ? (
              topicsPane
            ) : (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: 500,
                }}
              >
                <ListeningExerciseSettings />
              </div>
            )}
          </>
        ) : (
          topicsPane
        )}
      </AppDialog>
      <div className="grammar-buttons-container tour-lesson-topic">
        {/* A lone level (English) is centred instead of sitting in the first column. */}
        <div
          className={`grammar-level-button-group${
            grammarLevels.length === 1 ? ' grammar-level-button-group--single' : ''
          }`}
        >
          {grammarLevels.map((level, index) => {
            const button = (
              <ToggleButton
                handleClick={() => handleLevelClick(level)}
                name={`level ${level}`}
                width="100%"
                height="56px"
                active={activeLevelSet.has(level)}
                recommended={recommendedLevel === level}
                level={index + 1}
              />
            )
            if (recommendedLevel === level) {
              const recommendedTip = intl.formatMessage({
                id: 'recommended-grammar-topics-level-popup',
              })
              return (
                <div className="button-with-marker" key={level}>
                  {/* Always-visible pointer above the recommended block, sharing its tooltip. */}
                  <CustomTooltip title={recommendedTip} placement="top" arrow permanent>
                    <ArrowDropDownIcon
                      fontSize="large"
                      sx={{
                        position: 'absolute',
                        bottom: '100%',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        mb: '-6px',
                        color: colors.ink,
                      }}
                    />
                  </CustomTooltip>
                  <CustomTooltip title={recommendedTip} placement="top" arrow permanent>
                    {/* span holds the ref MUI Tooltip needs (ToggleButton doesn't forward one). */}
                    <span style={{ display: 'block', width: '100%' }}>{button}</span>
                  </CustomTooltip>
                </div>
              )
            }
            return <React.Fragment key={level}>{button}</React.Fragment>
          })}
        </div>
        <ToggleButton
          className="tour-lesson-custom-grammar"
          handleClick={() => setModal(true)}
          name="custom"
          width="100%"
          height="56px"
          active={customButtonActive}
        />
      </div>
    </>
  )
}

export default SelectGrammarLevel
