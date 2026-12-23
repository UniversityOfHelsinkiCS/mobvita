// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useMemo, useState } from 'react'
import { useIntl } from 'react-intl'
import Spinner from 'Components/Spinner'
import { colors } from 'Assets/mui_theme/designTokens'
import LevelSection from './LevelSection'
import FixPlanSection from './FixPlanSection'
import TryUsingSection from './TryUsingSection'
import PeerSection from './PeerSection'
import { getEssayLevel, levelName, projectFixes } from './reviewMath'
import './EssayReview.scss'

const NO_TICKS = new Set()

// Review tab of a saved essay; `status` is 'unsaved' | 'pending' | 'error' | 'missing' | 'ready'.
const EssayReview = ({ status, analytics, level }) => {
  const intl = useIntl()
  // Translated text with its English default.
  const msg = (id, defaultMessage, values) => intl.formatMessage({ id, defaultMessage }, values)

  if (status === 'pending') {
    return (
      <div className="essay-review">
        <div className="essay-review-card essay-review-empty">
          <Spinner size={60} spinnerColor={colors.ink} />
        </div>
      </div>
    )
  }

  if (status !== 'ready') {
    const messages = {
      unsaved: ['essay-review-unsaved', 'Save your essay to see its review.'],
      error: ['something-went-wrong', 'Something went wrong.'],
      missing: [
        'essay-review-missing',
        'This essay has no review yet. Save it again to create one.',
      ],
    }
    const [id, defaultMessage] = messages[status] || messages.missing
    return (
      <div className="essay-review" data-cy="essay-review">
        <div className="essay-review-card essay-review-empty">{msg(id, defaultMessage)}</div>
      </div>
    )
  }

  return <EssayReviewContent analytics={analytics} level={level} msg={msg} />
}

// The loaded review; ticking fixes recalculates every section locally, without an API call.
const EssayReviewContent = ({ analytics, level, msg }) => {
  const [ticked, setTicked] = useState(NO_TICKS)
  const base = useMemo(() => projectFixes(analytics, NO_TICKS), [analytics])
  const projection = useMemo(() => projectFixes(analytics, ticked), [analytics, ticked])

  const levelNumber = getEssayLevel(level, analytics)
  const nextLevel = analytics.next_level ?? null
  const names = {
    level: levelName(levelNumber),
    next: analytics.next_name || levelName(nextLevel),
  }

  return (
    <div className="essay-review" data-cy="essay-review">
      <LevelSection
        analytics={analytics}
        level={levelNumber}
        nextLevel={nextLevel}
        names={names}
        base={base}
        projection={projection}
        msg={msg}
      />
      <FixPlanSection
        analytics={analytics}
        names={names}
        base={base}
        projection={projection}
        ticked={ticked}
        setTicked={setTicked}
        msg={msg}
      />
      <TryUsingSection
        tryUsing={analytics.plan?.try_using}
        planAvailable={Boolean(analytics.plan?.available)}
        names={names}
        msg={msg}
      />
      <PeerSection peers={analytics.peers} names={names} projection={projection} msg={msg} />
    </div>
  )
}

export default EssayReview
