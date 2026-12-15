import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Box, Card, IconButton } from '@mui/material'
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { FormattedMessage, useIntl } from 'react-intl'
import FormattedHTMLMessage from 'Components/FormattedHTMLMessage'
import {
  removeStory,
  getAllStories,
  unshareStories,
  storyVisibilityChange,
  setStoryUploadUnfinished,
} from 'Utilities/redux/storiesReducer'
import { callApi } from 'Utilities/apiConnection'
import { getTextStyle, images, learningLanguageSelector, useIsDeveloper } from 'Utilities/common'
import CustomTooltip from 'Components/CustomTooltip'
import ConfirmationWarning from 'Components/ConfirmationWarning'
import ShareStory from 'Components/StoryView/ShareStory'
import StoryDetailsModal from 'Components/StoryView/StoryDetailsModal'
import DifficultyLevel, {
  hasDifficultyLevel,
  difficultyLevelName,
} from 'Components/DifficultyLevel'
import AppProgressBar from 'Components/ui/AppProgressBar'
import AppIcon from 'Components/ui/AppIcon'
import AppTooltip from 'Components/ui/AppTooltip'
import AppTruncatedText from 'Components/ui/AppTruncatedText'
import { colors } from 'Assets/mui_theme/designTokens'
import { cancelControlledStory } from 'Utilities/redux/controlledPracticeReducer'
import StoryInfoDialog from './StoryInfoDialog'
import './LibraryView.scss'

const liveDescriptionCache = {}

// Story card title: opens the details modal and decides which actions it offers.
const StoryTitle = ({
  story,
  description,
  triggerContent,
  setShareModalOpen,
  inGroupLibrary,
  currentGroup,
  libraryShown,
  setConfirmationOpen,
  storyGroupShareInfo,
  handleControlledStoryCancel,
  setSharedStoryVisibility,
  savedLibrarySelection,
}) => {
  const { user, teacherView } = useSelector(({ user }) => user.data)
  const { email: userEmail } = user
  const isControlledStory = !!story?.control_story
  const isDeveloper = useIsDeveloper()
  // Private: own/received stories can be deleted; Group: only the group's teachers can unshare,
  // and in a repo group (#1406) only developers.
  const showDeleteButton =
    libraryShown.private ||
    (libraryShown.group &&
      Boolean(currentGroup?.is_teaching) &&
      (!currentGroup?.is_repo || isDeveloper))
  // A repo group's teachers reshare its stories to their own groups (#1406).
  const sharesFromRepo =
    inGroupLibrary && Boolean(currentGroup?.is_repo && currentGroup?.is_teaching)
  const showShareButton =
    !story.public && (!inGroupLibrary || sharesFromRepo) && userEmail !== 'anonymous_email'
  const showCreateControlStoryButton =
    teacherView && !isControlledStory && story.user === user?.oid && !story.flashcardsOnly
  const showCancelControlStoryButton =
    teacherView && isControlledStory && story.user === user?.oid && !story.flashcardsOnly

  const handleDelete = () => setConfirmationOpen(true)

  return (
    <StoryDetailsModal
      trigger={triggerContent}
      story={story}
      description={description}
      setShareModalOpen={setShareModalOpen}
      showShareButton={showShareButton}
      showDeleteButton={showDeleteButton}
      showCreateControlStoryButton={showCreateControlStoryButton}
      showCancelControlStoryButton={showCancelControlStoryButton}
      handleDelete={handleDelete}
      inGroupLibrary={inGroupLibrary}
      isTeacher={teacherView}
      currentGroup={currentGroup}
      handleControlledStoryCancel={handleControlledStoryCancel}
      hidden={(storyGroupShareInfo && storyGroupShareInfo.hidden) || false}
      setSharedStoryVisibility={setSharedStoryVisibility}
      user={user}
      savedLibrarySelection={savedLibrarySelection}
    />
  )
}

const ShareInfoPopupContent = ({ infoObj }) => {
  return (
    <Box>
      <b>
        <FormattedMessage id="shared-by" />:
      </b>{' '}
      {infoObj?.sender}
      <br />
      {infoObj.message && <>
        <b>
          <FormattedMessage id="message" />:
        </b>{' '}{infoObj.message}
      </>}      
    </Box>
  )
}

// Group icon whose tooltip lists the groups the story is shared with.
const GroupsSharedTo = ({ groups }) => {
  return (
    <CustomTooltip
      placement="top"
      title={
        <Box>
          <FormattedMessage id="shared-with-following-groups" />
          <ul>
            {groups.map(({ group_name: groupName, group_id: id }) => (
              <li key={id}>{groupName}</li>
            ))}
          </ul>
        </Box>
      }
    >
      <AppIcon
        src={images.group}
        size={20}
        color={colors.muted}
        className="library-story-card-meta-icon"
      />
    </CustomTooltip>
  )
}

// One library story: the body opens the actions modal, the corner "i" opens the metadata dialog.
const StoryCard = ({
  story,
  libraryShown,
  selectedGroup,
  savedLibrarySelection,
  draggable = true,
  isDragging = false,
  onDragEnd = () => {},
  onDragStart = () => {},
}) => {
  const dispatch = useDispatch()
  const intl = useIntl()
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [confirmationOpen, setConfirmationOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [processingDescription, setProcessingDescription] = useState(
    () => liveDescriptionCache[story._id] || null,
  )
  const { groups } = useSelector(({ groups }) => groups)
  const userId = useSelector(({ user }) => user.data.user.oid)
  const learningLanguage = useSelector(learningLanguageSelector)
  const isControlledStory = !!story?.control_story
  const currentGroup = groups.find(g => g.group_id === selectedGroup)
  // An empty `groups` array (e.g. after the last unshare) means not shared with any group.
  const sharedToGroups = story.groups?.length > 0
  const inGroupLibrary = libraryShown.group && sharedToGroups
  const showGroupNames = sharedToGroups && libraryShown.private
  const uploadUnfinished = story?.uploadUnfinished
  const isUnderProcessingDescription =
    typeof story?.description === 'string' &&
    story.description.trim().toLowerCase().includes('under processing')
  const shouldPollForLiveDescription =
    uploadUnfinished || (isUnderProcessingDescription && !processingDescription)
  const showProcessingLabel = shouldPollForLiveDescription && !processingDescription
  // The stored description wins once it's real, so an edited one beats a cached generated one.
  const description = (!isUnderProcessingDescription && story.description) || processingDescription
  const commentsOnStory = story?.annotation_count > 0
  const deleteStory = () => dispatch(removeStory(story._id))
  const unshareStory = () => dispatch(unshareStories(selectedGroup, [story._id]))

  useEffect(() => {
    setProcessingDescription(liveDescriptionCache[story._id] || null)
  }, [story._id])

  useEffect(() => {
    if (!shouldPollForLiveDescription) return

    let cancelled = false

    const pollLoadingDescription = async () => {
      try {
        const response = await callApi(`/stories/${story._id}/loading`)
        const data = response?.data || {}
        if (cancelled) return

        const progress = Number(data.progress)
        const isReady = data.exercise_ready || progress === 1
        const generatedDescription = data.story?.description

        if (isReady && generatedDescription) {
          liveDescriptionCache[story._id] = generatedDescription
          setProcessingDescription(generatedDescription)
          dispatch(setStoryUploadUnfinished(false, story._id))
        }
      } catch {
        // Keep polling; intermittent loading endpoint failures should not break the card UI.
      }
    }

    pollLoadingDescription()
    const interval = setInterval(pollLoadingDescription, 5000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [dispatch, shouldPollForLiveDescription, story._id])

  const handleControlledStoryCancel = async () => {
    dispatch(cancelControlledStory(story._id))
    dispatch(
      getAllStories(learningLanguage, {
        sort_by: 'date',
        order: -1,
      }),
    )
  }

  const setSharedStoryVisibility = async (storyId, visibility) => {
    dispatch(storyVisibilityChange(selectedGroup, storyId, visibility))
    dispatch(
      getAllStories(learningLanguage, {
        sort_by: 'date',
        order: -1,
      }),
    )
  }

  const storyGroupShareInfo = libraryShown.group
    ? story.groups.find(g => g?.group_id === currentGroup?.group_id)
    : null

  return (
    <Card
      key={story._id}
      data-cy={`library-story-card-${story._id}`}
      // `--touched`: practised (it shows a progress bar), so it gets the thick green border.
      className={`library-item-card ${
        story?.percent_cov > 0 ? 'library-item-card--touched' : ''
      } ${isControlledStory ? 'card-controlled-story' : ''} ${
        isDragging ? 'library-story-card-dragging' : ''
      } tour-library-story`}
      elevation={0}
      draggable={draggable}
      onDragEnd={onDragEnd}
      onDragStart={event => {
        if (!draggable) return
        onDragStart(story._id, event)
      }}
    >
      <StoryTitle
        story={story}
        description={showProcessingLabel ? null : description}
        setConfirmationOpen={setConfirmationOpen}
        setShareModalOpen={setShareModalOpen}
        inGroupLibrary={inGroupLibrary}
        currentGroup={currentGroup}
        libraryShown={libraryShown}
        storyGroupShareInfo={storyGroupShareInfo}
        handleControlledStoryCancel={handleControlledStoryCancel}
        setSharedStoryVisibility={setSharedStoryVisibility}
        savedLibrarySelection={savedLibrarySelection}
        triggerContent={
          <div
            className="library-story-card-body tour-library-open-story"
            role="button"
            tabIndex={0}
          >
            <div className="library-story-card-head">
              <AppIcon
                src={story.flashcardsOnly ? images.cardsIcon : images.bookOpen}
                color={colors.green}
                className="library-item-icon"
              />
              <div className="library-item-main">
                <div className="library-item-toprow">
                  <AppTruncatedText
                    className="library-item-title"
                    style={getTextStyle(learningLanguage)}
                  >
                    {story.title}
                  </AppTruncatedText>
                </div>
                {(showProcessingLabel || description) && (
                  <div className="library-story-card-description">
                    {showProcessingLabel ? <FormattedMessage id="processing-story" /> : description}
                  </div>
                )}
              </div>
            </div>

            {/* Progress left, status icons right — Figma "Frame 2087326980". */}
            <div className="library-story-card-footer">
              {story?.percent_cov > 0 && (
                <div className="library-story-card-progress">
                  <AppProgressBar
                    data-cy="story-progress-bar"
                    value={story?.percent_cov}
                    height="10px"
                    fillColor={colors.green}
                    trackColor={colors.progressEmpty}
                  />
                </div>
              )}

              <div className="library-story-card-meta">
                {uploadUnfinished && (
                  <CustomTooltip title={<FormattedMessage id="story-not-yet-processed" />}>
                    <HourglassBottomIcon color="warning" fontSize="small" />
                  </CustomTooltip>
                )}
                {libraryShown.group && storyGroupShareInfo?.hidden && (
                  <CustomTooltip title={<FormattedMessage id="group-hidden-story" />}>
                    <VisibilityOffIcon color="error" fontSize="small" />
                  </CustomTooltip>
                )}
                {isControlledStory && (
                  <CustomTooltip title={<FormattedMessage id="control-story" />}>
                    <AppIcon
                      src={images.screwdriverAndWrench}
                      size={20}
                      color={colors.muted}
                      className="library-story-card-meta-icon"
                    />
                  </CustomTooltip>
                )}
                {showGroupNames && <GroupsSharedTo groups={story.groups} />}
                {commentsOnStory && (
                  <CustomTooltip title={<FormattedMessage id="comments-on-story-explanation" />}>
                    <AppIcon
                      src={images.note}
                      size={20}
                      color={colors.muted}
                      className="library-story-card-meta-icon"
                    />
                  </CustomTooltip>
                )}
                {libraryShown.group && (
                  <CustomTooltip title={<ShareInfoPopupContent infoObj={storyGroupShareInfo} />}>
                    <AppIcon
                      src={images.envelope}
                      size={20}
                      color={colors.muted}
                      className="library-story-card-meta-icon"
                    />
                  </CustomTooltip>
                )}
                {!libraryShown.group && story?.sharedwith?.includes(userId) && !story?.public && (
                  <CustomTooltip title={<ShareInfoPopupContent infoObj={story.sharing_info} />}>
                    <AppIcon
                      src={images.envelope}
                      size={20}
                      color={colors.muted}
                      className="library-story-card-meta-icon"
                    />
                  </CustomTooltip>
                )}
                {story?.has_questions && (
                  <CustomTooltip title={<FormattedMessage id="story-card-has-rc-questions" />}>
                    <AppIcon
                      src={images.openBook}
                      size={20}
                      color={colors.muted}
                      className="library-story-card-meta-icon"
                    />
                  </CustomTooltip>
                )}
                {hasDifficultyLevel(story.difficulty) && (
                  <span className="tour-library-stars">
                    {/* The story's own level ("Difficulty level: Easy"), not the list of all three. */}
                    <CustomTooltip
                      title={
                        <FormattedMessage
                          id={`difficulty-level-tooltip-${difficultyLevelName(story.difficulty)}`}
                        />
                      }
                    >
                      <DifficultyLevel difficulty={story.difficulty} />
                    </CustomTooltip>
                  </span>
                )}
              </div>
            </div>
          </div>
        }
      />

      {/* A sibling of the clickable body, so this click never reaches the actions modal. */}
      <AppTooltip keyId="story-info-button" placement="top">
        <IconButton
          className="library-story-card-info-button"
          aria-label={intl.formatMessage({ id: 'story-info-button' })}
          data-cy="library-story-card-info-button"
          onClick={() => setInfoOpen(true)}
        >
          <AppIcon src={images.infoIcon} size={16} color="currentColor" />
        </IconButton>
      </AppTooltip>
      <StoryInfoDialog story={story} open={infoOpen} onClose={() => setInfoOpen(false)} />

      <ShareStory story={story} isOpen={shareModalOpen} setOpen={setShareModalOpen} />
      <ConfirmationWarning
        open={confirmationOpen}
        setOpen={setConfirmationOpen}
        storyId={story._id}
        action={inGroupLibrary ? unshareStory : deleteStory}
        acceptLabel={inGroupLibrary ? <FormattedMessage id="Remove" /> : undefined}
      >
        {inGroupLibrary && currentGroup ? (
          <FormattedHTMLMessage
            id="remove-story-from-group-warning"
            values={{ group: currentGroup.groupName }}
          />
        ) : (
          <FormattedMessage id="story-remove-confirm" />
        )}
      </ConfirmationWarning>
    </Card>
  )
}

export default StoryCard
