import React from 'react'
import { styled } from '@mui/material/styles'
import { colors, shadow } from 'Assets/mui_theme/designTokens'

/**
 * AppActionCard — a full-width cream "action" button (icon + label) used for the HomeView activity
 * list. Pass `icon` (a node, usually an <img>) and the label as children. The icon sits in a fixed
 * 36x36 box at its own drawn size, so artwork of any size lines up without being stretched.
 */
const StyledCard = styled('button')({
  display: 'flex',
  alignItems: 'center',
  gap: '24px',
  width: '100%',
  padding: '14px 32px',
  backgroundColor: colors.card,
  border: 'none',
  borderRadius: '999px',
  cursor: 'pointer',
  textAlign: 'left',
  fontSize: '26px',
  fontWeight: 500,
  color: colors.ink,
  transition: 'box-shadow 0.15s ease, transform 0.15s ease',
  // Positioned so z-index applies: on hover it rises above the other cards so its shadow shows.
  position: 'relative',
  // No shadow at rest; Figma "Shadow Mid" on hover. The icon keeps its size.
  '&:hover': { boxShadow: shadow.mid, zIndex: 1500 },
  '&:active': { transform: 'scale(0.995)' },
  '&:disabled': { opacity: 0.5, cursor: 'default', boxShadow: 'none' },
  '& .app-action-card-icon': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    flexShrink: 0,
  },
  // Natural size, capped at the box: a 36px artboard fills it, a smaller one is centred in it.
  '& .app-action-card-icon > img, & .app-action-card-icon > svg': {
    width: 'auto',
    height: 'auto',
    maxWidth: 36,
    maxHeight: 36,
  },
})

// forwardRef so a wrapping MUI Tooltip (CustomTooltip) can anchor to the card and show on hover.
const AppActionCard = React.forwardRef(({ icon, children, ...rest }, ref) => (
  <StyledCard ref={ref} type="button" {...rest}>
    <span className="app-action-card-icon">{icon}</span>
    <span>{children}</span>
  </StyledCard>
))

AppActionCard.displayName = 'AppActionCard'

export default AppActionCard
