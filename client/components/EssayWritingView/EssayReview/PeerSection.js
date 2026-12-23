// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import AppTabs from 'Components/ui/AppTabs'
import { formatMetric, peerPosition, projectPeerValue } from './reviewMath'

const METRIC_ORDER = ['accuracy', 'errors_frequency', 'correct_frequency', 'uses_frequency']
const GROUPS = Array.from({ length: 10 }, (_, group) => group)
const PER_GROUP = Array.from({ length: 10 }, (_, figure) => figure)

// "Compared with other writers": the student as one of 100 figures, per peer metric.
const PeerSection = ({ peers, names, projection, msg }) => {
  const metrics = peers?.metrics || {}
  const keys = [
    ...METRIC_ORDER.filter(key => metrics[key]),
    ...Object.keys(metrics).filter(key => !METRIC_ORDER.includes(key)),
  ]
  const [selectedKey, setSelectedKey] = useState(null)
  if (!keys.length) return null

  const key = keys.includes(selectedKey) ? selectedKey : keys[0]
  const metric = metrics[key]
  // Tab text: our translation, else the backend's English label.
  const metricLabel = item => msg(`essay-review-metric-${item}`, metrics[item].label || item)
  const value = projectPeerValue(key, metric, projection)
  const position = peerPosition(value, metric)
  const youIndex = position === null ? null : Math.min(99, Math.max(0, Math.round(position)))
  const neutral = metric.better === 'neutral'
  const movedByFixes = projection.topics > 0 && value !== metric.yours
  const deciles = metric.deciles || []
  // A value in the selected metric's unit.
  const format = number => formatMetric(number, metric.unit)

  // The position sentence, worded for whether higher, lower or neither is better.
  const positionSentence = () => {
    const values = {
      percent: <strong key="percent">{Math.round(position)}</strong>,
      level: names.level,
    }
    if (neutral) {
      return msg(
        'essay-review-peer-neutral',
        'You use topics more often than about {percent}% of {level} writers.',
        values,
      )
    }
    if (metric.better === 'lower') {
      return msg(
        'essay-review-peer-fewer-errors',
        'You make fewer errors than about {percent}% of {level} writers.',
        values,
      )
    }
    return msg(
      'essay-review-peer-ahead',
      'You are ahead of about {percent}% of {level} writers.',
      values,
    )
  }

  // The student's own figure, or one of the peers they are ahead of.
  const figureClass = index => {
    if (index === youIndex) return 'you'
    if (!neutral && youIndex !== null && index < youIndex) return 'behind'
    return ''
  }

  return (
    <section className="essay-review-card" data-cy="essay-review-peers">
      <h2 className="essay-review-card-title">
        {msg('writing-clinic-peer-title', 'Compare yourself with other {level} writers', {
          level: names.level,
        })}
      </h2>
      <p className="essay-review-subtitle">
        {msg(
          'essay-review-peer-description',
          'Each figure stands for about 1% of the {count} {level} essays in our reference data, ' +
            'ordered from left to right. Your position is estimated in steps of 10%.',
          { count: peers.cohort_size ?? 0, level: names.level },
        )}
      </p>

      {keys.length > 1 && (
        <div className="essay-review-peer-tabs">
          <AppTabs
            tabs={keys.map(item => ({ value: item, label: metricLabel(item) }))}
            value={key}
            onChange={setSelectedKey}
            size="sm"
          />
        </div>
      )}

      <div className="essay-review-figures" aria-hidden="true">
        {GROUPS.map(group => (
          <div key={group} className="essay-review-figure-group">
            <div className="essay-review-figure-grid">
              {PER_GROUP.map(figure => {
                const index = group * 10 + figure
                return <span key={figure} className={`essay-review-figure ${figureClass(index)}`} />
              })}
            </div>
            <small>{`${group * 10}–${group * 10 + 10}%`}</small>
          </div>
        ))}
      </div>

      {position !== null && (
        <p className="essay-review-peer-sentence" data-cy="essay-review-peer-sentence">
          {positionSentence()}{' '}
          {movedByFixes && (
            <span className="essay-review-peer-hint">
              {msg('essay-review-peer-with-fixes', '(with the selected fixes)')}
            </span>
          )}
        </p>
      )}

      <div className="essay-review-peer-line">
        {msg(
          'essay-review-peer-line',
          '{label}: you {yours} · {level} average {mean} · ' +
            'middle 80% of {level} writers {low}–{high}',
          {
            label: metricLabel(key),
            yours: format(value),
            level: names.level,
            mean: format(metric.mean),
            low: format(deciles[0]),
            high: format(deciles[8]),
          },
        )}
      </div>
    </section>
  )
}

export default PeerSection
