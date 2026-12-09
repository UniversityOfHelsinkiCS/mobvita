// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useIntl } from 'react-intl'
import MicIcon from '@mui/icons-material/Mic'
import AppButton from 'Components/AppButton'
import ChatBubble from 'Components/ui/ChatBubble'
import ChatSpinner from 'Components/ui/ChatSpinner'
import Spinner from 'Components/Spinner'
import DictionaryHelp from 'Components/DictionaryHelp'
import { callApi } from 'Utilities/apiConnection'
import AnswerMic from './AnswerMic'
import { typeLabel } from './utils'

// The situations file's language code for each practised language.
const PRACTICE_CODES = { Finnish: 'fi', English: 'en', Russian: 'ru' }

// The situation box labels, in the practised language like the situation itself.
const LABELS = {
  fi: { situation: 'Tilanne', talkTo: 'Kenen kanssa puhut', task: 'Tehtäväsi' },
  en: { situation: 'Situation', talkTo: 'You talk to', task: 'Your task' },
  ru: { situation: 'Ситуация', talkTo: 'Ваш собеседник', task: 'Ваша задача' },
}

// A Reaction exercise: one everyday situation at a time, answered aloud; Next gives a new one.
// No AI here: the situations come from the backend's fixed list.
const Reaction = ({ session, setSession, base, back }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const [busy, setBusy] = useState('')
  const [micBusy, setMicBusy] = useState('')
  const [error, setError] = useState('')

  // Situations are part of the exercise, so they are shown in the practised language.
  const practised = PRACTICE_CODES[session.language] || 'en'
  const label = LABELS[practised]
  const local = texts => texts?.[practised] || texts?.en || ''

  const { dialogue } = session
  const current = dialogue.findLastIndex(turn => turn.role === 'situation')
  const situation = session.situation_texts?.[dialogue[current].situation_id]
  const theme = session.theme_texts?.[dialogue[current].theme]
  const answers = dialogue.slice(current + 1).filter(turn => turn.role === 'student')

  // Adds the learner's answer under the current situation.
  const showAnswer = ({ student }) =>
    setSession(s => ({ ...s, dialogue: [...s.dialogue, student] }))

  // Moves on to another random situation.
  const nextSituation = async () => {
    setBusy('next')
    setError('')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/next`, 'post')
      setSession(response.data.session)
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          msg('speaking-clinic-next-error', 'No new situation right now.'),
      )
    } finally {
      setBusy('')
    }
  }

  const answeredAll = dialogue.filter(turn => turn.role === 'student').length
  return (
    <div className="cont speaking-clinic-page">
      <div className="speaking-clinic-top">
        <h1 className="speaking-clinic-heading">
          <span className="speaking-clinic-type-tag reaction">{typeLabel('reaction')}</span>{' '}
          {msg('speaking-clinic-situations', 'Situations')}
        </h1>
        {back}
      </div>
      <div className="speaking-clinic-layout">
        <div className="speaking-clinic-card speaking-clinic-chat">
          {situation ? (
            <div className="speaking-clinic-scene">
              {theme && (
                <div>
                  <span className="speaking-clinic-theme-tag">{local(theme.name)}</span>
                </div>
              )}
              <div>
                <b>{label.situation}:</b> {local(situation.situation)}
              </div>
              <div>
                <b>{label.talkTo}:</b> {local(situation.talk_to)}
              </div>
              <div>
                <b>{label.task}:</b> {local(situation.task)}
              </div>
            </div>
          ) : (
            <Spinner />
          )}

          {(answers.length > 0 || micBusy === 'reply' || micBusy === 'hearing') && (
            <div className="speaking-clinic-messages speaking-clinic-answers">
              {answers.map((turn, index) => (
                <ChatBubble key={index} variant="user">
                  {turn.source === 'speech' && (
                    <MicIcon className="speaking-clinic-mic-mark" fontSize="inherit" />
                  )}
                  {turn.text}
                </ChatBubble>
              ))}
              {(micBusy === 'reply' || micBusy === 'hearing') && <ChatSpinner />}
            </div>
          )}

          {error && <p className="speaking-clinic-error">{error}</p>}
          {session.ended ? (
            <div className="speaking-clinic-ended">
              <p>
                {msg(
                  'speaking-clinic-reaction-ended',
                  'This exercise has ended. ' +
                    'You answered {n, plural, one {# time} other {# times}}.',
                  { n: answeredAll },
                )}
              </p>
              {back}
            </div>
          ) : (
            <AnswerMic
              key={current} // a new situation starts with a fresh mic
              base={base}
              session={session}
              onAnswer={showAnswer}
              onBusy={setMicBusy}
              onError={setError}
              disabled={!!busy}
              label={
                answers.length ? msg('speaking-clinic-record-again', 'Record again') : undefined
              }
            >
              <div className="speaking-clinic-actions">
                <AppButton
                  size="sm"
                  variant={answers.length ? 'contrast' : 'contrast-outline'}
                  onClick={nextSituation}
                  disabled={!!busy || !!micBusy}
                >
                  {busy === 'next' ? (
                    <Spinner inline />
                  ) : (
                    msg('speaking-clinic-next-situation', 'Next situation')
                  )}
                </AppButton>
              </div>
            </AnswerMic>
          )}
        </div>

        <div className="speaking-clinic-side">
          <DictionaryHelp />
        </div>
      </div>
    </div>
  )
}

export default Reaction
