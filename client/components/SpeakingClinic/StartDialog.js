// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useIntl } from 'react-intl'
import { useNavigate } from 'react-router'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppSelect from 'Components/ui/AppSelect'
import AppTextField from 'Components/ui/AppTextField'
import Spinner from 'Components/Spinner'
import { callApi } from 'Utilities/apiConnection'
import { LEVELS, THEMES, TYPES } from './utils'

// "Start new speaking exercise": type, then theme and level (Reaction and Opinion need neither).
const StartDialog = ({ open, onClose, base }) => {
  const intl = useIntl()
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)
  const navigate = useNavigate()
  const [type, setType] = useState('dialog')
  const [theme, setTheme] = useState(THEMES[0])
  const [customTheme, setCustomTheme] = useState('')
  const [level, setLevel] = useState('auto')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ready = TYPES.find(t => t.value === type)?.ready

  // Creates the exercise and opens it; the opening line's audio is handed over to play there.
  const start = async () => {
    setBusy(true)
    setError('')
    try {
      const response = await callApi(
        `${base}/sessions`,
        'post',
        type !== 'dialog'
          ? { type }
          : { type, theme: customTheme.trim() || theme, ...(level !== 'auto' && { level }) },
      )
      const { session, audio } = response.data
      navigate(`/speaking-clinic/${session.session_id}`, { state: { session, audio } })
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          msg('speaking-clinic-start-error', 'Could not start the exercise. Please try again.'),
      )
      setBusy(false)
    }
  }

  return (
    <AppDialog
      open={open}
      onClose={busy ? undefined : onClose}
      title={msg('speaking-clinic-new-exercise', 'New speaking exercise')}
    >
      <div className="speaking-clinic-dialog">
        <div className="speaking-clinic-field">
          <span>{msg('speaking-clinic-type', 'Type')}</span>
          <div className="speaking-clinic-themes">
            {TYPES.map(t => (
              <AppButton
                key={t.value}
                size="sm"
                variant={type === t.value ? 'tan' : 'contrast-outline'}
                onClick={() => setType(t.value)}
              >
                {t.label}
                {!t.ready && (
                  <span className="speaking-clinic-soon-tag">
                    {msg('speaking-clinic-soon', 'soon')}
                  </span>
                )}
              </AppButton>
            ))}
          </div>
        </div>

        {type === 'reaction' && (
          <p className="speaking-clinic-subtitle">
            {msg(
              'speaking-clinic-reaction-intro',
              'React to everyday situations, one at a time. Press Next for a new one.',
            )}
          </p>
        )}
        {type === 'opinion' && (
          <p className="speaking-clinic-subtitle">
            {msg(
              'speaking-clinic-opinion-intro',
              'Say what you think about a statement, and why. Press Next for a new one.',
            )}
          </p>
        )}
        {type === 'dialog' && (
          <>
            <div className="speaking-clinic-field">
              <span>{msg('speaking-clinic-theme', 'Theme')}</span>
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
                placeholder={msg('speaking-clinic-custom-theme', '…or describe your own')}
                inputProps={{ maxLength: 200 }}
              />
            </div>

            <label className="speaking-clinic-field">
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
            </label>
          </>
        )}

        {!ready && (
          <p className="speaking-clinic-subtitle">
            {msg('speaking-clinic-type-soon', 'This type is coming soon. Try a Dialog for now.')}
          </p>
        )}
        {error && <p className="speaking-clinic-error">{error}</p>}
        <AppButton variant="contrast" onClick={start} disabled={!ready || busy}>
          {busy ? <Spinner inline /> : msg('speaking-clinic-start', 'Start')}
        </AppButton>
      </div>
    </AppDialog>
  )
}

export default StartDialog
