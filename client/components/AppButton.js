import React, { Children, forwardRef } from 'react'
import { FormattedMessage } from 'react-intl'
import { Button } from '@mui/material'
import { styled } from '@mui/material/styles'
import { colors, font, shape } from 'Assets/mui_theme/designTokens'

/**
 * AppButton — the app's standard button, styled to the 2026 design system ("Button M IconText").
 *
 * Design variants (use these in new code):
 *   tan              - solid sage-green fill, ink text
 *   contrast         - solid ink fill, cream text
 *   contrast-outline - transparent, ink border/text; hover fills green
 *   contrast-outline-green - contrast-outline with a green border
 *   tan-outline      - pale-green fill, green border; hover fills green
 *   inverse          - for dark backgrounds: transparent, cream border/text; hover fills green
 *   danger           - solid red (not in the button sheet, kept for destructive actions)
 *   alert            - solid alert orange; the 2026 delete colour
 *   alert            - solid alert-orange fill, white text (delete/leave actions that want more
 *                      urgency than danger's red — matches the alert token pair)
 *   card             - white surface, soft warm border, ink text; hover darkens a shade (menu/action
 *                      cards, e.g. the lesson-library Start/Setup buttons)
 *   link             - text-only, underlined
 *   transparent      - no fill or border, ink text, no hover of its own; add one with `hover`
 *
 * Legacy bootstrap variant names are aliased onto the above so the ~90 existing call sites re-skin
 * automatically (primary→tan, secondary/dark→contrast, outline*→contrast-outline, …).
 *
 * Props: variant, size ('sm' | 'lg' — else medium), block (full width), as (→ MUI `component`),
 * multiline (long text wraps onto several rows), hover (a variant whose fill and text colour the
 * button takes on hover, e.g. hover="tan"), sx (wins over variant/size styles), plus
 * type/onClick/disabled/className/data-cy/children.
 *
 * Every size has a fixed height, so by default a label too long for the button stays on one line
 * and ends in "…". Pass `multiline` where the whole label must show (answer options, user content):
 * the size's height becomes a minimum, the text wraps and stays centred, and a single-line label
 * keeps the same height.
 *   multiline            - keeps the pill radius (999), so a wrapped button turns into a stadium
 *   multiline="rounded"  - the radius a one-row pill shows (half the size's height: 12/18/24px), so
 *                          a wrapped button is a rounded rectangle with the standard button's corners
 */

// Derived states not directly in designTokens.
// Exported so a caller that paints its own pill (e.g. the flashcards word nest) can grey it out
// with the same two colours every disabled button uses.
export const DISABLED_BG = '#E4E1D3'
export const DISABLED_TEXT = '#B7B4A8'
const INK_HOVER = '#4A4844'
const TAN_OUTLINE_BG = '#E9F1EC'
const INVERSE_DISABLED = '#6B6862'
// `card` variant — white surface with a soft warm border; darkens a shade on hover.
const CARD_BORDER = '#E4E1D3'
const CARD_HOVER_BG = '#EDE8D8'
const CARD_HOVER_BORDER = '#DCD8C8'

const VARIANT_STYLES = {
  tan: {
    backgroundColor: colors.green,
    color: colors.ink,
    border: '1px solid transparent',
    '&:hover': { backgroundColor: colors.greenHover },
    '&.Mui-disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT },
  },
  contrast: {
    backgroundColor: colors.ink,
    color: colors.card,
    border: '1px solid transparent',
    '&:hover': { backgroundColor: INK_HOVER },
    '&.Mui-disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT },
  },
  'contrast-outline': {
    backgroundColor: 'transparent',
    color: colors.ink,
    border: `2px solid ${colors.ink}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green, color: colors.ink },
    '&.Mui-disabled': { backgroundColor: 'transparent', color: DISABLED_TEXT, borderColor: DISABLED_BG },
  },
  'contrast-outline-green': {
    backgroundColor: 'transparent',
    color: colors.ink,
    border: `2px solid ${colors.green}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green, color: colors.ink },
    '&.Mui-disabled': { backgroundColor: 'transparent', color: DISABLED_TEXT, borderColor: DISABLED_BG },
  },
  'tan-outline': {
    backgroundColor: TAN_OUTLINE_BG,
    color: colors.ink,
    border: `2px solid ${colors.green}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green, color: colors.ink },
    '&.Mui-disabled': { backgroundColor: 'transparent', color: DISABLED_TEXT, borderColor: DISABLED_BG },
  },
  inverse: {
    backgroundColor: 'transparent',
    color: colors.card,
    border: `2px solid ${colors.card}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green, color: colors.ink },
    '&.Mui-disabled': { backgroundColor: 'transparent', color: INVERSE_DISABLED, borderColor: INVERSE_DISABLED },
  },
  danger: {
    backgroundColor: colors.error,
    color: '#fff',
    border: '2px solid transparent',
    '&:hover': { backgroundColor: '#B83A3A' },
    '&.Mui-disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT },
  },
  // Destructive actions in the 2026 design use the alert orange rather than `danger`'s red.
  alert: {
    backgroundColor: colors.alert,
    color: '#fff',
    border: '2px solid transparent',
    '&:hover': { backgroundColor: colors.alertHover },
    '&.Mui-disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT },
  },
  alert: {
    backgroundColor: colors.alert,
    color: colors.ink,
    border: '2px solid transparent',
    '&:hover': { backgroundColor: colors.alertHover },
    '&.Mui-disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT },
  },
  link: {
    backgroundColor: 'transparent',
    color: colors.ink,
    border: '2px solid transparent',
    padding: 0,
    minWidth: 0,
    textDecoration: 'underline',
    '&:hover': { backgroundColor: 'transparent', textDecoration: 'none' },
  },
  // Blends into its surface; hover stays transparent unless the `hover` prop picks a fill.
  transparent: {
    backgroundColor: 'transparent',
    color: colors.ink,
    border: '1px solid transparent',
    '&:hover': { backgroundColor: 'transparent' },
    '&.Mui-disabled': { backgroundColor: 'transparent', color: DISABLED_TEXT },
  },
  card: {
    backgroundColor: '#ffffff',
    color: colors.ink,
    border: `2px solid ${CARD_BORDER}`,
    '&:hover': { backgroundColor: CARD_HOVER_BG, borderColor: CARD_HOVER_BORDER },
    '&.Mui-disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT },
  },
}

const ALIASES = {
  primary: 'tan',
  success: 'tan',
  secondary: 'contrast',
  dark: 'contrast',
  outline: 'contrast-outline',
  'outline-primary': 'contrast-outline',
  'outline-secondary': 'contrast-outline',
  'outline-danger': 'danger',
  error: 'danger',
}

// Sizes per the Figma "Button M" (medium) and "Button Small" sheets; large is derived.
const SIZE_STYLES = {
  small: { padding: '5px 16px', fontSize: 14, fontWeight: font.weight, height: 24 },
  medium: { padding: '9px 26px', fontSize: font.button, fontWeight: font.weight, height: 36 },
  large: { padding: '12px 34px', fontSize: 18, fontWeight: font.weight, height: 48 },
}
const SIZE_KEYS = { sm: 'small', lg: 'large' }

// `multiline`: the size's height as a minimum, with vertical padding that keeps a one-line label at
// that height (line height 1.2 + a 1px border) and gives wrapped rows room to breathe.
const MULTILINE_PADDING_Y = { small: 2, medium: 7, large: 10 }
const multilineSx = (sizeKey, shape) => ({
  // 'rounded': the corners a one-row pill shows, kept when the button grows taller.
  ...(shape === 'rounded' && { borderRadius: `${SIZE_STYLES[sizeKey].height / 2}px` }),
  height: 'auto',
  minHeight: SIZE_STYLES[sizeKey].height,
  paddingTop: `${MULTILINE_PADDING_Y[sizeKey]}px`,
  paddingBottom: `${MULTILINE_PADDING_Y[sizeKey]}px`,
  whiteSpace: 'normal',
  textAlign: 'center',
  // A single very long word breaks instead of widening the button.
  overflowWrap: 'anywhere',
})

const resolveVariant = variant =>
  VARIANT_STYLES[variant] ? variant : ALIASES[variant] || 'tan'

// Hover keeps the variant's text colour, so `as={Link}` buttons don't take the global link blue.
const withHoverColor = variantSx => ({
  ...variantSx,
  '&:hover': { color: variantSx.color, ...variantSx['&:hover'] },
})

// Text children: strings, numbers and FormattedMessage; icons, spinners etc. are left as is.
const isText = child =>
  typeof child === 'string' || typeof child === 'number' || child?.type === FormattedMessage

// Wraps each run of text children in a one-line label that ends in "…" when it doesn't fit.
const withEllipsisLabels = children => {
  const out = []
  let run = []
  const flush = () => {
    if (!run.length) return
    out.push(
      <span key={`label-${out.length}`} className="app-button-label">
        {run}
      </span>,
    )
    run = []
  }
  Children.toArray(children).forEach(child => {
    if (isText(child)) run.push(child)
    else {
      flush()
      out.push(child)
    }
  })
  flush()
  return out
}

// `hover` prop: on hover the button takes that variant's resting fill and text colour.
const hoverAs = name => {
  if (!name) return null
  const { backgroundColor, color } = VARIANT_STYLES[resolveVariant(name)]
  return { '&:hover:not(.Mui-disabled)': { backgroundColor, color } }
}

const StyledButton = styled(Button)({
  textTransform: 'none',
  borderRadius: shape.buttonRadius,
  fontWeight: 500,
  lineHeight: 1.2,
  boxShadow: 'none',
  gap: 8,
  // Never wider than its container, so a long label shrinks into "…" instead of overflowing.
  maxWidth: '100%',
  '& .app-button-label': {
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease',
  '&:hover': { boxShadow: 'none' },
  '& img, & > svg': { width: 24, height: 24 },
  '& > svg': { color: 'currentColor' },
})

// forwardRef so it can sit directly inside a Tooltip/Popper: MUI hands the ref to the component,
// not to the element it renders, and a plain function component would drop it.
const AppButton = forwardRef(
  (
    {
      variant = 'primary',
      size,
      block = false,
      multiline = false,
      hover,
      as,
      sx,
      children,
      ...rest
    },
    ref,
  ) => {
    const variantSx = withHoverColor(VARIANT_STYLES[resolveVariant(variant)])
    const sizeKey = SIZE_KEYS[size] || 'medium'
    const sizeSx = multiline
      ? { ...SIZE_STYLES[sizeKey], ...multilineSx(sizeKey, multiline) }
      : SIZE_STYLES[sizeKey]
    const userSx = Array.isArray(sx) ? sx : [sx]

    return (
      <StyledButton
        ref={ref}
        variant="text"
        disableElevation
        size="small"
        fullWidth={block}
        component={as}
        sx={[sizeSx, variantSx, hoverAs(hover), ...userSx]}
        {...rest}
      >
        {multiline ? children : withEllipsisLabels(children)}
      </StyledButton>
    )
  },
)

AppButton.displayName = 'AppButton'

export default AppButton
