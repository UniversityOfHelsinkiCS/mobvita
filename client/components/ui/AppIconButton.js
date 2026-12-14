// React must remain in scope because Vite compiles this project's JSX with the classic runtime.
import React from 'react'
import { styled } from '@mui/material/styles'
import AppIcon from 'Components/ui/AppIcon'
import { images } from 'Utilities/common'
import { colors, shape } from 'Assets/mui_theme/designTokens'

const SIZE = 36
const ICON_SIZE = 24

// Transparent round 36px target; the menu-hover tint shows on hover and keyboard focus.
const IconButtonRoot = styled('button')({
  width: SIZE,
  height: SIZE,
  flexShrink: 0,
  padding: 0,
  border: 'none',
  borderRadius: shape.buttonRadius,
  backgroundColor: 'transparent',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background-color 0.15s ease',
  '&:not(:disabled)': { cursor: 'pointer' },
  '&:not(:disabled):hover, &:focus-visible': { backgroundColor: colors.menuHover },
  '&:focus-visible': { outline: `2px solid ${colors.focus}`, outlineOffset: 2 },
  '&:disabled': { opacity: 0.35 },
})

/**
 * AppIconButton — icon-only button (back / forward, info, settings, …). 36x36, a 24x24 ink icon
 * centred, the menu-hover tint on hover. Pure primitive, so it renders standalone on /design.
 *
 *   label – accessible name (required: no visible text); wrap in a tooltip to show it
 *   icon  – single-colour SVG, default `images.arrowLeft`
 *   flip  – passed to AppIcon; 'horizontal' turns the back arrow into a forward one
 *   as    – render as another element, e.g. a router `Link` for a back arrow
 * Forwards its ref, so tooltips and menus can anchor to it.
 */
const AppIconButton = React.forwardRef(
  ({ label, icon = images.arrowLeft, flip, as, type, ...rest }, ref) => (
    <IconButtonRoot
      ref={ref}
      as={as}
      type={as ? type : type || 'button'}
      aria-label={label}
      {...rest}
    >
      <AppIcon src={icon} size={ICON_SIZE} color={colors.ink} flip={flip} />
    </IconButtonRoot>
  ),
)

AppIconButton.displayName = 'AppIconButton'

export default AppIconButton
