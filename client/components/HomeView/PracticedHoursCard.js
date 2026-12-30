import React from 'react'
import { useSelector } from 'react-redux'
import { FormattedMessage } from 'react-intl'
import { images } from 'Utilities/common'
import AppIcon from 'Components/ui/AppIcon'
import { HoursChart, recentWeeks } from './EloChart'
import './HomeView.scss'

// Phone home page card: only the practiced-hours chart of the desktop progress card.
const PracticedHoursCard = () => {
  const user = useSelector(({ user }) => user.data.user)

  return (
    <div className="tour-home-progress homeview-hours-card" data-cy="practiced-hours-card">
      <div className="homeview-hours-card-title">
        {/* The file is cropped to its 22px outline; the margin makes it the design's 24px. */}
        <AppIcon src={images.clock} size={22} style={{ margin: 1 }} />
        <FormattedMessage id="Practiced hours" />
      </div>
      <HoursChart weeks={recentWeeks(user)} />
    </div>
  )
}

export default PracticedHoursCard
