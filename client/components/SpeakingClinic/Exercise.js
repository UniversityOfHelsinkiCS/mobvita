// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import { useLocation, useNavigate } from 'react-router'
import MicIcon from '@mui/icons-material/Mic'
import StopIcon from '@mui/icons-material/Stop'
import VolumeUpIcon from '@mui/icons-material/VolumeUp'
import AppButton from 'Components/AppButton'
import AppSwitch from 'Components/ui/AppSwitch'
import ChatBubble from 'Components/ui/ChatBubble'
import ChatSpinner from 'Components/ui/ChatSpinner'
import Spinner from 'Components/Spinner'
import { callApi } from 'Utilities/apiConnection'
import useAudioRecorder from 'Utilities/useAudioRecorder'
import { toDataUrl, typeLabel } from './utils'

// One speaking exercise (a dialog with an AI character); the learner answers by speaking only.
const Exercise = ({ sessionId, base }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const navigate = useNavigate()
  const location = useLocation()
  const handedOver = location.state?.session?.session_id === sessionId ? location.state : null

  const [session, setSession] = useState(handedOver?.session || null)
  const [hint, setHint] = useState('')
  const [showText, setShowText] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(null)
  const audioCache = useRef({})
  const player = useRef(null)
  const bottom = useRef(null)

  const onMicError = useCallback(
    () => setError(msg('speaking-clinic-mic-error', 'Could not use the microphone.')),
    [],
  )
  const { startRecording, stopRecording, isRecording, recordingBlob } = useAudioRecorder(
    true,
    onMicError,
  )

  // Keeps a line's audio (sent with the line by the API) and plays it; replays use the saved copy.
  const play = async (index, audio) => {
    if (audio) audioCache.current[index] = audio
    const url = audioCache.current[index]
    if (!url) {
      setError(msg('speaking-clinic-audio-error', 'No audio right now; the text is shown instead.'))
      setShowText(true)
      return
    }
    try {
      player.current?.pause()
      player.current = new Audio(url)
      setPlaying(index)
      player.current.onended = () => setPlaying(null)
      await player.current.play()
    } catch (playError) {
      setPlaying(null)
      // The browser blocked autoplay: the learner can still press play.
      if (playError?.name === 'NotAllowedError') return
      setError(msg('speaking-clinic-audio-error', 'No audio right now; the text is shown instead.'))
      setShowText(true)
    }
  }

  // A new exercise arrives with its opening audio; an old one (library or link) is loaded.
  useEffect(() => {
    if (handedOver) {
      play(0, handedOver.audio)
      // Drop the handed-over copy, or a reload would show it instead of the saved dialogue.
      navigate(location.pathname, { replace: true, state: null })
      return
    }
    callApi(`${base}/sessions/${sessionId}`)
      .then(response => setSession(response.data.session))
      .catch(() => setError(msg('speaking-clinic-not-found', 'This exercise was not found.')))
  }, [sessionId])

  // Stops the character's voice when leaving the page.
  useEffect(() => () => player.current?.pause(), [])

  // Scrolls to the newest message. Braces matter: new Chrome returns a Promise from scrollIntoView,
  // and React would call a returned value as the effect's cleanup and crash.
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [session, busy, hint])

  // Shows the API's error message, or a generic one.
  const fail = (requestError, fallback) => {
    const status = requestError.response?.status
    if (status === 422) setError(msg('speaking-clinic-not-heard', "Didn't catch that, try again."))
    else setError(requestError.response?.data?.message || fallback)
  }

  // Sends the learner's recording and appends the character's reply.
  const sendTurn = async body => {
    setBusy('reply')
    setError('')
    setHint('')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/turns`, 'post', body)
      const { student, reply, audio } = response.data
      const replyIndex = session.dialogue.length + 1
      setSession(current => ({ ...current, dialogue: [...current.dialogue, student, reply] }))
      setBusy('')
      play(replyIndex, audio)
    } catch (requestError) {
      fail(
        requestError,
        msg('speaking-clinic-turn-error', 'Something went wrong. Please try again.'),
      )
      setBusy('')
    }
  }

  // A finished recording is sent straight away as the learner's answer (one shot).
  useEffect(() => {
    if (!recordingBlob || !session) return
    toDataUrl(recordingBlob).then(audio => sendTurn({ audio }))
  }, [recordingBlob])

  // The character's suggestion of what to say next.
  const askHint = async () => {
    setBusy('hint')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/hint`, 'post')
      setHint(response.data.hint)
    } catch (requestError) {
      fail(requestError, msg('speaking-clinic-hint-error', 'No hint right now.'))
    } finally {
      setBusy('')
    }
  }

  const back = (
    <AppButton size="sm" variant="contrast-outline" onClick={() => navigate('/speaking-clinic')}>
      {msg('speaking-clinic-back', 'All exercises')}
    </AppButton>
  )

  if (!session) {
    return (
      <div className="cont speaking-clinic-page">
        <div className="speaking-clinic-top">
          <h1 className="speaking-clinic-heading">
            {msg('speaking-clinic-title', 'Speaking Clinic')}
          </h1>
          {back}
        </div>
        {error ? <p className="speaking-clinic-error">{error}</p> : <Spinner />}
      </div>
    )
  }

  const { scene, dialogue } = session
  // The newest character line; with the text switched off, only it is hidden.
  const latest = dialogue.map(turn => turn.role).lastIndexOf('character')
  return (
    <div className="cont speaking-clinic-page">
      <div className="speaking-clinic-top">
        <h1 className="speaking-clinic-heading">
          <span className={`speaking-clinic-type-tag ${session.type || 'dialog'}`}>
            {typeLabel(session.type)}
          </span>{' '}
          {scene.title}
        </h1>
        {back}
      </div>
      <div className="speaking-clinic-layout">
        <div className="speaking-clinic-card speaking-clinic-chat">
          <div className="speaking-clinic-scene">
            <div>
              <b>{msg('speaking-clinic-where', 'Where you are')}:</b> {scene.setting}
            </div>
            <div>
              <b>{msg('speaking-clinic-goal', 'Your goal')}:</b> {scene.student_goal}
            </div>
            <div>
              <b>{msg('speaking-clinic-talk-to', 'You talk to')}:</b> {scene.character_name},{' '}
              {scene.character_role}
            </div>
          </div>

          <div className="speaking-clinic-messages">
            {dialogue.map((turn, index) =>
              turn.role === 'character' ? (
                <div key={index} className="speaking-clinic-line">
                  {audioCache.current[index] ? (
                    <button
                      type="button"
                      className={`speaking-clinic-play${playing === index ? ' playing' : ''}`}
                      onClick={() => play(index)}
                      aria-label={msg('speaking-clinic-play', 'Play')}
                    >
                      <VolumeUpIcon fontSize="small" />
                    </button>
                  ) : (
                    <span className="speaking-clinic-play-space" />
                  )}
                  <ChatBubble variant="bot">
                    <b>{scene.character_name}: </b>
                    {showText || index !== latest ? (
                      turn.text
                    ) : (
                      <i>{msg('speaking-clinic-listen', '(listen)')}</i>
                    )}
                  </ChatBubble>
                </div>
              ) : (
                <ChatBubble key={index} variant="user">
                  {turn.source === 'speech' && (
                    <MicIcon className="speaking-clinic-mic-mark" fontSize="inherit" />
                  )}
                  {turn.text}
                </ChatBubble>
              ),
            )}
            {hint && <ChatBubble variant="hint">💡 {hint}</ChatBubble>}
            {busy === 'reply' && <ChatSpinner />}
            <div ref={bottom} />
          </div>

          {error && <p className="speaking-clinic-error">{error}</p>}
          <div className="speaking-clinic-controls">
            <button
              type="button"
              className={`speaking-clinic-mic${isRecording ? ' recording' : ''}`}
              onClick={isRecording ? stopRecording : startRecording}
              disabled={!!busy}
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
                ? msg('speaking-clinic-recording', 'Recording… tap to send')
                : msg('speaking-clinic-tap', 'Tap to speak your answer')}
            </span>
          </div>
          <div className="speaking-clinic-actions">
            <AppButton size="sm" variant="tan-outline" onClick={askHint} disabled={!!busy}>
              {busy === 'hint' ? <Spinner inline /> : msg('speaking-clinic-hint', 'Hint')}
            </AppButton>
            <label className="speaking-clinic-toggle">
              <AppSwitch checked={showText} onChange={event => setShowText(event.target.checked)} />
              {msg('speaking-clinic-show-text', "Show the character's text")}
            </label>
          </div>
        </div>

        <div className="speaking-clinic-side">
          <div className="speaking-clinic-card">
            <h2 className="speaking-clinic-card-title">
              {msg('speaking-clinic-useful', 'Useful words')}
            </h2>
            <div className="speaking-clinic-words">
              {scene.useful_words.map(word => (
                <span key={word} className="speaking-clinic-word">
                  {word}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Exercise
