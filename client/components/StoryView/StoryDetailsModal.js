import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Box, CircularProgress, Divider, IconButton } from '@mui/material'
import IosShareOutlinedIcon from '@mui/icons-material/IosShareOutlined'
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import { colors } from 'Assets/mui_theme/designTokens'
import AppButton from 'Components/AppButton'
import AppDialog from 'Components/ui/AppDialog'
import AppIcon from 'Components/ui/AppIcon'
import AppTruncatedText from 'Components/ui/AppTruncatedText'
import CustomTooltip from 'Components/CustomTooltip'
import { Link } from 'react-router'
import { FormattedMessage, useIntl } from 'react-intl'
import { ACCESS, images, useHasAccess, useIsAnonymous, useIsDeveloper } from 'Utilities/common'
import { getStoryLoadingProgress } from 'Utilities/redux/storiesReducer'
import { TERMINOLOGY, TERMINOLOGY_DEFAULT_MODE } from 'Components/Flashcards/terminology'
import useCopyStories from 'Components/LibraryView/useCopyStories'
import EditStoryFieldDialog from './EditStoryFieldDialog'

const EMPTY_LOADING_PROGRESS = {}

// Small edit03 icon button shown right of the dialog's title and description.
const EditFieldButton = ({ labelId, dataCy, onClick }) => {
  const intl = useIntl()
  return (
    <IconButton
      size="small"
      onClick={onClick}
      aria-label={intl.formatMessage({ id: labelId })}
      data-cy={dataCy}
      // Negative vertical margin: the click padding stays but doesn't make the row taller.
      sx={{ flexShrink: 0, my: '-5px', color: colors.ink }}
    >
      <AppIcon src={images.edit03} size={18} color="currentColor" />
    </IconButton>
  )
}

// Full-width green action pill (icon + label) in a Link and/or explaining tooltip; disabled
// ones drop the fill and grey both label and icon.
const ActionPill = ({ to, onClick, icon, labelId, disabled, variant = 'transparent', hover = 'tan', className, dataCy, tooltipId }) => {
  // AppIcon paints ink by default; currentColor lets it grey out with the label.
  const pillIcon =
    icon?.type === AppIcon ? React.cloneElement(icon, { color: 'currentColor' }) : icon
  const button = (
    <AppButton
      variant={variant}
      hover={hover}
      block
      disabled={disabled}
      onClick={onClick}
      className={className}
      data-cy={dataCy}
      sx={{
        justifyContent: 'flex-start',
        gap: '0.75em',
        px: '1.1em',
        py: '0.55em',
        whiteSpace: 'nowrap',
        '& > svg': { flexShrink: 0 },
        '&.Mui-disabled': { backgroundColor: 'transparent' },
      }}
    >
      {pillIcon}
      <FormattedMessage id={labelId} />
    </AppButton>
  )

  const content =
    to && !disabled ? (
      <Link to={to} style={{ display: 'block', width: '100%' }}>
        {button}
      </Link>
    ) : (
      button
    )

  if (tooltipId && disabled) {
    return (
      <CustomTooltip keyId={tooltipId} permanent>
        <span style={{ display: 'block', width: '100%' }}>{content}</span>
      </CustomTooltip>
    )
  }

  return content
}

// Story actions dialog opened from a library card: practice, flashcards, terminology, manage.
const StoryDetailsModal = ({
  trigger,
  story,
  description,
  setShareModalOpen,
  showShareButton,
  showDeleteButton,
  showCreateControlStoryButton,
  showCancelControlStoryButton,
  handleDelete,
  inGroupLibrary,
  isTeacher,
  currentGroup,
  handleControlledStoryCancel,
  hidden,
  setSharedStoryVisibility,
  user,
  savedLibrarySelection,
}) => {
  const dispatch = useDispatch()
  const [isModalOpen, setIsModalOpen] = useState(false)
  // Inline edit dialog: which field ('title' | 'description') and whether it's open. Kept apart so
  // the field doesn't flip back mid close-animation.
  const [editField, setEditField] = useState('title')
  const [editOpen, setEditOpen] = useState(false)
  // Opens the inline edit dialog for one story field.
  const openEdit = field => {
    setEditField(field)
    setEditOpen(true)
  }
  const isAnonymous = useIsAnonymous()
  const { copyStories, copying } = useCopyStories()
  const isOwner = story.user === user?.oid
  const isDeveloper = useIsDeveloper()
  const repoLocked = inGroupLibrary && Boolean(currentGroup?.is_repo) && !isDeveloper
  // Flashcards-only stories have no text: no text edit, copy, compete, crossword or RC.
  // Rename/description still work (they save via the flashcards pack endpoint).
  const isFlashcardOnly = Boolean(story.flashcardsOnly)
  const mayEdit = (isOwner || (inGroupLibrary && Boolean(currentGroup?.is_teaching))) && !repoLocked
  const canEdit = mayEdit && !isFlashcardOnly
  const canRename = mayEdit && (isDeveloper || !story.in_repo)
  const canToggleVisibility = inGroupLibrary && isTeacher && !repoLocked
  const canCopy = !isOwner && !isAnonymous && !isFlashcardOnly
  const storyLoadingProgress = useSelector(
    ({ stories }) => stories.loadingProgress?.[story?._id] || EMPTY_LOADING_PROGRESS
  )
  const { title } = story

  const enableOnlyPractice = inGroupLibrary && !currentGroup?.is_teaching && story?.control_story

  const hadQuestions = Boolean(story?.has_questions)
  const rawLoadingProgress = Number(storyLoadingProgress.progress)
  const loadingProgressValue = Number.isFinite(rawLoadingProgress) ? rawLoadingProgress : 0
  const hasProcessingSignal =
    storyLoadingProgress.progress !== undefined || storyLoadingProgress.exercise_ready !== undefined
  const loadingReady =
    storyLoadingProgress.exercise_ready === true ||
    (Number.isFinite(loadingProgressValue) && loadingProgressValue >= 1)
  const disableDeleteButton =
    Boolean(story?.uploadUnfinished) || (hasProcessingSignal && !loadingReady)

  useEffect(() => {
    if (!isModalOpen || !showDeleteButton || !story?._id) return

    const shouldPoll = Boolean(story?.uploadUnfinished) || hasProcessingSignal
    if (!shouldPoll) return

    dispatch(getStoryLoadingProgress(story._id))
    if (loadingReady) return

    const interval = setInterval(() => {
      dispatch(getStoryLoadingProgress(story._id))
    }, 2000)

    return () => clearInterval(interval)
  }, [
    dispatch,
    hasProcessingSignal,
    isModalOpen,
    loadingReady,
    showDeleteButton,
    story?._id,
    story?.uploadUnfinished,
  ])

  const triggerEl = trigger
    ? React.cloneElement(trigger, { onClick: () => setIsModalOpen(true) })
    : null

  const deleteButton = (
    <AppButton
      variant="danger"
      data-cy="story-detail-modal-delete-button"
      onClick={handleDelete}
      disabled={disableDeleteButton}
      sx={{
        gap: '0.5em',
        whiteSpace: 'nowrap',
        backgroundColor: colors.alert,
        color: '#fff',
        '&:hover': { backgroundColor: colors.alertHover },
      }}
    >
      {/* currentColor: white on the alert fill, grey with the label when disabled. */}
      <AppIcon src={images.trash03} size={24} color="currentColor" />
      <FormattedMessage id={inGroupLibrary ? 'Remove' : 'Delete'} />
    </AppButton>
  )

  // The teacher preview/review block and the controlled-story / reading-comprehension management rows.
  const showTeacherActions = !enableOnlyPractice && !story.flashcardsOnly && isTeacher
  // Authoring a tailored story or a set of reading-comprehension questions is high-access only.
  // Editing or cancelling one that already exists is not affected.
  const canAuthorExercises = useHasAccess(ACCESS.HIGH)
  const showCreateControlStory = showCreateControlStoryButton && canAuthorExercises
  const showReadingComprehension =
    isTeacher && savedLibrarySelection === 'private' && canAuthorExercises && !isFlashcardOnly
  const showManagementPills =
    showCreateControlStory || showReadingComprehension || showCancelControlStoryButton
  const showManageRow =
    showShareButton || canEdit || canCopy || canToggleVisibility || showDeleteButton

  return (
    <>
      {triggerEl}
      <AppDialog
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidth="xs"
        title={
          <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span className="library-dialog-title" style={{ minWidth: 0 }}>
              {title}
            </span>
            {canRename && (
              <EditFieldButton
                labelId="rename-story"
                dataCy="story-edit-title"
                onClick={() => openEdit('title')}
              />
            )}
          </Box>
        }
        // Same muted one-line description as StoryInfoDialog; hover shows it in full when cut.
        subtitle={
          (description || canRename) && (
            <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {description ? (
                <AppTruncatedText
                  data-cy="story-actions-description"
                  placement="bottom-start"
                  maxWidth={480}
                  style={{
                    flex: '0 1 auto',
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {description}
                </AppTruncatedText>
              ) : (
                // No description yet: a faded placeholder so the edit button has a label.
                <span style={{ fontStyle: 'italic', opacity: 0.7 }}>
                  <FormattedMessage id="generate-story-description" />
                </span>
              )}
              {canRename && (
                <EditFieldButton
                  labelId="Description"
                  dataCy="story-edit-description"
                  onClick={() => openEdit('description')}
                />
              )}
            </Box>
          )
        }
        // 2px title→description gap, same as the library story card (.library-item-main).
        subtitleSx={{ mt: '2px', fontSize: 14, lineHeight: 1.2, color: colors.muted, minWidth: 0 }}
        sx={{
          // 530px content + 60px padding on each side = 650px paper, so the bottom
          // Share/Edit/Delete row fits on one line even with the longer Russian labels; anything
          // still too long wraps via the row's flexWrap rather than overflowing.
          '& .MuiDialog-paper': { width: 650, maxWidth: 650 },
          // 30px between the header and the first button group. MUI zeroes DialogContent's
          // top padding after a DialogTitle, so the gap lives on the title's bottom padding.
          '& .MuiDialogTitle-root': { padding: '40px 60px 20px 60px' },
          '& .MuiDialogContent-root': { padding: '0 60px 40px 60px' },
        }}
      >
        {/* Lines between groups, 20px each side; a line shares its group's condition, so a hidden
            group leaves none. Pills within a group keep their 0.75em spacing. */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Group 1 — learning actions */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.75em' }}>
            {/* Student */}
            {!isTeacher && !story.flashcardsOnly && (
              <ActionPill
                className="story-detail-modal-action-button tour-library-practice-or-preview"
                to={`/stories/${story._id}/${story.percent_cov > 0 ? 'review' : 'preview'}`}
                icon={<AppIcon src={images.bookOpen} size={24} />}
                labelId="practice"
              />
            )}
            {!enableOnlyPractice && !isTeacher && (
              <ActionPill
                to={`/flashcards/fillin/story/${story._id}/`}
                icon={<AppIcon src={images.cardsIcon} size={24} />}
                labelId="Flashcards"
                disabled={story.flashcard_count === 0}
                tooltipId={
                  story.flashcard_count === 0 ? 'disabled-flashcard-btn-explanation' : undefined
                }
              />
            )}
            {!enableOnlyPractice && !isTeacher && story.terminology_count > 0 && (
              <ActionPill
                to={`/flashcards/${TERMINOLOGY_DEFAULT_MODE}/${TERMINOLOGY}/${story._id}`}
                icon={<MenuBookOutlinedIcon />}
                labelId="Terminology"
                dataCy="story-detail-modal-terminology-button"
              />
            )}
            {!enableOnlyPractice && !isTeacher && hadQuestions && (
              <ActionPill
                to={`/stories/${story._id}/reading_practice`}
                icon={<AppIcon src={images.fileCheck} size={24} />}
                labelId="reading-comprehension"
              />
            )}

            {/* Teacher: preview + review */}
            {showTeacherActions && (
              <>
                <ActionPill
                  className="story-detail-modal-action-button tour-library-practice-or-preview"
                  to={inGroupLibrary ? `/stories/${story._id}/group/preview` : `/stories/${story._id}/preview`}
                  icon={<VisibilityOutlinedIcon />}
                  labelId="preview"
                />
                <ActionPill
                  className="tour-library-review"
                  to={inGroupLibrary ? `/stories/${story._id}/group/review` : `/stories/${story._id}/review`}
                  icon={<AppIcon src={images.fileCheck} size={24} />}
                  labelId="review"
                  disabled={!inGroupLibrary && story.percent_cov === 0}
                />
              </>
            )}
          </Box>

          {/* Group 2 — Compete / Crossword (student) */}
          {!isTeacher && !isFlashcardOnly && <Divider sx={{ borderColor: colors.cardBorder }} />}
          {!isTeacher && !isFlashcardOnly && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.75em' }}>
              <ActionPill
                to={`/stories/${story._id}/compete`}
                icon={<AppIcon src={images.flag01} size={24} />}
                labelId="compete"
                disabled={enableOnlyPractice}
              />
              <ActionPill
                to={`/crossword/${story._id}`}
                icon={<AppIcon src={images.grid01} size={24} />}
                labelId="Crossword"
                disabled={enableOnlyPractice}
              />
            </Box>
          )}

          {/* Controlled-story / reading-comprehension management pills */}
          {showManagementPills && <Divider sx={{ borderColor: colors.cardBorder }} />}
          {showManagementPills && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.75em' }}>
              {showCreateControlStory && (
                <ActionPill
                  to={`/stories/${story._id}/controlled-story-editor`}
                  labelId="create-controlled-story"
                  icon={<AppIcon src={images.iconEdit} size={24} />}
                />
              )}
              {showReadingComprehension && (
                <ActionPill
                  to={`/stories/${story._id}/reading-comprehension-options`}
                  labelId="reading-comprehension"
                  icon={<AppIcon src={images.fileCheck} size={24} />}
                />
              )}
              {showCancelControlStoryButton && (
                <ActionPill
                  to={`/stories/${story._id}/controlled-story-editor`}
                  labelId="edit-controlled-story"
                  icon={<AppIcon src={images.iconEdit} size={24} />}
                />
              )}
              {showCancelControlStoryButton && (
                <ActionPill
                  onClick={handleControlledStoryCancel}
                  labelId="cancel-controlled-story"
                />
              )}
            </Box>
          )}

          {/* Group 3 — Manage row: Share / Edit / Delete */}
          {showManageRow && <Divider sx={{ borderColor: colors.cardBorder }} />}
          {showManageRow && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                // Wrap (not nowrap) and never shrink the pills, so longer labels (e.g. Russian
                // "Поделиться / Редактировать / Удалить") keep their padding and move to the next
                // line instead of overflowing the buttons.
                flexWrap: 'wrap',
                gap: '0.75em',
                '& > *': { flexShrink: 0 },
                // Tighter left/right padding than the default pill so the three fit more compactly.
                '& button': { paddingLeft: '1em', paddingRight: '1em' },
              }}
            >
              {showShareButton && (
                <AppButton
                  variant="contrast-outline"
                  onClick={() => setShareModalOpen(true)}
                  sx={{ gap: '0.5em', whiteSpace: 'nowrap', '& > svg': { flexShrink: 0 } }}
                >
                  <IosShareOutlinedIcon />
                  <FormattedMessage id="Share" />
                </AppButton>
              )}
              {canCopy && (
                <AppButton
                  variant="contrast-outline"
                  onClick={() => copyStories([story._id])}
                  disabled={copying}
                  data-cy="story-copy-to-library"
                  sx={{ gap: '0.5em', whiteSpace: 'nowrap', '& > svg': { flexShrink: 0 } }}
                >
                  {copying ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <ContentCopyOutlinedIcon />
                  )}
                  <FormattedMessage id={copying ? 'copying-stories' : 'copy-to-my-library'} />
                </AppButton>
              )}
              {canEdit && (
                <Link to={`/stories/${story._id}/edit`}>
                  <AppButton variant="contrast-outline" sx={{ gap: '0.5em', whiteSpace: 'nowrap' }}>
                    <AppIcon src={images.iconEdit} size={24} />
                    <FormattedMessage id="edit-story" />
                  </AppButton>
                </Link>
              )}
              {canToggleVisibility && (
                <AppButton
                  variant="contrast-outline"
                  onClick={() => setSharedStoryVisibility(story._id, hidden === true)}
                  sx={{ gap: '0.5em', whiteSpace: 'nowrap' }}
                >
                  <AppIcon src={hidden ? images.isClosedNo : images.isClosedYes} size={24} />
                  <FormattedMessage id={(hidden && 'release-story') || 'hide-story'} />
                </AppButton>
              )}
              {showDeleteButton &&
                (disableDeleteButton ? (
                  <CustomTooltip keyId="story-detail-modal-disabled-delete-btn" permanent>
                    <span style={{ display: 'inline-block' }}>{deleteButton}</span>
                  </CustomTooltip>
                ) : (
                  deleteButton
                ))}
            </Box>
          )}
        </Box>
      </AppDialog>
      {canRename && (
        <EditStoryFieldDialog
          story={story}
          field={editField}
          initialValue={editField === 'description' ? description || '' : undefined}
          open={editOpen}
          onClose={() => setEditOpen(false)}
        />
      )}
    </>
  )
}

export default StoryDetailsModal
