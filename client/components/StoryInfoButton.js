// eslint-disable-next-line no-unused-vars
import React, { useState } from 'react'
import { useSelector } from 'react-redux'
import { useIntl } from 'react-intl'
import AppTooltip from 'Components/ui/AppTooltip'
import AppIconButton from 'Components/ui/AppIconButton'
import StoryInfoDialog from 'Components/LibraryView/StoryInfoDialog'
import { images } from 'Utilities/common'

/**
 * StoryInfoButton — the "i" that opens StoryInfoDialog, for the story views (preview, review,
 * practice). An AppIconButton, like the settings gear beside it (36px, menu-hover tint on hover).
 *
 * The library's story card keeps its own copy of this trigger — that one is absolutely positioned
 * in the card's corner and sized to the card, not to a toolbar row.
 *
 * The dialog's metadata — author, category, date, source URL, difficulty, coverage and correctness
 * — comes from the story LIST payload (`stories.data`). The single-story fetch that drives these
 * views returns a different shape (`difficulty_value` rather than `difficulty`, no percentages), so
 * the list entry for this id is layered over it when one is in the store. Without it the dialog
 * still opens; the rows it cannot fill drop out.
 *
 * Renders nothing without a story, so a caller can mount it before the fetch resolves.
 */
const StoryInfoButton = ({ story, storyId, dataCy = 'story-info-button' }) => {
  const intl = useIntl()
  const [open, setOpen] = useState(false)
  const id = storyId ?? story?._id
  const listEntry = useSelector(({ stories }) =>
    id ? stories.data?.find(entry => String(entry._id) === String(id)) : undefined,
  )

  if (!story) return null

  const fullStory = listEntry ? { ...story, ...listEntry } : story

  return (
    <>
      <AppTooltip keyId="story-info-button" placement="top">
        <AppIconButton
          icon={images.infoIcon}
          label={intl.formatMessage({ id: 'story-info-button' })}
          data-cy={dataCy}
          onClick={() => setOpen(true)}
        />
      </AppTooltip>
      <StoryInfoDialog story={fullStory} open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export default StoryInfoButton
