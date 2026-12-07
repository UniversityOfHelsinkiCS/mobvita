// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { FormattedMessage, useIntl } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { Box } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppTextField from 'Components/ui/AppTextField'
import { colors } from 'Assets/mui_theme/designTokens'
import { formatEmailList } from 'Utilities/common'
import { leadSx, userDialogProps } from './userDialogStyles'

// Follow / block dialog: space-separated e-mails dispatched with `action`; own e-mail refused.
const UserEmailsDialog = ({ open, setOpen, titleId, submitLabelId, action, dataCy }) => {
  const intl = useIntl()
  const dispatch = useDispatch()
  const ownEmail = useSelector(({ user }) => user.data.user.email)
  const [emails, setEmails] = useState('')
  const [showSelfAddWarning, setShowSelfAddWarning] = useState(false)

  // Closes and forgets the typed e-mails and the warning.
  const close = () => {
    setOpen(false)
    setEmails('')
    setShowSelfAddWarning(false)
  }

  // Sends the list unless it contains the user's own e-mail.
  const submit = event => {
    event.preventDefault()
    const list = formatEmailList(emails)
    if (list.includes(ownEmail)) {
      setShowSelfAddWarning(true)
      return
    }
    dispatch(action(list))
    close()
  }

  return (
    <AppDialog
      open={open}
      onClose={close}
      title={<FormattedMessage id={titleId} />}
      data-cy={dataCy}
      {...userDialogProps}
    >
      <form className="group-form" onSubmit={submit}>
        <Box sx={{ ...leadSx, mb: '30px' }}>
          <FormattedMessage id="enter-email-address" />{' '}
          <FormattedMessage id="multiple-emails-separated-by-space" />
        </Box>
        <AppTextField
          autoFocus
          label={intl.formatMessage({ id: 'users-label' })}
          labelSx={{ color: colors.muted, fontWeight: 400, pl: '10px' }}
          placeholder={intl.formatMessage({ id: 'enter-emails-placeholder' })}
          value={emails}
          onChange={e => setEmails(e.target.value)}
          error={showSelfAddWarning}
          inputProps={{ 'data-cy': 'user-emails-input' }}
        />
        {showSelfAddWarning && (
          <Box sx={{ color: colors.error, mt: '8px' }}>
            <FormattedMessage id="you-cannot-add-yourself" />
          </Box>
        )}
        <AppButton
          variant="tan"
          block
          type="submit"
          disabled={!emails.trim()}
          sx={{ mt: '30px', fontWeight: 500 }}
        >
          <FormattedMessage id={submitLabelId} />
        </AppButton>
      </form>
    </AppDialog>
  )
}

export default UserEmailsDialog
