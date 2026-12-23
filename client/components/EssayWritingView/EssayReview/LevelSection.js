// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React from 'react'
import { CEFR_LEVELS, formatChange, formatPercent, getUnknownTopicNames } from './reviewMath'

// One fact card: small label, big value with an optional unit, small detail line.
const Fact = ({ label, value, unit, detail, dataCy }) => (
  <div className="essay-review-fact" data-cy={dataCy}>
    <span>{label}</span>
    <strong>
      {value}
      {unit && <span className="essay-review-fact-unit">{unit}</span>}
    </strong>
    <span>{detail}</span>
  </div>
)

// "Your level": the A1–C2 ladder and the accuracy/error cards, showing ticked fixes as old → new.
const LevelSection = ({ analytics, level, nextLevel, names, base, projection, msg }) => {
  const summary = analytics.summary || {}
  const unknownTopics = getUnknownTopicNames(summary.unknown_topics)
  const correct = Math.max(0, (summary.uses || 0) - projection.errors)

  // Ladder cell style: current level, target level or a straddle between them.
  const levelClass = step => {
    if (analytics.straddle && (step === level || step === nextLevel)) return 'straddle'
    if (step === level) return 'current'
    if (step === nextLevel) return 'target'
    return ''
  }

  // Ladder caption: a straddle pairs the two levels, otherwise "here" and "target".
  const levelCaption = step => {
    if (analytics.straddle && step === level) {
      return msg('essay-review-straddle-between', 'You are between')
    }
    if (analytics.straddle && step === nextLevel) {
      return msg('essay-review-straddle-pair', 'these two')
    }
    if (step === level) return msg('writing-clinic-you-are-here', 'You are here')
    if (step === nextLevel) return msg('writing-clinic-your-target', 'Your target')
    return ' '
  }

  const errorDetail = Number.isFinite(projection.errorsPer100)
    ? `${formatChange(base.errorsPer100, projection.errorsPer100, value =>
        Number.isFinite(value) ? value.toFixed(1) : '–',
      )} ${msg('writing-clinic-per-100-words', 'per 100 words')}`
    : msg('essay-review-errors-in-topics', 'in {count} topics', { count: summary.topics_used ?? 0 })

  const aboveAverage =
    Number.isFinite(projection.accuracy) &&
    Number.isFinite(summary.level_mean_accuracy) &&
    projection.accuracy >= summary.level_mean_accuracy

  return (
    <section className="essay-review-card" data-cy="essay-review-level">
      <h2 className="essay-review-card-title">
        {msg('writing-clinic-current-level', 'Your level right now')}
      </h2>
      <p className="essay-review-subtitle">
        {analytics.straddle
          ? msg('writing-clinic-level-straddle', 'This text is between {lower} and {upper}.', {
              lower: names.level,
              upper: names.next,
            })
          : msg(
              'writing-clinic-level-description',
              'Assessed from the entire text by the CEFR level model.',
            )}
      </p>

      <div className="essay-review-levels">
        {CEFR_LEVELS.map((name, index) => {
          const step = index + 1
          return (
            <div key={name} className={`essay-review-level ${levelClass(step)}`}>
              <strong>{name}</strong>
              <small>{levelCaption(step)}</small>
            </div>
          )
        })}
      </div>

      <div className="essay-review-facts">
        <Fact
          dataCy="essay-review-accuracy"
          label={msg('essay-review-your-accuracy', 'Your accuracy')}
          value={formatChange(base.accuracy, projection.accuracy, formatPercent)}
          detail={
            summary.uses
              ? msg('essay-review-correct-uses', '{correct} of {uses} topic uses correct', {
                  correct,
                  uses: summary.uses,
                })
              : msg('essay-review-no-uses', 'No topics were used')
          }
        />
        <Fact
          dataCy="essay-review-errors"
          label={msg('writing-clinic-errors-found', 'Errors found')}
          value={formatChange(base.errors, projection.errors, String)}
          unit={msg('essay-review-errors-unit', '{count, plural, one {error} other {errors}}', {
            count: projection.errors,
          })}
          detail={errorDetail}
        />
        <Fact
          label={msg('writing-clinic-typical-current', 'Typical at {level}', {
            level: names.level,
          })}
          value={formatPercent(summary.level_mean_accuracy)}
          detail={
            aboveAverage
              ? msg('essay-review-above-average', 'you are above the average')
              : msg('essay-review-below-average', 'you are below the average')
          }
        />
        {nextLevel !== null && (
          <Fact
            label={msg('writing-clinic-typical-target', 'Typical at {level}', {
              level: names.next,
            })}
            value={formatPercent(summary.next_mean_accuracy)}
            detail={msg('essay-review-aiming-for', 'what you are aiming for')}
          />
        )}
      </div>

      {unknownTopics.length > 0 && (
        <div className="essay-review-note warning" data-cy="essay-review-unknown-topics">
          {msg(
            'essay-review-unknown-topics',
            '{count, plural, one {# topic is} other {# topics are}} not in the reference data ' +
              'and {count, plural, one {was} other {were}} left out: {topics}.',
            { count: unknownTopics.length, topics: unknownTopics.join(', ') },
          )}
        </div>
      )}
    </section>
  )
}

export default LevelSection
