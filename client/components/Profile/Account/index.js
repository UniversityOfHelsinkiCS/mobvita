// eslint-disable-next-line no-unused-vars
import React from 'react'
import { useCurrentUser } from 'Utilities/common'
import AccountInfo from './AccountInfo'
import ChangePassword from './ChangePassword'
import DeleteAccount from './DeleteAccount'

// Account tab: email, username, password reset and (registered users) account deletion.
const Account = () => {
  const user = useCurrentUser()
  const isRegisteredUser = user.email !== 'anonymous_email'

  return (
    <div className="profile-section-page">
      <AccountInfo />
      <ChangePassword />
      {isRegisteredUser && <DeleteAccount />}
    </div>
  )
}

export default Account
