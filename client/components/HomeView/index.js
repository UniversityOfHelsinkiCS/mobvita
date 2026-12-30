import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { FormattedMessage } from 'react-intl'
import { images, supportedLearningLanguages, ACCESS, useHasAccess } from 'Utilities/common'
import { useDispatch, useSelector } from 'react-redux'
import { getGroups } from 'Utilities/redux/groupsReducer'
import { getAllStories } from 'Utilities/redux/storiesReducer'
import CustomTooltip from 'Components/CustomTooltip'
import AppActionCard from 'Components/ui/AppActionCard'
import AppIcon from 'Components/ui/AppIcon'
import useWindowDimensions from 'Utilities/windowDimensions'
import { breakpoints } from 'Assets/mui_theme/designTokens'
import { openAddStoryOptions } from 'Utilities/redux/helperSidebarReducer'
import SetCEFRReminder from 'Components/SetCEFRReminder'
import BetaLanguageModal from 'Components/BetaLanguageModal'
import { startTour } from 'Utilities/redux/tourReducer'
import {
  homeTourViewed,
  ddlangIntroductoryViewed,
  ddlangBackgroundQuestionsAnswered,
} from 'Utilities/redux/userReducer'
import './HomeView.scss'
import PracticeModal from './PracticeModal'
import { assembleActivityLink } from 'Utilities/activityLink'
import EloChart from './EloChart'
import PracticedHoursCard from './PracticedHoursCard'
import LeaderboardSummary from './LeaderboardSummary'
import DDLangIntroductory from 'Components/Tests/ReadingTest/ReadingTestIntroductory'
// import DDLangTermsAndConditions from 'Components/StaticContent/DDLangTermsAndConditions'
import GeneralChatbot from 'Components/ChatBot/GeneralChatbot'
import HelperSidebar from 'Components/PracticeView/HelperSidebar'

// Dashboard tooltip: the bubble starts at the card's middle with its arrow near the left edge
// (MUI aims the arrow at the card's centre), and the tip dips into the card's upper half.
const ARROW_INSET = 20
const tooltipPopperProps = {
  modifiers: [
    {
      name: 'offset',
      options: {
        offset: ({ reference }) => [reference.width / 2 - ARROW_INSET, -(reference.height / 2 - 8)],
      },
    },
  ],
}

// Corner rounding of the home cards (999px = full pill), and the compact phone card.
const CARD_SX = { borderRadius: '30px' }
const MOBILE_CARD_SX = {
  borderRadius: '12px',
  padding: '7px 20px',
  gap: '18px',
  fontSize: '22px',
  lineHeight: 1,
}

// One home action card, optionally with a BETA mark and an explanation tooltip.
const HomeviewButton = ({
  imgSrc,
  altText,
  // Replaces the `imgSrc` image.
  icon,
  mobile = false,
  translationKey,
  handleClick,
  dataCy,
  beta_feature,
  content = null,
  permanent = false,
}) => {
  const button = (
    <AppActionCard
      onClick={handleClick}
      data-cy={dataCy}
      icon={icon ?? <img src={imgSrc} alt={altText} />}
      sx={mobile ? MOBILE_CARD_SX : CARD_SX}
    >
      <FormattedMessage id={translationKey} />
      {beta_feature && (
        <sup>
          <b className="homeview-beta">BETA</b>
        </sup>
      )}
    </AppActionCard>
  )
  if (!content) {
    return button
  }

  return (
    <CustomTooltip
      keyId={content}
      permanent={permanent}
      variant="inverse"
      placement="top-start"
      slotProps={{ popper: tooltipPopperProps }}
    >
      {button}
    </CustomTooltip>
  )
}

// The phone home cards: Dive in, Library and Flashcards only.
const MobileHomeviewButtons = ({ setPracticeModalOpen }) => {
  const navigate = useNavigate()

  return (
    <div className="homeview-mobile-btns">
      <div className="tour-home-practice-now">
        <HomeviewButton
          mobile
          imgSrc={images.wavesColored}
          altText="dive in"
          translationKey="practice-now"
          handleClick={() => setPracticeModalOpen(true)}
          dataCy="practice-now"
        />
      </div>
      <div className="tour-home-library">
        <HomeviewButton
          mobile
          icon={<AppIcon src={images.bookOpen} size={36} color="#B4D2AF" />}
          translationKey="Library"
          handleClick={() => navigate('/library')}
          dataCy="library-button"
        />
      </div>
      <div className="tour-home-flashcards">
        <HomeviewButton
          mobile
          imgSrc={images.flashcardsColored}
          altText="three playing cards"
          translationKey="Flashcards"
          handleClick={() => navigate('/flashcards/fillin')}
          dataCy="flashcards-button"
        />
      </div>
    </div>
  )
}

// The home action cards: teacher set (groups, stories, library, lessons) or the learner set.
const HomeviewButtons = ({
  setPracticeModalOpen,
  aTestIsEnabled,
  aReadingComprehensionEnabled,
}) => {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const hasTests = useSelector(state => state.metadata.hasTests)
  const lessons = useSelector(state => state.metadata.lessons)
  const canAccessLessons = useHasAccess(ACCESS.HIGH)
  const teacherAccess = useSelector(state => state.user.data.user?.is_teacher)
  const isTeacherView = useSelector(state => state.user.data.teacherView)
  const lastActivity = useSelector(state => state.activity.lastActivity)
  const stories = useSelector(state => state.stories.data)
  const learningLanguage = useSelector(state => state.user.data.user?.last_used_language)
  const hasTeacherRole = Boolean(teacherAccess)

  const activityLink = assembleActivityLink(lastActivity, {
    stories,
    learningLanguage,
    readingComprehensionEnabled: aReadingComprehensionEnabled,
  })
  return (
    <div className="service-cards">
      {hasTeacherRole && isTeacherView && (
        <div className="homeview-btns-cont homeview-btns-stack">
          <div className="groups-btn-cont tour-groups">
            <HomeviewButton
              imgSrc={images.users01Colored}
              altText="Groups"
              translationKey="Groups"
              handleClick={() => navigate('/groups/teacher')}
              dataCy="groups-button"
            />
          </div>
          <div className="add-new-stories-btn-cont tour-home-add-new-stories">
            <HomeviewButton
              imgSrc={images.star06Colored}
              altText="Add stories"
              translationKey="add-your-stories"
              handleClick={() => dispatch(openAddStoryOptions())}
              dataCy="add-story-button"
            />
          </div>
          <div className="library-btn-cont tour-home-library">
            <HomeviewButton
              imgSrc={images.libraryBigColored}
              altText="two books in a pile"
              translationKey="Library"
              handleClick={() => navigate('/library')}
              dataCy="library-button"
              content="Home-Library-EXPLANATION"
            />
          </div>
          {lessons && lessons.length > 0 && canAccessLessons && (
            <div className="lesson-btn-cont tour-home-lesson">
              <HomeviewButton
                imgSrc={images.lessonsColored}
                altText="reading a book"
                translationKey="lesson-home-btn"
                handleClick={() => navigate('/lessons/library')}
                content="Home-Lessons-EXPLANATION"
              />
            </div>
          )}
        </div>
      )}

      {(!hasTeacherRole || !isTeacherView) && (
        <div className="homeview-btns-cont homeview-btns-stack">
          {activityLink && (
            <div className="continue-activity-btn-cont">
              <HomeviewButton
                imgSrc={images.playCircleColored}
                altText="Continue"
                translationKey="continue-activity"
                handleClick={() => navigate(activityLink)}
                dataCy="continue-activity-button"
                content="Home-Continue-Activity-EXPLANATION"
              />
            </div>
          )}
          <div className="practice-btn-cont tour-home-practice-now">
            <HomeviewButton
              imgSrc={images.wavesColored}
              altText="dive in"
              translationKey="practice-now"
              handleClick={() => setPracticeModalOpen(true)}
              dataCy="practice-now"
              content="Home-Dive-In-EXPLANATION"
            />
          </div>
          <div className="library-btn-cont tour-home-library">
            <HomeviewButton
              imgSrc={images.libraryBigColored}
              altText="two books in a pile"
              translationKey="Library"
              handleClick={() => navigate('/library')}
              dataCy="library-button"
              content="Home-Library-EXPLANATION"
            />
          </div>
          <div className="flashcards-btn-cont tour-home-flashcards">
            <HomeviewButton
              imgSrc={images.flashcardsColored}
              altText="three playing cards"
              translationKey="Flashcards"
              handleClick={() => navigate('/flashcards/fillin')}
              content="Home-Flashcards-EXPLANATION"
            />
          </div>
          {lessons && lessons.length > 0 && canAccessLessons && (
            <div className="lesson-btn-cont tour-home-lesson">
              <HomeviewButton
                imgSrc={images.lessonsColored}
                altText="reading a book"
                translationKey="lesson-home-btn"
                handleClick={() => navigate('/lessons/library')}
                content="Home-Lessons-EXPLANATION"
              />
            </div>
          )}
          {hasTests && aTestIsEnabled && (
            <div className="test-btn-cont">
              <HomeviewButton
                imgSrc={images.testsColored}
                altText="a test form with a clock on it"
                translationKey="Tests"
                handleClick={() => navigate('/tests')}
                dataCy="tests-button"
              />
            </div>
          )}
          {learningLanguage != undefined &&
            learningLanguage === 'English' &&
            aReadingComprehensionEnabled && (
              <div className="reading-test-btn-cont">
                <HomeviewButton
                  imgSrc={images.bookOpenColored}
                  altText="reading test"
                  translationKey="reading-test"
                  handleClick={() => navigate('/reading-test')}
                  dataCy="reading-test-button"
                />
              </div>
            )}
        </div>
      )}
    </div>
  )
}

// Home page: action cards, progress and leaderboard summaries, and the assistant sidebar.
// Phones get only the three main cards and the practiced-hours chart.
const HomeView = () => {
  const canUseAssistant = useHasAccess(ACCESS.HIGH)
  const mobile = useWindowDimensions().width <= breakpoints.sheet
  const dispatch = useDispatch()
  const location = useLocation()

  const groups = useSelector(state => state.groups.groups)
  const aTestIsEnabled = groups.some(e => e.test_deadline - Date.now() > 0)
  const aReadingComprehensionEnabled = groups.some(e => e.reading_comprehension)

  const selected = useSelector(state => state.user.selected)
  const open = useSelector(state => state.encouragement.open)
  const teacherView = useSelector(state => state.user.data.teacherView)
  const teacherAccess = useSelector(state => state.user.data.user?.is_teacher)
  const userEmail = useSelector(state => state.user.data.user?.email)
  const isNewUser = useSelector(state => state.user.data.user?.is_new_user)
  const userGrade = useSelector(state => state.user.data.user?.grade)
  const isSidebarOpen = useSelector(state => state.helperSidebar?.isOpen ?? false)
  const learningLanguage = useSelector(state => state.user.data.user?.last_used_language)
  const hasSeenHomeTour = useSelector(state => state.user.data.user?.has_seen_home_tour)
  const hasSeenDDLangIntroductory = useSelector(
    state => state.user.data.user?.has_seen_ddlang_introductory,
  )
  const ddlangDeveloperScope = useSelector(state => state.user.data.user?.developer_of_language)
  const inAnyDDLangGroups = useSelector(state => state.user.data.user?.in_any_ddlang_groups)
  const ddlangYears = useSelector(state => state.user.data.user?.ddlang_years)
  const ddlangObligatoryCourses = useSelector(
    state => state.user.data.user?.ddlang_obligatoryCourses,
  )
  const ddlangOptionalCourses = useSelector(state => state.user.data.user?.ddlang_optionalCourses)
  const ddlangGrade = useSelector(state => state.user.data.user?.ddlang_grade)

  const [betaModalOpen, setBetaModalOpen] = useState(false)
  const [practiceModalOpen, setPracticeModalOpen] = useState(false)
  const userIsAnonymous = userEmail === 'anonymous_email'

  // If navigation set state to open practice modal (e.g. from Sidebar), open it and clear history state
  const navigate = useNavigate()
  useEffect(() => {
    if (location?.state?.practiceModalOpen) {
      setPracticeModalOpen(true)
      // clear the navigation state so modal doesn't reopen on back/refresh
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location?.state, navigate, location.pathname])
  const [openReminder, setOpenReminder] = useState(true)
  const welcomeView = location.pathname.endsWith('/welcome')
  const homeView = location.pathname.endsWith('/home')
  const showDAModal = open && homeView && !userIsAnonymous
  const showWelcomeModal = open && welcomeView && !userIsAnonymous && !isNewUser

  const [showDDLangIntroductory, setShowDDLangIntroductory] = useState(false)
  const [showDDLangBackGroundQuestions, setShowDDLangBackGroundQuestions] = useState(false)

  useEffect(() => {
    dispatch(getGroups())
    if (showDAModal && !showWelcomeModal) {
      dispatch(
        getAllStories(learningLanguage, {
          sort_by: 'date',
          order: -1,
        }),
      )
    }
  }, [])

  useEffect(() => {
    if (
      !userIsAnonymous &&
      learningLanguage &&
      !supportedLearningLanguages.major.includes(learningLanguage.toLowerCase()) &&
      selected
    ) {
      setBetaModalOpen(true)
    }
  }, [learningLanguage])

  useEffect(() => {
    if (teacherView) {
      dispatch({ type: 'SET_TEACHER_HOME_TOUR_STEPS' })
    } else {
      dispatch({ type: 'SET_STUDENT_HOME_TOUR_STEPS' })
    }
    if (!hasSeenHomeTour && !isNewUser && !showDDLangIntroductory) {
      dispatch(homeTourViewed())
      dispatch(startTour())
    }
  }, [isNewUser, showDDLangIntroductory])

  useEffect(() => {
    if (
      !hasSeenDDLangIntroductory &&
      learningLanguage === 'English' &&
      (ddlangDeveloperScope === 'all' || inAnyDDLangGroups == true)
    ) {
      dispatch(ddlangIntroductoryViewed())
      setShowDDLangIntroductory(true)
    }
  }, [])

  useEffect(() => {
    if (
      // !user.user.has_answer_ddlang_background_questions &&
      (!ddlangYears || !ddlangObligatoryCourses || !ddlangOptionalCourses || !ddlangGrade) &&
      learningLanguage === 'English' &&
      (ddlangDeveloperScope === 'all' || inAnyDDLangGroups == true)
    ) {
      dispatch(ddlangBackgroundQuestionsAnswered())
      setShowDDLangBackGroundQuestions(true)
    }
  }, [])

  const homeviewButtonsContainerClassName =
    teacherAccess && teacherView
      ? 'homeview-main-row'
      : 'homeview-main-row homeview-main-row--split'

  return (
    <div
      className={`cont-tall cont ${isSidebarOpen && !mobile ? 'sidebar-pushed' : ''} homeview-page`}
    >
      {showDDLangIntroductory && (
        <DDLangIntroductory setShowDDLangIntroductory={setShowDDLangIntroductory} />
      )}
      {/* {showDDLangBackGroundQuestions && <DDLangTermsAndConditions openModal={showDDLangBackGroundQuestions} setOpenModal={setShowDDLangBackGroundQuestions}/>} */}
      <PracticeModal open={practiceModalOpen} setOpen={setPracticeModalOpen} />
      <BetaLanguageModal
        open={betaModalOpen}
        setOpen={setBetaModalOpen}
        language={learningLanguage}
      />

      {(!teacherAccess || !teacherAccess[learningLanguage]) &&
        !userGrade &&
        !userIsAnonymous &&
        isNewUser && (
          <SetCEFRReminder open={openReminder} setOpen={setOpenReminder} newUser={isNewUser} />
        )}
      <div className="homeview-body">
        {mobile ? (
          <div className="homeview-mobile">
            <MobileHomeviewButtons setPracticeModalOpen={setPracticeModalOpen} />
            <PracticedHoursCard />
          </div>
        ) : (
          <div className="homeview-desktop">
            <div className={homeviewButtonsContainerClassName}>
              <HomeviewButtons
                setPracticeModalOpen={setPracticeModalOpen}
                aTestIsEnabled={aTestIsEnabled}
                aReadingComprehensionEnabled={aReadingComprehensionEnabled}
              />
              {(!teacherAccess || (teacherAccess && !teacherView)) && (
                <div className="homeview-side-column">
                  <EloChart width="100%" />
                  <LeaderboardSummary />
                </div>
              )}
            </div>
          </div>
        )}
        {canUseAssistant && !mobile && (
          <HelperSidebar>
            <GeneralChatbot />
          </HelperSidebar>
        )}
      </div>
    </div>
  )
}

export default HomeView
