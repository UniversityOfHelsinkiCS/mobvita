// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl'
import { Box } from '@mui/material'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppTextField from 'Components/ui/AppTextField'
import { renameStory, updateStoryDescription } from 'Utilities/redux/storiesReducer'

// Per-field setup: dialog title, placeholder, save action, length limit, whether empty is allowed.
const FIELDS = {
  title: {
    titleId: 'rename-story',
    placeholderId: 'story-title',
    action: renameStory,
    maxLength: 200,
    allowEmpty: false,
  },
  description: {
    titleId: 'Description',
    placeholderId: 'generate-story-description',
    action: updateStoryDescription,
    maxLength: 1000,
    allowEmpty: true,
  },
}

// Edits a story's title or description; closes without a request when the value is unchanged.
const EditStoryFieldDialog = ({ story, field, initialValue, open, onClose }) => {
  const intl = useIntl()
  const dispatch = useDispatch()
  const config = FIELDS[field]
  const original = initialValue ?? story?.[field] ?? ''
  const [value, setValue] = useState(original)

  useEffect(() => {
    if (open) setValue(original)
  }, [open, original])

  const trimmed = value.trim()
  const unchanged = trimmed === original.trim()
  const invalid = !config.allowEmpty && !trimmed

  // Sends the new value and closes the dialog.
  const handleSubmit = event => {
    event.preventDefault()
    if (invalid || unchanged) {
      onClose()
      return
    }

    dispatch(config.action(story._id, trimmed))
    onClose()
  }

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      title={<FormattedMessage id={config.titleId} />}
      data-cy={`edit-story-${field}-dialog`}
    >
      <form onSubmit={handleSubmit}>
        <AppTextField
          autoFocus
          fullWidth
          multiline={field === 'description'}
          minRows={field === 'description' ? 3 : undefined}
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder={intl.formatMessage({ id: config.placeholderId })}
          inputProps={{ 'data-cy': `edit-story-${field}-input`, maxLength: config.maxLength }}
        />
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75em', mt: '1.5em' }}>
          <AppButton variant="contrast-outline" onClick={onClose}>
            <FormattedMessage id="Cancel" />
          </AppButton>
          <AppButton type="submit" disabled={invalid} data-cy={`edit-story-${field}-save`}>
            <FormattedMessage id="Save" />
          </AppButton>
        </Box>
      </form>
    </AppDialog>
  )
}

export default EditStoryFieldDialog
