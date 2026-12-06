// React must remain in scope because Vite compiles this project's JSX with the classic runtime.

import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { callApi } from 'Utilities/apiConnection'
import { dictionaryLanguageSelector } from 'Utilities/common'
import { getTranslationAction, setWords } from 'Utilities/redux/translationReducer'

// Analysis per line text (a promise of its tokens), so each line is analysed once per page visit.
const analysed = {}
const tokensOf = {}

// A character line with clickable words: a click opens the word's translation in the dictionary
// panel, as in stories. Until the analysis arrives (or if it fails) the line is plain text.
const LineText = ({ text, language }) => {
  const dispatch = useDispatch()
  const dictionaryLanguage = useSelector(dictionaryLanguageSelector)
  const [tokens, setTokens] = useState(tokensOf[text] || null)

  // Asks the backend analyser for each word's lemmas (the same analysis stories get).
  useEffect(() => {
    if (tokens) return
    let active = true
    analysed[text] ??= callApi('/stories/analyze', 'post', { language, text }).then(response => {
      tokensOf[text] = (response.data.paragraph || []).flat()
      return tokensOf[text]
    })
    analysed[text]
      .then(result => active && setTokens(result))
      .catch(() => {
        delete analysed[text]
      })
    return () => {
      active = false
    }
  }, [text])

  // Shows the clicked word's translation in the dictionary panel.
  const translate = token => {
    dispatch(setWords({ surface: token.surface, lemmas: token.lemmas }))
    dispatch(
      getTranslationAction({
        learningLanguage: language,
        wordLemmas: token.translation_lemmas || token.lemmas,
        bases: token.bases,
        dictionaryLanguage,
        inflectionRef: token.inflection_ref,
        prefLemma: token.pref_lemma,
      }),
    )
  }

  if (!tokens) return text
  return tokens.map((token, i) =>
    token.lemmas && !token.name_token ? (
      <span
        key={i}
        className="speaking-clinic-word-link"
        role="button"
        tabIndex={0}
        onClick={() => translate(token)}
        onKeyDown={event => event.key === 'Enter' && translate(token)}
      >
        {token.surface}
      </span>
    ) : (
      <React.Fragment key={i}>{token.surface}</React.Fragment>
    ),
  )
}

export default LineText
