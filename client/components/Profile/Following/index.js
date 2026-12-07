// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl'
import { IconButton } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppIcon from 'Components/ui/AppIcon'
import CustomTooltip from 'Components/CustomTooltip'
import { colors } from 'Assets/mui_theme/designTokens'
import { images } from 'Utilities/common'
import { followUser, blockUser, unfollowUser, unblockUser } from 'Utilities/redux/userReducer'
import AccountSection from '../Account/AccountSection'
import UserEmailsDialog from './UserEmailsDialog'
import UserConfirmDialog from './UserConfirmDialog'

const TitleWithInfo = ({ titleId, infoId }) => (
  <span className="profile-section-title-with-info">
    <FormattedMessage id={titleId} />
    <CustomTooltip title={<FormattedMessage id={infoId} />} placement="top" permanent>
      <span style={{ display: 'inline-flex' }}>
        <AppIcon src={images.infoIcon} size={16} color={colors.muted} />
      </span>
    </CustomTooltip>
  </span>
)

// "username (email)" rows with a remove X each, the empty-state text if none, then the add button.
const UserList = ({ users, dataCy, emptyId, onRemove, removeLabelId, button }) => {
  const intl = useIntl()
  return (
    <>
      {users.length > 0 ? (
        <ul className="profile-user-list" data-cy={dataCy}>
          {users.map(user => (
            <li key={user.uid ?? user.email} data-cy={user.email}>
              <span className="account-section-value">
                {user.username} ({user.email})
              </span>
              <IconButton
                size="small"
                onClick={() => onRemove(user)}
                aria-label={intl.formatMessage({ id: removeLabelId })}
                sx={{ color: colors.ink }}
              >
                <AppIcon src={images.xClose} size={20} color="currentColor" />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="profile-user-list-empty">
          <FormattedMessage id={emptyId} />
        </p>
      )}
      {button}
    </>
  )
}

// Following tab: followed and blocked users, their add dialogs and remove confirmations.
const Following = () => {
  const { friends: followedUsers, blocked } = useSelector(({ user }) => user.data.user)

  const dispatch = useDispatch()

  const [showFollowUserModal, setShowFollowUserModal] = useState(false)
  const [showBlockUserModal, setShowBlockUserModal] = useState(false)

  const [userToUnfollow, setUserToUnfollow] = useState(null)
  const [userToUnblock, setUserToUnblock] = useState(null)

  return (
    <div className="profile-section-page">
      <UserEmailsDialog
        open={showFollowUserModal}
        setOpen={setShowFollowUserModal}
        titleId="add-user-to-follow"
        submitLabelId="Add"
        action={followUser}
        dataCy="follow-user-dialog"
      />
      <UserConfirmDialog
        user={userToUnfollow}
        onClose={() => setUserToUnfollow(null)}
        onConfirm={user => dispatch(unfollowUser(user.uid))}
        titleId="unfollow"
        questionId="unfollow-confirmation-question"
        confirmLabelId="unfollow"
      />

      <UserEmailsDialog
        open={showBlockUserModal}
        setOpen={setShowBlockUserModal}
        titleId="block-a-user"
        submitLabelId="block-user-submit"
        action={blockUser}
        dataCy="block-user-dialog"
      />
      <UserConfirmDialog
        user={userToUnblock}
        onClose={() => setUserToUnblock(null)}
        onConfirm={user => dispatch(unblockUser(user.uid))}
        titleId="unblock"
        questionId="unblock-confirmation-question"
        confirmLabelId="unblock"
      />

      <AccountSection
        title={<TitleWithInfo titleId="followed-users" infoId="following-users-information" />}
      >
        <UserList
          users={followedUsers}
          dataCy="followed-table"
          emptyId="no-followed-users"
          onRemove={setUserToUnfollow}
          removeLabelId="unfollow"
          button={
            <AppButton
              variant="tan"
              block
              data-cy="follow-user-button"
              onClick={() => setShowFollowUserModal(true)}
            >
              <FormattedMessage id="follow-a-user" />
            </AppButton>
          }
        />
      </AccountSection>

      <AccountSection
        title={<TitleWithInfo titleId="blocked-users" infoId="blocking-users-information" />}
      >
        <UserList
          users={blocked}
          dataCy="blocked-table"
          emptyId="no-blocked-users"
          onRemove={setUserToUnblock}
          removeLabelId="unblock"
          button={
            <AppButton
              variant="tan"
              block
              data-cy="block-user-button"
              onClick={() => setShowBlockUserModal(true)}
            >
              <FormattedMessage id="block-a-user" />
            </AppButton>
          }
        />
      </AccountSection>
    </div>
  )
}

export default Following
