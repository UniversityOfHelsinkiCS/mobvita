// eslint-disable-next-line no-unused-vars
import React, { useState, useEffect } from 'react'
import { useIntl, FormattedMessage } from 'react-intl'
import AppButton from 'Components/AppButton'
import { colors } from 'Assets/mui_theme/designTokens'
import AppDialog from 'Components/ui/AppDialog'
import AppTextField from 'Components/ui/AppTextField'
import { logout, deleteUser } from 'Utilities/redux/userReducer'
import { useDispatch, useSelector } from 'react-redux'
import AccountSection from './AccountSection'

// Delete my account section: the button opens a password-confirmed dialog.
const DeleteAccount = () => {
  const intl = useIntl()
  const [open, setOpen] = useState(false)
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const dispatch = useDispatch()
  const { deleteSuccessful } = useSelector(({ user }) => user)

  useEffect(() => {
    if (deleteSuccessful) {
      dispatch(logout())
    }
  }, [deleteSuccessful])

  const handleAccept = () => {
    dispatch(deleteUser(passwordConfirmation))
  }

  const handleReject = () => {
    setOpen(false)
  }

  return (
    <AccountSection title={intl.formatMessage({ id: 'delete-account' })}>
      <AppButton
        variant="alert"
        block
        onClick={() => setOpen(true)}
        data-cy="delete-account"
        sx={{ color: colors.card }}
      >
        <FormattedMessage id="delete-account" />
      </AppButton>
      <AppDialog
        open={open}
        onClose={() => setOpen(false)}
        title={<FormattedMessage id="delete-account-confirmation" />}
      >
        <div className="mb-nm">
          <FormattedMessage id="delete-account-information" />
        </div>
        <AppTextField
          value={passwordConfirmation}
          type="password"
          onChange={e => setPasswordConfirmation(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <AppButton variant="outline" onClick={() => handleReject()}>
            <FormattedMessage id="Cancel" />
          </AppButton>
          <AppButton
            variant="danger"
            onClick={() => handleAccept()}
            data-cy="confirm-warning-dialog"
          >
            <FormattedMessage id="Confirm" />
          </AppButton>
        </div>
      </AppDialog>
    </AccountSection>
  )
}

export default DeleteAccount
