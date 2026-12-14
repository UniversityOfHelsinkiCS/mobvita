// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from 'react'
import { FormattedMessage } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppTextField from 'Components/ui/AppTextField'
import { updateGroupDetails } from 'Utilities/redux/groupsReducer'

const FIELD_SPACING = { mt: '0.5em', mb: '1.5em' }

// Dialog to rename a group and edit its description; opens filled with the current values.
const EditGroupModal = ({ open, setOpen, groupId, groupName, description }) => {
  const dispatch = useDispatch()
  const pending = useSelector(({ groups }) => groups.pending)
  const [name, setName] = useState(groupName || '')
  const [text, setText] = useState(description || '')

  // Each opening starts from the group's current name and description.
  useEffect(() => {
    if (!open) return
    setName(groupName || '')
    setText(description || '')
  }, [open, groupName, description])

  const trimmedName = name.trim()
  const unchanged = trimmedName === (groupName || '') && text.trim() === (description || '').trim()

  // Sends only the name and description; the dialog closes right away, like the other group forms.
  const handleSubmit = event => {
    event.preventDefault()
    if (!trimmedName || unchanged) return
    dispatch(updateGroupDetails(groupId, trimmedName, text.trim()))
    setOpen(false)
  }

  return (
    <AppDialog
      open={open}
      onClose={() => setOpen(false)}
      title={<FormattedMessage id="edit-group" />}
    >
      <form className="group-form" data-cy="edit-group-form" onSubmit={handleSubmit}>
        <span className="sm-label">
          <FormattedMessage id="name-of-group" />
        </span>
        <AppTextField
          sx={FIELD_SPACING}
          inputProps={{ 'data-cy': 'edit-group-name' }}
          value={name}
          onChange={e => setName(e.target.value)}
          autoFocus
        />
        <span className="sm-label">
          <FormattedMessage id="Description" />
        </span>
        <AppTextField
          multiline
          rows={3}
          sx={FIELD_SPACING}
          inputProps={{ 'data-cy': 'edit-group-description' }}
          value={text}
          onChange={e => setText(e.target.value)}
        />
        <AppButton type="submit" disabled={!trimmedName || unchanged || pending}>
          <FormattedMessage id="Save" />
        </AppButton>
      </form>
    </AppDialog>
  )
}

export default EditGroupModal
