import FormattedHTMLMessage from 'Components/FormattedHTMLMessage'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { useSelector, useDispatch } from 'react-redux'
import AppMenu, { AppMenuItem } from 'Components/ui/AppMenu'
import { MenuRow } from 'Components/ui/menuRow'
import AppIcon from 'Components/ui/AppIcon'
import { mobileMenuSx } from 'Components/ui/sx'
import { Box, Slide, useScrollTrigger } from '@mui/material'
import AppSwitch from 'Components/ui/AppSwitch'
import { styled } from '@mui/material/styles'
import CustomTooltip from 'Components/CustomTooltip'
import AppTooltip from 'Components/ui/AppTooltip'
import CircleIcon from '@mui/icons-material/Circle'
import { Link, useNavigate, useLocation } from 'react-router'
import {
  logout,
  getLatestIRTScore,
  calculateIRTScore,
  getSelf,
  setIrtDummyScore,
  teacherSwitchView,
  setTeacherView,
} from 'Utilities/redux/userReducer'
import { sidebarSetOpen } from 'Utilities/redux/sidebarReducer'
import { getMetadata } from 'Utilities/redux/metadataReducer'
import { getPracticeHistory } from 'Utilities/redux/practiceHistoryReducer'
import {
  startAnonymousProgressTour,
  startLessonsTour,
  startLibraryTour,
  startProgressTour,
  startPracticeTour,
} from 'Utilities/redux/tourReducer'
import { getNews } from 'Utilities/redux/newsReducer'
import useWindowDimensions from 'Utilities/windowDimensions'
import {
  hiddenFeatures,
  capitalize,
  images,
  learningLanguageSelector,
  supportedLearningLanguages,
  getHelpLink,
  ACCESS,
  useHasAccess,
} from 'Utilities/common'
import { colors, breakpoints } from 'Assets/mui_theme/designTokens'
import useConnectionStatus from 'Utilities/useConnectionStatus'
import { FormattedMessage, useIntl } from 'react-intl'
import { setAnnotationsVisibility } from 'Utilities/redux/annotationsReducer'
import LanguageSelectDialog from './LanguageSelectView/LanguageSelectDialog'
import Tour from './Tour'
import { reloadIfNewDeploy } from 'Utilities/deployUpdates'
import {isStaging} from 'Utilities/common'

// Label, tooltip key and colour of the navbar connection dot for each useConnectionStatus() state.
const CONNECTION_DOT = {
  online: { id: 'connection-online', tooltipId: 'connection-online-tooltip', color: '#21A400' },
  'server-down': {
    id: 'connection-server-down',
    tooltipId: 'connection-server-down-tooltip',
    color: colors.alert,
  },
  offline: {
    id: 'connection-offline',
    tooltipId: 'connection-offline-tooltip',
    color: colors.error,
  },
}

// Layout wrappers that replace react-bootstrap's <Navbar.Collapse> / <Nav>. All the visual styling
// still comes from the app's own `.navbar*` classes in custom.scss — these only reproduce the flex
// plumbing bootstrap used to provide (the collapse grows to fill the row; each group is a flex row).
const NavCollapse = styled('div')({
  display: 'flex',
  flexGrow: 1,
  flexBasis: 'auto', // matches bootstrap's `.navbar-expand .navbar-collapse` (don't force a 100% wrap)
  alignItems: 'center',
})

const NavGroup = styled('div')({
  display: 'flex',
  alignItems: 'center',
})

// Fixed top bar plus an in-flow spacer of its exact (fractional) height.
// With hideOnScroll it slides away while scrolling down.
const FixedTopBar = ({ hideOnScroll, children }) => {
  const barRef = useRef(null)
  const [height, setHeight] = useState(null)
  const scrollingDown = useScrollTrigger()

  useLayoutEffect(() => {
    const bar = barRef.current
    // Not offsetHeight: it rounds 57.75 up to 58, and that extra 0.25px always shows a scrollbar.
    const measure = () => setHeight(bar.getBoundingClientRect().height)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  return (
    <Box sx={{ height }}>
      <Slide appear={false} direction="down" in={!(hideOnScroll && scrollingDown)}>
        <Box ref={barRef} sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 99 }}>
          {children}
        </Box>
      </Slide>
    </Box>
  )
}

const NewsWebSite = 'https://revitaai.github.io/faq-LEARNER-TOC.html'

// The message id for a language name: each segment capitalized, as the keys are written
// ("north-saami" -> "North-Saami"). Same normalisation the language picker does.
const localizedLanguageId = language =>
  (language || '')
    .split('-')
    .map(part => capitalize(part))
    .join('-')

// Initials for the profile avatar, e.g. "roman.yangarber" / "Roman Yangarber" → "RY".
const getInitials = name => {
  if (!name) return '?'
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
  const letters = parts
    .slice(0, 2)
    .map(part => part[0])
    .join('')
  return (letters || name.slice(0, 2)).toUpperCase()
}

// Top app bar: sidebar toggle, learning language, Elo score and the user-options menu.
export default function NavBar() {
  const user = useSelector(({ user }) => user.data)
  const {
    irtCalculationPending,
    pending: userPending,
    irt_dummy_score,
  } = useSelector(({ user }) => user)
  const { numUnreadNews } = useSelector(({ metadata }) => metadata)
  const { sessionId, answersPending } = useSelector(({ snippets }) => snippets)
  // const { show, open: encOpen, fcShow, fcOpen } = useSelector(({ encouragement }) => encouragement)
  const { focused: story, pending: storyPending } = useSelector(({ stories }) => stories)

  const open = useSelector(({ sidebar }) => sidebar.open)
  const storyLanguage = (storyPending == false) & (story != undefined) ? story.language : undefined
  const learningLanguage = useSelector(learningLanguageSelector)
  const { locale } = useSelector(({ locale }) => locale)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  const { width: windowWidth } = useWindowDimensions()
  const smallWindow = windowWidth < 700
  // Compact navbar from the same width the helper sidebar turns into a bottom sheet.
  const tinyWindow = windowWidth <= breakpoints.sheet
  const intl = useIntl()
  const connectionStatus = useConnectionStatus()
  const handleEloClick = () => {
    navigate('/profile/progress')
  }
  const isTeacher = user?.user?.is_teacher
  // Switching between the teacher and student views is a high-access feature; `is_teacher` alone
  // is not enough to show the toggle. The hook is called unconditionally, then combined.
  const hasHighAccess = useHasAccess(ACCESS.HIGH)
  const canSwitchTeacherView = isTeacher && hasHighAccess
  const teacherView = user?.teacherView
  const check = location.pathname
  const isMajorLanguage = supportedLearningLanguages?.major.includes(
    learningLanguage?.toLowerCase(),
  )

  const irt_support_languages = ['Russian', 'Finnish']

  const showStoryElo = location.pathname.includes('practice')
  const showFlashcardElo = hiddenFeatures && location.pathname.includes('flashcards')
  // Teacher-only group sub-pages have no student counterpart, so the switch stays hidden there.
  const showTeacherViewSwitch = !/^\/groups\/teacher\/.+/.test(location.pathname)
  const hasChosenLearningLanguage = user?.user?.last_used_language !== null

  const practiceHistory = useSelector(state => state.practiceHistory)
  const { flashcardHistory, irtExerciseHistory, eloExerciseHistory } = practiceHistory
  const [helpLink, setHelpLink] = useState(null)
  const [darkVisual, setDarkVisual] = useState(false) // Dark Theme toggle — visual only for now
  const [langDialogOpen, setLangDialogOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  // User-menu navigation; after a new deploy it becomes a full page load of the new version.
  const goFromMenu = path => {
    navigate(path)
    reloadIfNewDeploy()
  }

  const signOut = () => {
    dispatch(logout())
    navigate('/')
  }
  const tourOngoing = useSelector(state => state.tour.run)
  const showProfileDropdown = useSelector(state => state.dropdown.showProfileDropdown)
  const profileDropdownRef = useRef()

  const handleProfileButtonCLick = () => {
    if (showProfileDropdown) {
      dispatch({ type: 'CLOSE_PROFILE_DROPDOWN' })
    } else {
      dispatch({ type: 'SHOW_PROFILE_DROPDOWN' })
    }
  }
  const handleTourStart = () => {
    if (location.pathname.includes('profile')) {
      if (!location.pathname.includes('progress')) {
        navigate('/profile/progress')
      }
      dispatch({ type: 'SHOW_PROFILE_DROPDOWN' })
      if (user?.user?.email === 'anonymous_email') {
        dispatch(startAnonymousProgressTour())
      } else {
        dispatch(startProgressTour())
      }
    } else if (location.pathname.includes('lessons')) {
      dispatch(startLessonsTour())
    } else if (location.pathname.includes('library')) {
      dispatch(startLibraryTour())
    } else if (location.pathname.includes('preview') || location.pathname.includes('review')) {
      dispatch(startPracticeTour())
    } else if (location.pathname.includes('/practice')) {
      dispatch({ type: 'PRACTICE_TOUR_ALTERNATIVE' })
    } else {
      dispatch({ type: 'TOUR_RESTART' })
    }
  }

  const handleNewsClick = async () => {
    await Promise.all([dispatch(getNews()), dispatch(getMetadata(learningLanguage))])
  }

  const getLearningLanguageFlag = () => {
    const lastUsedLanguage = user?.user?.last_used_language

    if (lastUsedLanguage) {
      return images[`flag${capitalize(lastUsedLanguage.toLowerCase().split('-').join(''))}`]
    }
    return null
  }

  const confirmNewsClick = (event, url) => {
    const confirmationMessage = `${intl.formatMessage({ id: 'news-redirection-message' })}: ${url}`
    if (window.confirm(confirmationMessage)) {
      return true
    }
    event.preventDefault()
  }

  useEffect(() => {
    dispatch(setIrtDummyScore(undefined))
    dispatch(getLatestIRTScore(learningLanguage))
  }, [sessionId])

  useEffect(() => {
    if (answersPending == false) {
      dispatch(setIrtDummyScore(undefined))
      dispatch(calculateIRTScore(learningLanguage))
    }
  }, [answersPending])

  // Refreshes the user on mount and whenever an IRT request settles. The read NavBar itself starts
  // on mount changes nothing server-side, so the refresh after it would repeat the mount one.
  const isFirstIrtRun = useRef(true)
  const skipNextUserRefresh = useRef(false)
  useEffect(() => {
    const firstRun = isFirstIrtRun.current
    isFirstIrtRun.current = false
    if (irtCalculationPending) return
    if (skipNextUserRefresh.current) {
      skipNextUserRefresh.current = false
      return
    }
    dispatch(getSelf())
    if (firstRun) skipNextUserRefresh.current = true
  }, [irtCalculationPending])

  useEffect(() => {
    if (!userPending) {
      if (irt_dummy_score == undefined) {
        const irtScore =
          irtExerciseHistory && irtExerciseHistory.length > 0
            ? irtExerciseHistory[irtExerciseHistory.length - 1].score
            : undefined
        dispatch(setIrtDummyScore(irtScore))
      }
      setHelpLink(getHelpLink(locale, isTeacher, learningLanguage))
    }
  }, [user])

  useEffect(() => {
    dispatch(getMetadata(learningLanguage))
    setHelpLink(getHelpLink(locale, isTeacher, learningLanguage))
  }, [learningLanguage])

  useEffect(() => {
    const date_now = dayjs().toDate()
    const start_query_date = dayjs('2021-01-01').toDate()
    dispatch(getPracticeHistory(start_query_date, date_now))
  }, [])

  // Phones are student-only: teacher view (teachers' login default, or set on a wider screen) turns
  // off whenever the screen is phone-sized; teacher group pages move to the student list.
  useEffect(() => {
    if (!tinyWindow || !teacherView) return
    dispatch(setTeacherView(false))
    dispatch({ type: 'SET_STUDENT_HOME_TOUR_STEPS' })
    if (location.pathname.startsWith('/groups/teacher')) {
      navigate('/groups/student', { replace: true })
    }
  }, [tinyWindow, teacherView])

  // Flips teacher/student view; on a Groups page also moves to the other role's groups list.
  const handleStudentViewSwitch = () => {
    dispatch(teacherSwitchView())
    if (location.pathname.startsWith('/groups/')) {
      navigate(teacherView ? '/groups/student' : '/groups/teacher')
    }
    if (teacherView) {
      dispatch({ type: 'SET_STUDENT_HOME_TOUR_STEPS' })
    } else {
      dispatch({ type: 'SET_TEACHER_HOME_TOUR_STEPS' })
    }
  }

  const irt_score =
    irtExerciseHistory && irtExerciseHistory.length > 0
      ? irtExerciseHistory[irtExerciseHistory.length - 1].score
      : 0

  const elo_score =
    eloExerciseHistory && eloExerciseHistory.length > 0
      ? eloExerciseHistory[eloExerciseHistory.length - 1].score
      : 0

  const flashcardElo =
    user && flashcardHistory && flashcardHistory.length > 0
      ? flashcardHistory[flashcardHistory.length - 1].score
      : 0

  // Navbar grammar score (IRT where supported, else ELO) with its explanation tooltip.
  const get_student_ability_score_component = () => {
    if (storyLanguage == undefined) {
      return <div />
    }
    let ability_score = elo_score
    let grammar_score_type = 'elo'
    if (irt_support_languages.includes(storyLanguage)) {
      // IRT is on a 0–100 scale, so it reads as "x/100"; Elo is an open-ended rating and stays bare.
      ability_score = irtCalculationPending
        ? '...'
        : irt_dummy_score != undefined
          ? `${Math.round(irt_dummy_score * 10) / 10}/100`
          : '...'
      grammar_score_type = 'irt'
    }
    return (
      <CustomTooltip
        permanent
        placement="top"
        title={<FormattedHTMLMessage id={`explanations-popup-story-${grammar_score_type}`} />}
      >       
        <div
          className="navbar-basic-item tour-practice-elo-score"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginRight: tinyWindow ? 16 : 40,
            fontSize: 16,
            lineHeight: 1,
            color: colors.ink,
          }}
        >
          <img src={images.star01} alt="" width={24} height={24} style={{ display: 'block' }} />
          {ability_score}
        </div>
      </CustomTooltip>
    )
  }

  const blackToWhiteFilter =
    'invert(92%) sepia(94%) saturate(29%) hue-rotate(251deg) brightness(108%) contrast(100%)'

  // DEMO ONLY — /essay-writing is public for now, and the bar would otherwise
  // vanish there along with the way back out of the page. The user-dependent parts below fall back
  // to nothing when there is no account. REVERT BEFORE RELEASE with the routes in Router.js.
  const onPublicDemoRoute = location.pathname === '/essay-writing'
  if (!user && !onPublicDemoRoute) return null

  // The wordmark, linking home, with the connection dot; phones show the dot only on a problem.
  const revitaLogo = (
    <Link
      to="/home"
      style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}
    >
      <Box
        component="span"
        data-cy="revita-logo"
        className="navbar-revita-logo tour-home-welcome"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          fontWeight: tinyWindow ? 500 : 400,
          lineHeight: 1,
          color: colors.ink,
        }}
      >
        Revita
        {hiddenFeatures && (
          <sup style={{ fontSize: '0.45em', lineHeight: 1 }}>&beta;</sup>
        )}
        {(!tinyWindow || connectionStatus !== 'online') && (
          <AppTooltip
            keyId={CONNECTION_DOT[connectionStatus].tooltipId}
            placement="bottom"
          >
            <CircleIcon
              role="img"
              aria-hidden={false}
              aria-label={intl.formatMessage({ id: CONNECTION_DOT[connectionStatus].id })}
              data-cy="connection-status-dot"
              style={{
                display: 'flex',
                alignSelf: 'flex-start',
                fontSize: 10,
                color: CONNECTION_DOT[connectionStatus].color,
                margin: '2px 6px',
              }}
            />
          </AppTooltip>
        )}
      </Box>
    </Link>
  )

  // The learning language's flag, which opens the language picker.
  const languageFlag = (
    user?.user?.last_used_language && (
      <div
        style={{ display: 'inline-flex', alignItems: 'center', marginLeft: tinyWindow ? 20 : 0 }}
      >
        <CustomTooltip
          placement="bottom-end"
          title={intl.formatMessage({
            id: 'click-to-change-learning-language-explanation',
          })}
        >
          <span
            role="button"
            tabIndex={0}
            data-cy="navbar-learning-language"
            className="tour-home-learning-language"
            onClick={() => setLangDialogOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}
          >
            {/* Flag only; the language name stays as its alt text for screen readers. */}
            <img
              src={getLearningLanguageFlag()}
              alt={intl.formatMessage({
                id: localizedLanguageId(user?.user?.last_used_language),
              })}
              className="navbar-flag"
              // Light grey outline so white flag stripes don't melt into the cream bar.
              style={{ border: '1px solid #D9D9D9' }}
            />
          </span>
        </CustomTooltip>
      </div>
    )
  )

  return (
    // The phone sidebar hangs from the bar, so the bar stays while it is open.
    <FixedTopBar hideOnScroll={smallWindow && !open}>
      <Box
        component="nav"
        // mui-fixed: while a menu hides the scrollbar, MUI adds its width to this padding, so the
        // items stay put and the background still runs to the edge.
        className="navbar mui-fixed"
        style={{
          // 40px at both ends on desktop, 10px on phones.
          padding: tinyWindow ? '0 10px' : '8px 40px',
          flexWrap: 'nowrap',
          borderBottom: `${tinyWindow ? 2 : 1}px solid ${colors.cardBorder}`,
          background: isStaging
            ? `linear-gradient(to bottom, #FF0900 0 7px, ${colors.card} 7px)`
            : colors.card,
        }}
      >
        <Tour />
        <LanguageSelectDialog open={langDialogOpen} onClose={() => setLangDialogOpen(false)} />
        <AppIcon
          src={tinyWindow && open ? images.xClose : images.menu2}
          size={24}
          role="img"
          aria-label={tinyWindow && open ? 'close' : 'menu'}
          aria-hidden={false}
          onClick={() => dispatch(sidebarSetOpen(!open))}
          className="sidebar-hamburger tour-home-sidebar"
          data-cy="hamburger"
          style={{
            cursor: 'pointer',
            display: 'block',            
          }}
        />
        <NavCollapse>
          {/********************************* HAMBURGER *********************************/}
          {/* Phones: the flag next to the hamburger, the wordmark centred in the space left. */}
          {tinyWindow ? (
            <>
              {languageFlag}
              <Box sx={{ mx: 'auto' }}>{revitaLogo}</Box>
            </>
          ) : (
            <NavGroup sx={{ mr: 'auto' }}>
              <div
                className="navbar-container"
                style={{ display: 'flex', alignItems: 'center' }}
              >
                {revitaLogo}
                {languageFlag}
              </div>
            </NavGroup>
          )}
          {/********************************* ELO SCORE *********************************/}
          <NavGroup>            
            <div className="navbar-container" style={{ display: 'flex', alignItems: 'center' }}>
              <Box
                component="span"
                onClick={handleEloClick}
                onKeyDown={() => dispatch(setAnnotationsVisibility(true))}
                sx={{ display: 'inline-flex', alignItems: 'center' }}
              >
                {showStoryElo && get_student_ability_score_component()}
                {showFlashcardElo && (
                  <CustomTooltip
                    permanent
                    placement="top"
                    title={
                      <FormattedHTMLMessage
                        id="explanations-popup-flashcard-elo"
                        value={{ score_type: 'ELO' }}
                      />
                    }
                  >                    
                    <div
                      className="navbar-basic-item"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,                        
                        marginRight: tinyWindow ? 8 : 40,
                        fontSize: 16,
                        lineHeight: 1,
                        color: colors.ink,
                      }}
                    >
                      <img
                        src={images.cardsIcon}
                        alt=""
                        width={24}
                        height={24}
                        style={{ display: 'block' }}
                      />
                      {flashcardElo}
                    </div>
                  </CustomTooltip>
                )}
              </Box>
            </div>
          </NavGroup>
          {/******************************* USER OPTIONS *******************************/}
          <NavGroup>
            {/* No switch on phones: they are student-only (effect above). */}
            {canSwitchTeacherView && showTeacherViewSwitch && !tinyWindow && (
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',                  
                  mr: tinyWindow ? '8px' : '40px',
                }}
              >
                {/* ≤breakpoints.sheet: no labels, only the switch (it keeps an aria-label). */}
                {!tinyWindow && (
                  <span
                    style={{
                      fontSize: 16,
                      color: colors.ink,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {intl.formatMessage({ id: 'teacher' })}
                  </span>
                )}
                <AppSwitch
                  checked={!teacherView}
                  onChange={handleStudentViewSwitch}
                  offColor={colors.blue}
                  size={tinyWindow ? 'sm' : undefined}
                  slotProps={{
                    input: {
                      'aria-label': `${intl.formatMessage({ id: 'teacher' })} / ${intl.formatMessage({
                        id: 'student',
                      })}`,
                    },
                  }}
                />
                {!tinyWindow && (
                  <span
                    style={{
                      fontSize: 16,
                      color: colors.ink,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {intl.formatMessage({ id: 'student' })}
                  </span>
                )}
              </Box>
            )}
            <AppMenu
              minWidth={240}
              borderRadius="30px"
              onOpenChange={setUserMenuOpen}
              // Phones: 40px from the avatar's top is the bar's bottom edge.
              anchorOrigin={{ vertical: tinyWindow ? 40 : 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              {...(tinyWindow && {
                // Pinned to the screen edge: MUI's inline `left` leaves a scrollbar-wide gap.
                sx: {
                  '& .MuiPopover-paper': { ...mobileMenuSx, left: 'auto !important', right: 0 },
                },
              })}
              trigger={
                <Box
                  data-cy="user-options"
                  sx={{
                    position: 'relative',
                    width: tinyWindow ? 32 : 36,
                    height: tinyWindow ? 32 : 36,
                    borderRadius: '50%',
                    backgroundColor: tinyWindow && userMenuOpen ? colors.profileIconOpen : colors.ink,
                    color: tinyWindow ? colors.card : '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: tinyWindow ? 16 : 13,
                    fontWeight: tinyWindow ? 500 : 600,
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  {getInitials(user?.user?.username)}
                  {numUnreadNews > 0 && !tinyWindow && (
                    <span
                      style={{
                        position: 'absolute',
                        top: -1,
                        right: -1,
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: '#ff944d',
                        border: `2px solid ${colors.card}`,
                      }}
                    />
                  )}
                </Box>
              }
            >
              {/* Phones show Progress, Groups, Settings and Logout. */}
              {tinyWindow && (
                <AppMenuItem
                  icon={<AppIcon src={images.rocket} size={24} />}
                  onClick={() => goFromMenu('/profile/progress')}
                  style={{ marginBottom: 20 }}
                >
                  <FormattedMessage id="Progress" defaultMessage="Progress" />
                </AppMenuItem>
              )}
              {!tinyWindow && (
                <AppMenuItem
                  icon={<AppIcon src={images.user01} size={22} />}
                  onClick={() =>
                    goFromMenu(
                      teacherView && canSwitchTeacherView ? '/profile/account' : '/profile/main',
                    )
                  }
                >
                  <FormattedMessage id="your-profile" defaultMessage="Your Profile" />
                </AppMenuItem>
              )}
              {/* <AppMenuItem
                icon={<AppIcon src={images.bell04} size={22} />}
                href={NewsWebSite}
                target="_blank"
                rel="noopener noreferrer"
                onClick={event => {
                  // Confirm before leaving; if the user proceeds, also mark the news as read.
                  if (confirmNewsClick(event, NewsWebSite)) handleNewsClick()
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <FormattedMessage id="notifications" defaultMessage="Notifications" />
                  {numUnreadNews > 0 && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 20,
                        height: 20,
                        padding: '0 6px',
                        borderRadius: 999,
                        backgroundColor: '#dc3545',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {numUnreadNews}
                    </span>
                  )}
                </span>
              </AppMenuItem> */}
              {/* The two roles are separate pages: a teacher manages groups, a student joins one
                  with a key. Which one this opens follows the view the user is in. */}
              <AppMenuItem
                icon={<AppIcon src={images.users01} size={tinyWindow ? 24 : 22} />}
                onClick={() => goFromMenu(teacherView ? '/groups/teacher' : '/groups/student')}
              >
                <FormattedMessage id="Groups" defaultMessage="Groups" />
              </AppMenuItem>
              <AppMenuItem
                icon={<AppIcon src={images.settings02} size={tinyWindow ? 24 : 22} />}
                onClick={() => goFromMenu('/profile/settings')}
              >
                <FormattedMessage id="Settings" defaultMessage="Settings" />
              </AppMenuItem>
              {/* Staging/dev only: the switch is visual-only for now (no theme behind it). */}
              {hiddenFeatures && !tinyWindow && (
                <MenuRow
                  style={{ justifyContent: 'space-between', cursor: 'default' }}
                  icon={
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
                      <AppIcon src={images.brush01} size={22} />
                      <FormattedMessage id="dark-theme" defaultMessage="Dark Theme" />
                    </span>
                  }
                >
                  <AppSwitch checked={darkVisual} onChange={() => setDarkVisual(v => !v)} />
                </MenuRow>
              )}
              <AppMenuItem
                icon={<AppIcon src={images.logOut01} size={tinyWindow ? 24 : 22} />}
                onClick={signOut}
                style={tinyWindow ? { marginTop: 20 } : undefined}
              >
                <FormattedMessage id="Logout" defaultMessage="Logout" />
              </AppMenuItem>
            </AppMenu>
          </NavGroup>
          {/******************************* END *******************************/}
        </NavCollapse>
      </Box>
    </FixedTopBar>
  )
}
