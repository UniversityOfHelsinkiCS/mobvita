// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl'
import { IconButton } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppIcon from 'Components/ui/AppIcon'
import CustomTooltip from 'Components/CustomTooltip'
import ConfirmationWarning from 'Components/ConfirmationWarning'
import { colors } from 'Assets/mui_theme/designTokens'
import { images, sanitizeHtml } from 'Utilities/common'
import { unfollowUser, unblockUser } from 'Utilities/redux/userReducer'
import AccountSection from '../Account/AccountSection'
import FollowUserModal from './FollowUserModal'
import BlockUserModal from './BlockUserModal'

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

const UserList = ({ users, dataCy, emptyId, onRemove, removeLabelId, button }) => {
  const intl = useIntl()
  return (
    <>
      {users.length > 0 ? (
        <ul className="profile-user-list" data-cy={dataCy}>
          {users.map(user => (
            <li key={user.uid ?? user.email} data-cy={user.email} title={user.username}>
              <span className="account-section-value">{user.email}</span>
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

const Following = () => {
  const { friends: followedUsers, blocked } = useSelector(({ user }) => user.data.user)

  const dispatch = useDispatch()
  const intl = useIntl()

  const [showFollowUserModal, setShowFollowUserModal] = useState(false)
  const [showBlockUserModal, setShowBlockUserModal] = useState(false)

  const [userToUnfollow, setUserToUnfollow] = useState(false)
  const [userToUnblock, setUserToUnblock] = useState(false)

  const remove = () => dispatch(unfollowUser(userToUnfollow.uid))
  const unblock = () => dispatch(unblockUser(userToUnblock.uid))

  // Confirmation text for unfollowing or unblocking the chosen user.
  const getWarningText = action => {
    if (action === 'remove') {
      return intl.formatMessage(
        { id: 'user-unfollow-confirmation' },
        { user: userToUnfollow?.username },
      )
    }
    return intl.formatMessage(
      { id: 'user-unblock-confirmation' },
      { user: userToUnblock?.username },
    )
  }

  return (
    <div className="profile-section-page">
      <FollowUserModal showModal={showFollowUserModal} setShowModal={setShowFollowUserModal} />
      <ConfirmationWarning open={!!userToUnfollow} setOpen={setUserToUnfollow} action={remove}>
        <span dangerouslySetInnerHTML={sanitizeHtml(getWarningText('remove'))} />
      </ConfirmationWarning>

      <BlockUserModal showModal={showBlockUserModal} setShowModal={setShowBlockUserModal} />
      <ConfirmationWarning open={!!userToUnblock} setOpen={setUserToUnblock} action={unblock}>
        <span dangerouslySetInnerHTML={sanitizeHtml(getWarningText('unblock'))} />
      </ConfirmationWarning>

      <AccountSection
        title={<TitleWithInfo titleId="followed-users" infoId="following-users-information" />}
      >
        <UserList
          users={followedUsers}
          dataCy="followed-table"
          emptyId="no-followed-users"
          onRemove={setUserToUnfollow}
          removeLabelId="Remove"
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
          removeLabelId="Remove"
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
