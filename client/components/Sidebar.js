/* global __VERSION__, __COMMIT__ */
import React, { useState, useLayoutEffect } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import { FormattedMessage } from 'react-intl'
import { Box } from '@mui/material'
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined'
// getHelpLink: restore with the Help menu item.
import { images, hiddenFeatures, ACCESS, useHasAccess } from 'Utilities/common'
import { sidebarSetOpen } from 'Utilities/redux/sidebarReducer'
import {
  startAnonymousProgressTour,
  startLessonsTour,
  startLibraryTour,
  startProgressTour,
  startPracticeTour,
} from 'Utilities/redux/tourReducer'
import ContactUs from './StaticContent/ContactUs'
import PracticeModal from './HomeView/PracticeModal'
import { assembleActivityLink } from 'Utilities/activityLink'
import { reloadIfNewDeploy } from 'Utilities/deployUpdates'
import { openAddStoryOptions } from 'Utilities/redux/helperSidebarReducer'
import { MenuRow } from 'Components/ui/menuRow'
import AppIcon from 'Components/ui/AppIcon'
import { mobileMenuSx } from 'Components/ui/sx'
import { breakpoints, colors, shape } from 'Assets/mui_theme/designTokens'
import useWindowDimensions from 'Utilities/windowDimensions'

const DRAWER_WIDTH = 320
const FADE = '0.35s ease-in-out'
const MENU_GROUP = { display: 'flex', flexDirection: 'column' }
const MENU_ICON = 22
const LIST_PAD = 20

// Text box of a text node, which the wordmark copy has to cover exactly.
const textRect = node => {
  const range = document.createRange()
  range.selectNodeContents(node)
  return range.getBoundingClientRect()
}

// Where the navbar's hamburger and "Revita" text sit, so the drawer header can cover them exactly.
const measureNavbarAnchors = () => {
  const burger = document.querySelector('[data-cy=hamburger]')
  const logo = document.querySelector('[data-cy=revita-logo]')
  const nav = document.querySelector('nav.navbar')
  if (!burger || !logo?.firstChild || !nav) return null
  const b = burger.getBoundingClientRect()
  const t = textRect(logo.firstChild)
  const { fontSize, fontFamily, fontWeight, letterSpacing, color } = getComputedStyle(logo)
  return {
    close: { left: b.left, top: b.top, size: b.width },
    // A line-height equal to the text box puts the glyphs at the box's top edge.
    word: {
      left: t.left,
      top: t.top,
      lineHeight: `${t.height}px`,
      fontSize,
      fontFamily,
      fontWeight,
      letterSpacing,
      color,
    },
    navBottom: nav.getBoundingClientRect().bottom,
  }
}

/**
 * Sidebar — the left "system" menu (Revita features + info), overlay drawer styled like AppMenu.
 * User-account items (Profile, Groups, Settings, Notifications, Dark Theme, Logout) live in the
 * navbar's user-options menu instead. Rows reuse the shared `MenuRow` so they match the dropdowns.
 * Phones show only Dive in, Library, Flashcards, About and Server status.
 */
export default function Sidebar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  const user = useSelector(({ user }) => user.data)
  const open = useSelector(({ sidebar }) => sidebar.open)
  const { hasAdaptiveTests, aReadingComprehensionEnabled } = useSelector(({ metadata }) => metadata)
  const stories = useSelector(({ stories }) => stories.data)
  const lastActivity = useSelector(({ activity }) => activity.lastActivity)
  // Only the hidden Help link uses locale; restore with it.
  // const { locale } = useSelector(({ locale }) => locale)
  const canAccessLessons = useHasAccess(ACCESS.HIGH)
  const learningLanguage = user?.user?.last_used_language
  const isTeacher = user?.user?.is_teacher
  const activityLink = assembleActivityLink(lastActivity, {
    stories,
    learningLanguage,
    readingComprehensionEnabled: aReadingComprehensionEnabled,
  })
  const mobile = useWindowDimensions().width <= breakpoints.sheet
  // The menu follows the view, not the role: teachers can use the student view, phones always do.
  const inTeacherView = isTeacher && user?.teacherView && !mobile
  // Profile/Progress are hidden only for teachers who can switch to student view to see them.
  const hidesStudentProfile = inTeacherView && canAccessLessons

  const [practiceModalOpen, setPracticeModalOpen] = useState(false)
  const [contactUsOpen, setContactUsOpen] = useState(false)
  const [navbarAnchors, setAnchors] = useState(null)
  const anchors = mobile ? null : navbarAnchors
  const iconSize = mobile ? 24 : MENU_ICON
  // Menu icons centred under the X; on narrow bars the list inset shrinks, keeping 8px in the row.
  const iconLeft = anchors && anchors.close.left + (anchors.close.size - MENU_ICON) / 2
  const listPadLeft = anchors ? Math.min(LIST_PAD, Math.max(0, iconLeft - 8)) : LIST_PAD

  // Re-measure the navbar on open and on resize; kept while closing so the fade-out stays put.
  useLayoutEffect(() => {
    if (!open) return undefined
    const measure = () => setAnchors(measureNavbarAnchors())
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [open])

  const closeSidebar = () => dispatch(sidebarSetOpen(false))

  // Menu navigation; after a new deploy it becomes a full page load of the new version.
  const go = path => {
    navigate(path)
    closeSidebar()
    reloadIfNewDeploy()
  }

  // Starts the tour for the current page; teacher view on profile gets the general tour.
  const handleTourStart = () => {
    if (location.pathname.includes('profile') && !hidesStudentProfile) {
      if (!location.pathname.includes('progress')) navigate('/profile/progress')
      if (user.user.email === 'anonymous_email') dispatch(startAnonymousProgressTour())
      else dispatch(startProgressTour())
    } else if (location.pathname.includes('lessons') && hiddenFeatures) {
      dispatch(startLessonsTour())
    } else if (location.pathname.includes('library')) {
      dispatch(startLibraryTour())
    } else if (
      (location.pathname.includes('preview') || location.pathname.includes('review')) &&
      hiddenFeatures
    ) {
      dispatch(startPracticeTour())
    } else if (location.pathname.includes('/practice') && hiddenFeatures) {
      dispatch({ type: 'PRACTICE_TOUR_ALTERNATIVE' })
    } else {
      dispatch({ type: 'TOUR_RESTART' })
    }
    closeSidebar()
  }

  // Help is hidden until its content is updated; restore with the menu item below.
  // const helpLink = getHelpLink(locale, isTeacher, learningLanguage)
  const isActive = path => location.pathname.startsWith(path)

  if (!user) return null

  // Its own group on desktop; phones list it right under About.
  const serverStatusRow = (
    <MenuRow
      icon={<AppIcon src={images.activityHeart} size={iconSize} />}
      href="https://revitaai.github.io/SERVER-STATUS.html"
      target="_blank"
      rel="noopener noreferrer"
      onClick={closeSidebar}
    >
      <FormattedMessage id="server-status" />
    </MenuRow>
  )

  return (
    <>
      <Box
        data-cy="sidebar-overlay"
        onClick={closeSidebar}
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 1000,

          opacity: open ? 1 : 0,
          visibility: open ? 'visible' : 'hidden',
          transition: `opacity ${FADE}, visibility ${FADE}`,
        }}
      />

      <ContactUs open={contactUsOpen} setOpen={setContactUsOpen} />
      <PracticeModal open={practiceModalOpen} setOpen={setPracticeModalOpen} />

      <Box
        component="aside"
        data-cy="sidebar-panel"
        // Stays in the DOM when closed (faded out); inert makes it unclickable and unfocusable.
        inert={!open}
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: DRAWER_WIDTH,
          zIndex: 1001,
          boxSizing: 'border-box',
          backgroundColor: colors.card,
          borderBottomLeftRadius: shape.cardRadius,
          borderBottomRightRadius: shape.cardRadius,
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          padding: '28px 0',
          color: colors.ink,
          opacity: open ? 1 : 0,
          visibility: open ? 'visible' : 'hidden',
          transition: `opacity ${FADE}, visibility ${FADE}`,
          // Phones: a dropdown under the navbar, only as tall as its rows.
          ...(mobile && {
            ...mobileMenuSx,
            top: 'var(--navbar-height)',
            bottom: 'auto',
            maxHeight: 'calc(100% - var(--navbar-height))',
          }),
        }}
      >
        {/* Header: X and wordmark over the navbar hamburger and logo; else a plain row.
            Phones keep the navbar in view, with its hamburger as the X. */}
        {!mobile && (
          <Box
            sx={
              anchors
                ? { height: anchors.navBottom - 8, flexShrink: 0 }
                : { display: 'flex', alignItems: 'center', gap: '14px', padding: '4px 12px 16px' }
            }
          >
            <AppIcon
              src={images.xClose}
              size={anchors?.close.size ?? 24}
              role="img"
              aria-label="close"
              aria-hidden={false}
              onClick={closeSidebar}
              data-cy="sidebar-close-hamburger"
              style={{
                cursor: 'pointer',
                display: 'block',
                ...(anchors && {
                  position: 'absolute',
                  left: anchors.close.left,
                  top: anchors.close.top,
                }),
              }}
            />
            <span
              style={
                anchors
                  ? { position: 'absolute', whiteSpace: 'nowrap', ...anchors.word }
                  : { fontSize: 24, fontWeight: 500, color: colors.ink }
              }
            >
              Revita
            </span>
          </Box>
        )}

        {/* System navigation: groups 20px apart; an absent group leaves no extra gap. */}
        <Box
          sx={{
            ...MENU_GROUP,
            gap: '20px',
            overflowY: 'auto',
            flexGrow: 1,
            padding: mobile ? 0 : `0 ${LIST_PAD}px 0 ${listPadLeft}px`,
            ...(anchors && { '& .app-menu-row': { paddingLeft: `${iconLeft - listPadLeft}px` } }),
          }}
        >
          <Box sx={MENU_GROUP}>
            {!mobile && (
              <MenuRow
                icon={<AppIcon src={images.iconHome} size={22} />}
                selected={isActive('/home') || isActive('/welcome')}
                onClick={() => go('/home')}
              >
                <FormattedMessage id="Home" defaultMessage="Home" />
              </MenuRow>
            )}

            {inTeacherView ? (
              <>
                {/* Teacher view: Groups - Add new stories - Library - Lessons */}
                <MenuRow
                  icon={<AppIcon src={images.users01} size={22} />}
                  selected={isActive('/groups')}
                  onClick={() => go('/groups/teacher')}
                >
                  <FormattedMessage id="Groups" />
                </MenuRow>
                <MenuRow
                  icon={<AppIcon src={images.starBlack} size={22} />}
                  onClick={() => {
                    dispatch(openAddStoryOptions())
                    closeSidebar()
                  }}
                >
                  <FormattedMessage id="add-your-stories" />
                </MenuRow>
                <MenuRow
                  data-cy="sidebar-library"
                  icon={<AppIcon src={images.libraryBig} size={22} />}
                  selected={isActive('/library')}
                  onClick={() => go('/library')}
                >
                  <FormattedMessage id="Library" />
                </MenuRow>
                {canAccessLessons && (
                  <MenuRow
                    icon={<AppIcon src={images.bookOpen} size={22} />}
                    selected={isActive('/lessons')}
                    onClick={() => go('/lessons/library')}
                  >
                    <FormattedMessage id="Lessons" />
                  </MenuRow>
                )}
              </>
            ) : (
              <>
                {/* Student view: Continue - Dive In! - Library - Flashcards - Lessons - Essay */}
                {activityLink && !mobile && (
                  <MenuRow
                    icon={<AppIcon src={images.playCircle} size={22} />}
                    onClick={() => go(activityLink)}
                  >
                    <FormattedMessage id="continue-activity" />
                  </MenuRow>
                )}
                <MenuRow
                  icon={<AppIcon src={images.waves} size={iconSize} />}
                  onClick={() => {
                    setPracticeModalOpen(true)
                    closeSidebar()
                  }}
                >
                  <FormattedMessage id="practice-now" />
                </MenuRow>
                <MenuRow
                  data-cy="sidebar-library"
                  icon={
                    <AppIcon src={mobile ? images.bookOpen : images.libraryBig} size={iconSize} />
                  }
                  selected={isActive('/library')}
                  onClick={() => go('/library')}
                >
                  <FormattedMessage id="Library" />
                </MenuRow>
                <MenuRow
                  icon={<AppIcon src={images.cardsIcon} size={iconSize} />}
                  selected={isActive('/flashcards')}
                  onClick={() => go('/flashcards/fillin')}
                >
                  <FormattedMessage id="Flashcards" />
                </MenuRow>
                {canAccessLessons && !mobile && (
                  <MenuRow
                    icon={<AppIcon src={images.bookOpen} size={22} />}
                    selected={isActive('/lessons')}
                    onClick={() => go('/lessons/library')}
                  >
                    <FormattedMessage id="Lessons" />
                  </MenuRow>
                )}
                {hiddenFeatures && !mobile && (
                  <>
                    <MenuRow
                      icon={<AppIcon src={images.edit03} size={22} />}
                      selected={isActive('/essay-writing')}
                      onClick={() => go('/essay-writing')}
                    >
                      <FormattedMessage id="essay-writing" />
                    </MenuRow>
                    <MenuRow
                      icon={<MicNoneOutlinedIcon sx={{ fontSize: 22 }} />}
                      selected={isActive('/speaking-clinic')}
                      onClick={() => go('/speaking-clinic')}
                    >
                      <FormattedMessage
                        id="speaking-clinic-title"
                        defaultMessage="Speaking Clinic"
                      />
                    </MenuRow>
                  </>
                )}
              </>
            )}

            {/* Quick test is student-only; Progress too, for teachers who can switch views. */}
            {!inTeacherView && hasAdaptiveTests && !mobile && (
              <MenuRow
                icon={<AppIcon src={images.trophy01} size={22} />}
                selected={isActive('/adaptive-test')}
                onClick={() => go('/adaptive-test')}
              >
                <FormattedMessage id="adaptive-test" />
              </MenuRow>
            )}
            {!hidesStudentProfile && !mobile && (
              <MenuRow
                icon={<AppIcon src={images.rocket} size={22} />}
                selected={isActive('/profile/progress')}
                onClick={() => go('/profile/progress')}
              >
                <FormattedMessage id="Progress" defaultMessage="Progress" />
              </MenuRow>
            )}
          </Box>
          {hiddenFeatures && !mobile && (
            <Box sx={MENU_GROUP}>
              <MenuRow
                icon={<AppIcon src={images.fileCheck03} size={22} />}
                onClick={() => go('/test-construction')}
              >
                Grammar check
              </MenuRow>
              <MenuRow
                icon={<AppIcon src={images.fileCheck03} size={22} />}
                onClick={() => go('/test-debug')}
              >
                Feedback check
              </MenuRow>
              <MenuRow
                icon={<AppIcon src={images.fileCheck03} size={22} />}
                onClick={() => go('/correction-debug')}
              >
                Correction check
              </MenuRow>
            </Box>
          )}

          <Box sx={MENU_GROUP}>
            {/* Help is hidden until its content is updated (also the 'help' tour step in stepOrders.js).
            <MenuRow
              className="tour-home-help"
              icon={<AppIcon src={images.helpCircle} size={22} />}
              href={helpLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeSidebar}
            >
              <FormattedMessage id="help" />
            </MenuRow>
            */}
            {!mobile && (
              <MenuRow
                className="tour-shared-end tour-home-begin-practicing"
                data-cy="sidebar-start-tour"
                icon={<AppIcon src={images.route} size={22} />}
                onClick={handleTourStart}
              >
                <FormattedMessage id="start-tour" />
              </MenuRow>
            )}
            <MenuRow
              icon={<AppIcon src={images.asterisk02} size={iconSize} />}
              href="https://revitaai.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              data-cy="about-button"
              onClick={closeSidebar}
            >
              <FormattedMessage id={mobile ? 'about-revita' : 'about'} />
            </MenuRow>
            {mobile && serverStatusRow}
            {!mobile && (
              <MenuRow
                icon={<AppIcon src={images.mail05} size={22} />}
                data-cy="navbar-tc-button"
                onClick={() => {
                  setContactUsOpen(true)
                  closeSidebar()
                }}
              >
                <FormattedMessage id="contact-us" />
              </MenuRow>
            )}
          </Box>
          {!mobile && serverStatusRow}
        </Box>

        {/* Build info (injected by vite: __VERSION__ = build time, __COMMIT__ = short hash) */}
        {!mobile && (
          <Box
            sx={{
              mt: 1,
              textAlign: 'center',
              color: colors.muted,
              fontSize: 11,
              lineHeight: 1.4,
            }}
          >
            <div>{`Built: ${__VERSION__}`}</div>
            <div>{__COMMIT__}</div>
          </Box>
        )}
      </Box>
    </>
  )
}
