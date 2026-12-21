import React from 'react'
import { styled } from '@mui/material/styles'
import CustomTooltip from 'Components/CustomTooltip'
import { colors, breakpoints } from 'Assets/mui_theme/designTokens'

/**
 * AppTabs — the 2026 segmented tab bar: a cream rounded container of pill segments. The active
 * segment gets the sage-green fill; inactive segments are transparent with a tan hover. Each tab is
 * `{ value, label, icon?, badge?, className? }`; pass `badge` (a number/string) to show the orange
 * count pill, and `className` to hang an external hook (e.g. a tour target) on one segment.
 *
 * Controlled: `value` + `onChange(value)`. Set `fullWidth` to stretch the bar and split the segments
 * evenly across it.
 *
 * `size` ('xs' | 'sm' | 'md' | 'lg', default 'md') scales the whole bar — segment padding, label
 * size, icon and badge — the same shorthand AppButton uses. Reach for 'sm' when a `fullWidth` bar
 * carries long labels (e.g. the group-analytics summary tabs), 'xs' when it also has to fit a
 * narrow column or sidebar, and 'lg' for a primary page-level switch.
 *
 * `iconOnlyXs` collapses inactive tabs to their icon on the smallest screens (≤450px); the active
 * tab keeps its label. Tabs without an icon always show their label. `iconOnly` does the same at
 * every width (for a page squeezed by a sidebar). In both, a `fullWidth` bar fits its container:
 * the active tab's label is cut with "…" rather than widening the page.
 *
 * Long labels never wrap, so a `fullWidth` bar grows past its container rather than clipping them.
 * Put it in an `overflow-x: auto` wrapper to scroll that case.
 *
 * Variants (`variant`):
 *   - 'default' : separate cream pills with a gap between them. Pass `bordered` for a 1px green
 *                 outline around the whole bar, so it stays legible when nested inside another
 *                 cream surface (a card or modal — e.g. Flashcards, the learning-settings modal).
 *   - 'inner'   : one joined 36px pill — a 2px green outline around the bar, matching dividers
 *                 between segments and no gap, so the active segment fills its cell edge to edge
 *                 and takes the bar's rounding at either end.
 */
const BADGE_ORANGE = '#FF7A45'

// 'md' holds the original values, so bars that don't set `size` are unchanged.
const SIZES = {
  tiny: { barGap: 2, barPad: 3, pad: '4px 10px', fontSize: 12, gap: 6, icon: 14, badge: 16, badgeFont: 10 },
  small: { barGap: 3, barPad: 4, pad: '6px 14px', fontSize: 14, gap: 8, icon: 16, badge: 18, badgeFont: 11 },
  medium: { barGap: 4, barPad: 10, pad: '10px 22px', fontSize: 16, gap: 10, icon: 20, badge: 22, badgeFont: 13 },
  large: { barGap: 6, barPad: 8, pad: '14px 30px', fontSize: 18, gap: 12, icon: 24, badge: 26, badgeFont: 15 },
}
const SIZE_KEYS = { xs: 'tiny', sm: 'small', md: 'medium', lg: 'large' }
const resolveSize = size => SIZES[SIZE_KEYS[size] || size] || SIZES.medium

const INNER_HEIGHT = 36
// The smallest-screen layout (`breakpoints.xs`).
// The smallest-screen layout — same breakpoint as the navbar's compact mode.
const XS_QUERY = `@media (max-width: ${breakpoints.xs}px)`

// Visually hidden but still read by screen readers, so an icon-only tab keeps its name.
const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

// The bar; in icon-only mode (`compact`: 'xs' | 'all') it fits its container instead of the labels.
const TabsBar = styled('div', {
  shouldForwardProp: prop => !['fullWidth', 'bordered', 'sizing', 'inner', 'compact'].includes(prop),
})(({ fullWidth, bordered, sizing, inner, compact }) => ({
  display: fullWidth ? 'flex' : 'inline-flex',
  // fullWidth keeps `width: 100%`. A content-derived width (max-content) breaks when the bar is a
  // flex item: `min-width: 100%` then resolves against a container whose own width depends on the
  // bar, and it collapses or overflows a clipping ancestor. `min-width: max-content` gets the same
  // result safely — normally 100%, but never narrower than the tabs, so the cream background still
  // covers every segment when they overflow.
  ...(fullWidth ? { width: '100%', minWidth: 'max-content' } : { width: 'auto' }),
  alignItems: 'center',
  gap: inner ? 0 : sizing.barGap,
  padding: inner ? 0 : sizing.barPad,
  boxSizing: 'border-box',
  backgroundColor: inner ? 'transparent' : colors.card,
  borderRadius: 999,
  // Optional 1px outline (same green as the active tab) so the whole bar reads on a cream surface.
  border: `${inner ? 2 : 1}px solid ${bordered || inner ? colors.green : 'transparent'}`,
  // The segments are square and butt together; clipping to the bar is what rounds the two ends.
  ...(inner && { height: INNER_HEIGHT, overflow: 'hidden' }),
  // The active label shortens with "…" (see Tab), so the bar never pushes the page wider.
  ...(fullWidth && compact === 'all' && { minWidth: 0 }),
  ...(fullWidth && compact === 'xs' && { [XS_QUERY]: { minWidth: 0 } }),
}))

// Icon-only mode, active tab: takes the room it needs and cuts a label that still doesn't fit.
const SHRINKING_ACTIVE_TAB = {
  flex: '1 1 auto',
  minWidth: 0,
  '& .app-tab-label': { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
}

// One segment; an inactive tab drops to its icon on xs screens (`iconOnly`) or always (`iconOnlyAll`).
const Tab = styled('button', {
  shouldForwardProp: prop =>
    !['active', 'fullWidth', 'sizing', 'inner', 'iconOnly', 'iconOnlyAll'].includes(prop),
})(({ active, fullWidth, sizing, inner, iconOnly, iconOnlyAll }) => ({
  position: 'relative',
  flex: fullWidth ? 1 : 'none',
  // `flex: 1` means flex-basis 0, so segments share the bar equally — but labels don't wrap, and a
  // long one (or a long translation) would otherwise spill outside its pill. The floor keeps the
  // equal split whenever the labels fit, and widens the bar when they don't.
  ...(fullWidth && { minWidth: 'fit-content' }),
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: sizing.gap,
  padding: sizing.pad,
  border: 'none',
  borderRadius: 999,
  cursor: 'pointer',
  fontSize: sizing.fontSize,
  fontWeight: 500,
  color: colors.ink,
  whiteSpace: 'nowrap',
  backgroundColor: active ? colors.green : 'transparent',
  transition: 'background-color 0.15s ease',
  '&:hover': { backgroundColor: active ? colors.greenHover : '#ECE3BE' },
  '& svg, & img': { width: sizing.icon, height: sizing.icon, flexShrink: 0 },
  ...(inner && {
    height: '100%',
    borderRadius: 0,
    // Divider between segments, matching the bar's own border; the last one would otherwise
    // double up with it.
    borderRight: `2px solid ${colors.green}`,
    '&:last-of-type': { borderRight: 'none' },
  }),
  ...(iconOnly &&
    !active && {
      [XS_QUERY]: { '& .app-tab-label': VISUALLY_HIDDEN },
    }),
  ...(iconOnlyAll && !active && { '& .app-tab-label': VISUALLY_HIDDEN }),
  ...(iconOnly && active && fullWidth && { [XS_QUERY]: SHRINKING_ACTIVE_TAB }),
  ...(iconOnlyAll && active && fullWidth && SHRINKING_ACTIVE_TAB),
}))

const Badge = styled('span', {
  shouldForwardProp: prop => prop !== 'sizing',
})(({ sizing }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: sizing.badge,
  height: sizing.badge,
  padding: '0 6px',
  boxSizing: 'border-box',
  borderRadius: 999,
  backgroundColor: BADGE_ORANGE,
  color: '#FFFFFF',
  fontSize: sizing.badgeFont,
  fontWeight: 700,
  lineHeight: 1,
}))

// Segmented tab bar; see the header comment for props and variants.
const AppTabs = ({
  tabs = [],
  value,
  onChange,
  fullWidth = false,
  bordered = false,
  variant = 'default',
  size = 'md',
  iconOnlyXs = false,
  iconOnly = false,
}) => {
  const sizing = resolveSize(size)
  const inner = variant === 'inner'
  const compact = iconOnly ? 'all' : iconOnlyXs ? 'xs' : false

  return (
    <TabsBar
      fullWidth={fullWidth}
      bordered={bordered}
      inner={inner}
      sizing={sizing}
      compact={compact}
      role="tablist"
    >
      {tabs.map(tab => {
        const tabButton = (
          <Tab
            type="button"
            role="tab"
            aria-selected={tab.value === value}
            active={tab.value === value}
            // Lets a caller hang an external hook on one segment — the progress tour spotlights
            // individual tabs by class.
            className={tab.className}
            data-cy={`tab-${tab.value}`}
            fullWidth={fullWidth}
            inner={inner}
            sizing={sizing}
            iconOnly={iconOnlyXs && !!tab.icon}
            iconOnlyAll={iconOnly && !!tab.icon}
            onClick={() => onChange(tab.value)}
          >
            {tab.icon}
            <span className="app-tab-label">{tab.label}</span>
            {tab.badge != null && <Badge sizing={sizing}>{tab.badge}</Badge>}
          </Tab>
        )

        // `tooltip` is an i18n key id (rendered via CustomTooltip's keyId, so it supports HTML).
        return tab.tooltip ? (
          <CustomTooltip key={tab.value} keyId={tab.tooltip} placement="top">
            {tabButton}
          </CustomTooltip>
        ) : (
          <React.Fragment key={tab.value}>{tabButton}</React.Fragment>
        )
      })}
    </TabsBar>
  )
}

export default AppTabs
