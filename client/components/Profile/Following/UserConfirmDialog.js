// eslint-disable-next-line no-unused-vars
import React from 'react'
import { FormattedMessage } from 'react-intl'
import { Box } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import { colors } from 'Assets/mui_theme/designTokens'
import { leadSx, userDialogProps } from './userDialogStyles'

// Unfollow / unblock confirmation for `user` (null = closed); the orange button runs `onConfirm`.
const UserConfirmDialog = ({ user, onClose, onConfirm, titleId, questionId, confirmLabelId }) => {
  // Runs the action and closes.
  const confirm = () => {
    onConfirm(user)
    onClose()
  }

  return (
    <AppDialog
      open={Boolean(user)}
      onClose={onClose}
      title={<FormattedMessage id={titleId} />}
      {...userDialogProps}
    >
      <Box sx={leadSx}>
        <FormattedMessage id={questionId} />
      </Box>
      <Box sx={{ ...leadSx, mt: '20px', overflowWrap: 'anywhere' }}>{user?.email}</Box>
      <AppButton
        variant="alert"
        block
        onClick={confirm}
        data-cy="confirm-warning-dialog"
        sx={{ mt: '30px', color: colors.card, fontWeight: 500 }}
      >
        <FormattedMessage id={confirmLabelId} />
      </AppButton>
    </AppDialog>
  )
}

export default UserConfirmDialog
