import React from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import { FormattedMessage } from 'react-intl'
import { images } from 'Utilities/common'
import AppButton from 'Components/AppButton'
import AppIcon from 'Components/ui/AppIcon'
import { formatHM, recentWeeks } from './EloChart'
import './HomeView.scss'

// Design heights in px: the tallest bar, and the upper of the two gridlines.
const BARS_HEIGHT = 121
const TOP_LINE = 108

// Bars with always two gridlines, 1 h and 2 h unless a week is too long for that scale.
const MobileHoursChart = ({ weeks }) => {
  const maxHours = Math.max(0, ...weeks.map(w => w.hours))
  const step = Math.max(1, Math.ceil((maxHours * TOP_LINE) / (2 * BARS_HEIGHT)))
  const toPx = hours => (hours / (2 * step)) * TOP_LINE

  return (
    <div className="homeview-hours-chart">
      {[step, 2 * step].map(h => (
        <div key={h} className="homeview-hours-line" style={{ bottom: toPx(h) }}>
          <span className="homeview-hours-line-label">{h} h.</span>
        </div>
      ))}
      <div className="homeview-hours-bars">
        {weeks.map(w => (
          <div
            key={w.week}
            title={`${formatHM(w.hours)} · week ${w.week}`}
            className="homeview-hours-bar"
            style={{ height: toPx(w.hours), minHeight: w.hours > 0 ? 8 : 0 }}
          />
        ))}
      </div>
      <div className="homeview-hours-weeks">
        <span className="homeview-hours-week-title">
          <FormattedMessage id="Week" />
        </span>
        {weeks.map(w => (
          <span key={w.week} className="homeview-hours-week">
            {w.week}
          </span>
        ))}
      </div>
    </div>
  )
}

// Phone home page card: practiced hours per week and the link to all stats.
const PracticedHoursCard = () => {
  const navigate = useNavigate()
  const user = useSelector(({ user }) => user.data.user)

  return (
    <div className="tour-home-progress homeview-hours-card" data-cy="practiced-hours-card">
      <div className="homeview-hours-card-title">
        {/* The file is cropped to its 22px outline; the margin makes it the design's 24px. */}
        <AppIcon src={images.clock} size={22} style={{ margin: 1 }} />
        <FormattedMessage id="Practiced hours" />
      </div>
      <MobileHoursChart weeks={recentWeeks(user)} />
      <AppButton
        type="button"
        variant="contrast-outline"
        block
        data-cy="see-all-stats"
        onClick={() => navigate('/profile/progress')}
        sx={{ mt: '20px', fontWeight: 500 }}
      >
        <FormattedMessage id="see-all-stats" />
      </AppButton>
    </div>
  )
}

export default PracticedHoursCard
