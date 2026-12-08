// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import { useLocation, useNavigate } from 'react-router'
import MicIcon from '@mui/icons-material/Mic'
import StopIcon from '@mui/icons-material/Stop'
import SlowMotionVideoIcon from '@mui/icons-material/SlowMotionVideo'
import TextFieldsIcon from '@mui/icons-material/TextFields'
import VolumeUpIcon from '@mui/icons-material/VolumeUp'
import AppButton from 'Components/AppButton'
import ChatBubble from 'Components/ui/ChatBubble'
import ChatSpinner from 'Components/ui/ChatSpinner'
import Spinner from 'Components/Spinner'
import { callApi } from 'Utilities/apiConnection'
import useAudioRecorder from 'Utilities/useAudioRecorder'
import DictionaryHelp from 'Components/DictionaryHelp'
import DraftCheck from './DraftCheck'
import LineText from './LineText'
import { toDataUrl, typeLabel } from './utils'

// Playback speed of "Play slower".
const SLOW_RATE = 0.7

// The API's draft as word chips; words speech-to-text was unsure of are marked.
const draftWords = draft =>
  draft &&
  (draft.words || draft.text.split(/\s+/).map(word => ({ word }))).map(w => ({
    word: w.word,
    unsure: !!w.unsure,
  }))

// One speaking exercise (a dialog with an AI character); the learner answers by speaking only.
const Exercise = ({ sessionId, base }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const navigate = useNavigate()
  const location = useLocation()
  const handedOver = location.state?.session?.session_id === sessionId ? location.state : null

  const [session, setSession] = useState(handedOver?.session || null)
  const [hint, setHint] = useState('')
  const [shownText, setShownText] = useState({}) // character lines whose text the learner opened
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(null)
  const [draft, setDraft] = useState(null) // words heard in an unclear recording, until sent
  const audioCache = useRef({})
  const player = useRef(null)
  const bottom = useRef(null)
  const cancelled = useRef(false) // the current recording was cancelled, so it is not sent

  const onMicError = useCallback(
    () => setError(msg('speaking-clinic-mic-error', 'Could not use the microphone.')),
    [],
  )
  const { startRecording, stopRecording, isRecording, recordingBlob } = useAudioRecorder(
    true,
    onMicError,
  )

  // Shows (or hides again) the text of character line `index`.
  const showText = (index, show = true) => setShownText(current => ({ ...current, [index]: show }))

  // Keeps a line's audio (sent with the line by the API) and plays it, at `rate` speed; replays use
  // the saved copy. Without audio the text is shown instead.
  const play = async (index, audio, rate = 1) => {
    if (audio) audioCache.current[index] = audio
    const url = audioCache.current[index]
    if (!url) {
      setError(msg('speaking-clinic-audio-error', 'No audio right now; the text is shown instead.'))
      showText(index)
      return
    }
    try {
      player.current?.pause()
      player.current = new Audio(url)
      player.current.playbackRate = rate
      setPlaying(index)
      player.current.onended = () => setPlaying(null)
      await player.current.play()
    } catch (playError) {
      setPlaying(null)
      // The browser blocked autoplay: the learner can still press play.
      if (playError?.name === 'NotAllowedError') return
      setError(msg('speaking-clinic-audio-error', 'No audio right now; the text is shown instead.'))
      showText(index)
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
      .then(response => {
        setSession(response.data.session)
        setDraft(draftWords(response.data.session.draft))
      })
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

  // Sends a recording: heard clearly, it is the answer; otherwise a draft comes back to check.
  const sendRecording = async audio => {
    setBusy('hearing')
    setError('')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/turns`, 'post', {
        audio,
      })
      if (response.data.draft) setDraft(draftWords(response.data.draft))
      else showAnswer(response.data)
    } catch (requestError) {
      fail(
        requestError,
        msg('speaking-clinic-turn-error', 'Something went wrong. Please try again.'),
      )
    } finally {
      setBusy('')
    }
  }

  // Appends the learner's answer and the character's reply, and plays the reply.
  const showAnswer = ({ student, reply, audio, ended }) => {
    setDraft(null)
    const replyIndex = session.dialogue.length + 1
    setSession(current => ({ ...current, ended, dialogue: [...current.dialogue, student, reply] }))
    setBusy('')
    play(replyIndex, audio)
  }

  // Sends the checked answer and appends the character's reply.
  const sendAnswer = async () => {
    setBusy('reply')
    setError('')
    setHint('')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/turns`, 'post', {
        text: draft.map(w => w.word).join(' '),
      })
      showAnswer(response.data)
    } catch (requestError) {
      fail(
        requestError,
        msg('speaking-clinic-turn-error', 'Something went wrong. Please try again.'),
      )
      setBusy('')
    }
  }

  // A finished recording goes to speech-to-text straight away, unless it was cancelled.
  useEffect(() => {
    if (!recordingBlob || !session) return
    if (cancelled.current) {
      cancelled.current = false
      return
    }
    toDataUrl(recordingBlob).then(sendRecording)
  }, [recordingBlob])

  // Stops the recording and throws it away; the learner can record again.
  const cancelRecording = () => {
    cancelled.current = true
    stopRecording()
  }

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

  // Ends the exercise early; the conversation stays in the library.
  const endExercise = async () => {
    player.current?.pause()
    setPlaying(null)
    try {
      await callApi(`${base}/sessions/${session.session_id}/end`, 'post')
      setSession(current => ({ ...current, ended: true }))
    } catch (requestError) {
      fail(requestError, msg('speaking-clinic-end-error', 'Could not end the exercise.'))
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
  const answers = dialogue.filter(turn => turn.role === 'student').length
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
                  <div className="speaking-clinic-line-text">
                    <ChatBubble variant="bot" style={{ maxWidth: '100%' }}>
                      <b>{scene.character_name}: </b>
                      {/* Text stays hidden until the learner asks for it (listening first); lines
                        without audio, e.g. in a reopened exercise, show it. */}
                      {shownText[index] || !audioCache.current[index] ? (
                        <LineText text={turn.text} language={session.language} />
                      ) : (
                        <i className="speaking-clinic-hidden-text">
                          {playing === index
                            ? msg('speaking-clinic-speaking', 'speaking…')
                            : msg('speaking-clinic-listen', '(listen)')}
                        </i>
                      )}
                    </ChatBubble>
                  </div>
                  {audioCache.current[index] && (
                    <div className="speaking-clinic-line-actions">
                      <button
                        type="button"
                        className={`speaking-clinic-play${playing === index ? ' playing' : ''}`}
                        onClick={() => play(index)}
                        aria-label={msg('speaking-clinic-play', 'Play')}
                        title={msg('speaking-clinic-play', 'Play')}
                      >
                        <VolumeUpIcon fontSize="small" />
                      </button>
                      <button
                        type="button"
                        className="speaking-clinic-play"
                        onClick={() => play(index, undefined, SLOW_RATE)}
                        aria-label={msg('speaking-clinic-play-slow', 'Play slower')}
                        title={msg('speaking-clinic-play-slow', 'Play slower')}
                      >
                        <SlowMotionVideoIcon fontSize="small" />
                      </button>
                      <button
                        type="button"
                        className={`speaking-clinic-play${shownText[index] ? ' active' : ''}`}
                        onClick={() => showText(index, !shownText[index])}
                        aria-pressed={!!shownText[index]}
                        aria-label={msg('speaking-clinic-show-text', 'Show text')}
                        title={msg('speaking-clinic-show-text', 'Show text')}
                      >
                        <TextFieldsIcon fontSize="small" />
                      </button>
                    </div>
                  )}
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
            {(busy === 'reply' || busy === 'hearing') && <ChatSpinner />}
            <div ref={bottom} />
          </div>

          {error && <p className="speaking-clinic-error">{error}</p>}
          {session.ended ? (
            <div className="speaking-clinic-ended">
              <p>
                {msg(
                  'speaking-clinic-ended',
                  'This conversation has ended. ' +
                    'You gave {n, plural, one {# answer} other {# answers}}.',
                  {
                    n: answers,
                  },
                )}
              </p>
              {back}
            </div>
          ) : draft ? (
            <DraftCheck
              words={draft}
              onChange={setDraft}
              onSend={sendAnswer}
              onRecordAgain={() => {
                setDraft(null)
                startRecording()
              }}
              sending={busy === 'reply'}
            />
          ) : (
            <>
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
                    ? msg('speaking-clinic-recording-stop', 'Recording… tap to stop')
                    : msg('speaking-clinic-tap', 'Tap to speak your answer')}
                </span>
                {isRecording && (
                  <AppButton size="sm" variant="contrast-outline" onClick={cancelRecording}>
                    {msg('speaking-clinic-cancel', 'Cancel')}
                  </AppButton>
                )}
              </div>
              <div className="speaking-clinic-actions">
                <AppButton size="sm" variant="tan-outline" onClick={askHint} disabled={!!busy}>
                  {busy === 'hint' ? <Spinner inline /> : msg('speaking-clinic-hint', 'Hint')}
                </AppButton>
                {session.max_answers && (
                  <span className="speaking-clinic-mic-label">
                    {msg('speaking-clinic-answers-left', 'Answer {n} of {max}', {
                      n: Math.min(answers + 1, session.max_answers),
                      max: session.max_answers,
                    })}
                  </span>
                )}
                <AppButton
                  size="sm"
                  variant="contrast-outline"
                  onClick={endExercise}
                  disabled={!!busy || isRecording}
                  sx={{ marginLeft: 'auto' }}
                >
                  {msg('speaking-clinic-end', 'End')}
                </AppButton>
              </div>
            </>
          )}
        </div>

        <div className="speaking-clinic-side">
          <div className="speaking-clinic-card">
            <h2 className="speaking-clinic-card-title">
              {msg('speaking-clinic-useful', 'Useful words')}
            </h2>
            <div className="speaking-clinic-words">
              {scene.useful_words.map(word => (
                <span key={word} className="speaking-clinic-word">
                  <LineText text={word} language={session.language} />
                </span>
              ))}
            </div>
          </div>
          <DictionaryHelp />
        </div>
      </div>
    </div>
  )
}

export default Exercise
