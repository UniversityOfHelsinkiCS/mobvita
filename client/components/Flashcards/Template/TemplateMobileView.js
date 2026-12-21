import React from 'react'
import TemplateWord from './TemplateWord'
import TemplateHints from './TemplateHints'
import TemplateTranslations from './TemplateTranslations'
import TemplateActions from './TemplateActions'

// The desktop's word and translations cards stacked; small Clear / Save above, as in the top bar.
const TemplateMobileView = props => (
  <div className="flashcard-template flashcard-template--stacked">
    <TemplateActions {...props} size="sm" />
    <div className="flashcard flashcard-template-card flashcard-template-card--word">
      <TemplateWord {...props} />
      <TemplateHints {...props} />
    </div>
    <div className="flashcard flashcard-template-card flashcard-template-card--translations">
      <TemplateTranslations {...props} />
    </div>
  </div>
)

export default TemplateMobileView
