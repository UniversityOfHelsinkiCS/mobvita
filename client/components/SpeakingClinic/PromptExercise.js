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

// The content files' language code for each practised language.
const PRACTICE_CODES = { Finnish: 'fi', English: 'en', Russian: 'ru' }

// The prompt box labels, in the practised language like the prompt itself.
const LABELS = {
  fi: {
    situation: 'Tilanne',
    talkTo: 'Kenen kanssa puhut',
    task: 'Tehtäväsi',
    opinionTask: 'Kerro, mitä mieltä olet ja miksi.',
  },
  en: {
    situation: 'Situation',
    talkTo: 'You talk to',
    task: 'Your task',
    opinionTask: 'Say what you think and why.',
  },
  ru: {
    situation: 'Ситуация',
    talkTo: 'Ваш собеседник',
    task: 'Ваша задача',
    opinionTask: 'Скажите, что вы думаете и почему.',
  },
}

// The dialogue role of each type's prompts (their id is stored as "<role>_id").
const ROLES = { reaction: 'situation', opinion: 'opinion' }

// Reaction (everyday situations) or Opinion (statements): one prompt at a time, answered aloud;
// Next gives a new one. No AI here: the prompts come from the backend's fixed lists.
const PromptExercise = ({ session, setSession, base, back }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const [busy, setBusy] = useState('')
  const [micBusy, setMicBusy] = useState('')
  const [error, setError] = useState('')

  // Prompts are part of the exercise, so they are shown in the practised language.
  const practised = PRACTICE_CODES[session.language] || 'en'
  const label = LABELS[practised]
  const local = texts => texts?.[practised] || texts?.en || ''

  const { dialogue, type } = session
  const role = ROLES[type]
  const current = dialogue.findLastIndex(turn => turn.role === role)
  const prompt = session.prompt_texts?.[dialogue[current][`${role}_id`]]
  const theme = session.theme_texts?.[dialogue[current].theme]
  const answers = dialogue.slice(current + 1).filter(turn => turn.role === 'student')
  const opinion = type === 'opinion'

  // Adds the learner's answer under the current prompt.
  const showAnswer = ({ student }) =>
    setSession(s => ({ ...s, dialogue: [...s.dialogue, student] }))

  // Moves on to another random prompt.
  const nextPrompt = async () => {
    setBusy('next')
    setError('')
    try {
      const response = await callApi(`${base}/sessions/${session.session_id}/next`, 'post')
      setSession(response.data.session)
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          msg('speaking-clinic-next-error', 'Nothing new right now.'),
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
          <span className={`speaking-clinic-type-tag ${type}`}>{typeLabel(type)}</span>{' '}
          {opinion
            ? msg('speaking-clinic-opinions', 'Opinions')
            : msg('speaking-clinic-situations', 'Situations')}
        </h1>
        {back}
      </div>
      <div className="speaking-clinic-layout">
        <div className="speaking-clinic-card speaking-clinic-chat">
          {prompt ? (
            <div className="speaking-clinic-scene">
              {theme && (
                <div>
                  <span className="speaking-clinic-theme-tag">{local(theme.name)}</span>
                </div>
              )}
              {opinion ? (
                <>
                  <div className="speaking-clinic-statement">{local(prompt.statement)}</div>
                  <div>{label.opinionTask}</div>
                </>
              ) : (
                <>
                  <div>
                    <b>{label.situation}:</b> {local(prompt.situation)}
                  </div>
                  <div>
                    <b>{label.talkTo}:</b> {local(prompt.talk_to)}
                  </div>
                  <div>
                    <b>{label.task}:</b> {local(prompt.task)}
                  </div>
                </>
              )}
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
              key={current} // a new prompt starts with a fresh mic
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
                  onClick={nextPrompt}
                  disabled={!!busy || !!micBusy}
                >
                  {busy === 'next' ? (
                    <Spinner inline />
                  ) : opinion ? (
                    msg('speaking-clinic-next-statement', 'Next statement')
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

export default PromptExercise
