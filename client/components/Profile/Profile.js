import React, { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { FormattedMessage } from 'react-intl'
import { useDispatch, useSelector } from 'react-redux'
import { Box } from '@mui/material'
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined'
import InsightsIcon from '@mui/icons-material/Insights'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import AppTabs from 'Components/ui/AppTabs'
import { colors, breakpoints } from 'Assets/mui_theme/designTokens'
import useWindowDimensions from 'Utilities/windowDimensions'
import Progress from 'Components/Profile/Progress'
import Main from './Main'
import Account from './Account'
import Settings from './Settings'
import Following from './Following'
import GeneralChatbot from 'Components/ChatBot/GeneralChatbot'
import HelperSidebar from 'Components/PracticeView/HelperSidebar'
import { ACCESS, useHasAccess } from 'Utilities/common'

// Profile page: tab bar plus the active tab; teacher view hides the student-only tabs.
export default function Profile({ location }) {
  const dispatch = useDispatch()
  const hasHighAccess = useHasAccess(ACCESS.HIGH)
  const canUseAssistant = hasHighAccess
  const navigate = useNavigate()
  const { teacherView } = useSelector(({ user }) => user.data)
  // Teachers who can't switch to student view keep the student-only tabs.
  const hideStudentTabs = Boolean(teacherView && hasHighAccess)
  const isSidebarOpen = useSelector(state => state.helperSidebar?.isOpen ?? false)
  // Phones: stacked icon-over-label tabs, in two rows when five don't fit.
  const mobileScreen = useWindowDimensions().width <= breakpoints.sheet

  const path = location.pathname

  // Profile tabs; Main and Progress are student-only, so teacher view drops them.
  const allTabDefs = [
    {
      value: 'main',
      label: <FormattedMessage id="Profile" />,
      icon: <PersonOutlinedIcon />,
      path: '/profile/main',
      render: () => <Main teacherView={teacherView} />,
    },
    {
      value: 'progress',
      label: <FormattedMessage id="Progress" />,
      icon: <InsightsIcon />,
      path: '/profile/progress',
      render: () => <Progress />,
    },
    {
      value: 'following',
      label: <FormattedMessage id="following-view-tab" />,
      icon: <GroupsOutlinedIcon />,
      path: '/profile/following',
      render: () => <Following />,
    },
    {
      value: 'account',
      label: <FormattedMessage id="Account" />,
      icon: <AccountCircleOutlinedIcon />,
      path: '/profile/account',
      render: () => <Account />,
    },
    {
      value: 'settings',
      label: <FormattedMessage id="Settings" />,
      icon: <SettingsOutlinedIcon />,
      path: '/profile/settings',
      render: () => <Settings teacherView={teacherView} />,
    },
  ]
  const studentOnlyTabs = ['main', 'progress']
  const tabDefs = hideStudentTabs
    ? allTabDefs.filter(tab => !studentOnlyTabs.includes(tab.value))
    : allTabDefs
  // Which tab the current route maps to.
  let activeValue = 'progress'
  if (path.includes('/profile/main')) activeValue = 'main'
  else if (path.includes('/profile/following')) activeValue = 'following'
  else if (path.includes('/profile/account')) activeValue = 'account'
  else if (path.includes('/profile/settings')) activeValue = 'settings'
  else if (path.includes('/profile/progress')) activeValue = 'progress'

  // Progress sub-routes select which chart to show.
  useEffect(() => {
    if (path.includes('/profile/progress/flashcards')) dispatch({ type: 'SET_VOCABULARY_CHART' })
    else if (path.includes('/profile/progress/grammar')) dispatch({ type: 'SET_GRAMMAR_CHART' })
  }, [path, dispatch])

  const tabHiddenInTeacherView = hideStudentTabs && studentOnlyTabs.includes(activeValue)

  // A student-only tab opened in teacher view (link, or switching mode) goes to Account.
  useEffect(() => {
    if (tabHiddenInTeacherView) navigate('/profile/account', { replace: true })
  }, [tabHiddenInTeacherView, navigate])

  if (tabHiddenInTeacherView) return null

  const activeTab = tabDefs.find(tab => tab.value === activeValue) || tabDefs[0]

  const handleTabChange = value => {
    const tab = tabDefs.find(t => t.value === value)
    if (tab) navigate(tab.path)
  }

  const pushed = isSidebarOpen ? 'sidebar-pushed' : ''
  // Flat all-cream phone design (custom.scss `.mobile-flat-page`).
  return (
    <main className={`cont-tall cont pb-xl auto mobile-flat-page ${pushed}`}>
      <div className="mobile-flat-tabs" style={{ margin: '0 0 1.7em 0' }}>
        <AppTabs
          tabs={tabDefs}
          value={activeValue}
          onChange={handleTabChange}
          fullWidth
          variant={mobileScreen ? 'stacked' : 'default'}
        />
      </div>

      <Box
        className="mobile-flat-card"
        sx={{
          backgroundColor: colors.card,
          borderRadius: '30px',
          padding: { xs: '1.25em', sm: '20px 30px' },
        }}
      >
        {activeTab.render()}
      </Box>

      {canUseAssistant && (
        <HelperSidebar>
          <GeneralChatbot />
        </HelperSidebar>
      )}
    </main>
  )
}
