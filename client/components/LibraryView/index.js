import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Box, Breadcrumbs, Typography } from '@mui/material'
import AppButton from 'Components/AppButton'
import StoryCard from 'Components/LibraryView/StoryCard'
import { useIntl, FormattedMessage } from 'react-intl'
import AppTabs from 'Components/ui/AppTabs'
import AppIcon from 'Components/ui/AppIcon'
import AppIconButton from 'Components/ui/AppIconButton'
import AppSearchField from 'Components/ui/AppSearchField'
import AppSelect from 'Components/ui/AppSelect'
import AppTooltip from 'Components/ui/AppTooltip'
import { breakpoints, colors } from 'Assets/mui_theme/designTokens'
import useWindowDimensions from 'Utilities/windowDimensions'
import {
  capitalize,
  images,
  useLearningLanguage,
  ACCESS,
  useHasAccess,
  useIsAnonymous,
  useIsDeveloper,
} from 'Utilities/common'
import { getGroups } from 'Utilities/redux/groupsReducer'
import { clearEssayDraft } from 'Components/EssayWritingView/utils/essayDraftStorage'
import { useLocation, useNavigate } from 'react-router'
import {
  updateLibrarySelect,
  updateGroupSelect,
  updateSortCriterion,
  libraryTourViewed,
} from 'Utilities/redux/userReducer'
import {
  getAllStories,
  setLastQuery,
  clearFocusedStory,
  updateStoryPath,
  removeStory,
  unshareStories,
} from 'Utilities/redux/storiesReducer'
import {
  getWritingEssays,
  getWritingEssay,
  writingEssayHasContent,
  getWritingEssayId,
  getWritingEssaySavedDate,
  removeWritingEssay,
  updateWritingEssayPath,
} from 'Utilities/redux/writingCorrectionReducer'
import { openAddStoryOptions, setAddStoryPath } from 'Utilities/redux/helperSidebarReducer'
import { startLibraryTour } from 'Utilities/redux/tourReducer'
import LibrarySearch from './LibrarySearch'
import Spinner from 'Components/Spinner'
import DeleteFolderDialog from './DeleteFolderDialog'
import FolderCard from './FolderCard'
import useCopyStories from './useCopyStories'
import ShareStory from 'Components/StoryView/ShareStory'
import AddFolder from './AddFolder'
import EssayCard from './EssayCard'
import GeneralChatbot from 'Components/ChatBot/GeneralChatbot'
import HelperSidebar from 'Components/PracticeView/HelperSidebar'
import {
  addLocalFolder,
  getFoldersForPath,
  getLocalFolderPathsForLibrary,
  getLocalFolderStorageKey,
  getOpenLibraryFolder,
  getRenamedItemPath,
  getStoriesForPath,
  getStoriesInFolder,
  getStoryLibraryPath,
  getStoredLocalFolders,
  normalizeLibraryPath,
  removeLocalFolder,
  renameLocalFolder,
  saveOpenLibraryFolder,
  saveStoredLocalFolders,
} from './folderUtils'
import useLibraryDragAndDrop from './useLibraryDragAndDrop'
import './LibraryView.scss'
import { hiddenFeatures } from 'Utilities/common'

// The one public Finnish folder everyone may browse; see restrictPublicFinnishFolders below.
const PUBLIC_FINNISH_OPEN_FOLDER = 'vapaa-aika'
// Below this window width an open assistant rail switches the library to its mobile layout.
const NARROW_LAYOUT_MAX = 1000

// The library page: library tabs, folders and the story/essay lists for the active library.
const StoryList = () => {
  const intl = useIntl()
  const hasHighAccess = useHasAccess(ACCESS.HIGH)
  const canUseAssistant = hasHighAccess
  const location = useLocation()
  const navigate = useNavigate()

  const {
    library_sort_criterion: savedSortCriterion,
    last_selected_library: savedLibrarySelection,
    last_selected_group: savedGroupSelection,
    oid: userId,
  } = useSelector(({ user }) => user.data.user)
  const user = useSelector(({ user }) => user.data)
  const refreshed = useSelector(({ user }) => user.refreshed)
  const { groups, deleteSuccessful } = useSelector(({ groups }) => groups)
  const currentGroup = groups.find(g => g.group_id === savedGroupSelection)
  const {
    pending,
    data: stories,
    searchResults,
    lastQuery,
  } = useSelector(({ stories }) => stories)
  const essays = useSelector(state => state.writingCorrection.essays)
  const essaysPending = useSelector(state => state.writingCorrection.essaysPending)
  const { sharedToGroupSinceLastFetch } = useSelector(({ share }) => share)
  const learningLanguage = useLearningLanguage()
  const isSidebarOpen = useSelector(state => state.helperSidebar?.isOpen ?? false)
  const { width: windowWidth } = useWindowDimensions()
  // The open side rail (769–999px window) leaves too little room: use the mobile layout.
  const narrowLayout =
    canUseAssistant &&
    isSidebarOpen &&
    windowWidth > breakpoints.sheet &&
    windowWidth < NARROW_LAYOUT_MAX
  // Library mobile mode (icon-only inactive tabs and action buttons): narrow layout or bottom sheet.
  const mobileLayout = narrowLayout || windowWidth <= breakpoints.sheet
  const actionButtonClass = `library-action-button${mobileLayout ? ' library-action-button--icon' : ''}`
  // Mobile: search and sort start as icons; 'search' / 'sort' expands that one to the full row.
  const [mobileControl, setMobileControl] = useState(null)
  const localFolderStorageKey = getLocalFolderStorageKey(userId, learningLanguage)

  const [sorter, setSorter] = useState(
    savedSortCriterion?.[savedLibrarySelection]?.sort_by || 'title',
  )
  const [sortDirection, setSortDirection] = useState(
    savedSortCriterion?.[savedLibrarySelection]?.direction || 'asc',
  )
  const [displayedStories, setDisplayedStories] = useState(stories)
  const [displaySearchResults, setDisplaySearchResults] = useState(false)
  // The story page's back link asks to reopen the folder the user left from.
  const [currentLibraryPath, setCurrentLibraryPath] = useState(() =>
    location.state?.restoreFolder ? getOpenLibraryFolder() : '',
  )
  const [selectedFolderPath, setSelectedFolderPath] = useState(null)
  const [localFolders, setLocalFolders] = useState(() =>
    getStoredLocalFolders(localFolderStorageKey),
  )
  const [loadedLocalFolderStorageKey, setLoadedLocalFolderStorageKey] =
    useState(localFolderStorageKey)
  const [folderDeleteRequest, setFolderDeleteRequest] = useState(null)
  // { name, stories, pathDict } of the folder being shared; null = share dialog closed.
  const [folderShareRequest, setFolderShareRequest] = useState(null)
  const [essaySearchQuery, setEssaySearchQuery] = useState('')
  const requestedLibrary = location.state?.library
  const groupsLibrary = location.pathname.includes('group') || requestedLibrary === 'group'
  const privateLibrary = location.pathname.includes('private') || requestedLibrary === 'private'
  const [libraries, setLibraries] = useState({
    public: false,
    private: false,
    essays: false,
    group: false,
  })
  const dispatch = useDispatch()  
  const { copyStories, copying } = useCopyStories()
  const isAnonymous = useIsAnonymous()
  const isDeveloper = useIsDeveloper()
  const librariesToShow = Object.entries(libraries)
    .filter(entry => entry[1])
    .map(([key]) => capitalize(key))
  const activeLibrary = Object.entries(libraries).find(([, isActive]) => isActive)?.[0] || 'public'
  // The BE lets only the group's teachers arrange a group library (a repo group only developers,
  // #1406); public is read-only.
  const repoLocked = activeLibrary === 'group' && Boolean(currentGroup?.is_repo) && !isDeveloper
  // A repo group's teachers reshare its folders to their own groups (#1406).
  const sharesFromRepo =
    activeLibrary === 'group' && Boolean(currentGroup?.is_repo && currentGroup?.is_teaching)
  const libraryIsMutable =
    activeLibrary === 'group'
      ? Boolean(currentGroup?.is_teaching) && !repoLocked
      : activeLibrary !== 'public'
  // Group Add folder is for teacher view only; a teacher in student view doesn't see it.
  const canAddFolder = libraryIsMutable && (activeLibrary !== 'group' || Boolean(user.teacherView))
  // In a locked repo group, hovering a story or folder explains how editing repo stories works.
  const withRepoNotice = (key, node) =>
    repoLocked ? (
      <AppTooltip
        key={key}
        keyId="repo-group-hover-notice"
        placement="top"
        enterDelay={500}
        disableInteractive
      >
        <div>{node}</div>
      </AppTooltip>
    ) : (
      node
    )
  // Empty (browser-only) folders are kept per group, since each group has its own structure.
  const localFolderLibrary =
    activeLibrary === 'group' ? `group:${savedGroupSelection}` : activeLibrary
  const essaysLibraryActive = activeLibrary === 'essays'
  const uploadedEssays = essays.filter(writingEssayHasContent)
  const {
    clearDragState,
    draggedStoryIds,
    draggedFolderPath,
    dragOverFolderPath,
    handleFolderDragLeave,
    handleFolderDragOver,
    handleFolderDrop,
    handleFolderDragStart,
    handleStoryDragEnd,
    handleStoryDragStart,
  } = useLibraryDragAndDrop({
    libraryIsMutable,
    onMoveStories: handleMoveStoriesToPath,
    onMoveFolder: handleMoveFolderToPath,
    canDropFolder: canMoveFolderInto,
  })
  // A second drag-and-drop context for essays (same mechanics, moves via updateWritingEssayPath).
  const {
    clearDragState: clearEssayDragState,
    draggedStoryIds: draggedEssayIds,
    draggedFolderPath: draggedEssayFolderPath,
    dragOverFolderPath: essayDragOverFolderPath,
    handleFolderDragLeave: handleEssayFolderDragLeave,
    handleFolderDragOver: handleEssayFolderDragOver,
    handleFolderDrop: handleEssayFolderDrop,
    handleFolderDragStart: handleEssayFolderDragStart,
    handleStoryDragEnd: handleEssayDragEnd,
    handleStoryDragStart: handleEssayDragStart,
  } = useLibraryDragAndDrop({
    libraryIsMutable: essaysLibraryActive,
    onMoveStories: handleMoveEssaysToPath,
    onMoveFolder: handleMoveEssayFolderToPath,
    canDropFolder: canMoveFolderInto,
  })

  useEffect(() => {
    if (loadedLocalFolderStorageKey === localFolderStorageKey) return

    setLocalFolders(getStoredLocalFolders(localFolderStorageKey))
    setLoadedLocalFolderStorageKey(localFolderStorageKey)
  }, [loadedLocalFolderStorageKey, localFolderStorageKey])

  useEffect(() => {
    if (loadedLocalFolderStorageKey !== localFolderStorageKey) return

    saveStoredLocalFolders(localFolderStorageKey, localFolders)
  }, [loadedLocalFolderStorageKey, localFolderStorageKey, localFolders])

  const setLibrary = library => {
    const librariesCopy = {}
    Object.keys(libraries).forEach(key => {
      librariesCopy[key] = false
    })

    setLibraries({ ...librariesCopy, [library]: true })
  }

  const handleLibraryChange = library => {
    dispatch(updateLibrarySelect(library))
    setLibrary(library)
    setCurrentLibraryPath('')
    setSelectedFolderPath(null)
    setEssaySearchQuery('')
    clearDragState()
    clearEssayDragState()
    setSorter(savedSortCriterion?.[library]?.sort_by || 'title')
    setSortDirection(savedSortCriterion?.[library]?.direction || 'asc')
    if (library === 'group' && sharedToGroupSinceLastFetch) {
      dispatch(
        getAllStories(learningLanguage, {
          sort_by: 'date',
          order: -1,
        }),
      )
    }
  }

  useEffect(() => {
    if (groupsLibrary) {
      setLibrary('group')
    }
    if (privateLibrary) {
      setLibrary('private')
    }
  }, [])

  // Later navigations to /library/group or /library/private (e.g. from the assistant) switch the
  // tab; the mounted view is reused across these routes, so the effect above never sees them.
  const isFirstLocation = useRef(true)
  useEffect(() => {
    if (isFirstLocation.current) {
      isFirstLocation.current = false
      return
    }
    if (groupsLibrary) handleLibraryChange('group')
    else if (privateLibrary) handleLibraryChange('private')
  }, [location.key])

  // The state request is one-off: clear it so a reload doesn't override a tab picked since.
  useEffect(() => {
    if (requestedLibrary || location.state?.restoreFolder) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.key])

  useEffect(() => {
    saveOpenLibraryFolder(currentLibraryPath)
  }, [currentLibraryPath])

  // Uploads land in the private library, so only a private folder is an upload target.
  useEffect(() => {
    dispatch(setAddStoryPath(activeLibrary === 'private' ? currentLibraryPath : ''))
  }, [activeLibrary, currentLibraryPath])

  useEffect(() => () => dispatch(setAddStoryPath('')), [])

  useEffect(() => {
    if (
      (sharedToGroupSinceLastFetch || deleteSuccessful) &&
      (groupsLibrary || savedLibrarySelection === 'group')
    ) {
      dispatch(
        getAllStories(learningLanguage, {
          sort_by: 'date',
          order: -1,
        }),
      )
    }
  }, [sharedToGroupSinceLastFetch, deleteSuccessful])

  useEffect(() => {
    dispatch(clearFocusedStory())
    dispatch(getGroups())
    dispatch(setLastQuery(null))
    setDisplayedStories(stories)
  }, [])

  useEffect(() => {
    if (!groups.find(g => g.group_id === savedGroupSelection) && groups[0]) {
      dispatch(updateGroupSelect(groups[0].group_id))
    }
  }, [groups])

  useEffect(() => {
    if (!groupsLibrary && !privateLibrary) {
      setLibrary(savedLibrarySelection)
      if (savedLibrarySelection === 'public' && sorter === 'date') {
        setSorter('title')
      }
    }
  }, [])

  useEffect(() => {
    if (stories && !displaySearchResults) setDisplayedStories(stories)
  }, [stories])

  useEffect(() => {
    if (displaySearchResults) {
      setDisplayedStories(searchResults)
    }
  }, [searchResults])

  const handleGroupChange = groupId => {
    dispatch(updateGroupSelect(groupId))
  }

  // Group selector: green pill; its list is pill-wide (long names wrap) and doesn't lock page
  // scroll, since hiding the scrollbar would shift the fixed assistant rail.
  const renderGroupDropdown = () => {
    if (!libraries.group) return null
    return (
      <Box className="library-group-dropdown-container">
        <AppSelect
          className="library-menu library-group-menu"
          borderRadius="30px"
          matchTriggerWidth
          disableScrollLock
          variant="tan"
          value={savedGroupSelection}
          onChange={handleGroupChange}
          options={groupDropdownOptions.map(option => ({
            value: option.value,
            label: option.text,
          }))}
        />
      </Box>
    )
  }

  useEffect(() => {
    if (!user.user.has_seen_library_tour) {
      dispatch(libraryTourViewed())
      dispatch(startLibraryTour())
    }
  }, [])

  // Prefetch the user's essays on mount (and on language change), like stories are prefetched, so the
  // "My Essays" tab shows its content immediately when selected instead of loading on activation.
  useEffect(() => {
    if (learningLanguage) dispatch(getWritingEssays(capitalize(learningLanguage)))
  }, [learningLanguage])

  const sortDropdownOptions = [
    { key: 'title', text: intl.formatMessage({ id: 'sort-by-title-option' }), value: 'title' },
    { key: 'progress', text: intl.formatMessage({ id: 'Progress' }), value: 'progress' },
    // Stories carry the same difficulty scale in every library, so the level sort is offered in
    // all of them. `date` stays private/group-only — see the public guard further down.
    {
      key: 'difficulty',
      text: intl.formatMessage({ id: 'story-difficulty' }),
      value: 'difficulty',
    },
  ]

  if (savedLibrarySelection === 'private' || savedLibrarySelection === 'group') {
    sortDropdownOptions.push({
      key: 'date',
      text: intl.formatMessage({ id: 'date-added' }),
      value: 'date',
    })
  }

  const essaySortDropdownOptions = [
    { key: 'title', text: intl.formatMessage({ id: 'sort-by-title-option' }), value: 'title' },
    { key: 'date', text: intl.formatMessage({ id: 'date-added' }), value: 'date' },
  ]
  const sortDirectionLabels = {
    title: {
      asc: intl.formatMessage({ id: 'library-sort-title-asc', defaultMessage: 'A-Z' }),
      desc: intl.formatMessage({ id: 'library-sort-title-desc', defaultMessage: 'Z-A' }),
    },
    progress: {
      asc: intl.formatMessage({ id: 'library-sort-progress-asc', defaultMessage: 'Less First' }),
      desc: intl.formatMessage({ id: 'library-sort-progress-desc', defaultMessage: 'More First' }),
    },
    difficulty: {
      asc: intl.formatMessage({ id: 'library-sort-difficulty-asc', defaultMessage: 'Easy First' }),
      desc: intl.formatMessage({ id: 'library-sort-difficulty-desc', defaultMessage: 'Hard First' }),
    },
    date: {
      asc: intl.formatMessage({ id: 'library-sort-date-asc', defaultMessage: 'Newer First' }),
      desc: intl.formatMessage({ id: 'library-sort-date-desc', defaultMessage: 'Older First' }),
    },
  }
  const sortDirectionOrder = {
    title: ['asc', 'desc'],
    progress: ['desc', 'asc'],
    difficulty: ['desc', 'asc'],
    date: ['asc', 'desc'],
  }

  const buildSortOptions = options =>
    options.flatMap(option => {
      const directionLabels = sortDirectionLabels[option.value] || sortDirectionLabels.title
      return (sortDirectionOrder[option.value] || ['asc', 'desc']).map(direction => ({
        key: `${option.value}-${direction}`,
        value: `${option.value}:${direction}`,
        label: `${option.text} (${directionLabels[direction]})`,
      }))
    })

  // Keep the select value in sync with both the field and the direction.
  const essaySorter = essaySortDropdownOptions.some(option => option.value === sorter)
    ? `${sorter}:${sortDirection}`
    : 'title:asc'
  // Folders have only a name, so the title sort is the only one they can follow; date, difficulty
  // and progress have no folder equivalent and leave them A-Z.
  const foldersDescending = sorter === 'title' && sortDirection === 'desc'
  const storySorter = sortDropdownOptions.some(option => option.value === sorter)
    ? `${sorter}:${sortDirection}`
    : `${sortDropdownOptions[0].value}:asc`

  const groupDropdownOptions = groups.map(group => ({
    key: group.group_id,
    text: group.groupName,
    value: group.group_id,
  }))

  // Persist under activeLibrary (synchronous local state that sorter/sortDirection track), not the
  // async-lagging Redux savedLibrarySelection, so the preference is saved for the displayed library.
  const handleSortChange = newSorter => {
    const [nextSorter, nextDirection = 'asc'] = String(newSorter).split(':')
    setSorter(nextSorter)
    setSortDirection(nextDirection)
    dispatch(
      updateSortCriterion({
        ...savedSortCriterion,
        [activeLibrary]: {
          sort_by: nextSorter,
          direction: nextDirection,
        },
      }),
    )
  }

  const libraryControls = (
    <Box data-cy="library-controls" className="library-control">
      {(() => {
        const meta = {
          public: { label: <FormattedMessage id="Public" />, icon: <AppIcon src={images.globe5} size={24} /> },
          private: { label: <FormattedMessage id="Private" />, icon: <AppIcon src={images.sequre} size={24} /> },
          essays: { label: <FormattedMessage id="my-essays" />, icon: <AppIcon src={images.paste} size={24} /> },
          group: { label: <FormattedMessage id="Group" />, icon: <AppIcon src={images.users01} size={24} /> },
        }
        const tabs = [
          'public',
          'private',
          ...(hiddenFeatures ? ['essays'] : []),
          'group'
        ]
          .filter(key => key in libraries)
          .map(key => ({ value: key, ...meta[key] }))
        return (
          <div className="mobile-flat-tabs" style={{ margin: '0 0 1.7em 0' }}>
            {/* Phones: stacked icon-over-label tabs; a rail-squeezed desktop keeps icon-only. */}
            <AppTabs
              tabs={tabs}
              value={activeLibrary}
              onChange={handleLibraryChange}
              variant={windowWidth <= breakpoints.sheet ? 'stacked' : 'default'}
              fullWidth
              iconOnlyXs
              iconOnly={mobileLayout}
            />
          </div>
        )
      })()}
    </Box>
  )

  const addStoryLabel = intl.formatMessage({ id: 'add-your-stories' })
  const addStoryButton = (
    <AppButton
      className={actionButtonClass}
      variant="contrast"
      block
      onClick={() => dispatch(openAddStoryOptions())}
      data-cy="add-story-button"
      aria-label={mobileLayout ? addStoryLabel : undefined}
    >
      <AppIcon src={images.star06} size={24} color={colors.card} />
      {!mobileLayout && addStoryLabel}
    </AppButton>
  )

  const writeEssayLabel = intl.formatMessage({ id: 'write-new-essay' })
  // A new essay starts blank: drop the stored draft before the editor mounts and reads it.
  const handleWriteNewEssay = () => {
    clearEssayDraft()
    navigate('/essay-writing', { state: { newEssay: true } })
  }
  const writeEssayButton = (
    <AppButton
      className={actionButtonClass}
      variant="contrast"
      block
      onClick={handleWriteNewEssay}
      data-cy="write-essay-button"
      aria-label={mobileLayout ? writeEssayLabel : undefined}
    >
      <AppIcon src={images.edit03} size={24} color={colors.surface} />
      {!mobileLayout && writeEssayLabel}
    </AppButton>
  )

  // Desktop: search 1/4, sort 1/4, action 1/2, halves aligned with the folder grid's columns.
  // Mobile: search + sort icons, each expanding to a full-width row, then the action.
  const renderLibraryControls = ({ sortValue, options, search, actionButton }) => {
    const sortSelect = (
      <AppSelect
        className="library-menu"
        borderRadius="30px"
        variant="contrast-outline"
        value={sortValue}
        onChange={value => {
          handleSortChange(value)
          setMobileControl(null)
        }}
        options={buildSortOptions(options)}
        minWidth={0}
        // No scroll lock: hiding the scrollbar would shift the fixed assistant rail.
        disableScrollLock
      />
    )

    if (!mobileLayout) {
      return (
        <div className="library-sort-add-row library-sort-add-row--halves">
          <div className="library-sort-half">
            <div className="library-sort-search">{search}</div>
            <div className="library-sort-select">{sortSelect}</div>
          </div>
          <div className="library-sort-action">{actionButton}</div>
        </div>
      )
    }

    return (
      <div className="library-sort-add-row library-sort-add-row--mobile">
        {/* Kept mounted while collapsed: the field holds the typed query. */}
        <div
          className="library-sort-search library-sort-expanded"
          style={mobileControl === 'search' ? undefined : { display: 'none' }}
        >
          {search}
        </div>
        {mobileControl === 'sort' && (
          <div className="library-sort-select library-sort-expanded">{sortSelect}</div>
        )}
        {mobileControl ? (
          <AppIconButton
            icon={images.xClose}
            label={intl.formatMessage({ id: 'Cancel' })}
            onClick={() => setMobileControl(null)}
            data-cy="library-control-close"
          />
        ) : (
          <>
            <AppIconButton
              icon={images.searchMd}
              label={intl.formatMessage({ id: 'search-input-placeholder' })}
              // Marked while a search filters the list, since the field itself is hidden.
              className={lastQuery ? 'library-control-icon--active' : undefined}
              onClick={() => setMobileControl('search')}
              data-cy="library-search-toggle"
            />
            <AppIconButton
              icon={images.switchVertical01}
              label={intl.formatMessage({ id: 'sort-by' }).replace(/:\s*$/, '')}
              onClick={() => setMobileControl('sort')}
              data-cy="library-sort-toggle"
            />
            <div className="library-sort-action">{actionButton}</div>
          </>
        )}
      </div>
    )
  }

  // Opening the mobile search focuses its field.
  useEffect(() => {
    if (mobileControl === 'search') document.querySelector('.library-sort-expanded input')?.focus()
  }, [mobileControl])

  // Controls for "My Essays", styled like the story controls (Write essay instead of Add story).
  const renderEssaySearchAndSortControls = () =>
    renderLibraryControls({
      sortValue: essaySorter,
      options: essaySortDropdownOptions,
      actionButton: writeEssayButton,
      search: (
        <AppSearchField
          className="library-search-field"
          placeholder={intl.formatMessage({ id: 'search-input-placeholder' })}
          value={essaySearchQuery}
          onChange={setEssaySearchQuery}
        />
      ),
    })

  if (pending || !refreshed) {
    return <Spinner fullHeight size={60} spinnerColor={colors.ink} textColor={colors.ink} text={intl.formatMessage({ id: 'loading' })} />
  }

  // Whether the story belongs to a selected library; hidden group stories only in teacher view.
  const storyIsInActiveLibrary = story => {
    if (story.public) {
      return librariesToShow.includes('Public')
    }

    const showLibraries = []

    if (story.user === userId) {
      showLibraries.push('Private')
    }

    if (story.shared && story.sharedwith && story.sharedwith.includes(userId)) {
      showLibraries.push('Private')
    }

    if (story.groups) {
      const group = story.groups.find(g => g.group_id == savedGroupSelection)
      if (group && (!group.hidden || (currentGroup?.is_teaching && user.teacherView))) {
        showLibraries.push('Group')
      }
    }

    return librariesToShow.some(value => showLibraries.includes(value))
  }

  // In the Finnish public library only the free-time folder is open to everyone; the rest of the
  // shelf is high-access. Filtering the stories (rather than the folder cards) also keeps those
  // folders out of search results and out of the empty-library check.
  const restrictPublicFinnishFolders =
    !hasHighAccess && activeLibrary === 'public' && learningLanguage === 'Finnish'

  const storyIsInOpenFolder = story => {
    if (!restrictPublicFinnishFolders) return true

    const [topFolder] = normalizeLibraryPath(story.path).split('/')
    // A story outside any folder is not behind one of the hidden shelves.
    return !topFolder || topFolder.toLowerCase() === PUBLIC_FINNISH_OPEN_FOLDER
  }

  const storyIsVisible = story => storyIsInActiveLibrary(story) && storyIsInOpenFolder(story)

  // Lists below carry the path for this tab (group / receiver share path), so every folder helper
  // keeps reading `story.path`.
  const pathContext = { library: activeLibrary, userId, groupId: savedGroupSelection }
  const withLibraryPath = story => {
    const path = getStoryLibraryPath(story, pathContext)
    return path === normalizeLibraryPath(story.path) ? story : { ...story, path }
  }
  // Which path a move in this tab changes; see updateStoryPath.
  const getPathTarget = story => {
    if (activeLibrary === 'group') return { groupId: savedGroupSelection }
    if (activeLibrary === 'private' && story.user !== userId) return { sharedWithMe: true }
    return {}
  }

  const libraryFilteredStories = displayedStories.filter(storyIsVisible).map(withLibraryPath)
  const allStoriesInActiveLibrary = stories.filter(storyIsVisible).map(withLibraryPath)

  const stringToDifficulty = difficulty => {
    switch (difficulty) {
      case 'low':
        return 1
      case 'average':
        return 2
      case 'high':
        return 3
      default:
        // null case
        return 4
    }
  }

  const libraryPathParts = currentLibraryPath ? currentLibraryPath.split('/') : []
  // One level up from where we are — the back card's click target and its drop target.
  const parentLibraryPath = libraryPathParts.slice(0, -1).join('/')
  const localFolderPathsForLibrary = getLocalFolderPathsForLibrary(
    localFolders,
    libraryIsMutable,
    localFolderLibrary,
  )
  // While searching, folders come only from matching items: locally saved folder paths would show
  // folders whose stories don't match, which then open empty.
  const shownLocalFolderPaths = displaySearchResults ? [] : localFolderPathsForLibrary
  const shownLocalEssayFolderPaths = essaySearchQuery.trim() ? [] : localFolderPathsForLibrary

  libraryFilteredStories.sort((a, b) => {
    let dir = 0
    switch (sorter) {
      case 'date':
        dir = new Date(b.date) - new Date(a.date)
        break
      case 'title':
        dir = a.title > b.title ? 1 : -1
        break
      case 'difficulty':
        dir = stringToDifficulty(a.difficulty) - stringToDifficulty(b.difficulty)
        break
      case 'progress':
        dir = a.percent_cov - b.percent_cov
        break
      default:
        break
    }

    const multiplier = sortDirection === 'asc' ? 1 : -1
    return dir * multiplier
  })

  const handleLibraryPathChange = path => {
    setCurrentLibraryPath(normalizeLibraryPath(path))
    setSelectedFolderPath(null)
    clearDragState()
  }

  const handleEssayLibraryPathChange = path => {
    setCurrentLibraryPath(normalizeLibraryPath(path))
    setSelectedFolderPath(null)
    clearEssayDragState()
  }

  // Tapping any folder opens it: the path moves, so the folder you are in is named by the
  // breadcrumbs and its stories fill the grid.
  const handleFolderTap = (folderPath, navigateInto) => {
    setSelectedFolderPath(null)
    navigateInto(folderPath)
  }

  // Moves dropped stories into targetPath, changing the path this tab shows (own, share or group).
  function handleMoveStoriesToPath(storyIds, targetPath) {
    if (!libraryIsMutable) return

    const normalizedTargetPath = normalizeLibraryPath(targetPath)

    const storyIdSet = new Set(storyIds.map(storyId => String(storyId)))
    const storiesToMove = libraryFilteredStories.filter(
      story =>
        storyIdSet.has(String(story._id)) &&
        normalizeLibraryPath(story.path) !== normalizedTargetPath,
    )

    storiesToMove.forEach(story => {
      const target = getPathTarget(story)
      dispatch(updateStoryPath(story._id, normalizedTargetPath, target, story.flashcardsOnly))
    })
  }

  // Moves dropped essays into targetPath (also into subfolders of the open folder).
  function handleMoveEssaysToPath(essayIds, targetPath) {
    if (!essaysLibraryActive || !learningLanguage) return

    const normalizedTargetPath = normalizeLibraryPath(targetPath)

    const essayIdSet = new Set(essayIds.map(id => String(id)))
    const essaysToMove = uploadedEssays.filter(essay => {
      const id = getWritingEssayId(essay)
      return (
        id != null &&
        essayIdSet.has(String(id)) &&
        normalizeLibraryPath(essay.path) !== normalizedTargetPath
      )
    })

    essaysToMove.forEach(essay => {
      dispatch(
        updateWritingEssayPath(
          capitalize(learningLanguage),
          getWritingEssayId(essay),
          normalizedTargetPath,
        ),
      )
    })
  }

  // A folder move is a re-path of the folder and everything inside it. Reject moves that don't make
  // sense: onto itself, into its own descendant, or into the parent it already lives in.
  function canMoveFolderInto(sourceFolderPath, targetPath) {
    const source = normalizeLibraryPath(sourceFolderPath)
    const target = normalizeLibraryPath(targetPath)
    if (!source || target === source) return false
    if (target.startsWith(`${source}/`)) return false
    const sourceParent = source.split('/').slice(0, -1).join('/')
    return target !== sourceParent
  }

  // Re-path a dragged folder into targetPath, keeping its name: re-path every story inside it and rename
  // the matching empty local-folder entries (same mechanism as renaming a folder).
  function handleMoveFolderToPath(sourceFolderPath, targetPath) {
    if (!libraryIsMutable || !canMoveFolderInto(sourceFolderPath, targetPath)) return

    const source = normalizeLibraryPath(sourceFolderPath)
    const target = normalizeLibraryPath(targetPath)
    const folderName = source.split('/').pop()
    const newFolderPath = normalizeLibraryPath(target ? `${target}/${folderName}` : folderName)

    getStoriesInFolder(allStoriesInActiveLibrary, source).forEach(story => {
      const newPath = getRenamedItemPath(story.path, source, newFolderPath)
      dispatch(updateStoryPath(story._id, newPath, getPathTarget(story), story.flashcardsOnly))
    })

    setLocalFolders(currentLocalFolders =>
      renameLocalFolder(currentLocalFolders, localFolderLibrary, source, newFolderPath),
    )
    setCurrentLibraryPath(currentPath => getRenamedItemPath(currentPath, source, newFolderPath))
    clearDragState()
  }

  function handleMoveEssayFolderToPath(sourceFolderPath, targetPath) {
    if (
      !essaysLibraryActive ||
      !learningLanguage ||
      !canMoveFolderInto(sourceFolderPath, targetPath)
    )
      return

    const source = normalizeLibraryPath(sourceFolderPath)
    const target = normalizeLibraryPath(targetPath)
    const folderName = source.split('/').pop()
    const newFolderPath = normalizeLibraryPath(target ? `${target}/${folderName}` : folderName)

    getStoriesInFolder(uploadedEssays, source).forEach(essay => {
      const essayId = getWritingEssayId(essay)
      if (essayId == null) return
      dispatch(
        updateWritingEssayPath(
          capitalize(learningLanguage),
          essayId,
          getRenamedItemPath(essay.path, source, newFolderPath),
        ),
      )
    })

    setLocalFolders(currentLocalFolders =>
      renameLocalFolder(currentLocalFolders, localFolderLibrary, source, newFolderPath),
    )
    setCurrentLibraryPath(currentPath => getRenamedItemPath(currentPath, source, newFolderPath))
    clearEssayDragState()
  }

  const folderIsLocalOnly = folderPath =>
    localFolderPathsForLibrary.includes(normalizeLibraryPath(folderPath))

  // At the top level the root crumb IS the current folder, so it takes the ink "current" styling.
  // It stays a <button> either way, to keep the drop target for dragging stories back to the root.
  const renderLibraryPathBreadcrumbs = () => (
    <Box className="library-folder-breadcrumbs">
      <Breadcrumbs aria-label="Library folder path">
        <button
          type="button"
          className={
            libraryPathParts.length === 0
              ? 'library-folder-breadcrumb-current'
              : 'library-folder-breadcrumb'
          }
          onClick={() => handleLibraryPathChange('')}
          onDragLeave={e => handleFolderDragLeave('', e)}
          onDragOver={e => handleFolderDragOver('', e)}
          onDrop={e => handleFolderDrop('', e)}
        >
          {/* One key per library root ("public-library"), not two words glued together: the word
              order of "Public Library" does not survive translation. */}
          <FormattedMessage id={`${activeLibrary}-library`} />
        </button>
        {libraryPathParts.map((part, index) => {
          const path = libraryPathParts.slice(0, index + 1).join('/')
          const isCurrentFolder = path === currentLibraryPath

          if (isCurrentFolder) {
            return (
              <Typography key={path} className="library-folder-breadcrumb-current">
                {part}
              </Typography>
            )
          }

          return (
            <button
              type="button"
              key={path}
              className="library-folder-breadcrumb"
              onClick={() => handleLibraryPathChange(path)}
              onDragLeave={e => handleFolderDragLeave(path, e)}
              onDragOver={e => handleFolderDragOver(path, e)}
              onDrop={e => handleFolderDrop(path, e)}
            >
              {part}
            </button>
          )
        })}
      </Breadcrumbs>
    </Box>
  )

  const handleAddFolder = folderName => {
    if (!libraryIsMutable) return

    // When a leaf folder is selected, nest the new folder inside it and move into that folder so the
    // user sees the new subfolder; otherwise add it to the folder currently open.
    const parentPath = selectedFolderPath || currentLibraryPath
    const newFolderPath = normalizeLibraryPath(
      parentPath ? `${parentPath}/${folderName}` : folderName,
    )

    setLocalFolders(currentLocalFolders =>
      addLocalFolder(currentLocalFolders, localFolderLibrary, newFolderPath),
    )

    if (selectedFolderPath) {
      setCurrentLibraryPath(selectedFolderPath)
      setSelectedFolderPath(null)
    }
  }

  const handleRemoveLocalFolder = folderPath => {
    if (!libraryIsMutable) return

    const normalizedFolderPath = normalizeLibraryPath(folderPath)

    setLocalFolders(currentLocalFolders =>
      removeLocalFolder(currentLocalFolders, localFolderLibrary, normalizedFolderPath),
    )
  }

  const handleDeleteFolderRequest = folderPath => {
    if (!libraryIsMutable) return

    const normalizedFolderPath = normalizeLibraryPath(folderPath)
    const storiesInFolder = getStoriesInFolder(allStoriesInActiveLibrary, normalizedFolderPath)

    if (storiesInFolder.length === 0) {
      handleRemoveLocalFolder(normalizedFolderPath)
      return
    }

    setFolderDeleteRequest({
      path: normalizedFolderPath,
      storyIds: storiesInFolder.map(story => story._id),
    })
  }

  // "Share folder" (Private tab, or a repo group's teachers): processed stories keep the folder's
  // structure, rooted at its name on the receiving side. In Private only own stories are shared.
  const shareableFolderHandler = (storiesInFolder, folderPath, folderName) => {
    if ((activeLibrary !== 'private' && !sharesFromRepo) || isAnonymous) return undefined
    const toShare = storiesInFolder.filter(
      story => (sharesFromRepo || story.user === userId) && !story.uploadUnfinished,
    )
    if (!toShare.length) return undefined
    const pathDict = Object.fromEntries(
      toShare.map(story => [story._id, getRenamedItemPath(story.path, folderPath, folderName)]),
    )
    return () => setFolderShareRequest({ name: folderName, stories: toShare, pathDict })
  }

  // Copy action for a folder of others' stories; their paths here are this tab's (share) paths.
  const copyableFolderHandler = (storiesInFolder, folderPath) => {
    if (isAnonymous) return undefined
    const toCopy = storiesInFolder.filter(story => story.user !== userId)
    const ids = toCopy.map(story => story._id)
    return ids.length ? () => copyStories(ids, { folderPath, stories: toCopy }) : undefined
  }

  // Rename a folder: re-path every story inside it (this tab's path) and its empty local entries.
  const handleRenameFolder = (folderPath, newName) => {
    if (!libraryIsMutable) return

    const normalizedOldPath = normalizeLibraryPath(folderPath)
    const parentPath = normalizedOldPath.split('/').slice(0, -1).join('/')
    const newFolderPath = normalizeLibraryPath(parentPath ? `${parentPath}/${newName}` : newName)

    if (!newFolderPath || newFolderPath === normalizedOldPath) return

    getStoriesInFolder(allStoriesInActiveLibrary, normalizedOldPath).forEach(story => {
      dispatch(
        updateStoryPath(
          story._id,
          getRenamedItemPath(story.path, normalizedOldPath, newFolderPath),
          getPathTarget(story),
          story.flashcardsOnly,
        ),
      )
    })

    setLocalFolders(currentLocalFolders =>
      renameLocalFolder(currentLocalFolders, localFolderLibrary, normalizedOldPath, newFolderPath),
    )
    setCurrentLibraryPath(currentPath =>
      getRenamedItemPath(currentPath, normalizedOldPath, newFolderPath),
    )
    clearDragState()
  }

  const handleRenameEssayFolder = (folderPath, newName) => {
    if (!essaysLibraryActive || !learningLanguage) return

    const normalizedOldPath = normalizeLibraryPath(folderPath)
    const parentPath = normalizedOldPath.split('/').slice(0, -1).join('/')
    const newFolderPath = normalizeLibraryPath(parentPath ? `${parentPath}/${newName}` : newName)

    if (!newFolderPath || newFolderPath === normalizedOldPath) return

    getStoriesInFolder(uploadedEssays, normalizedOldPath).forEach(essay => {
      const essayId = getWritingEssayId(essay)
      if (essayId == null) return

      dispatch(
        updateWritingEssayPath(
          capitalize(learningLanguage),
          essayId,
          getRenamedItemPath(essay.path, normalizedOldPath, newFolderPath),
        ),
      )
    })

    setLocalFolders(currentLocalFolders =>
      renameLocalFolder(currentLocalFolders, localFolderLibrary, normalizedOldPath, newFolderPath),
    )
    setCurrentLibraryPath(currentPath =>
      getRenamedItemPath(currentPath, normalizedOldPath, newFolderPath),
    )
    clearEssayDragState()
  }

  const handleDeleteEssayFolderRequest = folderPath => {
    if (!essaysLibraryActive) return

    const normalizedFolderPath = normalizeLibraryPath(folderPath)
    const essaysInFolder = getStoriesInFolder(uploadedEssays, normalizedFolderPath)

    if (essaysInFolder.length === 0) {
      handleRemoveLocalFolder(normalizedFolderPath)
      return
    }

    setFolderDeleteRequest({
      path: normalizedFolderPath,
      essayIds: essaysInFolder.map(essay => getWritingEssayId(essay)),
    })
  }

  // Group tab: unshares the folder's stories from the group in one call (owners keep them).
  // Private tab: really deletes the stories; essays folders delete their essays.
  const handleConfirmFolderDelete = () => {
    if (!folderDeleteRequest) return
    const storyIds = folderDeleteRequest.storyIds || []
    if (activeLibrary === 'group') {
      if (storyIds.length) dispatch(unshareStories(savedGroupSelection, storyIds))
    } else {
      storyIds.forEach(storyId => dispatch(removeStory(storyId)))
    }
    if (learningLanguage) {
      ;(folderDeleteRequest.essayIds || []).forEach(essayId => {
        dispatch(removeWritingEssay(capitalize(learningLanguage), essayId))
      })
    }

    handleRemoveLocalFolder(folderDeleteRequest.path)
    setFolderDeleteRequest(null)
  }

  const renderEssayPathBreadcrumbs = () => (
    <Box className="library-folder-breadcrumbs">
      <Breadcrumbs aria-label="Essay folder path">
        <button
          type="button"
          className={
            libraryPathParts.length === 0
              ? 'library-folder-breadcrumb-current'
              : 'library-folder-breadcrumb'
          }
          onClick={() => handleEssayLibraryPathChange('')}
          onDragLeave={e => handleEssayFolderDragLeave('', e)}
          onDragOver={e => handleEssayFolderDragOver('', e)}
          onDrop={e => handleEssayFolderDrop('', e)}
        >
          <FormattedMessage id="my-essays" />
        </button>
        {libraryPathParts.map((part, index) => {
          const path = libraryPathParts.slice(0, index + 1).join('/')
          const isCurrentFolder = path === currentLibraryPath

          if (isCurrentFolder) {
            return (
              <Typography key={path} className="library-folder-breadcrumb-current">
                {part}
              </Typography>
            )
          }

          return (
            <button
              type="button"
              key={path}
              className="library-folder-breadcrumb"
              onClick={() => handleEssayLibraryPathChange(path)}
              onDragLeave={e => handleEssayFolderDragLeave(path, e)}
              onDragOver={e => handleEssayFolderDragOver(path, e)}
              onDrop={e => handleEssayFolderDrop(path, e)}
            >
              {part}
            </button>
          )
        })}
      </Breadcrumbs>
    </Box>
  )

  // Top of the library card. Desktop: breadcrumbs + Add folder icon | group selector, then the
  // search/sort/add row; mobile: that row first, Add folder as the last tile. Stories render below.
  const renderFolderSection = renderControls => {
    const foldersInCurrentPath = getFoldersForPath(
      libraryFilteredStories,
      currentLibraryPath,
      shownLocalFolderPaths,
      foldersDescending,
    )
    // Add/rename name-collision checks must see every sibling folder, not just the ones matching the
    // active search, so a rename can't silently merge into a folder the search is currently hiding.
    const allFolderNamesInCurrentPath = getFoldersForPath(
      allStoriesInActiveLibrary,
      currentLibraryPath,
      localFolderPathsForLibrary,
    )

    const groupTab = Boolean(libraries.group)
    const addFolderButton = canAddFolder && (
      <AddFolder
        iconOnly={!mobileLayout}
        existingFolderNames={
          selectedFolderPath
            ? getFoldersForPath(
                allStoriesInActiveLibrary,
                selectedFolderPath,
                localFolderPathsForLibrary,
              )
            : allFolderNamesInCurrentPath
        }
        onAddFolder={handleAddFolder}
      />
    )

    const addFolderTile = mobileLayout && addFolderButton
    const folderHeader = mobileLayout ? (
      <Box className={`library-folder-header${groupTab ? ' library-folder-header--group' : ''}`}>
        {renderLibraryPathBreadcrumbs()}
        {renderGroupDropdown()}
      </Box>
    ) : (
      // Group: Add folder sits left of the selector; elsewhere it takes the row's right end.
      <Box className="library-folder-header library-folder-header--halves">
        <div className="library-folder-header-start">
          {renderLibraryPathBreadcrumbs()}
          {groupTab && addFolderButton}
        </div>
        {groupTab ? (
          renderGroupDropdown()
        ) : (
          <div className="library-folder-header-end">{addFolderButton}</div>
        )}
      </Box>
    )

    return (
      <>
        {!mobileLayout && folderHeader}
        {renderControls()}
        {mobileLayout && folderHeader}
        {(libraryPathParts.length > 0 || foldersInCurrentPath.length > 0 || addFolderTile) && (
          <Box data-cy="library-folders" className="library-folder-grid">
            {libraryPathParts.length > 0 && (
              <FolderCard
                isBack
                isDropTarget={libraryIsMutable && dragOverFolderPath === parentLibraryPath}
                onClick={() => handleLibraryPathChange(parentLibraryPath)}
                onDragLeave={e => handleFolderDragLeave(parentLibraryPath, e)}
                onDragOver={e => handleFolderDragOver(parentLibraryPath, e)}
                onDrop={e => handleFolderDrop(parentLibraryPath, e)}
              />
            )}
            {foldersInCurrentPath.map(folderName => {
              const folderPath = currentLibraryPath
                ? `${currentLibraryPath}/${folderName}`
                : folderName
              const normalizedFolderPath = normalizeLibraryPath(folderPath)
              const storiesInFolder = getStoriesInFolder(
                allStoriesInActiveLibrary,
                normalizedFolderPath,
              )
              const folderIsEmptyLocal =
                folderIsLocalOnly(normalizedFolderPath) && storiesInFolder.length === 0

              return withRepoNotice(
                normalizedFolderPath,
                <FolderCard
                  key={normalizedFolderPath}
                  draggable={libraryIsMutable}
                  isDragging={draggedFolderPath === normalizedFolderPath}
                  isDropTarget={libraryIsMutable && dragOverFolderPath === normalizedFolderPath}
                  isEmpty={folderIsEmptyLocal}
                  isSelected={selectedFolderPath === normalizedFolderPath}
                  name={folderName}
                  onClick={() =>
                    handleFolderTap(normalizedFolderPath, handleLibraryPathChange)
                  }
                  onDragStart={
                    libraryIsMutable
                      ? e => handleFolderDragStart(normalizedFolderPath, e)
                      : undefined
                  }
                  onDragLeave={
                    libraryIsMutable
                      ? e => handleFolderDragLeave(normalizedFolderPath, e)
                      : undefined
                  }
                  onDragOver={
                    libraryIsMutable
                      ? e => handleFolderDragOver(normalizedFolderPath, e)
                      : undefined
                  }
                  onDrop={
                    libraryIsMutable ? e => handleFolderDrop(normalizedFolderPath, e) : undefined
                  }
                  // One delete item: with stories it confirms, an empty local folder goes at once.
                  onDelete={
                    libraryIsMutable && (storiesInFolder.length > 0 || folderIsEmptyLocal)
                      ? () => handleDeleteFolderRequest(normalizedFolderPath)
                      : undefined
                  }
                  deleteLabelId={activeLibrary === 'group' ? 'remove-from-group' : undefined}
                  onRename={
                    libraryIsMutable
                      ? newName => handleRenameFolder(normalizedFolderPath, newName)
                      : undefined
                  }
                  onCopy={copyableFolderHandler(storiesInFolder, normalizedFolderPath)}
                  onShare={shareableFolderHandler(
                    storiesInFolder,
                    normalizedFolderPath,
                    folderName,
                  )}
                  copying={copying}
                  existingFolderNames={allFolderNamesInCurrentPath}
                />,
              )
            })}
            {/* Mobile: always the last tile, after every folder. */}
            {addFolderTile}
          </Box>
        )}
      </>
    )
  }

  // Story cards at the current path, or the empty-folder message.
  const renderStoriesGrid = () => {
    const foldersInCurrentPath = getFoldersForPath(
      libraryFilteredStories,
      currentLibraryPath,
      shownLocalFolderPaths,
    )

    const storiesInCurrentPath = getStoriesForPath(
      libraryFilteredStories,
      selectedFolderPath || currentLibraryPath,
    )

    if (foldersInCurrentPath.length === 0 && storiesInCurrentPath.length === 0) {
      return (
        <Box className="no-stories-found">
          <div className="no-stories-found-inner">
            <AppIcon
              src={images.openBook}
              size={36}
              color={colors.emptyState}
              className="no-stories-found-icon"
            />
            <span className="no-stories-found-text">
              <FormattedMessage id="no-stories-found" />
            </span>
          </div>
        </Box>
      )
    }

    return (
      <Box data-cy="story-items" className="library-story-grid">
        {storiesInCurrentPath.map(story =>
          withRepoNotice(
            story._id,
            <StoryCard
              key={story._id}
              draggable={libraryIsMutable}
              isDragging={draggedStoryIds.includes(story._id)}
              libraryShown={libraries}
              onDragEnd={handleStoryDragEnd}
              onDragStart={handleStoryDragStart}
              story={story}
              selectedGroup={savedGroupSelection}
              savedLibrarySelection={savedLibrarySelection}
            />,
          ),
        )}
      </Box>
    )
  }

  // Tapping an essay opens the essay-writing page for it: the essay is fetched into Redux and the
  // page renders by role (students continue the current text; teachers see a read-only
  // original-vs-current split) — handled inside EssayWritingView.
  const handleEssayCardOpen = essayId => {
    if (essayId && learningLanguage) {
      dispatch(getWritingEssay(capitalize(learningLanguage), essayId))
      navigate('/essay-writing', { state: { loadEssayId: essayId } })
    } else {
      navigate('/essay-writing')
    }
  }

  // Essays that survive the current title search, newest/A-Z per the essay sort. Shared by the essay folder
  // section (top of the card) and the essay items (below the sort/add row).
  const getSortedEssaysInView = () => {
    const query = essaySearchQuery.trim().toLowerCase()
    const searchedEssays = query
      ? uploadedEssays.filter(essay => (essay.title || '').toLowerCase().includes(query))
      : uploadedEssays

    return [...searchedEssays].sort((a, b) => {
      let dir = 0
      if (sorter === 'date') {
        const dateA = getWritingEssaySavedDate(a)
        const dateB = getWritingEssaySavedDate(b)
        dir = (dateB ? dateB.getTime() : 0) - (dateA ? dateA.getTime() : 0)
      } else {
        dir = (a.title || '').localeCompare(b.title || '')
      }
      return sortDirection === 'asc' ? dir : -dir
    })
  }

  // Top of the essay card. Desktop: breadcrumbs | Add folder icon, then search/sort/write row;
  // mobile: that row first, then breadcrumbs and folder tiles (Add folder last).
  const renderEssayFolderSection = renderControls => {
    const sortedEssays = getSortedEssaysInView()
    const foldersInCurrentPath = getFoldersForPath(
      sortedEssays,
      currentLibraryPath,
      shownLocalEssayFolderPaths,
      foldersDescending,
    )
    // Collision checks use the full essay set (not the search-filtered one) so a rename can't silently
    // merge into a sibling folder the active search is hiding.
    const allFolderNamesInCurrentPath = getFoldersForPath(
      uploadedEssays,
      currentLibraryPath,
      localFolderPathsForLibrary,
    )

    const addFolderButton = (
      <AddFolder
        iconOnly={!mobileLayout}
        existingFolderNames={
          selectedFolderPath
            ? getFoldersForPath(uploadedEssays, selectedFolderPath, localFolderPathsForLibrary)
            : allFolderNamesInCurrentPath
        }
        onAddFolder={handleAddFolder}
      />
    )
    // Desktop: as Private, breadcrumbs left and the Add folder icon at the row's right end.
    const folderHeader = mobileLayout ? (
      <Box className="library-folder-header">{renderEssayPathBreadcrumbs()}</Box>
    ) : (
      <Box className="library-folder-header library-folder-header--halves">
        <div className="library-folder-header-start">{renderEssayPathBreadcrumbs()}</div>
        <div className="library-folder-header-end">{addFolderButton}</div>
      </Box>
    )
    const showFolderGrid =
      mobileLayout || libraryPathParts.length > 0 || foldersInCurrentPath.length > 0

    return (
      <>
        {!mobileLayout && folderHeader}
        {renderControls()}
        {mobileLayout && folderHeader}
        {showFolderGrid && (
          <Box data-cy="essay-folders" className="library-folder-grid">
            {libraryPathParts.length > 0 && (
              <FolderCard
                isBack
                isDropTarget={essayDragOverFolderPath === parentLibraryPath}
                onClick={() => handleEssayLibraryPathChange(parentLibraryPath)}
                onDragLeave={e => handleEssayFolderDragLeave(parentLibraryPath, e)}
                onDragOver={e => handleEssayFolderDragOver(parentLibraryPath, e)}
                onDrop={e => handleEssayFolderDrop(parentLibraryPath, e)}
              />
            )}
            {foldersInCurrentPath.map(folderName => {
              const folderPath = currentLibraryPath
                ? `${currentLibraryPath}/${folderName}`
                : folderName
              const normalizedFolderPath = normalizeLibraryPath(folderPath)
              const essaysInFolder = getStoriesInFolder(uploadedEssays, normalizedFolderPath)
              const folderIsEmptyLocal =
                folderIsLocalOnly(normalizedFolderPath) && essaysInFolder.length === 0

              return (
                <FolderCard
                  key={normalizedFolderPath}
                  draggable={essaysLibraryActive}
                  isDragging={draggedEssayFolderPath === normalizedFolderPath}
                  isDropTarget={essayDragOverFolderPath === normalizedFolderPath}
                  isEmpty={folderIsEmptyLocal}
                  isSelected={selectedFolderPath === normalizedFolderPath}
                  name={folderName}
                  onClick={() =>
                    handleFolderTap(normalizedFolderPath, handleEssayLibraryPathChange)
                  }
                  onDragStart={e => handleEssayFolderDragStart(normalizedFolderPath, e)}
                  onDragLeave={e => handleEssayFolderDragLeave(normalizedFolderPath, e)}
                  onDragOver={e => handleEssayFolderDragOver(normalizedFolderPath, e)}
                  onDrop={e => handleEssayFolderDrop(normalizedFolderPath, e)}
                  onDelete={
                    essaysInFolder.length > 0 || folderIsEmptyLocal
                      ? () => handleDeleteEssayFolderRequest(normalizedFolderPath)
                      : undefined
                  }
                  onRename={newName => handleRenameEssayFolder(normalizedFolderPath, newName)}
                  existingFolderNames={allFolderNamesInCurrentPath}
                />
              )
            })}
            {/* Mobile: always the last tile, after every folder. */}
            {mobileLayout && addFolderButton}
          </Box>
        )}
      </>
    )
  }

  // Essay cards at the current path, or the empty-folder message.
  const renderEssayItems = () => {
    const query = essaySearchQuery.trim().toLowerCase()
    const sortedEssays = getSortedEssaysInView()
    const foldersInCurrentPath = getFoldersForPath(
      sortedEssays,
      currentLibraryPath,
      shownLocalEssayFolderPaths,
    )
    const essaysInCurrentPath = getStoriesForPath(
      sortedEssays,
      selectedFolderPath || currentLibraryPath,
    )

    if (foldersInCurrentPath.length === 0 && essaysInCurrentPath.length === 0) {
      if (essaysPending && !query) return null
      return (
        <Box className="no-stories-found">
          <div className="no-stories-found-inner">
            <AppIcon
              src={images.letter}
              size={36}
              color={colors.emptyState}
              className="no-stories-found-icon"
            />
            <span className="no-stories-found-text">
              <FormattedMessage id="no-essays-found" />
            </span>
          </div>
        </Box>
      )
    }

    if (essaysInCurrentPath.length === 0) return null

    return (
      <Box data-cy="essay-items" className="library-story-grid">
        {essaysInCurrentPath.map((essay, index) => {
          const essayId = getWritingEssayId(essay)
          return (
            <EssayCard
              key={essayId || index}
              essay={essay}
              draggable={essaysLibraryActive && Boolean(essayId)}
              isDragging={Boolean(essayId) && draggedEssayIds.includes(String(essayId))}
              onDragStart={handleEssayDragStart}
              onDragEnd={handleEssayDragEnd}
              onOpen={essayId ? () => handleEssayCardOpen(essayId) : undefined}
            />
          )
        })}
      </Box>
    )
  }

  return (
    // Flat all-cream phone design (custom.scss `.mobile-flat-page`).
    <div className="cont-tall flex-col space-between align-center mobile-flat-page">
      {/* Match ReadViews: stretch the row, center the content block, and let the main card fill it. */}
      <div className="flex mb-nm" style={{ alignSelf: 'stretch', justifyContent: 'center' }}>
        <Box
          className={`library-dashboard tour-library-welcome${
            canUseAssistant ? ' has-assistant' : ''
          }${canUseAssistant && isSidebarOpen ? ' sidebar-pushed' : ''}${
            narrowLayout ? ' library-narrow' : ''
          }`}
          style={{ flex: 1 }}
        >
          {folderShareRequest && (
            <ShareStory
              stories={folderShareRequest.stories}
              folderName={folderShareRequest.name}
              pathDict={folderShareRequest.pathDict}
              isOpen
              setOpen={open => !open && setFolderShareRequest(null)}
            />
          )}
          <DeleteFolderDialog
            open={Boolean(folderDeleteRequest)}
            onClose={() => setFolderDeleteRequest(null)}
            onConfirm={handleConfirmFolderDelete}
            inGroup={activeLibrary === 'group'}
            groupName={currentGroup?.groupName}
          />
          {libraryControls}
          <Box
            data-cy="library-container"
            className="mobile-flat-card"
            sx={{
              backgroundColor: colors.card,
              borderRadius: '30px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            {activeLibrary === 'essays' ? (
              <>
                {renderEssayFolderSection(renderEssaySearchAndSortControls)}
                {renderEssayItems()}
              </>
            ) : (
              <>
                {renderFolderSection(() =>
                  renderLibraryControls({
                    sortValue: storySorter,
                    options: sortDropdownOptions,
                    actionButton: addStoryButton,
                    search: (
                      <LibrarySearch
                        setDisplayedStories={setDisplayedStories}
                        setDisplaySearchResults={setDisplaySearchResults}
                      />
                    ),
                  }),
                )}
                {lastQuery && (
                  <Box>
                    <Typography component="span">
                      <FormattedMessage id="showing-results-for" /> &quot;{lastQuery}&quot;:
                    </Typography>
                  </Box>
                )}
                {renderStoriesGrid()}
              </>
            )}
          </Box>

          {canUseAssistant && (
            <HelperSidebar>
              <GeneralChatbot />
            </HelperSidebar>
          )}
        </Box>
      </div>
    </div>
  )
}

export default StoryList
