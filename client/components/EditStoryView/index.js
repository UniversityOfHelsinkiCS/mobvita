/* eslint-disable no-nested-ternary */
import React, { useState, useEffect } from 'react'
import { FormattedMessage, useIntl } from 'react-intl'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { useNavigate } from 'react-router'
import {
  getStoryAction,
  renameStory,
  updateStoryDescription,
} from 'Utilities/redux/storiesReducer'
import { editStory, setCustomUpload } from 'Utilities/redux/uploadProgressReducer'
import { setNotification } from 'Utilities/redux/notificationReducer'
import useWindowDimensions from 'Utilities/windowDimensions'
import { Box, Divider } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppTextField from 'Components/ui/AppTextField'
import { colors } from 'Assets/mui_theme/designTokens'
import {
  capitalize,
  learningLanguageSelector,
  STORY_MIN_CHARACTERS,
  STORY_MAX_CHARACTERS,
  useIsDeveloper,
} from 'Utilities/common'
import Spinner from 'Components/Spinner'

// Edits a story's title, description and text and re-uploads it; out-of-limit text can't be saved.
const EditStoryView = ({ match }) => {
  const dispatch = useDispatch()
  const intl = useIntl()
  const navigate = useNavigate()
  const { width } = useWindowDimensions()
  const learningLanguage = useSelector(learningLanguageSelector)
  const { id } = match.params
  const { story, pending } = useSelector(({ stories, locale }) => ({
    story: stories.focused,
    pending: stories.focusedPending,
    locale }), shallowEqual)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [description, setDescription] = useState('')
  const [initDescription, setInitDescription] = useState('')
  const [titleMissing, setTitleMissing] = useState(false)
  const [initTitle, setInitTitle] = useState('')
  const [initContent, setInitContent] = useState('')
  const [modified, setModified] = useState(false)
  const [detailsSaving, setDetailsSaving] = useState(false)
  const bigScreen = width > 700
  const isDeveloper = useIsDeveloper()
  // The library list carries `in_repo`; the focused story may not, so check both.
  const inRepo = useSelector(
    ({ stories }) =>
      Boolean(stories.focused?.in_repo) ||
      Boolean(stories.data?.find(libraryStory => libraryStory._id === id)?.in_repo),
  )
  // #1406: the BE saves a non-developer's repo-story edit as their own copy and reshares it.
  const showRepoEditNotice = inRepo && !isDeveloper

  // Loads (or resets to) the story's saved title, description and text.
  const initialSettings = () => {
    let string = ''
    setTitle(story.title)
    setInitTitle(story.title)
    setDescription(story.description || '')
    setInitDescription(story.description || '')
    for (let i = 0; i < story.paragraph?.length; i++) {
      for (let j = 0; j < story.paragraph[i]?.length; j++) {
        string = string.concat(story.paragraph[i][j].surface)
      }
    }
    setContent(string)
    setInitContent(string)
  }

  const handleTextChange = e => {
    setContent(e.target.value)
  }

  const handleTitleTextChange = e => {
    setTitle(e.target.value)
    if (e.target.value.length < 3) {
      setTitleMissing(true)
    } else {
      setTitleMissing(false)
    }
  }

  // Title / description only: POST /stories/{id}, no re-processing; then the story preview.
  const saveDetails = async () => {
    const requests = []
    if (title.trim() !== initTitle) requests.push(dispatch(renameStory(id, title.trim())))
    if (description.trim() !== initDescription.trim()) {
      requests.push(dispatch(updateStoryDescription(id, description.trim())))
    }
    if (!requests.length) {
      initialSettings()
      return
    }
    setDetailsSaving(true)
    const results = await Promise.all(requests)
    setDetailsSaving(false)
    if (!results.every(Boolean)) return
    dispatch(setNotification('saved', 'success'))
    navigate(`/stories/${id}/preview/`)
  }

  // Unchanged text skips re-processing; non-developers' repo stories still re-upload (as a copy).
  const handleSave = () => {
    if (content === initContent && !showRepoEditNotice) saveDetails()
    else updateStory()
  }

  // Re-uploads the story; title and text go as separate fields, description only when changed.
  const updateStory = () => {
    const newStory = {
      language: capitalize(learningLanguage),
      original_id: id,
      title: title.trim(),
      text: content,
    }
    if (description !== initDescription) newStory.description = description.trim()

    dispatch(editStory(newStory))
    dispatch(setCustomUpload(true))
    dispatch(setNotification('processing-story', 'info'))
  }

  useEffect(() => {
    dispatch(getStoryAction(id, 'preview'))
  }, [])

  useEffect(() => {
    if (content !== initContent || title !== initTitle || description !== initDescription) {
      setModified(true)
    } else {
      setModified(false)
    }
  }, [content, title, description])

  useEffect(() => {
    if (story) {
      initialSettings()
    }
  }, [story])

  const textTooLong = content.length > STORY_MAX_CHARACTERS
  const textTooShort = content.trim().length < STORY_MIN_CHARACTERS
  const submitDisabled = textTooLong || textTooShort || titleMissing || !modified || detailsSaving

  if (!story || pending) {
    return <Spinner fullHeight spinnerColor={colors.ink} size={60} />
  }

  return (
    <div className="cont-tall flex-col space-between">
      <div className="justify-center">
        <Box
          sx={{
            backgroundColor: colors.card,
            color: colors.ink,
            border: `1px solid ${colors.border}`,
            borderRadius: '20px',
            width: '100%',
            maxWidth: 1024,
            mx: 'auto',
            my: '2rem',
            p: { xs: '16px', sm: '24px' },
          }}
        >
          <div className="flex space-between">
            {/* Cancel leaves without saving (back to the library). */}
            <AppButton variant="card" onClick={() => navigate('/library')}>
              <FormattedMessage id="Cancel" />
            </AppButton>
            <AppButton variant="primary" onClick={handleSave} disabled={submitDisabled}>
              <FormattedMessage id="save-story" />
            </AppButton>
          </div>
          <Divider sx={{ my: '1em', borderColor: colors.border }} />
          {showRepoEditNotice && (
            <Box
              data-cy="repo-story-edit-notice"
              sx={{
                backgroundColor: colors.alertSoft,
                color: colors.ink,
                borderRadius: '12px',
                p: '12px 16px',
                mb: '1em',
              }}
            >
              <FormattedMessage id="repo-story-edit-notice" />
            </Box>
          )}
          {/* Label column sized to the longest label; both fields fill the rest of the row. */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr',
              alignItems: 'center',
              columnGap: '.5rem',
              rowGap: '1em',
              my: '1em',
              color: colors.ink,
            }}
          >
            <span style={{ whiteSpace: 'nowrap' }}>
              <FormattedMessage id="story-title" />:
            </span>
            <AppTextField
              value={title}
              onChange={handleTitleTextChange}
              placeholder={intl.formatMessage({ id: 'story-title' })}
            />
            {submitDisabled && (titleMissing || textTooLong || textTooShort) && (
              <Box sx={{ gridColumn: 2, mt: '-0.5em', color: colors.alert }}>
                {titleMissing && (
                  <div>
                    <FormattedMessage id="story-title-validation" />
                  </div>
                )}
                {textTooLong && (
                  <div>
                    <FormattedMessage id="this-text-is-too-long-maximum-50000-characters" />
                  </div>
                )}
                {textTooShort && (
                  <div>
                    <FormattedMessage id="this-text-is-too-short-minimum-200-characters" />
                  </div>
                )}
              </Box>
            )}
            <span style={{ whiteSpace: 'nowrap' }}>
              <FormattedMessage id="Description" />:
            </span>
            <AppTextField
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={intl.formatMessage({ id: 'generate-story-description' })}
              inputProps={{ maxLength: 1000, 'data-cy': 'edit-story-description' }}
            />
          </Box>
          <AppTextField
            multiline
            value={content}
            rows={(story.paragraph?.length ?? 4) * 3}
            onChange={handleTextChange}
            sx={{
              my: '1em',
              // Fixed box that scrolls — 800px with room to spare on a big screen, 20vh on mobile
              // (what the old `.story-text-input` gave). `rows` only keeps MUI on a plain
              // <textarea> instead of the auto-sizing one.
              '& .MuiOutlinedInput-root': {
                height: bigScreen ? '500px' : '20vh',
                alignItems: 'flex-start',
              },
              '& textarea': { height: '100% !important', overflowY: 'auto !important' },
            }}
          />
        </Box>
      </div>
    </div>
  )
}

export default EditStoryView
