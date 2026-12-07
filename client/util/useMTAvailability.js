import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getMTAvailableLanguage } from 'Utilities/redux/contextTranslationReducer'

// Gaps between retries while the list is empty; after the last one, every LATER_DELAY.
const RETRY_DELAYS = [5000, 15000, 30000, 60000]
const LATER_DELAY = 5 * 60 * 1000

// Loads the MT language pairs (context translation button) on start. While the list is empty
// (failed or empty reply) it retries with growing gaps and on going back online / tab visible.
export default function useMTAvailability() {
  const dispatch = useDispatch()
  const isEmpty = useSelector(({ contextTranslation }) => !contextTranslation.avail?.length)
  const inFlight = useRef(false)

  // One /mtStatus request at a time; it can stay open long, so overlapping calls are skipped.
  const fetchStatus = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    try {
      await dispatch(getMTAvailableLanguage())
    } catch {
      // The request middleware already dispatches the failure action.
    } finally {
      inFlight.current = false
    }
  }, [dispatch])

  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  // Retry loop and online/visibility refetches, only while the list is empty.
  useEffect(() => {
    if (!isEmpty) return undefined

    let cancelled = false
    let timer
    let attempt = 0

    // Waits the next gap, fetches, then schedules the following attempt.
    const scheduleNext = () => {
      const delay = RETRY_DELAYS[attempt] ?? LATER_DELAY
      attempt += 1
      timer = setTimeout(async () => {
        await fetchStatus()
        if (!cancelled) scheduleNext()
      }, delay)
    }

    // Refetches at once when the connection or the tab comes back.
    const onReturn = () => {
      if (document.visibilityState === 'visible') fetchStatus()
    }

    scheduleNext()
    window.addEventListener('online', onReturn)
    document.addEventListener('visibilitychange', onReturn)

    return () => {
      cancelled = true
      clearTimeout(timer)
      window.removeEventListener('online', onReturn)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [isEmpty, fetchStatus])
}
