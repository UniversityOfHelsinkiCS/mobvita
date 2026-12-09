import FormattedHTMLMessage from 'Components/FormattedHTMLMessage'
import React from 'react'
import { Box, FormControlLabel } from '@mui/material'
import { useDispatch, useSelector } from 'react-redux'
import AppSwitch from 'Components/ui/AppSwitch'
import AppCheckbox from 'Components/ui/AppCheckbox'
import { colors } from 'Assets/mui_theme/designTokens'
import {
  updateWordAudio,
  updateChunkAudio,
  updateChunkContextAudio,
  updateAudioTask,
} from 'Utilities/redux/userReducer'

const labelSx = { color: colors.ink }
// Sub-items start where the switch label's text does: 56px switch + 8px label gap.
const SUB_INDENT = '64px'

// Listening cloze switch and its three exercise-type checkboxes (under its text, greyed while off).
const ListeningExerciseSettings = () => {
  const dispatch = useDispatch()

  const { data: userData } = useSelector(({ user }) => user)
  const { user } = userData
  const { word_audio, chunk_audio, chunk_context_audio, task_audio } = user
  // Padding, not margin: .practice-settings-list resets the labels' margin-left with !important.
  const subLabelSx = {
    '& .MuiFormControlLabel-label': { color: task_audio ? colors.ink : colors.muted },
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        // MUI's -11px label offset and checkbox padding would shift the alignment off this page;
        // no vertical checkbox padding keeps the sub-items 8px apart (like the participle radios).
        '& .MuiFormControlLabel-root': { ml: 0 },
        '& .MuiCheckbox-root': { pl: 0, py: 0 },
      }}
    >
      <FormControlLabel
        control={
          <AppSwitch checked={task_audio} onChange={() => dispatch(updateAudioTask(!task_audio))} />
        }
        label={<FormattedHTMLMessage id="practice-listening-cloze-exercises" />}
        sx={{ '& .MuiFormControlLabel-label': { marginLeft: '8px', ...labelSx } }}
      />
      <div
        style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: SUB_INDENT }}
      >
        <FormControlLabel
          control={
            <AppCheckbox
              checked={word_audio}
              onChange={() => dispatch(updateWordAudio(!word_audio))}
              disabled={!task_audio}
            />
          }
          label={<FormattedHTMLMessage id="select-word-audio-exercise-type" />}
          disabled={!task_audio}
          sx={subLabelSx}
        />
        <FormControlLabel
          control={
            <AppCheckbox
              checked={chunk_audio}
              onChange={() => dispatch(updateChunkAudio(!chunk_audio))}
              disabled={!task_audio}
            />
          }
          label={<FormattedHTMLMessage id="select-chunk-audio-excercise-type" />}
          disabled={!task_audio}
          sx={subLabelSx}
        />
        <FormControlLabel
          control={
            <AppCheckbox
              checked={chunk_context_audio}
              onChange={() => dispatch(updateChunkContextAudio(!chunk_context_audio))}
              disabled={!task_audio}
            />
          }
          label={<FormattedHTMLMessage id="select-chunk-context-audio-exercise-type" />}
          disabled={!task_audio}
          sx={subLabelSx}
        />
      </div>
    </Box>
  )
}

export default ListeningExerciseSettings
