import React, { useState, useEffect, useLayoutEffect } from 'react'
import { useNavigate } from 'react-router'
import { useSelector, shallowEqual } from 'react-redux'
import { capitalize, images } from 'Utilities/common'
import { FormattedMessage } from 'react-intl'
import Spinner from 'Components/Spinner'
import AppDialog from 'Components/ui/AppDialog'
import { dialogSx } from 'Components/ui/sx/dialogSx'
import { breakpoints } from 'Assets/mui_theme/designTokens'
import './HomeView.scss'

const extractFilters = object =>
  Object.entries(object)
    .filter(entry => entry[1])
    .map(([key]) => capitalize(key))

// Which custom icon each library / category pill uses (keys into the shared `images` map).
const LIBRARY_ICON = { public: 'globe04', private: 'lock01', group: 'users01Pick' }
const CATEGORY_ICON = {
  culture: 'brush01Pick',
  politics: 'globe02',
  science: 'microscope',
  sport: 'trophy01Pick',
}

// A "Pick a story" pill: icon on the left, label (+ optional count). Matches the 2026 modal design.
const PickButton = ({ handleClick, name, iconKey, storyNum }) => (
  <button type="button" className="practice-pick" data-cy={name} onClick={handleClick}>
    {iconKey && <img src={images[iconKey]} alt="" className="practice-pick-icon" />}
    <span className="practice-pick-label">
      <FormattedMessage id={capitalize(name)} />
      {storyNum != null && <span className="practice-pick-count">({storyNum})</span>}
    </span>
  </button>
)

// The 2026 dialog chrome at the design's 751px width.
const PICK_DIALOG_SX = dialogSx(751)
// Phones: the card fills the screen width with a 16px margin instead of a fixed 751px.
const PHONE_PAPER_SX = {
  [`@media (max-width: ${breakpoints.sheet}px)`]: {
    '& .MuiDialog-paper': { width: 'calc(100% - 32px)', maxWidth: 'none', m: 2 },
  },
}

// Practice dialog: start a random story from a chosen library or category.
const PracticeModal = ({ open, setOpen }) => {
  const navigate = useNavigate()
  const [libraries, setLibraries] = useState({
    public: true,
    private: true,
    group: true })
  const [categories, setCategories] = useState({
    culture: true,
    politics: true,
    science: true,
    sport: true,
    uncategorized: true })
  const [filteredStories, setFilteredStories] = useState([])

  const [randomStoryIndex, setRandom] = useState(0)

  const { stories, pending } = useSelector(({ stories }) => ({
    stories: stories.data,
    pending: stories.pending }), shallowEqual)

  const { user, refreshed } = useSelector(({ user }) => ({
    user: user.data,
    refreshed: user.refreshed }), shallowEqual)

  const [waiting, setWaiting] = useState(true)
  const [temp, setTemp] = useState(null)

  /**
   * This useEffect is needed because of case where refreshed=true,pending=false.
   * If removed, cypress tests will fail because the button disappears in the middle of testing.
   */
  useEffect(() => {
    if (refreshed && !pending) {
      if (temp) {
        clearTimeout(temp)
      }
      setTemp(
        setTimeout(() => {
          setWaiting(false)
        }, 500)
      )
    }

    return clearTimeout(temp)
  }, [pending, refreshed])

  // preload practice modal icons
  useLayoutEffect(() => {
    ;['star06Pick', 'lock01', 'globe02', 'users01Pick', 'brush01Pick', 'globe04', 'microscope', 'trophy01Pick'].forEach(
      key => {
        new Image().src = images[key]
      }
    )
  }, [])

  useEffect(() => {
    const librariesToShow = extractFilters(libraries)
    const categoriesToShow = extractFilters(categories)
    const safeStories = Array.isArray(stories) ? stories : []
    const userOid = user?.user?.oid

    const filtered = safeStories
      .filter(story => {
        if (!story) return false

        if (story.public) {
          return librariesToShow.includes('Public')
        }

        if (userOid && story.sharedwith && story.sharedwith.includes(userOid)) {
          return librariesToShow.includes('Private')
        }

        if (userOid && story.user !== userOid) {
          return librariesToShow.includes('Group')
        }

        return librariesToShow.includes('Private')
      })
      .filter(story => {
        if (categoriesToShow.includes('Uncategorized') && !story.category) {
          return true
        }

        return categoriesToShow.includes(story.category)
      })

    if (filtered.length > 0) {
      const random = Math.ceil(Math.random() * filtered.length) - 1
      setRandom(random)
    }

    setFilteredStories(filtered)
  }, [stories, libraries, categories])

  // A library or category pick opens a random matching story and closes the dialog.
  useEffect(() => {
    let jump = false
    for (const value of Object.values(libraries)) {
      if (!value) jump = true
    }
    for (const value of Object.values(categories)) {
      if (!value) jump = true
    }
    if (jump && filteredStories.length > 0) {
      // console.log(jump)
      // console.log(`/stories/${filteredStories[randomStoryIndex]._id}/practice`)
      navigate(`/stories/${filteredStories[randomStoryIndex]._id}/preview`) //practice-preview
      // The sidebar's copy never unmounts on navigation, so close explicitly.
      handleClose()
    }
  }, [filteredStories, randomStoryIndex])

  let filteredLink = ''

  if (filteredStories.length > 0) {
    filteredLink = `/stories/${filteredStories[randomStoryIndex]._id}/preview`
  }

  const handleLibraryChange = library => {
    const initLibraries = {
      public: false,
      private: false,
      group: false }
    const initCategories = {
      culture: true,
      politics: true,
      science: true,
      sport: true,
      uncategorized: true }
    setLibraries({ ...initLibraries, [library]: true })
    setCategories(initCategories)
  }

  // Resets the filters and closes the dialog.
  const handleClose = () => {
    setLibraries({
      public: true,
      private: true,
      group: true })
    setCategories({
      culture: true,
      politics: true,
      science: true,
      sport: true,
      uncategorized: true })
    setOpen(false)
  }

  const handleCategoryChange = category => {
    const initCategories = {
      culture: false,
      politics: false,
      science: false,
      sport: false,
      uncategorized: false }
    const initLibraries = {
      public: true,
      private: true,
      group: true }
    setLibraries(initLibraries)
    setCategories({
      ...initCategories,
      [category]: true })
  }

  return (
    <AppDialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      {...PICK_DIALOG_SX}
      sx={PHONE_PAPER_SX}
      title={<FormattedMessage id="pick-a-story" defaultMessage="Pick a story" />}
    >
      <div className="practice-modal-sections">
        <div className="practice-modal-section">
          <div className="practice-modal-label">
            <FormattedMessage id="practice-random-story-from-library" />
          </div>

          <div className="practice-modal-grid" data-cy="practice-libraries">
            {waiting ? (
              <div className="practice-pick practice-pick--loading">
                <Spinner inline />
              </div>
            ) : (
              <PickButton
                handleClick={() => {
                  navigate(filteredLink)
                  handleClose()
                }}
                name="All-Stories"
                iconKey="star06Pick"
                storyNum={filteredStories.length}
              />
            )}
            {['private', 'public', 'group'].map(key => (
              <PickButton
                key={key}
                handleClick={() => handleLibraryChange(key)}
                name={key}
                iconKey={LIBRARY_ICON[key]}
              />
            ))}
          </div>
        </div>

        <div className="practice-modal-section">
          <div className="practice-modal-label">
            <FormattedMessage id="or-from-category" />
          </div>
          <div className="practice-modal-grid" data-cy="practice-categories">
            {Object.entries(categories)
              .sort()
              .slice(0, 4)
              .map(([name]) => (
                <PickButton
                  key={name}
                  handleClick={() => handleCategoryChange(name)}
                  name={name}
                  iconKey={CATEGORY_ICON[name]}
                />
              ))}
          </div>
        </div>
      </div>
    </AppDialog>
  )
}

export default PracticeModal
