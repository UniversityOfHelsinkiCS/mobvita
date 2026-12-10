import FormattedHTMLMessage from 'Components/FormattedHTMLMessage';
import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl';
import {
  RadioGroup,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import AppRadio from 'Components/ui/AppRadio'
import { colors } from 'Assets/mui_theme/designTokens'
import { localeNameToCode, localeOptions, hiddenFeatures } from 'Utilities/common'
import AppButton from 'Components/AppButton'
import AppSwitch from 'Components/ui/AppSwitch'
import AppSelect from 'Components/ui/AppSelect'
import { useLocation } from 'react-router'
import {
  updateLocale,
  updateBlankFilling,
  updateAudioTask,
  updateSpeechTask,
  updateSecondTry,
  updateNumberOfFlashcards,
  updateAutoExerciseSpeak,
  updateAutoClickSpeak,
  updatePublishProgress,
  updateParticipleExer,
  updateEnableRecmd,
  updateIsTeacher,
  updateMultiChoice,
  updateShowTooltips,
} from 'Utilities/redux/userReducer'
import { setLocale } from 'Utilities/redux/localeReducer'
import ListeningExerciseSettings from 'Components/ListeningExerciseSettings'
import { autoSpeakOn, autoSpeakValue } from 'Utilities/practiceSpeech'
import LearningSettingsModal from '../LearningSettingsModal'

// Switch + label row; the fixed 8px gap lets sub-options indent 64px to the label's text.
const SettingToggle = ({ translationId, ...props }) => {
  return (
    <FormControlLabel
      control={<AppSwitch {...props} />}
      label={<FormattedHTMLMessage id={translationId} />}
      disabled={props.disabled}
      sx={{
        '& .MuiFormControlLabel-label': {
          marginLeft: '8px',
          color: colors.ink,
        },
      }}
    />
  )
}

const Settings = ({teacherView}) => {
  const { data, pending } = useSelector(({ user }) => user)
  const { user } = data
  const { locale } = useSelector(({ locale }) => locale)
  const { groups } = useSelector(({ groups }) => groups)
  const dispatch = useDispatch()
  const intl = useIntl()
  const [localeDropdownOptions, setLocaleDropdownOptions] = useState([])
  const [accordionState, setAccordionState] = useState(7)
  const handleLocaleChange = newLocale => {
    dispatch(setLocale(newLocale)) // Sets locale in root reducer...
    if (user) dispatch(updateLocale(newLocale)) // Updates user-object
  }
  const isTeachingAGroup = groups?.find(g => g.is_teaching)
  const userIsAnonymous = user.email === 'anonymous_email'

  const { hash } = useLocation()

  useEffect(() => {
    switch(hash) {
      case '#user-settings-options':
        setAccordionState(1)
        break
      case '#practice-settings':
        setAccordionState(2)
        break
      case '#flashcards':
        setAccordionState(3)
        break
      case '#audio-settings':
        setAccordionState(4)
        break
      case '#privacy':
        setAccordionState(5)
        break
      case '#notification-settings':
        setAccordionState(6)
        break
    }
  }, [hash])


  useEffect(() => {
    const temp = localeOptions.map(option => ({
      value: option.code,
      label: option.displayName,
    }))
    setLocaleDropdownOptions(temp)
  }, [])

  let actualLocale = locale
  if (user && user.interfaceLanguage) {
    actualLocale = localeNameToCode(user.interfaceLanguage)
  }

  const handleClick = (e, props) => {
    const { index } = props
    const newIndex = accordionState === index ? -1 : index
    setAccordionState(newIndex)
  }

  const deckSizeOptions = [
    { value: 20, label: <b>20</b> },
    { value: 50, label: <b>50</b> },
    { value: 100, label: <b>100</b> },
    {
      value: 'all',
      label: <b>{intl.formatMessage({ id: 'all' })}</b>,
    },
  ]

  return (
    <div>
      <div className="bg-settings">
        <Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 7}
          onChange={e => handleClick(e, { index: 7 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="interface-settings" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            {/* Left-aligned like the other sections (practice-settings-list drops MUI's -11px). */}
            <div className="flex-col gap-row-nm practice-settings-list">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <label>
                  <FormattedMessage id="interface-language" />
                </label>
                <div data-cy="ui-lang-dropdown">
                  <AppSelect
                    placeholder={intl.formatMessage({ id: 'choose-interface-language' })}
                    value={actualLocale}
                    options={localeDropdownOptions}
                    onChange={value => handleLocaleChange(value)}
                    variant="contrast-outline"
                    matchTriggerWidth
                    minWidth={200}
                  />
                </div>
              </div>
              <SettingToggle
                translationId="enable-tooltips"
                checked={user.show_tooltips ?? Boolean(user.is_new_user)}
                onChange={() =>
                  dispatch(updateShowTooltips(!(user.show_tooltips ?? Boolean(user.is_new_user))))
                }
                disabled={pending}
              />
            </div>
          </AccordionDetails>
        </Accordion>

        {/* Learning settings (manual CEFR) only during onboarding — #1389: afterwards exercise
            history drives the exercise picker and a manual level would have no effect. */}
        {!teacherView && user?.is_new_user && (
          <Accordion
            className="add-story-accordion-item"
            expanded={accordionState === 8}
            onChange={e => handleClick(e, { index: 8 })}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <h2 className="profile-page-setting-header">
                <FormattedMessage id="learning-settings" />
              </h2>
            </AccordionSummary>
            <AccordionDetails className="add-story-accordion-item-content">
              <div>
                  <LearningSettingsModal
                  trigger={
                    <AppButton variant="primary" size="lg">
                      <FormattedMessage id="learning-settings" />
                    </AppButton>
                  }
                />
              </div>
            </AccordionDetails>
          </Accordion>
        )}

        <Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 1}
          onChange={e => handleClick(e, { index: 1 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="user-settings-options" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            <RadioGroup
              value={user.is_teacher ? 'teacher' : 'student'}
              onChange={e => dispatch(updateIsTeacher(e.target.value === 'teacher'))}
            >
              <FormControlLabel
                value="student"
                control={<AppRadio />}
                label={<FormattedMessage id="user-role-select-student" />}
                disabled
              />
              <FormControlLabel
                value="teacher"
                control={<AppRadio />}
                label={<FormattedMessage id="user-role-select-teacher" />}
                disabled
              />
            </RadioGroup>
          </AccordionDetails>
        </Accordion>
        <Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 2}
          onChange={e => handleClick(e, { index: 2 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="practice-settings" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            <div className="flex-col gap-row-nm practice-settings-list">
              <SettingToggle
                translationId="practice-grammar-cloze-exercises"
                checked={user.blank_filling}
                onChange={() => dispatch(updateBlankFilling(!user.blank_filling))}
                disabled={pending}
              />
              {/* Staging only: grammar cloze sub-option, under its text (56px switch + 8px). */}
              {hiddenFeatures && (
                <div style={{ paddingLeft: '64px' }}>
                  <span
                    className="pb-sm bold"
                    style={{ color: user.blank_filling ? colors.ink : colors.muted }}
                  >
                    <FormattedMessage id="participle-exercise" /> (staging only):
                  </span>
                  <RadioGroup
                    className="profile-page-radio-button-group"
                    sx={{
                      gap: '8px',
                      '& .MuiRadio-root': { py: '0' },
                      '& .MuiFormControlLabel-label': {
                        color: user.blank_filling ? colors.ink : colors.muted,
                      },
                    }}
                    name="part_exer"
                    value={user.part_exer}
                    onChange={e => dispatch(updateParticipleExer(e.target.value))}
                  >
                    <FormControlLabel
                      value="participle"
                      control={<AppRadio />}
                      label={intl.formatMessage({ id: 'participle-base-exer' })}
                      disabled={!user.blank_filling || pending}
                    />
                    <FormControlLabel
                      value="verb"
                      control={<AppRadio />}
                      label={intl.formatMessage({ id: 'verb-base-exer' })}
                      disabled={!user.blank_filling || pending}
                    />
                  </RadioGroup>
                </div>
              )}
              <SettingToggle
                translationId="practice-grammar-MC-exercises"
                checked={user.multi_choice}
                onChange={() => dispatch(updateMultiChoice(!user.multi_choice))}
                disabled={pending}
              />
              {/* <SettingToggle
                translationId="practice-listening-cloze-exercises"
                checked={user.task_audio}
                onChange={() => dispatch(updateAudioTask(!user.task_audio))}
                disabled={pending}
              /> */}
              <ListeningExerciseSettings />
              {/* Staging only: superseded for learners by the pronunciation switches. */}
              {hiddenFeatures && (
                <SettingToggle
                  translationId="practice-pronunciation-exercises"
                  checked={user.task_speech}
                  onChange={() => dispatch(updateSpeechTask(!user.task_speech))}
                  disabled={pending}
                />
              )}
              <SettingToggle
                translationId="multiple-chances-when-practicing"
                checked={user.second_try}
                onChange={() => dispatch(updateSecondTry(!user.second_try))}
                disabled={pending}
              />
            </div>
          </AccordionDetails>
        </Accordion>
        {!teacherView && (<Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 3}
          onChange={e => handleClick(e, { index: 3 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="Flashcards" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <label htmlFor="flashcard-amount">
                <FormattedMessage id="how-many-cards-per-practice-session" />
              </label>
              <div style={{ flex: 1 }}>
                <AppSelect
                  id="flashcard-amount"
                  value={user.flashcard_num}
                  options={deckSizeOptions}
                  onChange={value => dispatch(updateNumberOfFlashcards(Number(value)))}
                  disabled={pending}
                  variant="contrast-outline"
                  matchTriggerWidth
                  minWidth={200}
                />
              </div>
            </div>
          </AccordionDetails>
        </Accordion>)}
        {!teacherView && (<Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 4}
          onChange={e => handleClick(e, { index: 4 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="audio-settings" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            {/* Same flags as the switches in the practice and preview/review settings dialog. */}
            <div className="flex-col gap-row-nm practice-settings-list">
              <SettingToggle
                translationId="pronounce-snippet-after-check"
                checked={autoSpeakOn(user.auto_exercise_speak)}
                onChange={() =>
                  dispatch(
                    updateAutoExerciseSpeak(autoSpeakValue(!autoSpeakOn(user.auto_exercise_speak))),
                  )
                }
                disabled={pending}
              />
              <SettingToggle
                translationId="pronounce-word-on-click"
                checked={autoSpeakOn(user.auto_click_speak)}
                onChange={() =>
                  dispatch(
                    updateAutoClickSpeak(autoSpeakValue(!autoSpeakOn(user.auto_click_speak))),
                  )
                }
                disabled={pending}
              />
            </div>
          </AccordionDetails>
        </Accordion>)}
        {!teacherView && (<Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 5}
          onChange={e => handleClick(e, { index: 5 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="Privacy" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            <div>
              <SettingToggle
                translationId="Show my username in leaderboards"
                checked={user.publish_progress}
                onChange={() => dispatch(updatePublishProgress(!user.publish_progress))}
                disabled={pending}
              />
            </div>
          </AccordionDetails>
        </Accordion>)}
        {/* !teacherView && (<Accordion
          className="add-story-accordion-item"
          expanded={accordionState === 6}
          onChange={e => handleClick(e, { index: 6 })}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <h2 className="profile-page-setting-header">
              <FormattedMessage id="notification-settings" />
            </h2>
          </AccordionSummary>
          <AccordionDetails className="add-story-accordion-item-content">
            <div>
              <SettingToggle
                translationId="enable-recommendations"
                checked={user.enable_recmd}
                onChange={() => dispatch(updateEnableRecmd(!user.enable_recmd))}
                disabled={pending}
              />
            </div>
          </AccordionDetails>
        </Accordion>) */}
      </div>
    </div>
  )
}

export default Settings
