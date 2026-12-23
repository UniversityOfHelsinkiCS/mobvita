// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import AppButton from 'Components/AppButton'
import { formatPercent } from './reviewMath'

const VISIBLE_AT_FIRST = 8

// "Structures to try next time": topics next-level writers use more often, in the backend's order.
// "Show all" is only offered when the plan is available.
const TryUsingSection = ({ tryUsing = [], planAvailable, names, msg }) => {
  const [showAll, setShowAll] = useState(false)
  if (!tryUsing.length || !names.next) return null

  const visible = showAll ? tryUsing : tryUsing.slice(0, VISIBLE_AT_FIRST)

  return (
    <section className="essay-review-card" data-cy="essay-review-try-using">
      <h2 className="essay-review-card-title">
        {msg('essay-review-try-title', 'Structures to try next time')}
      </h2>
      <p className="essay-review-subtitle">
        {msg(
          'essay-review-try-description',
          '{next} writers use these more often than {level} writers. Using them correctly is one ' +
            'of the ways {next} writing differs from {level} writing.',
          { level: names.level, next: names.next },
        )}
      </p>
      <ul className="essay-review-try-list">
        {visible.map(item => (
          <li key={item.topic}>
            <span>
              <span className="essay-review-fix-name">{item.topic}</span>
              <span className="essay-review-fix-detail">
                {item.your_uses
                  ? msg(
                      'essay-review-try-used',
                      'used {count, plural, one {# time} other {# times}} in your essay',
                      { count: item.your_uses },
                    )
                  : msg('essay-review-try-not-used', 'not used in your essay')}
              </span>
            </span>
            <span className="essay-review-try-meta">
              {msg('essay-review-try-rates', 'used in {next} of {nextLevel} essays', {
                next: formatPercent(item.next_use_rate),
                nextLevel: names.next,
              })}
              <br />
              {msg('essay-review-try-rates-level', 'and {level} of {currentLevel} essays', {
                level: formatPercent(item.level_use_rate),
                currentLevel: names.level,
              })}
            </span>
          </li>
        ))}
      </ul>
      {planAvailable && tryUsing.length > VISIBLE_AT_FIRST && (
        <AppButton
          className="essay-review-try-more"
          data-cy="essay-review-show-all"
          size="sm"
          variant="contrast-outline"
          onClick={() => setShowAll(current => !current)}
        >
          {showAll
            ? msg('essay-review-show-less', 'Show less')
            : msg('essay-review-show-all', 'Show all {count}', { count: tryUsing.length })}
        </AppButton>
      )}
    </section>
  )
}

export default TryUsingSection
