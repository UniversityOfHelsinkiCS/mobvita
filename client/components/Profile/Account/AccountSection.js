// eslint-disable-next-line no-unused-vars
import React from 'react'

// One Account-tab block: an optional header like the Settings accordions' and indented content.
const AccountSection = ({ title, children, dataCy }) => (
  <section className="account-section" data-cy={dataCy}>
    {title && <h2 className="profile-page-setting-header account-section-header">{title}</h2>}
    <div className="account-section-content">{children}</div>
  </section>
)

export default AccountSection
