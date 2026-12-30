// eslint-disable-next-line no-unused-vars
import React from 'react'
import { Tooltip, tooltipClasses } from '@mui/material'
import { styled } from '@mui/material/styles'
import FormattedHTMLMessage from 'Components/FormattedHTMLMessage'
import { colors } from 'Assets/mui_theme/designTokens'

const BUBBLE_RADIUS = 20
const ARROW_SIZE = 14
// MUI's 2px margin plus the 1px border: outside the area the arrow moves in, but in Popper's sizes.
const BUBBLE_EDGE = 3

// Keeps the arrow clear of the rounded corners; on bubbles too small for that it is centred.
const arrowGap = ({ popper, placement }) => {
  const length = /^(left|right)/.test(placement) ? popper.height : popper.width
  return Math.min(BUBBLE_RADIUS + 2, (length - ARROW_SIZE) / 2 - BUBBLE_EDGE)
}

// Slides `-start` / `-end` bubbles outwards so the arrow still points at a small target's middle.
const bubbleOffset = ({ popper, reference, placement }) => {
  const targetLength = /^(left|right)/.test(placement) ? reference.height : reference.width
  const arrowMiddle = BUBBLE_EDGE + arrowGap({ popper, placement }) + ARROW_SIZE / 2
  const shift = Math.max(0, arrowMiddle - targetLength / 2)
  if (placement.endsWith('-start')) return [-shift, 0]
  return [placement.endsWith('-end') ? shift : 0, 0]
}

// Defined once: Popper is rebuilt whenever these objects change.
const POPPER_PROPS = {
  modifiers: [{ name: 'offset', options: { offset: bubbleOffset } }],
  popperOptions: { modifiers: [{ name: 'arrow', options: { padding: arrowGap } }] },
}

/**
 * AppTooltip — the design-system tooltip (2026). A softly-rounded bubble with an arrow, Geologica
 * text and a soft drop shadow, coloured by `colors.tooltipColor` / `colors.tooltipTextColor`.
 *
 * Built on MUI's Tooltip and modelled on `CustomTooltip`'s API, but purely presentational — it does
 * NOT read the user's global "show tooltips" setting (that behaviour stays in CustomTooltip). Use
 * AppTooltip for always-available design-system tooltips; all styling lives here (no external CSS).
 *
 *   keyId    : i18n message id, rendered through FormattedHTMLMessage so HTML in the translation
 *              (<b>, <ul>, <li> …) is supported. Takes precedence over `title`.
 *   values   : interpolation values for the i18n message.
 *   title    : raw node used when there is no `keyId`.
 *   maxWidth : max width of the bubble (default 260).
 *
 * Every other prop (placement, arrow, enterDelay, disableInteractive, …) is forwarded to MUI. If
 * there is no resolvable title the trigger is rendered without a tooltip wrapper.
 */
const StyledTooltip = styled(
  ({
    className,
    // maxWidth is a style-only prop (read by the styled callback below); strip it so it isn't
    // forwarded onto the DOM popper.
    // eslint-disable-next-line no-unused-vars
    maxWidth,
    ...props
  }) => <Tooltip {...props} classes={{ popper: className }} />,
)(({ maxWidth = 260 }) => ({
  [`& .${tooltipClasses.tooltip}`]: {
    backgroundColor: colors.tooltipColor,
    color: colors.tooltipTextColor,
    fontSize: 14,
    fontWeight: 500,
    lineHeight: 1.45,
    padding: '10px 16px',
    borderRadius: `${BUBBLE_RADIUS}px`,
    maxWidth,
    // drop-shadow (not box-shadow) so the shadow follows the whole shape, including the arrow,
    // which keeps the arrow visible against light backgrounds.
    filter: 'drop-shadow(0 4px 14px rgba(45, 44, 42, 0.18))',
    '& ul': { margin: '0.3em 0 0', paddingLeft: '1.1em' },
    '& li': { marginBottom: '0.15em' },
    '& b': { fontWeight: 700 },
  },
  [`& .${tooltipClasses.arrow}`]: {
    color: colors.tooltipColor,
  },
}))

// Resolves the text and renders the bubble; a caller's own popper props win over the defaults.
const AppTooltip = ({
  keyId,
  title,
  values,
  placement = 'top',
  arrow = true,
  maxWidth,
  slotProps,
  children,
  ...rest
}) => {
  const resolvedTitle = keyId ? (
    <FormattedHTMLMessage id={keyId} values={values} tagName="div" />
  ) : (
    title
  )

  if (!resolvedTitle) return children

  return (
    <StyledTooltip
      title={resolvedTitle}
      placement={placement}
      arrow={arrow}
      maxWidth={maxWidth}
      slotProps={{ ...slotProps, popper: { ...POPPER_PROPS, ...slotProps?.popper } }}
      {...rest}
    >
      {children}
    </StyledTooltip>
  )
}

export default AppTooltip
