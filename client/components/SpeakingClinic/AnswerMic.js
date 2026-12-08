// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import MicIcon from '@mui/icons-material/Mic'
import StopIcon from '@mui/icons-material/Stop'
import AppButton from 'Components/AppButton'
import { callApi } from 'Utilities/apiConnection'
import useAudioRecorder from 'Utilities/useAudioRecorder'
import DraftCheck from './DraftCheck'
import { toDataUrl } from './utils'

// The API's draft as word chips; words speech-to-text was unsure of are marked.
const draftWords = draft =>
  draft &&
  (draft.words || draft.text.split(/\s+/).map(word => ({ word }))).map(w => ({
    word: w.word,
    unsure: !!w.unsure,
  }))

// The learner's spoken answer, shared by all exercise types: record, then check unsure words.
// `children` (the exercise's own buttons) show under the mic.
const AnswerMic = ({ base, session, onAnswer, onBusy, onError, disabled, label, children }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage) => intl.formatMessage({ id, defaultMessage })
  const [draft, setDraft] = useState(() => draftWords(session.draft))
  const [busy, setBusy] = useState('')
  const cancelled = useRef(false) // the current recording was cancelled, so it is not sent

  const onMicError = useCallback(
    () => onError(msg('speaking-clinic-mic-error', 'Could not use the microphone.')),
    [],
  )
  const { startRecording, stopRecording, isRecording, recordingBlob } = useAudioRecorder(
    true,
    onMicError,
  )

  // Tells the exercise what the mic is doing ('recording', 'hearing', 'reply' or '').
  useEffect(() => onBusy?.(isRecording ? 'recording' : busy), [busy, isRecording])

  // Shows the API's error message, or a generic one.
  const fail = requestError => {
    const status = requestError.response?.status
    if (status === 422) onError(msg('speaking-clinic-not-heard', "Didn't catch that, try again."))
    else {
      onError(
        requestError.response?.data?.message ||
          msg('speaking-clinic-turn-error', 'Something went wrong. Please try again.'),
      )
    }
  }

  // Posts to the turns route; a draft means "check it first", otherwise the answer is saved.
  const post = async (data, step) => {
    setBusy(step)
    onError('')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/turns`, 'post', data)
      if (response.data.draft) setDraft(draftWords(response.data.draft))
      else {
        setDraft(null)
        onAnswer(response.data)
      }
    } catch (requestError) {
      fail(requestError)
    } finally {
      setBusy('')
    }
  }

  // A finished recording goes to speech-to-text straight away, unless it was cancelled.
  useEffect(() => {
    if (!recordingBlob) return
    if (cancelled.current) {
      cancelled.current = false
      return
    }
    toDataUrl(recordingBlob).then(audio => post({ audio }, 'hearing'))
  }, [recordingBlob])

  // Stops the recording and throws it away; the learner can record again.
  const cancelRecording = () => {
    cancelled.current = true
    stopRecording()
  }

  if (draft) {
    return (
      <DraftCheck
        words={draft}
        onChange={setDraft}
        onSend={() => post({ text: draft.map(w => w.word).join(' ') }, 'reply')}
        onRecordAgain={() => {
          setDraft(null)
          startRecording()
        }}
        sending={busy === 'reply'}
      />
    )
  }
  return (
    <>
      <div className="speaking-clinic-controls">
        <button
          type="button"
          className={`speaking-clinic-mic${isRecording ? ' recording' : ''}`}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={!!busy || disabled}
          aria-label={
            isRecording
              ? msg('speaking-clinic-stop', 'Stop')
              : msg('speaking-clinic-speak', 'Speak')
          }
        >
          {isRecording ? <StopIcon /> : <MicIcon />}
        </button>
        <span className="speaking-clinic-mic-label">
          {isRecording
            ? msg('speaking-clinic-recording-stop', 'Recording… tap to stop')
            : label || msg('speaking-clinic-tap', 'Tap to speak your answer')}
        </span>
        {isRecording && (
          <AppButton size="sm" variant="contrast-outline" onClick={cancelRecording}>
            {msg('speaking-clinic-cancel', 'Cancel')}
          </AppButton>
        )}
      </div>
      {children}
    </>
  )
}

export default AnswerMic
