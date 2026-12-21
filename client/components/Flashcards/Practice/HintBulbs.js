// eslint-disable-next-line no-unused-vars
import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FormattedMessage } from 'react-intl'
import AppIcon from 'Components/ui/AppIcon'
import CustomTooltip from 'Components/CustomTooltip'
import { revealFlashcardHint } from 'Utilities/redux/flashcardReducer'
import { setHelperSidebarOpen } from 'Utilities/redux/helperSidebarReducer'
import { images, useHasAccess, ACCESS } from 'Utilities/common'
import { colors, breakpoints } from 'Assets/mui_theme/designTokens'

// One bulb per hint; a click reveals the next hint in the assistant, opening its mobile sheet.
// `spentColor` paints used bulbs: grey on the light assistant, near-white on a coloured card.
const HintBulbs = ({
  hints,
  active = true,
  spentColor = colors.emptyState,
  className = '',
  style,
}) => {
  const dispatch = useDispatch()
  const revealedHints = useSelector(({ flashcards }) => flashcards.revealedHints)
  const sidebarOpen = useSelector(({ helperSidebar }) => helperSidebar?.isOpen ?? false)
  const canUseAssistant = useHasAccess(ACCESS.HIGH)

  if (!hints?.length) return null

  // Revealed hints belong to the current card only; any other slide shows all bulbs lit.
  const revealed = active ? revealedHints : []
  const nextHintIndex = hints.findIndex((hint, index) => !revealed.includes(index))
  const clickable = active && nextHintIndex !== -1
  // On mobile the hint lands in the collapsed bottom sheet: open it (the chatbot scrolls to it).
  const showNextHint = () => {
    if (!clickable) return
    dispatch(revealFlashcardHint(nextHintIndex))
    const mobile = window.innerWidth <= breakpoints.sheet
    if (mobile && canUseAssistant && !sidebarOpen) dispatch(setHelperSidebarOpen(true))
  }

  const hintsLeftLabel = (
    <span style={{ whiteSpace: 'nowrap' }}>
      <FormattedMessage
        id="you-have-N-hints-left"
        defaultMessage="You have {count} hints left."
        values={{ count: hints.length - revealed.length }}
      />
    </span>
  )

  return (
    <CustomTooltip title={hintsLeftLabel} placement="top" permanent>
      <div
        className={`bulbs-container ${className}`.trim()}
        onClick={showNextHint}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          cursor: clickable ? 'pointer' : 'default',
          ...style,
        }}
        role="button"
        tabIndex={clickable ? 0 : -1}
        aria-disabled={!clickable}
        data-cy="flashcard-hint-bulbs"
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            showNextHint()
          }
        }}
      >
        {/* The lit bulb is two-colour, so only the spent one can be an AppIcon. */}
        {hints.map((hint, index) =>
          revealed.includes(index) ? (
            <AppIcon
              key={hint}
              src={images.bulbEmpty}
              size={22}
              color={spentColor}
              style={{ display: 'block' }}
            />
          ) : (
            <img
              key={hint}
              src={images.bulb}
              alt=""
              width="22"
              height="22"
              style={{ display: 'block' }}
            />
          ),
        )}
      </div>
    </CustomTooltip>
  )
}

export default HintBulbs
