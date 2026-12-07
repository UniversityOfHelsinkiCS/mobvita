// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React from 'react'
import { useIntl } from 'react-intl'
import { useParams } from 'react-router'
import Exercise from './Exercise'
import Library from './Library'
import { useSpeakingLanguage } from './utils'
import './SpeakingClinic.scss'

// Speaking clinic: /speaking-clinic is the library, /speaking-clinic/<id> one exercise.
const SpeakingClinic = () => {
  const intl = useIntl()
  const { sessionId } = useParams()
  const { language, base } = useSpeakingLanguage()

  if (!language) {
    return (
      <div className="cont speaking-clinic-page">
        <h1 className="speaking-clinic-heading">
          {intl.formatMessage({ id: 'speaking-clinic-title', defaultMessage: 'Speaking Clinic' })}
        </h1>
        <div className="speaking-clinic-card">
          {intl.formatMessage({
            id: 'speaking-clinic-unsupported',
            defaultMessage: 'Speaking practice is available in Finnish, English and Russian.',
          })}
        </div>
      </div>
    )
  }
  return sessionId ? (
    <Exercise key={sessionId} sessionId={sessionId} base={base} />
  ) : (
    <Library language={language} base={base} />
  )
}

export default SpeakingClinic
