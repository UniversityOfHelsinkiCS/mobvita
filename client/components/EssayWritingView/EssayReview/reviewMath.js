export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

// CEFR name of a 1–6 level, or '' when unknown.
export const levelName = level => CEFR_LEVELS[level - 1] || ''

// The essay's level 1–6; when `level` isn't numeric, the level below analytics.next_level.
export const getEssayLevel = (level, analytics) => {
  const numeric = Number(level)
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= CEFR_LEVELS.length) return numeric
  if (analytics?.next_level) return analytics.next_level - 1
  return analytics?.plan?.reason === 'top' ? CEFR_LEVELS.length : null
}

// Logistic function: turns the plan's logit into a 0–1 pattern score.
export const sigmoid = value => 1 / (1 + Math.exp(-value))

// A 0–1 share as a whole percent ("93%").
export const formatPercent = value => (Number.isFinite(value) ? `${Math.round(value * 100)}%` : '–')

// A 0–1 pattern score as a percent with one decimal ("30.2").
export const formatScore = value => (Number.isFinite(value) ? (value * 100).toFixed(1) : '–')

// A peer metric value in its unit: '%' is a 0–1 share, 'per100' is already per 100 words.
export const formatMetric = (value, unit) => {
  if (!Number.isFinite(value)) return '–'
  return unit === '%' ? formatPercent(value) : value.toFixed(1)
}

// "old → new" when ticked fixes changed the formatted value, else just the value.
export const formatChange = (from, to, format) => {
  const before = format(from)
  const after = format(to)
  return before === after ? before : `${before} → ${after}`
}

// Unknown topic names worth showing; snake_case markers like other_topics are backend-internal.
export const getUnknownTopicNames = (topics = []) =>
  topics.filter(topic => typeof topic === 'string' && !/^[a-z_]+$/.test(topic))

// Fixes that may be bulk-selected: fixing a counterproductive topic lowers the pattern score.
export const getSelectableFixes = (fixes = [], keyOnly = false) =>
  fixes.filter(fix => !fix.counterproductive && (!keyOnly || fix.key))

// The essay's figures as they would be with the ticked topics' errors fixed.
export const projectFixes = (analytics, tickedTopics) => {
  const summary = analytics?.summary || {}
  const plan = analytics?.plan || {}
  const ticked = (plan.fixes || []).filter(fix => tickedTopics.has(fix.topic))
  const fixed = ticked.reduce((sum, fix) => sum + (fix.errors || 0), 0)
  const uses = summary.uses || 0
  const errors = Math.max(0, (summary.errors || 0) - fixed)
  const words = summary.word_count
  const hasPattern = Boolean(plan.available) && Number.isFinite(plan.logit_now)
  const gain = ticked.reduce((sum, fix) => sum + (fix.logit_gain || 0), 0)

  return {
    fixed,
    topics: ticked.length,
    errors,
    accuracy: ticked.length && uses ? (uses - errors) / uses : (summary.accuracy ?? null),
    errorsPer100: ticked.length && words ? (errors / words) * 100 : (summary.errors_per100 ?? null),
    correctPer100: words ? ((uses - errors) / words) * 100 : null,
    pattern: hasPattern ? (ticked.length ? sigmoid(plan.logit_now + gain) : plan.p_now) : null,
  }
}

// A peer metric's value with the ticked fixes applied; uses per 100 words never changes.
export const projectPeerValue = (key, metric, projection) => {
  if (!projection.topics) return metric.yours
  const projected = {
    accuracy: projection.accuracy,
    errors_frequency: projection.errorsPer100,
    correct_frequency: projection.correctPer100,
  }[key]
  return Number.isFinite(projected) ? projected : metric.yours
}

// A pattern gain in points ("+7.4", "−0.3"); gains too small to show read "<0.1".
export const formatGain = delta => {
  if (!Number.isFinite(delta) || Math.abs(delta) < 0.0005) return '<0.1'
  return `${delta >= 0 ? '+' : '−'}${Math.abs(delta * 100).toFixed(1)}`
}

// Share of peers (5–95) below a value, interpolated between the deciles; ties take their middle.
export const peerShareBelow = (value, deciles = []) => {
  if (!Number.isFinite(value) || deciles.length !== 9) return null
  const tied = deciles
    .map((decile, index) => (Math.abs(decile - value) < 1e-9 ? 10 * (index + 1) : null))
    .filter(share => share !== null)
  if (tied.length) return (Math.min(...tied) - 10 + Math.max(...tied)) / 2 + 5
  if (value < deciles[0]) return 5
  if (value > deciles[8]) return 95
  for (let i = 0; i < 8; i += 1) {
    const low = deciles[i]
    const high = deciles[i + 1]
    if (value <= high) {
      return high > low ? 10 * (i + 1) + (10 * (value - low)) / (high - low) : 10 * (i + 1)
    }
  }
  return 90
}

// Share of peers the value is ahead of, flipped when lower counts as better.
export const peerPosition = (value, metric) => {
  const below = peerShareBelow(value, metric?.deciles)
  if (below === null) return null
  return metric.better === 'lower' ? 100 - below : below
}
