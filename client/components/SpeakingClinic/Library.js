// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { useNavigate } from 'react-router'
import AppButton from 'Components/AppButton'
import Spinner from 'Components/Spinner'
import { callApi } from 'Utilities/apiConnection'
import StartDialog from './StartDialog'
import { TYPES, typeLabel } from './utils'

// The learner's speaking exercises, newest first, filterable by type; the entry point for new ones.
const Library = ({ language, base }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const navigate = useNavigate()
  const [sessions, setSessions] = useState(null)
  const [filter, setFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)

  // Loads the exercise list for the learning language.
  useEffect(() => {
    callApi(`${base}/sessions`)
      .then(response => setSessions(response.data.sessions || []))
      .catch(() => setSessions([]))
  }, [base])

  const shown = (sessions || []).filter(s => filter === 'all' || s.type === filter)
  // Date and time of an exercise in the interface language.
  const when = seconds =>
    intl.formatDate(seconds * 1000, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  // A row's title: the scene for a dialog, the type's own title for Reaction and Opinion.
  const rowTitle = s => {
    if (s.type === 'reaction') return msg('speaking-clinic-situations', 'Situations')
    if (s.type === 'opinion') return msg('speaking-clinic-opinions', 'Opinions')
    return s.title
  }

  return (
    <div className="cont speaking-clinic-page">
      <div className="speaking-clinic-top">
        <h1 className="speaking-clinic-heading">
          {msg('speaking-clinic-title', 'Speaking Clinic')}
        </h1>
        <AppButton variant="contrast" onClick={() => setDialogOpen(true)}>
          {msg('speaking-clinic-new-exercise-button', 'Start new speaking exercise')}
        </AppButton>
      </div>

      <div className="speaking-clinic-card">
        <h2 className="speaking-clinic-card-title">
          {msg('speaking-clinic-history', 'Your {language} speaking exercises', { language })}
        </h2>
        <div className="speaking-clinic-themes speaking-clinic-filters">
          {[{ value: 'all', label: msg('speaking-clinic-all', 'All') }, ...TYPES].map(t => (
            <AppButton
              key={t.value}
              size="sm"
              variant={filter === t.value ? 'tan' : 'contrast-outline'}
              onClick={() => setFilter(t.value)}
            >
              {t.label}
            </AppButton>
          ))}
        </div>

        {sessions === null && <Spinner />}
        {sessions !== null && shown.length === 0 && (
          <p className="speaking-clinic-subtitle">
            {msg('speaking-clinic-empty', 'No exercises yet. Start your first one!')}
          </p>
        )}
        <div className="speaking-clinic-list">
          {shown.map(s => (
            <button
              key={s.session_id}
              type="button"
              className="speaking-clinic-row"
              onClick={() => navigate(`/speaking-clinic/${s.session_id}`)}
            >
              <span className={`speaking-clinic-type-tag ${s.type}`}>{typeLabel(s.type)}</span>
              <span className="speaking-clinic-row-title">
                {rowTitle(s)}
                {s.ended && (
                  <span className="speaking-clinic-ended-tag">
                    {msg('speaking-clinic-finished', 'Finished')}
                  </span>
                )}
              </span>
              <span className="speaking-clinic-row-meta">
                {s.level} ·{' '}
                {msg('speaking-clinic-turns', '{n, plural, one {# answer} other {# answers}}', {
                  n: s.turns,
                })}
              </span>
              <span className="speaking-clinic-row-meta">{when(s.last_updated)}</span>
            </button>
          ))}
        </div>
      </div>

      <StartDialog open={dialogOpen} onClose={() => setDialogOpen(false)} base={base} />
    </div>
  )
}

export default Library
