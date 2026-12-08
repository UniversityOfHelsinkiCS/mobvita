// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useIntl } from 'react-intl'
import AppButton from 'Components/AppButton'
import Spinner from 'Components/Spinner'

// An unclear recording to check before sending: unsure words are highlighted; a tapped word can be
// fixed or removed (missing words: record again), so learners fix mishearings, not their grammar.
const DraftCheck = ({ words, onChange, onSend, onRecordAgain, sending }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage) => intl.formatMessage({ id, defaultMessage })
  const [editing, setEditing] = useState(null) // index of the word being fixed
  const [value, setValue] = useState('')

  // Opens word `index` for fixing.
  const startEdit = index => {
    setEditing(index)
    setValue(words[index].word)
  }

  // Puts the fixed word back (empty removes it; a word misheard as one may become two).
  const saveEdit = () => {
    if (editing === null) return
    const fixed = value
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(word => ({ word, unsure: false }))
    onChange([...words.slice(0, editing), ...fixed, ...words.slice(editing + 1)])
    setEditing(null)
  }

  return (
    <div className="speaking-clinic-draft">
      <p className="speaking-clinic-mic-label">
        {msg('speaking-clinic-check', "I didn't catch everything. Check the highlighted words.")}
      </p>
      <div className="speaking-clinic-draft-words">
        {words.map(({ word, unsure }, index) =>
          index === editing ? (
            <input
              autoFocus
              key={index}
              className="speaking-clinic-draft-input"
              value={value}
              size={Math.max(value.length, 3)}
              onChange={event => setValue(event.target.value)}
              onBlur={saveEdit}
              onKeyDown={event => event.key === 'Enter' && saveEdit()}
              aria-label={msg('speaking-clinic-fix-word', 'Fix this word')}
            />
          ) : (
            <button
              key={index}
              type="button"
              className={`speaking-clinic-draft-word${unsure ? ' unsure' : ''}`}
              onClick={() => startEdit(index)}
              disabled={sending}
            >
              {word}
            </button>
          ),
        )}
      </div>
      <div className="speaking-clinic-actions">
        <AppButton
          size="sm"
          variant="contrast"
          onClick={onSend}
          disabled={sending || !words.length}
        >
          {sending ? <Spinner inline /> : msg('speaking-clinic-send', 'Send')}
        </AppButton>
        <AppButton size="sm" variant="contrast-outline" onClick={onRecordAgain} disabled={sending}>
          {msg('speaking-clinic-record-again', 'Record again')}
        </AppButton>
      </div>
    </div>
  )
}

export default DraftCheck
