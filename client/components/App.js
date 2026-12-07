import React, { useEffect, useState } from 'react'
import Router from 'Components/Router'
import { useLocation } from 'react-router'
import { checkRevitaStatus, useLanguageFont } from 'Utilities/common'
import { useDispatch, useSelector } from 'react-redux'
import { setServerError } from 'Utilities/redux/serverErrorReducer'
import useMTAvailability from 'Utilities/useMTAvailability'
import Toaster from './Toaster'
import Sidebar from './Sidebar'
import StoryFetcher from './StoryFetcher'
import AddNewStoryDialog from 'Components/AddNewStoryDialog'
import { closeAddStoryOptions } from 'Utilities/redux/helperSidebarReducer'
import { hiddenFeatures } from 'Utilities/common'

const RouteEffects = () => {
  const location = useLocation()


  useEffect(() => {
    if (window.gtag) {
      gtag('config', 'UA-157268430-1', {
        // eslint-disable-line no-undef
        page_title: location.pathname,
        page_path: location.pathname })
    }

    window.scrollTo(0, 0)
  }, [location.pathname])

  return null
}

// Root: route effects, story polling, nav sidebar, routed page, app-wide dialogs, and toasts.
const App = () => {
  const dispatch = useDispatch()
  const addStoryOpen = useSelector(({ helperSidebar }) => helperSidebar.addStoryOptionsOpen)

  useLanguageFont()
  // MT language pairs for the context translation button; retried while the list is empty.
  useMTAvailability()

  const [revitaStatus, setRevitaStatus] = useState('OK')

  useEffect(() => {
    checkRevitaStatus()
      .then(res => setRevitaStatus(res.data))
      .catch(() => {
        setRevitaStatus('NOT OK')
      })
  }, [dispatch])

  useEffect(() => {
    if (revitaStatus !== 'OK') {
      dispatch(setServerError())
    }
  }, [dispatch, revitaStatus])

  return (
    <>
      <RouteEffects />
      <StoryFetcher />
      <Sidebar />
      <Router />
      <AddNewStoryDialog open={addStoryOpen} onClose={() => dispatch(closeAddStoryOptions())} />
      <Toaster />
    </>
  )
}

export default App
