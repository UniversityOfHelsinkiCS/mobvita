import React, { useLayoutEffect, useRef, useState } from 'react'
import { styled } from '@mui/material/styles'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import CustomTooltip from 'Components/CustomTooltip'
import AppSelect from 'Components/ui/AppSelect'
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
 *   - 'dropdown': mobile form — a green pill with the active tab (scaled by `size`); tabs open
 *                 as a list. `fullWidth` stretches it, else it hugs the label, cut with "…".
 *   - 'stacked' : mobile form — equal cells, icon above label, green rounded active cell; tabs that
 *                 don't fit (`minTabWidth`, default 76px) split evenly into more rows (5 → 3 + 2).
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

// The 'dropdown' pill per size: height, side padding, label size, icon/chevron size.
const DROPDOWN_SIZES = {
  tiny: { height: 28, pad: 10, fontSize: 12, icon: 16 },
  small: { height: 32, pad: 14, fontSize: 14, icon: 20 },
  medium: { height: 40, pad: 16, fontSize: 16, icon: 24 },
  large: { height: 48, pad: 20, fontSize: 18, icon: 26 },
}

// The 'dropdown' variant's pill: the active tab's icon + label, chevron at the end.
const DropdownTrigger = styled('button', {
  shouldForwardProp: prop => !['fullWidth', 'dropSizing'].includes(prop),
})(({ fullWidth, dropSizing }) => ({
  display: fullWidth ? 'flex' : 'inline-flex',
  alignItems: 'center',
  gap: 8,
  width: fullWidth ? '100%' : 'auto',
  maxWidth: '100%',
  height: dropSizing.height,
  padding: `0 ${dropSizing.pad - 4}px 0 ${dropSizing.pad}px`,
  boxSizing: 'border-box',
  border: 'none',
  borderRadius: 999,
  backgroundColor: colors.green,
  color: colors.ink,
  fontSize: dropSizing.fontSize,
  fontWeight: 500,
  textAlign: 'left',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease',
  '&:hover': { backgroundColor: colors.greenHover },
  '& svg, & img': { width: dropSizing.icon, height: dropSizing.icon, flexShrink: 0 },
  '& .app-tab-label': {
    flex: fullWidth ? 1 : '0 1 auto',
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
}))

// Tabs as a select: the pill opens the list (as wide as the pill); rows keep icons and badges.
const DropdownTabs = ({ tabs, value, onChange, size, fullWidth }) => {
  const active = tabs.find(tab => tab.value === value) || tabs[0]
  const sizeKey = SIZE_KEYS[size] || size
  const dropSizing = DROPDOWN_SIZES[sizeKey] || DROPDOWN_SIZES.medium
  const sizing = resolveSize(size)
  const badge = tab =>
    tab.badge != null ? <Badge sizing={sizing}>{tab.badge}</Badge> : undefined

  return (
    <AppSelect
      value={active?.value}
      onChange={onChange}
      matchTriggerWidth={fullWidth}
      minWidth={fullWidth ? 0 : 200}
      options={tabs.map(tab => ({
        value: tab.value,
        label: tab.label,
        icon: tab.icon,
        endIcon: badge(tab),
      }))}
      trigger={
        <DropdownTrigger
          type="button"
          className={active?.className}
          data-cy="tabs-dropdown"
          fullWidth={fullWidth}
          dropSizing={dropSizing}
        >
          {active?.icon}
          <span className="app-tab-label">{active?.label}</span>
          {active && badge(active)}
          <KeyboardArrowDownIcon />
        </DropdownTrigger>
      }
    />
  )
}

// The 'stacked' grid; `columns` comes from the measured width (StackedTabs).
const StackedGrid = styled('div', { shouldForwardProp: prop => prop !== 'columns' })(
  ({ columns }) => ({
    display: 'grid',
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    gap: 4,
    width: '100%',
    // Cream bar like the other variants; 16px radius = the 12px cells + the 4px inset.
    padding: 4,
    boxSizing: 'border-box',
    backgroundColor: colors.card,
    borderRadius: 16,
  }),
)

// One 'stacked' cell: icon on top, label below; the active one is a green rounded block.
const StackedTab = styled('button', { shouldForwardProp: prop => prop !== 'active' })(
  ({ active }) => ({
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 0,
    padding: '8px 4px',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
    color: colors.ink,
    backgroundColor: active ? colors.green : 'transparent',
    transition: 'background-color 0.15s ease',
    '&:hover': { backgroundColor: active ? colors.greenHover : colors.menuHover },
    '& svg, & img': { width: 22, height: 22, flexShrink: 0 },
    '& .app-tab-label': {
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    '& .app-tab-badge': { position: 'absolute', top: 4, right: 6 },
  }),
)

// Tabs per row: all of them if they fit at `minWidth`, else as few rows as needed, split evenly.
const stackedColumns = (count, width, minWidth) => {
  // `width` is the bar's clientWidth: drop its 2 × 4px padding; each cell adds a 4px gap.
  const fit = Math.max(1, Math.floor((width - 8 + 4) / (minWidth + 4)))
  if (!width || fit >= count) return count
  return Math.ceil(count / Math.ceil(count / fit))
}

// The 'stacked' variant: measures its width and lays the cells out in balanced rows.
const StackedTabs = ({ tabs, value, onChange, minTabWidth }) => {
  const gridRef = useRef(null)
  const [width, setWidth] = useState(0)
  const sizing = resolveSize('xs')

  useLayoutEffect(() => {
    const grid = gridRef.current
    setWidth(grid.clientWidth)
    const observer = new ResizeObserver(() => setWidth(grid.clientWidth))
    observer.observe(grid)
    return () => observer.disconnect()
  }, [])

  return (
    <StackedGrid
      ref={gridRef}
      columns={stackedColumns(tabs.length, width, minTabWidth)}
      role="tablist"
    >
      {tabs.map(tab => (
        <StackedTab
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          active={tab.value === value}
          className={tab.className}
          data-cy={`tab-${tab.value}`}
          onClick={() => onChange(tab.value)}
        >
          {tab.icon}
          <span className="app-tab-label">{tab.label}</span>
          {tab.badge != null && (
            <Badge className="app-tab-badge" sizing={sizing}>
              {tab.badge}
            </Badge>
          )}
        </StackedTab>
      ))}
    </StackedGrid>
  )
}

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
  minTabWidth = 76,
}) => {
  if (variant === 'stacked') {
    return <StackedTabs tabs={tabs} value={value} onChange={onChange} minTabWidth={minTabWidth} />
  }
  if (variant === 'dropdown') {
    return (
      <DropdownTabs
        tabs={tabs}
        value={value}
        onChange={onChange}
        size={size}
        fullWidth={fullWidth}
      />
    )
  }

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
