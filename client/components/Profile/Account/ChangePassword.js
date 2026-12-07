// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import AppButton from 'Components/AppButton'
import AppTextField from 'Components/ui/AppTextField'
import { useDispatch } from 'react-redux'
import { useIntl, FormattedMessage } from 'react-intl'
import { changePassword } from 'Utilities/redux/userReducer'
import { useCurrentUser } from 'Utilities/common'
import { colors } from 'Assets/mui_theme/designTokens'
import AccountSection from './AccountSection'

// Masked-looking placeholder for the empty password fields.
const PASSWORD_PLACEHOLDER = '***************'

// Reset password section: current password, then the new one twice.
export default function ChangePassword() {
  const intl = useIntl()
  const dispatch = useDispatch()
  const user = useCurrentUser()
  const isAnonymousUser = user.email === 'anonymous_email'

  const [settings, setSettings] = useState({
    newPassword: '',
    newPasswordAgain: '',
    passwordError: false,
    currentPassword: '',
  })

  // Sends the change when both new passwords match; otherwise marks the fields as errors.
  const saveSettings = () => {
    const { newPassword, newPasswordAgain, currentPassword } = settings
    if (newPassword && currentPassword && newPassword === newPasswordAgain) {
      dispatch(changePassword(currentPassword, newPassword))
      setSettings({
        newPassword: '',
        newPasswordAgain: '',
        currentPassword: '',
        passwordError: false,
      })
    } else {
      setSettings({
        ...settings,
        passwordError: true,
      })
    }
  }

  // Stores a field's value under its input name.
  const handleSettingChange = e => {
    const { name, value } = e.target

    setSettings({
      ...settings,
      [name]: value,
    })
  }

  const { newPassword, newPasswordAgain, currentPassword, passwordError } = settings

  // Small muted labels above the fields, as in the design.
  const labelSx = { color: colors.muted, fontSize: 12, fontWeight: 400 }

  return (
    <AccountSection title={intl.formatMessage({ id: 'reset-password' })}>
      <form
        className="account-password-form"
        onSubmit={e => {
          e.preventDefault()
          saveSettings()
        }}
      >
        <AppTextField
          label={`${intl.formatMessage({ id: 'current-password' })}:`}
          labelSx={labelSx}
          type="password"
          placeholder={PASSWORD_PLACEHOLDER}
          name="currentPassword"
          value={currentPassword}
          error={passwordError}
          onChange={handleSettingChange}
        />
        <div className="account-password-new">
          <AppTextField
            label={intl.formatMessage({ id: 'new-password' })}
            labelSx={labelSx}
            type="password"
            placeholder={PASSWORD_PLACEHOLDER}
            name="newPassword"
            value={newPassword}
            error={passwordError}
            onChange={handleSettingChange}
          />
          <AppTextField
            label={intl.formatMessage({ id: 'repeat-password' })}
            labelSx={labelSx}
            type="password"
            placeholder={PASSWORD_PLACEHOLDER}
            name="newPasswordAgain"
            value={newPasswordAgain}
            error={passwordError}
            onChange={handleSettingChange}
          />
        </div>
        <AppButton
          variant="tan"
          block
          data-cy="reset-password"
          type="submit"
          disabled={isAnonymousUser}
        >
          <FormattedMessage id="reset-password" />
        </AppButton>
        {isAnonymousUser && <FormattedMessage id="pw-reset-for-registered-users-only" />}
      </form>
    </AccountSection>
  )
}
