import React from 'react'
import { FormattedMessage, useIntl } from 'react-intl'
import AppTextField from 'Components/ui/AppTextField'

// The card's word: an input with a how-to placeholder on Add flashcard, plain text when editing.
const TemplateWord = ({ word, setWord, getTranslations, hintRef, wordRef, editing = false }) => {
  const intl = useIntl()

  const handleWordChange = e => {
    setWord(e.target.value)
  }

  const handleEnterKey = e => {
    if (e.key === 'Enter' && hintRef.current) {
      e.preventDefault()
      hintRef.current.focus()
    }
  }

  return (
    <div className="flashcard-word-field">
      {editing ? (
        <span className="flashcard-word">{word}</span>
      ) : (
        <div>
          <label htmlFor="newWord" className="flashcard-form-title">
            <FormattedMessage id="new-word" />
          </label>
          <AppTextField
            id="newWord"
            inputRef={wordRef}
            placeholder={intl.formatMessage({ id: 'new-word-help' })}
            value={word}
            onChange={handleWordChange}
            onBlur={getTranslations}
            onKeyDown={handleEnterKey}
          />
        </div>
      )}
    </div>
  )
}

export default TemplateWord
