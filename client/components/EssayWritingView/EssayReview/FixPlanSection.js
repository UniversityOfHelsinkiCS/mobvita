// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React from 'react'
import AppButton from 'Components/AppButton'
import AppCheckbox from 'Components/ui/AppCheckbox'
import {
  formatChange,
  formatGain,
  formatPercent,
  formatScore,
  getSelectableFixes,
} from './reviewMath'

// A value as a 0–1 bar position; missing values sit at 0.
const clamp = value => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))

// Keeps a marker label inside the bar's width near either end.
const markerEdge = at => (at > 0.85 ? 'end' : at < 0.15 ? 'start' : '')

// A 0–1 bar: current value, the change the ticked fixes make, and labelled ticks underneath.
const Meter = ({
  variant = '',
  label,
  value,
  from,
  to,
  ticks = [],
  startLabel,
  endLabel,
  dataCy,
}) => {
  const current = clamp(from)
  const after = clamp(to)
  return (
    <div className={`essay-review-meter ${variant}`} data-cy={dataCy}>
      <div className="essay-review-meter-heading">
        <span className="essay-review-meter-label">
          <span className="essay-review-meter-dot" aria-hidden="true" />
          {label}
        </span>
        <span className="essay-review-meter-value">{value}</span>
      </div>
      <div
        className="essay-review-meter-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(after * 100)}
      >
        <span className="essay-review-meter-current" style={{ width: `${current * 100}%` }} />
        <span
          className="essay-review-meter-selection"
          style={{
            left: `${Math.min(current, after) * 100}%`,
            width: `${Math.abs(after - current) * 100}%`,
          }}
        />
        {ticks.map(tick => (
          <span
            key={tick.id}
            className={`essay-review-meter-tick ${tick.gold ? '' : 'level'}`}
            style={{ left: `${clamp(tick.at) * 100}%` }}
          />
        ))}
      </div>
      <div className="essay-review-meter-scale">
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>
      {ticks.length > 0 && (
        <div className="essay-review-meter-markers">
          {ticks.map(tick => (
            <span
              key={tick.id}
              className={`essay-review-meter-marker ${tick.gold ? 'gold' : ''} ${markerEdge(
                clamp(tick.at),
              )}`}
              style={{ left: `${clamp(tick.at) * 100}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// One checklist row: pattern gain, or errors removed when there is no pattern score.
const FixRow = ({ fix, checked, onToggle, showGain, names, msg }) => {
  const gain = fix.delta_alone || 0
  return (
    <label className={`essay-review-fix ${checked ? 'selected' : ''}`} data-cy="essay-review-fix">
      <AppCheckbox checked={checked} onChange={() => onToggle(fix.topic)} />
      <span className="essay-review-fix-copy">
        <span className="essay-review-fix-name">{fix.topic}</span>
        <span className="essay-review-fix-detail">
          {msg('essay-review-topic-use', 'your use: {correct} of {uses} correct', {
            correct: fix.correct ?? 0,
            uses: fix.uses ?? 0,
          })}
        </span>
        {!fix.key && (
          <span className="essay-review-compare">
            <span>
              {msg('essay-review-you', 'you {value}', { value: formatPercent(fix.your_accuracy) })}
            </span>
            <span className="essay-review-compare-track" aria-hidden="true">
              <span
                className="essay-review-compare-mark yours"
                style={{ left: `${clamp(fix.your_accuracy) * 100}%` }}
              />
              <span
                className="essay-review-compare-mark"
                style={{ left: `${clamp(fix.level_accuracy) * 100}%` }}
              />
            </span>
            <span>
              {msg('essay-review-level-writers', '{level} writers {value}', {
                level: names.level,
                value: formatPercent(fix.level_accuracy),
              })}
            </span>
          </span>
        )}
      </span>
      {showGain ? (
        <span className={`essay-review-fix-gain ${gain < 0 ? 'negative' : ''}`}>
          <strong>{formatGain(gain)}</strong>
          <span>
            {msg('essay-review-points-towards', 'points towards {level}', { level: names.next })}
          </span>
        </span>
      ) : (
        <span className="essay-review-fix-gain">
          <strong>{`−${fix.errors ?? 0}`}</strong>
          <span>
            {msg('essay-review-errors-unit', '{count, plural, one {error} other {errors}}', {
              count: fix.errors ?? 0,
            })}
          </span>
        </span>
      )}
    </label>
  )
}

// "Pick what to fix": accuracy and pattern bars plus the checklist that moves them.
const FixPlanSection = ({ analytics, names, base, projection, ticked, setTicked, msg }) => {
  const summary = analytics.summary || {}
  const plan = analytics.plan || {}
  const fixes = plan.fixes || []
  const hasPattern = Boolean(plan.available) && Number.isFinite(plan.logit_now)
  const keyFixes = fixes.filter(fix => fix.key)
  const commonFixes = fixes.filter(fix => !fix.key)

  // Tick or untick one topic.
  const toggle = topic =>
    setTicked(current => {
      const next = new Set(current)
      if (next.has(topic)) next.delete(topic)
      else next.add(topic)
      return next
    })
  // Replace the ticks with exactly these fixes.
  const select = list => setTicked(new Set(list.map(fix => fix.topic)))

  // Checklist rows for one group of fixes.
  const rows = list =>
    list.map(fix => (
      <FixRow
        key={fix.topic}
        fix={fix}
        checked={ticked.has(fix.topic)}
        onToggle={toggle}
        showGain={hasPattern}
        names={names}
        msg={msg}
      />
    ))

  const summaryText = projection.topics
    ? [
        msg(
          'essay-review-fix-summary',
          'Fixing {errors, plural, one {# error} other {# errors}} in ' +
            '{topics, plural, one {# topic} other {# topics}} ' +
            'raises your accuracy from {from} to {to}.',
          {
            errors: projection.fixed,
            topics: projection.topics,
            from: formatPercent(base.accuracy),
            to: formatPercent(projection.accuracy),
          },
        ),
        hasPattern
          ? msg(
              'essay-review-fix-summary-pattern',
              'Your pattern goes from {from}% to {to}% like {level}.',
              {
                from: formatScore(base.pattern),
                to: formatScore(projection.pattern),
                level: names.next,
              },
            )
          : '',
      ].join(' ')
    : msg(
        'writing-clinic-nothing-selected',
        'Nothing selected. Select an error type to see its effect.',
      )

  const levels = { level: names.level, next: names.next }
  const commonDescription = !hasPattern
    ? msg('essay-review-common-description-plain', 'Fixing these errors raises your accuracy.')
    : plan.uses_overall
      ? msg(
          'essay-review-common-description',
          'Writers at every level make these errors, so they do not tell {level} and {next} ' +
            'apart. Fixing them still raises your accuracy, and your overall accuracy does ' +
            'count towards {next}. The small bar compares you with {level} writers on that topic.',
          levels,
        )
      : msg(
          'essay-review-common-description-no-overall',
          'Writers at every level make these errors, so they do not tell {level} and {next} ' +
            'apart. Fixing them raises your accuracy but does not change your pattern. ' +
            'The small bar compares you with {level} writers on that topic.',
          levels,
        )

  const noPatternMessage =
    plan.reason === 'top'
      ? msg(
          'essay-review-plan-top',
          'You are already at the highest level, so there is no next level to compare with.',
        )
      : msg(
          'writing-clinic-no-plan',
          'There is not enough reference data to create an improvement plan.',
        )

  return (
    <section className="essay-review-card" data-cy="essay-review-fixes">
      <h2 className="essay-review-card-title">
        {msg('writing-clinic-pick-fixes', 'Pick what to fix')}
      </h2>
      <p className="essay-review-subtitle">
        {msg(
          'writing-clinic-pick-description',
          'Select a combination of errors to see its exact effect on your score.',
        )}
      </p>

      {Number.isFinite(base.accuracy) && (
        <Meter
          dataCy="essay-review-accuracy-bar"
          label={msg('essay-review-your-accuracy', 'Your accuracy')}
          value={formatChange(base.accuracy, projection.accuracy, formatPercent)}
          from={base.accuracy}
          to={projection.accuracy}
          startLabel="0%"
          endLabel="100%"
          ticks={[
            {
              id: 'level',
              at: summary.level_mean_accuracy,
              label: msg('essay-review-level-average', '{level} average', { level: names.level }),
            },
            ...(Number.isFinite(summary.next_mean_accuracy) && names.next
              ? [
                  {
                    id: 'next',
                    gold: true,
                    at: summary.next_mean_accuracy,
                    label: msg('essay-review-level-average', '{level} average', {
                      level: names.next,
                    }),
                  },
                ]
              : []),
          ]}
        />
      )}

      {hasPattern ? (
        <Meter
          variant="pattern"
          dataCy="essay-review-pattern-bar"
          label={msg('writing-clinic-resemblance', 'Similarity to {level} error patterns', {
            level: names.next,
          })}
          value={`${formatChange(base.pattern, projection.pattern, formatScore)}%`}
          from={base.pattern}
          to={projection.pattern}
          startLabel={msg('essay-review-like-level', 'like {level}', { level: names.level })}
          endLabel={msg('essay-review-like-level', 'like {level}', { level: names.next })}
          ticks={[
            {
              id: 'ceiling',
              gold: true,
              at: plan.p_ceiling,
              label: msg('essay-review-all-fixed', 'all errors fixed: {value}%', {
                value: formatScore(plan.p_ceiling),
              }),
            },
          ]}
        />
      ) : (
        <div className="essay-review-note">{noPatternMessage}</div>
      )}
      {hasPattern && (
        <p className="essay-review-meter-note">
          {msg(
            'writing-clinic-similarity-note',
            'This is a similarity score, not a prediction of your next level.',
          )}
        </p>
      )}

      {fixes.length === 0 ? (
        <div className="essay-review-note">
          {msg('essay-review-no-fixes', 'There are no errors to fix in this essay.')}
        </div>
      ) : (
        <>
          <div className="essay-review-selection-actions">
            {keyFixes.length > 0 && (
              <AppButton
                size="sm"
                variant="contrast-outline"
                onClick={() => select(getSelectableFixes(fixes, true))}
                data-cy="essay-review-select-key"
              >
                {msg('essay-review-select-key', 'Select the key topics')}
              </AppButton>
            )}
            <AppButton
              size="sm"
              variant="contrast-outline"
              onClick={() => select(getSelectableFixes(fixes))}
              data-cy="essay-review-select-all"
            >
              {msg('writing-clinic-select-all', 'Select everything')}
            </AppButton>
            <AppButton
              size="sm"
              variant="contrast-outline"
              onClick={() => select([])}
              data-cy="essay-review-clear"
            >
              {msg('writing-clinic-clear', 'Clear')}
            </AppButton>
          </div>

          {keyFixes.length > 0 && (
            <>
              <h3 className="essay-review-group-title key">
                <span className="essay-review-badge">{msg('essay-review-key-badge', 'KEY')}</span>
                {msg('essay-review-key-title', 'What separates {level} from {next}', {
                  level: names.level,
                  next: names.next,
                })}
              </h3>
              <p className="essay-review-subtitle">
                {msg(
                  'essay-review-key-description',
                  '{next} writers get these right much more often than {level} writers. ' +
                    'They move you towards {next} the most.',
                  { level: names.level, next: names.next },
                )}
              </p>
              {rows(keyFixes)}
            </>
          )}

          {commonFixes.length > 0 && (
            <>
              <h3 className="essay-review-group-title">
                {keyFixes.length > 0
                  ? msg('essay-review-common-title', 'Common at every level')
                  : msg('essay-review-your-errors', 'Your errors')}
              </h3>
              <p className="essay-review-subtitle">{commonDescription}</p>
              {rows(commonFixes)}
            </>
          )}

          <div className="essay-review-note" data-cy="essay-review-fix-summary">
            {summaryText}
          </div>
        </>
      )}
    </section>
  )
}

export default FixPlanSection
