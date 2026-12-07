import { capitalize, useLearningLanguage } from 'Utilities/common'

export const SUPPORTED = ['Finnish', 'English', 'Russian']

// Exercise types; only dialog has a backend so far.
export const TYPES = [
  { value: 'dialog', label: 'Dialog', ready: true },
  { value: 'opinion', label: 'Opinion', ready: false },
  { value: 'reaction', label: 'Reaction', ready: false },
]

export const THEMES = [
  'Café',
  'Restaurant',
  'Grocery shop',
  'Pharmacy',
  "Doctor's appointment",
  'Train or bus station',
  'Hotel check-in',
  'Meeting a neighbour',
]

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

// The label of an exercise type ('dialog' -> 'Dialog').
export const typeLabel = type => TYPES.find(t => t.value === type)?.label || 'Dialog'

// The learning language if speaking practice supports it, else null; also the API base path.
export const useSpeakingLanguage = () => {
  const learning = capitalize(useLearningLanguage() ?? 'Finnish')
  const language = SUPPORTED.includes(learning) ? learning : null
  return { language, base: `/speaking/${language}` }
}

// Recording blob -> data URL, the format the turns API takes.
export const toDataUrl = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
