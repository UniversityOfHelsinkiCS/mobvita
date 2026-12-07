// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl'
import { IconButton } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppIcon from 'Components/ui/AppIcon'
import AppTextField from 'Components/ui/AppTextField'
import { colors } from 'Assets/mui_theme/designTokens'
import { images } from 'Utilities/common'
import { updateUsername } from 'Utilities/redux/userReducer'
import AccountSection from './AccountSection'

// Email (read-only) and Username sections; the username is edited inline via the edit03 icon.
const AccountInfo = () => {
  const intl = useIntl()
  const { username, email } = useSelector(({ user }) => user.data.user)

  const [editingUser, setEditingUser] = useState(false)
  const [usernameValue, setUsernameValue] = useState(username)

  const dispatch = useDispatch()

  const handleUsernameSave = event => {
    event.preventDefault()
    setEditingUser(false)
    dispatch(updateUsername(usernameValue))
  }

  return (
    <>
      <AccountSection title={<FormattedMessage id="Email" />}>
        <div className="account-section-value">{email}</div>
      </AccountSection>

      <AccountSection title={<FormattedMessage id="username" />}>
        {editingUser ? (
          <form className="account-section-row" onSubmit={handleUsernameSave}>
            <AppTextField
              autoFocus
              value={usernameValue}
              onChange={e => setUsernameValue(e.target.value)}
            />
            <AppButton variant="tan" type="submit">
              <FormattedMessage id="Save" />
            </AppButton>
          </form>
        ) : (
          <div className="account-section-row">
            <span className="account-section-value">{usernameValue}</span>
            <IconButton
              size="small"
              onClick={() => setEditingUser(true)}
              aria-label={intl.formatMessage({ id: 'username' })}
              data-cy="account-edit-username"
              sx={{ color: colors.ink }}
            >
              <AppIcon src={images.edit03} size={22} color="currentColor" />
            </IconButton>
          </div>
        )}
      </AccountSection>
    </>
  )
}

export default AccountInfo
