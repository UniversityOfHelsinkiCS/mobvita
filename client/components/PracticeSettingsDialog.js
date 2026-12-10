import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FormattedMessage } from 'react-intl'
import { FormControlLabel } from '@mui/material'
import FormattedHTMLMessage from 'Components/FormattedHTMLMessage'
import AppDialog from 'Components/ui/AppDialog'
import AppSwitch from 'Components/ui/AppSwitch'
import AppCheckbox from 'Components/ui/AppCheckbox'
import { dialogSx } from 'Components/ui/sx'
import { font } from 'Assets/mui_theme/designTokens'
import { hiddenFeatures } from 'Utilities/common'
import { autoSpeakOn, autoSpeakValue } from 'Utilities/practiceSpeech'
import {
  updateAudioTask,
  updateAutoExerciseSpeak,
  updateAutoClickSpeak,
  updateBlankFilling,
  updateMultiChoice,
  updateSpeechTask,
} from 'Utilities/redux/userReducer'
import './PracticeSettingsDialog.scss'

// Figma "Settings for practice with stories": a 607px card with the H4 title, not dialogSx's H2.
const BASE_SX = dialogSx(607)
const DIALOG_SX = {
  ...BASE_SX,
  titleSx: { ...BASE_SX.titleSx, fontSize: font.h4, fontWeight: 500 },
}

// Switch with its label 12px to the right, wrapping beside the switch.
export const SettingSwitch = ({ translationId, ...props }) => (
  <FormControlLabel
    className="practice-settings__switch"
    control={<AppSwitch {...props} />}
    label={<FormattedHTMLMessage id={translationId} />}
  />
)

// 14px checkbox with its label 8px to the right.
const SettingCheckbox = ({ translationId, ...props }) => (
  <FormControlLabel
    className="practice-settings__checkbox"
    control={<AppCheckbox {...props} />}
    label={<FormattedHTMLMessage id={translationId} />}
  />
)

// Practice/review/preview settings; `children` is the page's own switch, shown above the shared rows.
const PracticeSettingsDialog = ({ open, onClose, children }) => {
  const dispatch = useDispatch()
  const user = useSelector(({ user }) => user.data.user)
  const userPending = useSelector(({ user }) => user.pending)
  // Reading comprehension replaces the exercise types, so they lock while it is on.
  const disabled = userPending || !!user?.reading_comprehension
  const exerciseSpeech = autoSpeakOn(user?.auto_exercise_speak)
  const clickSpeech = autoSpeakOn(user?.auto_click_speak)

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={<FormattedMessage id="practice-settings" />}
      maxWidth="md"
      {...DIALOG_SX}
    >
      <div className="practice-settings">
        {children}
        <div className="practice-settings__checkboxes">
          <SettingCheckbox
            translationId="practice-grammar-cloze-exercises"
            checked={!!user?.blank_filling}
            onChange={() => dispatch(updateBlankFilling(!user?.blank_filling))}
            disabled={disabled}
          />
          <SettingCheckbox
            translationId="practice-grammar-MC-exercises"
            checked={!!user?.multi_choice}
            onChange={() => dispatch(updateMultiChoice(!user?.multi_choice))}
            disabled={disabled}
          />
          <SettingCheckbox
            translationId="practice-listening-cloze-exercises"
            checked={!!user?.task_audio}
            onChange={() => dispatch(updateAudioTask(!user?.task_audio))}
            disabled={disabled}
          />
          {hiddenFeatures && (
            <SettingCheckbox
              translationId="practice-pronunciation-exercises"
              checked={!!user?.task_speech}
              onChange={() => dispatch(updateSpeechTask(!user?.task_speech))}
              disabled={disabled}
            />
          )}
        </div>
        {/* Audio preferences rather than exercise types, so they are not disabled with them;
            the same account flags as the profile's Audio settings. */}
        <SettingSwitch
          translationId="pronounce-snippet-after-check"
          checked={exerciseSpeech}
          onChange={() => dispatch(updateAutoExerciseSpeak(autoSpeakValue(!exerciseSpeech)))}
          data-cy="practice-settings-exercise-speech"
        />
        <SettingSwitch
          translationId="pronounce-word-on-click"
          checked={clickSpeech}
          onChange={() => dispatch(updateAutoClickSpeak(autoSpeakValue(!clickSpeech)))}
          data-cy="practice-settings-click-speech"
        />
      </div>
    </AppDialog>
  )
}

export default PracticeSettingsDialog
