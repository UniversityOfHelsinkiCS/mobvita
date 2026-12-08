import axios from 'axios'
import { basePath, hiddenFeatures, timerExpired } from 'Utilities/common'
import * as Sentry from '@sentry/react'
import { Howl } from 'howler'
/**
 * ApiConnection simplifies redux usage
 */

const getAxios = axios.create({ baseURL: `${basePath}api` })

let pendingWrites = 0

// Writes are anything but GET; reads are left out (/mtStatus stays open long, reads just refetch).
const isWrite = config => (config?.method || 'get').toLowerCase() !== 'get'

// Counts writes in flight so a deploy reload never cancels a save (see deployUpdates.js).
getAxios.interceptors.request.use(config => {
  if (isWrite(config)) pendingWrites += 1
  return config
})
getAxios.interceptors.response.use(
  response => {
    if (isWrite(response.config)) pendingWrites -= 1
    return response
  },
  error => {
    if (isWrite(error.config)) pendingWrites -= 1
    return Promise.reject(error)
  },
)

// True while any API write is still in flight.
export const hasPendingWrites = () => pendingWrites > 0

// Dev/staging only: log every writing-correction response from hints so that
// easy, meta, example, penalty can be inspected.
// if (hiddenFeatures) {
//   getAxios.interceptors.response.use(response => {
//     if (response.config?.url?.includes('/correction')) {
//       const tokens = response.data?.corrections?.[0]?.corrections || []
//       tokens.forEach(token => {
//         if (token?.feedback?.hints[0]?.easy) {
//           console.log(
//             'Correction token 0 - \neasy: ',
//             token?.feedback?.hints[0]?.easy,
//             '\nmeta: ',
//             token?.feedback?.hints[0]?.meta,
//             '\nexample: ',
//             token?.feedback?.hints[0]?.example[0],
//             '\npenalty: ',
//             token?.feedback?.hints[0]?.penalty[1],
//           )
//         }
//         if (token?.feedback?.hints[1]?.easy) {
//           console.log(
//             'Correction token 1 - \neasy: ',
//             token?.feedback?.hints[1]?.easy,
//             '\nmeta: ',
//             token?.feedback?.hints[1]?.meta,
//             '\nexample: ',
//             token?.feedback?.hints[1]?.example[0],
//             '\npenalty: ',
//             token?.feedback?.hints[1]?.penalty[1],
//           )
//         }
//       })
//     }
//     return response
//   })
// }

const createRequestId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`

export const callApi = async (url, method = 'get', data, query) => {
  const user = localStorage.getItem('user')
  const token = user ? JSON.parse(user).access_token : ''
  const headers = token ? { Authorization: `Bearer ${token}` } : {}

  return getAxios({
    method,
    url,
    data,
    headers,
    params: query,
  })
}

export default (route, prefix, method = 'get', data, query, cache) => ({
  type: `${prefix}_ATTEMPT`,
  requestId: createRequestId(),
  requestSettings: {
    route,
    method,
    data,
    prefix,
    query,
    cache,
  },
})

const SERVER_UNRESPONSIVE_STATUSES = [502, 503, 504]
const SERVER_INTERNAL_ERROR_STATUS = 500

// Admin actions operate on OTHER users, so their per-response side effects (streak / xp / level /
// achievements / last_activity) belong to the *managed* user and must not be applied to the admin's
// own state.
const ADMIN_PREFIXES = ['ADMIN_SEARCH_USERS', 'MANAGE_USER']

// Requests to the separate MT service: their 502/503/504 don't mean the Revita server is down.
const MT_PREFIXES = ['GET_CONTEXT_TRANSLATION', 'GET_CONTEXT_TRANSLATION_STATUS']

class EndpointError extends Error {
  constructor(message) {
    super(message)
    this.name = 'EndpointError'
  }
}

class ChatbotError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ChatbotError'
  }
}

const sendSentryEvent = (message, fingerprint) => {
  Sentry.captureException(new EndpointError(message), { fingerprint })
}

// Reports 500s and gateway errors to Sentry, then dispatches the request's _FAILURE action.
// MT gateway errors skip the global server-issues flag (the MT service is separate).
const handleError = (store, error, prefix, query, requestId, meta) => {
  console.log('handle error')
  if (error?.response?.status === SERVER_INTERNAL_ERROR_STATUS) {
    const sentryMessage = `500 @ ${prefix}`
    const sentryFingerprint = ['Type: 500', `Action: ${prefix}`]
    sendSentryEvent(sentryMessage, sentryFingerprint)
  }

  if (SERVER_UNRESPONSIVE_STATUSES.includes(error?.response?.status)) {
    const sentryMessage = 'Endpoint unresponsive'
    const sentryFingerprint = ['Type: 502/503/504']
    sendSentryEvent(sentryMessage, sentryFingerprint)
    if (!MT_PREFIXES.includes(prefix)) store.dispatch({ type: 'SET_SERVER_ERROR' })
    store.dispatch({ type: `${prefix}_FAILURE`, query, requestId, meta })
  } else {
    store.dispatch({
      type: `${prefix}_FAILURE`,
      response: error.response?.data,
      query,
      requestId,
      meta,
    })
  }

  if (error?.response?.status === 401) {
    store.dispatch({ type: 'LOGOUT_SUCCESS' })
  }
}

const handleNewAchievement = (store, newAchievements) => {
  const cachedAchievements = JSON.parse(window.localStorage.getItem('newAchievements'))
  const filteredAchievements = cachedAchievements
    ? newAchievements.filter(
        achievement =>
          !cachedAchievements.some(
            cachedAchievement =>
              cachedAchievement.name === achievement.name &&
              cachedAchievement.level === achievement.level,
          ),
      )
    : newAchievements

  if (filteredAchievements.length > 0) {
    store.dispatch({
      type: 'SET_NEW_ACHIEVEMENTS',
      newAchievements: filteredAchievements,
    })
    window.localStorage.setItem(
      'newAchievements',
      JSON.stringify(
        cachedAchievements ? cachedAchievements.concat(filteredAchievements) : filteredAchievements,
      ),
    )
  }
}

const handleStreakState = (store, streakState) => {
  window.localStorage.setItem('streakState', streakState)
  store.dispatch({ type: 'SET_STREAK_STATE', streak: streakState })
}

const handleXP = (store, xp) => {
  store.dispatch({ type: 'SET_XP', xp })
}

const handleLevel = (store, level, level_up) => {
  store.dispatch({ type: 'SET_LEVEL', level })
  store.dispatch({ type: 'SET_LEVEL_UP', level_up })
}

const handleLastActivity = (store, activity) => {
  store.dispatch({ type: 'SET_LAST_ACTIVITY', activity })
}

const handleNewVocabulary = (store, newVocabulary) => {
  if (newVocabulary) {
    store.dispatch({
      type: 'SET_NEW_VOCABULARY',
      newVocabulary,
    })
  }
}

// Redux middleware that runs an action's API request and dispatches its SUCCESS or FAILURE.
// Resolves to the SUCCESS action, so `await dispatch(...)` can read the response.
export const handleRequest = store => next => async action => {
  if (action) {
    next(action)
    const userStorage = localStorage.getItem('user')
    if (JSON.parse(userStorage)?.timeStamp) {
      const timeStamp = userStorage ? JSON.parse(userStorage).timeStamp : ''
      const parsedDate = Date.parse(timeStamp)

      const isExpired = timerExpired(parsedDate, 24)
      if (isExpired) {
        store.dispatch({ type: 'LOGOUT_SUCCESS' })
      }
    }

    const { requestSettings, requestId, meta } = action
    if (requestSettings) {
      const { route, method, data, prefix, query, cache, fetcher } = requestSettings
      try {
        // An action may bring its own fetch (e.g. the story list's parallel pages); the rest is shared.
        const res = fetcher ? await fetcher() : await callApi(route, method, data, query)

        if (prefix === 'GET_CHATBOT_RESPONSE' && !res.data.response) {
          Sentry.captureException(new ChatbotError(`Chatbot response missing: ${res.data.message}`))
        }

        if (cache) {
          window.localStorage.setItem(cache, JSON.stringify(res.data))
        }
        // Skip current-user side effects for admin calls — those response fields describe the
        // *managed* user, not the admin performing the action.
        if (!ADMIN_PREFIXES.includes(prefix)) {
          if (res.data?.new_achievements?.length > 0) {
            handleNewAchievement(store, res.data.new_achievements)
          }

          if (res.data?.num_new_vocabulary) {
            handleNewVocabulary(store, res.data.num_new_vocabulary)
          }

          if (res.data?.is_today_streaked !== undefined) {
            handleStreakState(store, res.data.is_today_streaked)
          }
          if (res.data?.last_activity !== undefined) {
            handleLastActivity(store, res.data.last_activity)
          }
          if (res.data?.xp_today !== undefined) {
            handleXP(store, res.data.xp_today)
          }
          if (res.data?.level !== undefined) {
            handleLevel(store, res.data.level, res.data.level_up)
          }
        }

        const requestSentAt = new Date()
        window.localStorage.setItem('last_request', requestSentAt)

        const successAction = {
          type: `${prefix}_SUCCESS`,
          response: res.data,
          query,
          requestId,
          meta,
        }
        store.dispatch(successAction)
        return successAction
      } catch (err) {
        handleError(store, err, prefix, query, requestId, meta)
      }
    }
  }
}

// Best-effort TTS usage log; a failed log (e.g. backend down) must not become an unhandled error.
const recordSpeak = (text, voice_type, source, lang_code, is_success, message) => {
  callApi('/listen', 'get', undefined, {
    text,
    voice_type,
    source,
    lang_code,
    is_success,
    message,
  }).catch(() => {})
}

// `rate` is ResponsiveVoice's own speed control: 1 is normal, lower is slower. Left out entirely
// unless asked for, so every existing call sounds exactly as before.
export const RVSpeak = (text, lang_code, tone, voice_type, rate) => {
  const callback_func = is_success => () => {
    recordSpeak(text, voice_type, 'ResponsiveVoice', lang_code, is_success, '')
  }
  const parameters = {
    onend: callback_func(1),
    onerror: callback_func(0),
    ...(rate ? { rate } : {}),
  }
  window.responsiveVoice.speak(text, `${lang_code} ${tone}`, parameters)
}

// Plays Tacotron2 speech and returns the Howl, so callers can follow its playback.
export const tacotronSpeak = (text, lang_code, tone, voice_type, speed) => {
  const error_func = error_type => (sound_id, e) => {
    recordSpeak(text, voice_type, 'tacotron2', lang_code, 0, `${error_type}: ${sound_id}->${e}`)
  }
  return new Howl({
    src: [`${basePath}api/${lang_code}_tts?text=${encodeURIComponent(text)}&speed=${speed}`],
    format: ['mp3'],
    autoplay: true,
    onend() {
      recordSpeak(text, voice_type, 'tacotron2', lang_code, 1, '')
    },
    onloaderror: error_func('loading_error'),
    onplayerror: error_func('playing_error'),
  })
}

// Plays Yandex speech and returns the Howl, so callers can follow its playback.
export const yandexSpeak = (text, lang_code, tone, voice_type, speed) => {
  const error_func = error_type => (sound_id, e) => {
    recordSpeak(text, voice_type, 'Yandex', lang_code, 0, `${error_type}: ${sound_id}->${e}`)
  }
  return new Howl({
    src: [
      `${basePath}api/yandex_tts?text=${encodeURIComponent(
        text,
      )}&tone=${tone}&lang_code=${lang_code}&speed=${speed}`,
    ],
    format: ['opus'],
    autoplay: true,
    onend() {
      recordSpeak(text, voice_type, 'Yandex', lang_code, 1, '')
    },
    onloaderror: error_func('loading_error'),
    onplayerror: error_func('playing_error'),
  })
}

// Plays Coqui speech and returns the Howl, so callers can follow its playback.
export const coquiSpeak = (text, lang_code, tone, voice_type) => {
  const error_func = error_type => (sound_id, e) => {
    recordSpeak(text, voice_type, 'Coqui-AI', lang_code, 0, `${error_type}: ${sound_id}->${e}`)
  }
  return new Howl({
    src: [`${basePath}api/${lang_code}_tts?text=${encodeURIComponent(text)}`],
    format: ['mp3'],
    autoplay: true,
    onend() {
      recordSpeak(text, voice_type, 'tacotron2', lang_code, 1, '')
    },
    onloaderror: error_func('loading_error'),
    onplayerror: error_func('playing_error'),
  })
}
