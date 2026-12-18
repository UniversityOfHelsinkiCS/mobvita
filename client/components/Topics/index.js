// eslint-disable-next-line no-unused-vars
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Accordion, AccordionSummary, AccordionDetails } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import SearchIcon from '@mui/icons-material/Search'
import AppButton from 'Components/AppButton'
import { useIntl, FormattedMessage } from 'react-intl'
import { colors } from 'Assets/mui_theme/designTokens'
import TopicListItem from './TopicListItem'
import { grammarLevelNumber, grammarLevelsOf } from 'Components/Lessons/grammarLevels'

const TOPIC_ROW_DIVIDER = '#E4E1D3'

// Searchable lesson topic list grouped by level; showExamples toggles each topic's "— …" example.
// openSelectedGroups: groups holding selected topics start open, and several groups may stay open.
const Topics = ({
  topicInstance,
  editable,
  setSelectedTopics,
  showPerf,
  note,
  showExamples = true,
  openSelectedGroups = false,
}) => {
  const intl = useIntl()
  const { lessons } = useSelector(({ metadata }) => metadata)
  const { topics } = useSelector(({ lessons }) => lessons)
  const [filteredLessons, setFilteredLessons] = useState(lessons)
  // Names of the expanded level groups (by name, so a search filter doesn't shift them).
  const [openGroups, setOpenGroups] = useState([])
  const openedSelectedRef = useRef(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Numbered from all lessons, not the search-filtered ones, so a search keeps each level's number.
  const grammarLevels = useMemo(() => grammarLevelsOf(lessons), [lessons])

  const lesson2info = lessons.reduce((obj, lesson) => ({ ...obj, [lesson.ID]: lesson }), {})
  const selectedTopicSet = useMemo(
    () => new Set(topicInstance.topic_ids || []),
    [topicInstance.topic_ids],
  )

  useEffect(() => {
    // Filter lessons based on search query
    if (searchQuery) {
      const filtered = lessons.filter(lesson => {
        const lowercaseSearchQuery = searchQuery.toLowerCase()
        const nameMatch = lesson.name.toLowerCase().includes(lowercaseSearchQuery)
        const topicsMatch = lesson.topics.some(topic =>
          topic.toLowerCase().includes(lowercaseSearchQuery),
        )
        return nameMatch || topicsMatch
      })

      setFilteredLessons(filtered)
    } else {
      setFilteredLessons(lessons)
    }
  }, [lessons, searchQuery])

  // The lesson button is on only when every topic in that lesson is checked.
  const isLessonItemSelected = lesson_id => {
    const lessonTopics = Object.prototype.hasOwnProperty.call(lesson2info, lesson_id)
      ? lesson2info[lesson_id].topics
      : []
    if (lessonTopics.length === 0) return false

    return lessonTopics.every(topic => selectedTopicSet.has(topic))
  }

  // Shows the weakest topic score for the whole lesson card.
  const calculateLowestScore = topics => {
    if (topics.length === 0) {
      return { score: 0, correct: 0, total: 0 }
    }

    const { score, correct, total } = topics.reduce(
      (lowest, topic) => {
        const currentScore = topic.correct / topic.total
        if (currentScore < lowest.score) {
          return { score: currentScore, correct: topic.correct, total: topic.total }
        }
        return lowest
      },
      {
        score: topics[0].correct / topics[0].total,
        correct: topics[0].correct,
        total: topics[0].total,
      },
    )

    return { score, correct, total }
  }

  const lessonGroups =
    (filteredLessons &&
      filteredLessons.reduce((x, y) => {
        ;(x[y.group] = x[y.group] || []).push(y)
        return x
      }, {})) ||
    {}

  // Once lessons are loaded, open every group that already holds a selected topic.
  useEffect(() => {
    if (!openSelectedGroups || openedSelectedRef.current || !lessons?.length) return
    openedSelectedRef.current = true
    const groups = lessons
      .filter(lesson => lesson.topics?.some(topic => selectedTopicSet.has(topic)))
      .map(lesson => lesson.group)
    setOpenGroups([...new Set(groups)])
  }, [lessons, openSelectedGroups])

  // Opens/closes a group; without openSelectedGroups opening one closes the others (as before).
  const toggleGroup = group =>
    setOpenGroups(current => {
      if (current.includes(group)) return current.filter(name => name !== group)
      return openSelectedGroups ? [...current, group] : [group]
    })

  const handleSearchChange = event => {
    setSearchQuery(event.target.value)
  }

  // Checks or unchecks one topic id everywhere it appears.
  const toggleTopic = topicId => {
    const newTopicIds = new Set(topicInstance.topic_ids || [])

    if (newTopicIds.has(topicId)) {
      newTopicIds.delete(topicId)
    } else {
      newTopicIds.add(topicId)
    }

    setSelectedTopics(Array.from(newTopicIds))
  }

  // Checks every topic id inside one lesson card.
  const includeLesson = LessonId => {
    const lessonTopics = Object.prototype.hasOwnProperty.call(lesson2info, LessonId)
      ? lesson2info[LessonId].topics
      : []

    const newTopicIds = new Set(topicInstance.topic_ids || [])
    lessonTopics.forEach(topic => newTopicIds.add(topic))

    setSelectedTopics(Array.from(newTopicIds))
  }

  // Unchecks every topic id inside one lesson card.
  const excludeLesson = LessonId => {
    const lessonTopics = Object.prototype.hasOwnProperty.call(lesson2info, LessonId)
      ? lesson2info[LessonId].topics
      : []

    const nextTopicIds = (topicInstance.topic_ids || []).filter(id => !lessonTopics.includes(id))

    setSelectedTopics(nextTopicIds)
  }

  // Clears all checked topics.
  const excludeAllTopics = () => {
    setSelectedTopics([])
  }

  // Builds one visible lesson card.
  const rowRenderer = ({ key, lesson_obj, style }) => {
    if (!lesson_obj) return null

    const lowestScore = calculateLowestScore(
      topics.filter(topic => lesson_obj.topics && lesson_obj.topics?.includes(topic.topic_id)),
    )
    lesson_obj.correct = lowestScore.correct
    lesson_obj.total = lowestScore.total
    return (
      <div key={key} style={{ ...style, marginBottom: '1.5em' }}>
        <TopicListItem
          lesson={lesson_obj}
          lesson_instance={topicInstance}
          selected={isLessonItemSelected(lesson_obj.ID)}
          toggleTopic={toggleTopic}
          includeLesson={includeLesson}
          excludeLesson={excludeLesson}
          disabled={!editable}
          showPerf={showPerf}
          showExamples={showExamples}
        />
      </div>
    )
  }

  return (
    <div style={{ paddingBottom: '2em' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.0rem' }}>
        <AppButton
          variant="card"
          disabled={
            topicInstance.instancePending ||
            !topicInstance.topic_ids ||
            topicInstance.topic_ids.length === 0 ||
            !editable
          }
          style={{
            cursor: topicInstance.instancePending || !editable ? 'not-allowed' : 'pointer',
          }}
          sx={{ flexShrink: 0, gap: '8px', '& svg': { fontSize: 20 } }}
          onClick={() => excludeAllTopics()}
        >
          <DeleteOutlineIcon />
          <FormattedMessage id="clear-all" defaultMessage="Clear All" />
        </AppButton>

        <div style={{ position: 'relative', flex: 1 }}>
          <SearchIcon
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: colors.muted,
              fontSize: 20,
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder={intl.formatMessage({ id: 'Search lessons / topics ...' })}
            value={searchQuery}
            onChange={handleSearchChange}
            style={{
              width: '100%',
              padding: '9px 16px 9px 42px',
              borderRadius: '999px',
              border: `1px solid ${colors.border}`,
              outline: 'none',
              fontSize: '16px',
              color: colors.ink,
              background: 'transparent',
            }}
          />
        </div>
      </div>

      {note && (
        <div
          style={{
            color: '#664d03',
            textAlign: 'center',
            fontWeight: 600,
            marginBottom: '10px',
            padding: '8px 12px',
            borderRadius: '8px',
            backgroundColor: '#fff3cd',
            border: '1px solid #ffecb5',
          }}
        >
          {note}
        </div>
      )}

      {lessonGroups && (
        <div style={{ background: 'transparent', borderRadius: 12, overflow: 'hidden' }}>
          {Object.keys(lessonGroups)
            .sort()
            .map(group => (
              <Accordion
                key={`lesson-group-${group}`}
                expanded={openGroups.includes(group)}
                onChange={() => toggleGroup(group)}
                disableGutters
                elevation={0}
                sx={{
                  backgroundColor: 'transparent',
                  '&:before': { display: 'none' },
                  borderBottom: `1px solid ${TOPIC_ROW_DIVIDER}`,
                  '&:last-of-type': { borderBottom: 'none' },
                }}
              >
                <AccordionSummary
                  className="tour-lesson-level-title"
                  expandIcon={<ExpandMoreIcon />}
                >
                  <h4 className="tour-lesson-topic-item" style={{ margin: 0 }}>
                    {/* Numbered 1–7 like the lesson setup's level buttons. */}
                    <FormattedMessage
                      id="lesson-group"
                      values={{ group: grammarLevelNumber(grammarLevels, group) }}
                    />
                  </h4>
                </AccordionSummary>
                <AccordionDetails>
                  {lessonGroups[group].map(lesson =>
                    rowRenderer({
                      key: `lesson-${lesson.ID}`,
                      lesson_obj: lesson,
                      style: {},
                    }),
                  )}
                </AccordionDetails>
              </Accordion>
            ))}
        </div>
      )}
    </div>
  )
}

export default Topics
