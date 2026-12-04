// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import MicIcon from '@mui/icons-material/Mic'
import StopIcon from '@mui/icons-material/Stop'
import VolumeUpIcon from '@mui/icons-material/VolumeUp'
import AppButton from 'Components/AppButton'
import AppSelect from 'Components/ui/AppSelect'
import AppSwitch from 'Components/ui/AppSwitch'
import AppTextField from 'Components/ui/AppTextField'
import ChatBubble from 'Components/ui/ChatBubble'
import ChatInput from 'Components/ui/ChatInput'
import ChatSpinner from 'Components/ui/ChatSpinner'
import Spinner from 'Components/Spinner'
import { callApi } from 'Utilities/apiConnection'
import { capitalize, useLearningLanguage } from 'Utilities/common'
import useAudioRecorder from 'Utilities/useAudioRecorder'
import './SpeakingClinic.scss'

const SUPPORTED = ['Finnish', 'English', 'Russian']
const THEMES = [
  'Café',
  'Restaurant',
  'Grocery shop',
  'Pharmacy',
  "Doctor's appointment",
  'Train station',
  'Hotel check-in',
  'Asking for directions',
  'Meeting a new neighbour',
]
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

// Recording blob -> data URL, the format the turns API takes.
const toDataUrl = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })

// Speaking clinic: the learner talks with an AI character in a scene; spoken words are logged.
const SpeakingClinic = () => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const learning = capitalize(useLearningLanguage() ?? 'Finnish')
  const language = SUPPORTED.includes(learning) ? learning : null
  const base = `/speaking/${language}`

  const [theme, setTheme] = useState(THEMES[0])
  const [customTheme, setCustomTheme] = useState('')
  const [level, setLevel] = useState('auto')
  const [recent, setRecent] = useState([])
  const [session, setSession] = useState(null)
  const [vocab, setVocab] = useState([])
  const [hint, setHint] = useState('')
  const [typed, setTyped] = useState('')
  const [showText, setShowText] = useState(true)
  const [busy, setBusy] = useState('')
  const [attempt, setAttempt] = useState(null)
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

  // Loads the learner's recent scenes for the "continue" list.
  useEffect(() => {
    if (!language) return
    callApi(`${base}/sessions`)
      .then(response => setRecent(response.data.sessions || []))
      .catch(() => setRecent([]))
  }, [base])

  // Scrolls to the newest message. Braces matter: new Chrome returns a Promise from scrollIntoView,
  // and React would call a returned value as the effect's cleanup and crash.
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [session, busy, hint])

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

  // Shows the API's error message, or a generic one.
  const fail = (requestError, fallback) => {
    const status = requestError.response?.status
    if (status === 422) setError(msg('speaking-clinic-not-heard', "Didn't catch that, try again."))
    else setError(requestError.response?.data?.message || fallback)
  }

  // Starts a new scene for the chosen theme and level.
  const start = async sessionId => {
    setBusy('start')
    setError('')
    try {
      const response = sessionId
        ? await callApi(`${base}/sessions/${sessionId}`)
        : await callApi(`${base}/sessions`, 'post', {
            theme: customTheme.trim() || theme,
            ...(level !== 'auto' && { level }),
          })
      audioCache.current = {}
      setSession(response.data.session)
      setVocab([])
      setHint('')
      setAttempt(null)
      if (!sessionId) play(0, response.data.audio)
    } catch (requestError) {
      fail(
        requestError,
        msg('speaking-clinic-start-error', 'Could not start the scene. Please try again.'),
      )
    } finally {
      setBusy('')
    }
  }

  // Sends one learner turn (typed text or a checked recording) and appends the character's reply.
  const sendTurn = async body => {
    setBusy('reply')
    setError('')
    setHint('')
    setAttempt(null)
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/turns`, 'post', body)
      const { student, reply, vocabulary, audio } = response.data
      const replyIndex = session.dialogue.length + 1
      setSession(current => ({ ...current, dialogue: [...current.dialogue, student, reply] }))
      setVocab(current => [
        ...current,
        ...(vocabulary || []).map(w => ({ ...w, spoken: !!body.attempt_id })),
      ])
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

  // A finished recording is only turned into text; the learner then sends it or records again.
  useEffect(() => {
    if (!recordingBlob || !session) return
    const url = URL.createObjectURL(recordingBlob)
    setBusy('listen')
    setError('')
    setAttempt(null)
    toDataUrl(recordingBlob)
      .then(audio =>
        callApi(`${base}/sessions/${session.session_id}/transcribe`, 'post', { audio }),
      )
      .then(response => setAttempt({ ...response.data, url }))
      .catch(requestError =>
        fail(
          requestError,
          msg('speaking-clinic-turn-error', 'Something went wrong. Please try again.'),
        ),
      )
      .finally(() => setBusy(''))
  }, [recordingBlob])

  // Plays the learner's own recording back.
  const playMine = () => {
    player.current?.pause()
    player.current = new Audio(attempt.url)
    player.current.play().catch(() => {})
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

  // Back to the setup screen.
  const startOver = () => {
    player.current?.pause()
    setSession(null)
    callApi(`${base}/sessions`)
      .then(response => setRecent(response.data.sessions || []))
      .catch(() => {})
  }

  if (!language) {
    return (
      <div className="cont speaking-clinic-page">
        <h1 className="speaking-clinic-heading">
          {msg('speaking-clinic-title', 'Speaking Clinic')}
        </h1>
        <div className="speaking-clinic-card">
          {msg(
            'speaking-clinic-unsupported',
            'Speaking practice is available in Finnish, English and Russian.',
          )}
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="cont speaking-clinic-page">
        <h1 className="speaking-clinic-heading">
          {msg('speaking-clinic-title', 'Speaking Clinic')}
        </h1>
        <div className="speaking-clinic-card">
          <h2 className="speaking-clinic-card-title">
            {msg('speaking-clinic-setup-title', 'Practise speaking {language}', { language })}
          </h2>
          <p className="speaking-clinic-subtitle">
            {msg(
              'speaking-clinic-setup-description',
              'Pick a situation. A character starts the conversation; ' +
                'answer by speaking or typing.',
            )}
          </p>
          <div className="speaking-clinic-themes">
            {THEMES.map(t => (
              <AppButton
                key={t}
                size="sm"
                variant={!customTheme.trim() && theme === t ? 'tan' : 'contrast-outline'}
                onClick={() => {
                  setTheme(t)
                  setCustomTheme('')
                }}
              >
                {t}
              </AppButton>
            ))}
          </div>
          <AppTextField
            value={customTheme}
            onChange={event => setCustomTheme(event.target.value)}
            placeholder={msg('speaking-clinic-custom-theme', '…or describe your own situation')}
            inputProps={{ maxLength: 200 }}
          />
          <div className="speaking-clinic-actions">
            <span>{msg('speaking-clinic-level', 'Level')}</span>
            <AppSelect
              value={level}
              onChange={setLevel}
              variant="tan-outline"
              options={[
                { value: 'auto', label: msg('speaking-clinic-level-auto', 'My level') },
                ...LEVELS.map(l => ({ value: l, label: l })),
              ]}
            />
            <AppButton variant="contrast" onClick={() => start()} disabled={!!busy}>
              {busy === 'start' ? <Spinner inline /> : msg('speaking-clinic-start', 'Start')}
            </AppButton>
          </div>
          {error && <p className="speaking-clinic-error">{error}</p>}
        </div>

        {recent.length > 0 && (
          <div className="speaking-clinic-card">
            <h2 className="speaking-clinic-card-title">
              {msg('speaking-clinic-recent', 'Continue a conversation')}
            </h2>
            <div className="speaking-clinic-recent">
              {recent.slice(0, 5).map(s => (
                <AppButton
                  key={s.session_id}
                  variant="card"
                  multiline="rounded"
                  onClick={() => start(s.session_id)}
                >
                  <span className="speaking-clinic-recent-title">{s.title}</span>
                  <small>
                    {s.level} · {msg('speaking-clinic-turns', '{n} answers', { n: s.turns })}
                  </small>
                </AppButton>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const { scene, dialogue } = session
  // The newest character line; with the text switched off, only it is hidden.
  const latest = dialogue.map(turn => turn.role).lastIndexOf('character')
  return (
    <div className="cont speaking-clinic-page">
      <div className="speaking-clinic-top">
        <h1 className="speaking-clinic-heading">{scene.title}</h1>
        <AppButton size="sm" variant="contrast-outline" onClick={startOver}>
          {msg('speaking-clinic-new', 'New scene')}
        </AppButton>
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
            {attempt && (
              <div className="speaking-clinic-attempt">
                <ChatBubble variant="user-note">
                  <MicIcon className="speaking-clinic-mic-mark" fontSize="inherit" />
                  {attempt.text}
                </ChatBubble>
                <div className="speaking-clinic-attempt-actions">
                  <span>{msg('speaking-clinic-heard', 'Is this what you said?')}</span>
                  <button
                    type="button"
                    className="speaking-clinic-play"
                    onClick={playMine}
                    aria-label={msg('speaking-clinic-play-mine', 'Listen to yourself')}
                  >
                    <VolumeUpIcon fontSize="small" />
                  </button>
                  <AppButton size="sm" variant="contrast-outline" onClick={startRecording}>
                    {msg('speaking-clinic-try-again', 'Try again')}
                  </AppButton>
                  <AppButton
                    size="sm"
                    variant="tan"
                    onClick={() => sendTurn({ attempt_id: attempt.attempt_id })}
                  >
                    {msg('speaking-clinic-send', 'Send answer')}
                  </AppButton>
                </div>
              </div>
            )}
            {(busy === 'reply' || busy === 'listen') && <ChatSpinner />}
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
                ? msg('speaking-clinic-recording', 'Recording… tap to stop')
                : msg('speaking-clinic-tap', 'Tap to speak')}
            </span>
          </div>
          <ChatInput
            value={typed}
            onChange={setTyped}
            disabled={!!busy || isRecording}
            placeholder={msg('speaking-clinic-type', '…or type your answer')}
            onSubmit={() => {
              if (!typed.trim()) return
              sendTurn({ text: typed.trim() })
              setTyped('')
            }}
          />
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
          <div className="speaking-clinic-card">
            <h2 className="speaking-clinic-card-title">
              {msg('speaking-clinic-vocab', 'Words you used')}
            </h2>
            {vocab.length === 0 ? (
              <p className="speaking-clinic-subtitle">
                {msg('speaking-clinic-vocab-empty', 'Words you use yourself will appear here.')}
              </p>
            ) : (
              <div className="speaking-clinic-words">
                {vocab.map((w, i) => (
                  <span
                    key={i}
                    className={[
                      'speaking-clinic-word used',
                      !w.correct_form && 'wrong',
                      w.echoed && 'echoed',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={w.correction ? `→ ${w.correction}` : w.lemma}
                  >
                    {w.spoken && <MicIcon fontSize="inherit" />} {w.surface}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SpeakingClinic
