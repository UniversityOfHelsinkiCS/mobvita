import React, { useState } from 'react'
import { useIntl } from 'react-intl'
import Box from '@mui/material/Box'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppIcon from 'Components/ui/AppIcon'
import AppTextField from 'Components/ui/AppTextField'
import {
  dialogActionsSx,
  fieldLabelSx,
  dialogSx,
  pillButtonSx,
  pillOutlineSx,
} from 'Components/ui/sx'
import { images } from 'Utilities/common'
import { colors } from 'Assets/mui_theme/designTokens'

// The library's add-folder tile (a folder card, last in the folder grid) and its dialog.
const AddFolder = ({ existingFolderNames, onAddFolder }) => {
  const intl = useIntl()
  const [open, setOpen] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [error, setError] = useState('')

  const closeDialog = () => {
    setOpen(false)
    setFolderName('')
    setError('')
  }

  const openDialog = e => {
    e.currentTarget.blur()
    setOpen(true)
  }

  const handleSubmit = e => {
    e.preventDefault()
    const trimmedFolderName = folderName.trim()
    if (trimmedFolderName.includes('/')) {
      setError(intl.formatMessage({ id: 'folder-name-invalid' }))
      return
    }
    if (existingFolderNames.includes(trimmedFolderName)) {
      setError(intl.formatMessage({ id: 'folder-name-exists' }))
      return
    }
    onAddFolder(trimmedFolderName)
    closeDialog()
  }

  return (
    <>
      <button
        type="button"
        className="library-folder-card library-folder-card-add"
        onClick={openDialog}
        data-cy="add-folder-button"
      >
        <span className="library-folder-content">
          <AppIcon src={images.folderPlus} size={36} color={colors.folderIconStroke} className="library-folder-icon" />
          <span className="library-folder-name">{intl.formatMessage({ id: 'add-folder' })}</span>
        </span>
      </button>

      <AppDialog
        open={open}
        onClose={closeDialog}
        title={intl.formatMessage({ id: 'add-folder' })}
        maxWidth="md"
        data-cy="add-folder-dialog"
        {...dialogSx(539)}
      >
        <form onSubmit={handleSubmit}>
          <AppTextField
            autoFocus
            label={intl.formatMessage({ id: 'folder-name' })}
            labelSx={fieldLabelSx}
            value={folderName}
            error={Boolean(error)}
            helperText={error}
            onChange={e => {
              setFolderName(e.target.value)
              setError('')
            }}
            inputProps={{ 'data-cy': 'add-folder-name-input' }}
          />
          <Box sx={{ ...dialogActionsSx, mt: '30px' }}>
            <AppButton
              variant="tan-outline"
              sx={pillOutlineSx()}
              onClick={closeDialog}
              data-cy="add-folder-cancel"
            >
              {intl.formatMessage({ id: 'Cancel' })}
            </AppButton>
            <AppButton
              type="submit"
              sx={pillButtonSx()}
              disabled={!folderName.trim()}
              data-cy="add-folder-submit"
            >
              {intl.formatMessage({ id: 'Add' })}
            </AppButton>
          </Box>
        </form>
      </AppDialog>
    </>
  )
}

export default AddFolder
