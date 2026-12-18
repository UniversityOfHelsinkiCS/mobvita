// Grammar levels come from the language's own lesson groups (Finnish 1.1…4.1, Russian 1…4),
// in order, and are shown to users as 1, 2, 3, …

// The level a topic group belongs to: every 4.x group falls under level 4.
export const grammarLevelOfGroup = group => {
  const name = String(group)
  return name.startsWith('4') ? '4' : name
}

// The language's levels, sorted numerically, e.g. ['1.1', '1.2', …, '4'] or ['1', '2', '3', '4'].
export const grammarLevelsOf = lessons => {
  const levels = new Set(
    (lessons || []).filter(lesson => lesson.group).map(lesson => grammarLevelOfGroup(lesson.group)),
  )
  return [...levels].sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b))
}

// The 1, 2, 3, … number shown for a topic group; a group not in levels keeps its own name.
export const grammarLevelNumber = (levels, group) => {
  const index = levels.indexOf(grammarLevelOfGroup(group))
  return index === -1 ? group : index + 1
}

// First level of the CEFR base level (1–4), else the closest one below it, else the first level.
export const recommendedGrammarLevel = (levels, baseLevel) => {
  const major = level => parseInt(level, 10)
  return (
    levels.find(level => major(level) === baseLevel) ||
    [...levels].reverse().find(level => major(level) < baseLevel) ||
    levels[0] ||
    null
  )
}

// Topic ids under each level, e.g. { '1.1': [...], '4': [...] }.
export const topicIdsByGrammarLevel = lessons =>
  (lessons || []).reduce((groups, lesson) => {
    if (!lesson.group) return groups
    const level = grammarLevelOfGroup(lesson.group)
    if (!groups[level]) groups[level] = []
    lesson.topics.forEach(topic => {
      if (!groups[level].includes(topic)) groups[level].push(topic)
    })
    return groups
  }, {})
