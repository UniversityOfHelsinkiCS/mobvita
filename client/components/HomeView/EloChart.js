import React from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import { FormattedMessage } from 'react-intl'
import StarBorderIcon from '@mui/icons-material/StarBorder'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import StyleOutlinedIcon from '@mui/icons-material/StyleOutlined'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import { cefrNum2Cefr } from 'Utilities/common'
import AppButton from 'Components/AppButton'
import CustomTooltip from 'Components/CustomTooltip'
import Medal from 'Components/Achievements/Medal'
import { colors } from 'Assets/mui_theme/designTokens'
import './HomeView.scss'

// Ring track; the gridlines use the same colour as `$homeview-progress-track` in HomeView.scss.
const TRACK = '#E4E1D3'

// Format fractional hours as "h:mm" (2.22 → "2:13").
export const formatHM = hours => {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return `${h}:${String(m).padStart(2, '0')}`
}

const MEDAL_TIERS = ['bronze', 'silver', 'gold', 'platinum', 'diamond']

// CEFR badge with an XP-progress ring (progress 0..1).
const CefrRing = ({ cefr, progress }) => {
  const size = 56
  const stroke = 4
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="homeview-progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={TRACK} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.ink}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="homeview-progress-ring-label">{cefr}</div>
    </div>
  )
}

// Lightweight practiced-hours bar chart with 1h/2h gridlines; the chart height is in HomeView.scss.
const HoursBars = ({ weeks }) => {
  const maxHours = Math.max(1, ...weeks.map(w => w.hours))
  const scale = Math.max(2, Math.ceil(maxHours))
  const gridlines = []
  for (let h = 1; h <= scale; h += 1) gridlines.push(h)

  return (
    <div className="homeview-progress-hours">
      {/* y-axis labels + gridlines */}
      <div className="homeview-progress-hours-chart">
        {gridlines.map(h => (
          <div
            key={h}
            className="homeview-progress-hours-gridline"
            style={{ bottom: `${(h / scale) * 100}%` }}
          >
            <span className="homeview-progress-hours-axis-label">{h} h</span>
            <div className="homeview-progress-hours-line" />
          </div>
        ))}
        {/* bars */}
        <div className="homeview-progress-hours-bars">
          {weeks.map(w => (
            <div
              key={w.week}
              title={`${formatHM(w.hours)} · week ${w.week}`}
              className="homeview-progress-hours-bar"
              style={{
                height: `${(w.hours / scale) * 100}%`,
                minHeight: w.hours > 0 ? 8 : 0,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const last = arr => (arr && arr.length ? arr[arr.length - 1] : null)

// The practiced-hours bars with the week numbers under them.
const HoursChart = ({ weeks }) => (
  <div className="homeview-progress-hours-wrap">
    <HoursBars weeks={weeks} />
    <div className="homeview-progress-week-labels">
      <span className="homeview-progress-week-title">
        <FormattedMessage id="Week" />
      </span>
      <div className="homeview-progress-week-numbers">
        {weeks.map(w => (
          <span key={w.week} className="homeview-progress-week-label">
            {w.week}
          </span>
        ))}
      </div>
    </div>
  </div>
)

// The user's last six weeks of practice time, oldest first.
export const recentWeeks = user =>
  (user.weekly_times || [])
    .map(e => ({ week: e.week, hours: e.practice_time || 0 }))
    .reverse()
    .slice(-6)

// Home page progress card: level ring, scores, practiced-hours chart and medals.
const EloChart = ({ width }) => {
  const navigate = useNavigate()
  const user = useSelector(({ user }) => user.data.user)
  const { flashcardHistory, irtExerciseHistory, eloExerciseHistory, daysStreaked } = useSelector(
    state => state.practiceHistory,
  )

  const streak = daysStreaked ?? 0
  const abilityRaw = last(irtExerciseHistory)?.score ?? last(eloExerciseHistory)?.score ?? 0
  const abilityScore = Math.round(abilityRaw * 10) / 10
  const flashcardScore = last(flashcardHistory)?.score ?? 0

  const weeks = recentWeeks(user)
  const latestHours = weeks.length ? weeks[weeks.length - 1].hours : 0

  // Current level: the backend's estimate from exercise history.
  const cefrScore = user.current_proficiency_score ?? user.current_cefr
  const cefr = cefrNum2Cefr(cefrScore) || '—'
  // Latest level test result (#1389): `grade`, an index into `skillLevels` (0 = pre-A1, so a
  // number check, not a truthiness one). Absent until the learner set or tested a level.
  const testCefr = typeof user.grade === 'number' ? cefrNum2Cefr(user.grade) : null

  const level = user.level ?? 0
  const requiredXp = (((level + 1) * 50 - 25) ** 2 - 625) / 100
  const xpProgress = requiredXp > 0 ? (requiredXp - (user.xp_to_next_level ?? 0)) / requiredXp : 0

  const earnedTiers = (user.achievements || []).reduce(
    (acc, a) => {
      MEDAL_TIERS.forEach((tier, i) => {
        if (a.level >= i + 1) acc[tier] += 1
      })
      return acc
    },
    { bronze: 0, silver: 0, gold: 0, platinum: 0, diamond: 0 },
  )
  const medals = MEDAL_TIERS.filter(tier => earnedTiers[tier] > 0)

  return (
    <div className="tour-home-progress homeview-card" style={{ width }}>
      {/* Header: title + CEFR ring */}
      <div className="homeview-progress-header">
        <h2 className="homeview-progress-title">
          <FormattedMessage id="Progress" />
        </h2>
        <CustomTooltip permanent placement="top" keyId="progress-current-level-explanation">
          <div className="homeview-progress-current-level" data-cy="progress-current-level">
            <span className="homeview-progress-current-level-label">
              <FormattedMessage id="progress-current-level" />
            </span>
            <CefrRing cefr={cefr} progress={xpProgress} />
          </div>
        </CustomTooltip>
      </div>

      {/* Streak / ability / flashcard scores */}
      {/* Wraps in a narrow column (sidebar open, phones) instead of running off the card. */}
      <div className="homeview-progress-stats">
        <CustomTooltip permanent placement="top" keyId="progress-streak-explanation">
          <span className="homeview-progress-stat">
            <LocalFireDepartmentIcon />
            {streak}
          </span>
        </CustomTooltip>
        <CustomTooltip permanent placement="top" keyId="progress-ability-explanation">
          <span className="homeview-progress-stat">
            <StarBorderIcon />
            {abilityScore}
          </span>
        </CustomTooltip>
        <CustomTooltip permanent placement="top" keyId="progress-flashcard-explanation">
          <span className="homeview-progress-stat">
            <StyleOutlinedIcon />
            {flashcardScore}
          </span>
        </CustomTooltip>
        {testCefr && (
          <CustomTooltip permanent placement="top" keyId="progress-test-level-explanation">
            <span className="homeview-progress-stat" data-cy="progress-test-level">
              <AssignmentTurnedInOutlinedIcon />
              {testCefr}
            </span>
          </CustomTooltip>
        )}
      </div>

      {/* Practiced hours */}
      <div className="homeview-progress-hours-row">
        <span className="homeview-progress-section-label">
          <FormattedMessage id="Practiced hours" />
        </span>
        <span className="homeview-progress-hours-pill">{formatHM(latestHours)}</span>
      </div>

      <HoursChart weeks={weeks} />

      {/* Achievements */}
      <div className="homeview-progress-achievements">
        <div className="homeview-progress-section-label homeview-progress-achievements-label">
          <FormattedMessage id="Achievements" />
        </div>
        <div className="homeview-progress-medals">
          {medals.length ? (
            medals.map(tier => (
              <div key={tier} className="homeview-progress-medal">
                <Medal medal={tier} />
              </div>
            ))
          ) : (
            <span className="homeview-progress-medals-empty">—</span>
          )}
        </div>
      </div>

      {/* See all stats — `contrast-outline` is this button's look (transparent, ink ring and text),
          and it adds the green hover fill the hand-rolled version had no state for. */}
      <AppButton
        type="button"
        variant="contrast-outline"
        block
        data-cy="see-all-stats"
        onClick={() => navigate('/profile/progress')}
        sx={{ mt: '20px' }}
      >
        <FormattedMessage id="see-all-stats" />
      </AppButton>
    </div>
  )
}

export default EloChart
