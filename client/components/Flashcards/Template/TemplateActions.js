import React from 'react'
import AppButton from 'Components/AppButton'
import { FormattedMessage } from 'react-intl'

// Id of the top-bar element the Add flashcard page moves these buttons into.
export const FLASHCARD_ACTIONS_SLOT_ID = 'flashcard-actions-slot'

// Clear (Cancel when editing) and Save buttons for the card template.
const TemplateActions = ({ handleSave, handleClear, editing = false }) => (
  <div className="flashcard-template-actions">
    <AppButton onClick={handleClear} className="flashcard-template-action">
      <FormattedMessage id={editing ? 'Cancel' : 'Clear'} />
    </AppButton>
    <AppButton onClick={handleSave} className="flashcard-template-action">
      <FormattedMessage id="Save" />
    </AppButton>
  </div>
)

export default TemplateActions
