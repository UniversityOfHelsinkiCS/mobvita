import React, { useRef } from 'react'
import { useSelector } from 'react-redux'
import { useTextWidth, rightAlignedLanguages, learningLanguageSelector } from 'Utilities/common'

// Read-only cloze blank showing a word chosen as an exercise in the controlled-story editor.
const ExerciseCloze = ({ word }) => {
  const learningLanguage = useSelector(learningLanguageSelector)
  const target = useRef()
  const direction = rightAlignedLanguages.includes(learningLanguage) ? 'bidi-override' : ''
  const widest = word.surface > word.base ? word.surface : word.base
  const inputWidth = useTextWidth(widest, target) + 10

  return (
    <span>
      <input
        ref={target}
        data-cy="exercise-cloze"
        autoCapitalize="off"
        readOnly
        key={word.ID}
        name={word.ID}
        placeholder={`${word.surface}`}
        className="exercise control-mode control-mode-chosen"
        style={{
          width: inputWidth,
          marginRight: '4px',
          height: '1.5em',
          lineHeight: 'normal',
          unicodeBidi: direction,
        }}
      />
    </span>
  )
}

export default ExerciseCloze
