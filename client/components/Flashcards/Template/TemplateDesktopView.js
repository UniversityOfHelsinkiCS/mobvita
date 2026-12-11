import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import TemplateWord from './TemplateWord'
import TemplateHints from './TemplateHints'
import TemplateTranslations from './TemplateTranslations'
import TemplateActions from './TemplateActions'

// Two cards side by side; Clear / Save move to the top bar if `actionsSlotId` is on the page.
const TemplateDesktopView = ({ actionsSlotId, ...props }) => {
  const [actionsSlot, setActionsSlot] = useState(null)

  // Looked up after render: the slot is the parent's DOM node and comes and goes with the top bar.
  useEffect(() => {
    setActionsSlot(actionsSlotId ? document.getElementById(actionsSlotId) : null)
  })

  const actions = <TemplateActions {...props} />

  return (
    <div className={`flashcard-template${actionsSlot ? ' flashcard-template--actions-up' : ''}`}>
      <div className="flashcard flashcard-template-card flashcard-template-card--word">
        <TemplateWord {...props} />
        <TemplateHints {...props} />
      </div>
      <div className="flashcard flashcard-template-card flashcard-template-card--translations">
        <TemplateTranslations bigScreen {...props} />
        {actionsSlot ? createPortal(actions, actionsSlot) : actions}
      </div>
    </div>
  )
}

export default TemplateDesktopView
