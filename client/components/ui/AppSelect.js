import React, { useState } from 'react'
import { styled } from '@mui/material/styles'
import Popper from '@mui/material/Popper'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import AppMenu, { AppMenuItem, menuPaperStyles, MENU_Z_INDEX } from './AppMenu'
import { MenuRow } from './menuRow'
import { colors } from 'Assets/mui_theme/designTokens'

/**
 * AppSelect — design-system select/dropdown. The trigger is a pill styled with the same variants as
 * AppButton (tan / contrast / contrast-outline / tan-outline / inverse); the option list opens in the
 * cream AppMenu popover with AppMenuItem rows (the selected row is highlighted).
 *
 * Controlled: `value` + `onChange(value)`, `options` = [{ value, label, icon?, endIcon? }];
 * `icon` sits left of the label, `endIcon` right-aligned (a remove button should stop propagation).
 * Pass a custom `trigger` element (e.g. an icon button) to open the same list from something other
 * than the default pill. `openOnFocus`: a non-modal list that opens on focus (Tab), keeps focus on
 * the trigger, and is driven by Up/Down + Enter (Escape/Tab close it).
 */
const DISABLED_BG = '#E4E1D3'
const DISABLED_TEXT = '#B7B4A8'
const INK_HOVER = '#4A4844'
const TAN_OUTLINE_BG = '#E9F1EC'
const INVERSE_DISABLED = '#6B6862'

const VARIANT_STYLES = {
  tan: {
    backgroundColor: colors.green,
    color: colors.ink,
    border: '2px solid transparent',
    '&:hover': { backgroundColor: colors.greenHover },
    '&:disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT, cursor: 'default' },
  },
  contrast: {
    backgroundColor: colors.ink,
    color: colors.card,
    border: '2px solid transparent',
    '&:hover': { backgroundColor: INK_HOVER },
    '&:disabled': { backgroundColor: DISABLED_BG, color: DISABLED_TEXT, cursor: 'default' },
  },
  'contrast-outline': {
    backgroundColor: 'transparent',
    color: colors.ink,
    border: `2px solid ${colors.ink}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green },
    '&:disabled': { backgroundColor: 'transparent', color: DISABLED_TEXT, borderColor: DISABLED_BG, cursor: 'default' },
  },
  'tan-outline': {
    backgroundColor: TAN_OUTLINE_BG,
    color: colors.ink,
    border: `2px solid ${colors.green}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green },
    '&:disabled': { backgroundColor: 'transparent', color: DISABLED_TEXT, borderColor: DISABLED_BG, cursor: 'default' },
  },
  inverse: {
    backgroundColor: 'transparent',
    color: colors.card,
    border: `2px solid ${colors.card}`,
    '&:hover': { backgroundColor: colors.green, borderColor: colors.green, color: colors.ink },
    '&:disabled': { backgroundColor: 'transparent', color: INVERSE_DISABLED, borderColor: INVERSE_DISABLED, cursor: 'default' },
  },
}

const Trigger = styled('button', { shouldForwardProp: prop => prop !== 'variant' })(({ variant }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  width: '100%',
  padding: '9px 18px',
  borderRadius: 999,
  fontWeight: 500,
  fontSize: 16,
  height: 36,
  textAlign: 'left',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease',
  '& .app-select-chevron': { fontSize: 20, flexShrink: 0 },
  ...(VARIANT_STYLES[variant] || VARIANT_STYLES.tan),
}))

const ListPaper = styled('div')({ ...menuPaperStyles, borderRadius: 30 })

// Non-modal list for `openOnFocus`: focus never leaves the trigger, so Tab carries on to the next
// control; the highlight moves with Up/Down and Enter commits it.
const FocusList = ({ trigger, options, value, onChange, minWidth }) => {
  const [anchorEl, setAnchorEl] = useState(null)
  const [active, setActive] = useState(-1)
  const selectedIndex = options.findIndex(o => String(o.value) === String(value))

  // Opens anchored to the trigger with the current choice highlighted.
  const open = e => {
    if (!anchorEl) setActive(selectedIndex)
    setAnchorEl(e.currentTarget)
  }
  const close = () => setAnchorEl(null)
  // Commits a row and closes; the trigger keeps focus.
  const choose = index => {
    onChange(options[index].value)
    close()
  }

  // Up/Down open the list or move the highlight; Enter selects it, Escape closes without choosing.
  const handleKeyDown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!anchorEl) return open(e)
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive(i => Math.min(Math.max(i + step, 0), options.length - 1))
    } else if (e.key === 'Enter' && anchorEl) {
      // Blocks the button's own Enter-click, which would reopen the list.
      e.preventDefault()
      if (active >= 0) choose(active)
      else close()
    } else if (e.key === 'Escape' && anchorEl) {
      e.preventDefault()
      close()
    }
  }

  // Runs the trigger's own handler for `name` before ours.
  const compose = (name, ours) => e => {
    if (trigger.props[name]) trigger.props[name](e)
    ours(e)
  }

  return (
    <>
      {React.cloneElement(trigger, {
        'aria-haspopup': 'listbox',
        'aria-expanded': Boolean(anchorEl),
        onFocus: compose('onFocus', open),
        onClick: compose('onClick', open),
        onBlur: compose('onBlur', close),
        onKeyDown: compose('onKeyDown', handleKeyDown),
      })}
      <Popper
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        placement="bottom-start"
        style={{ zIndex: MENU_Z_INDEX }}
      >
        {/* Safari doesn't focus clicked buttons, so blur alone misses outside clicks. */}
        <ClickAwayListener onClickAway={e => !anchorEl?.contains(e.target) && close()}>
          {/* mousedown default would move focus off the trigger and close the list mid-click. */}
          <ListPaper role="listbox" style={{ minWidth }} onMouseDown={e => e.preventDefault()}>
            {options.map((option, index) => (
              <MenuRow
                key={option.value}
                role="option"
                aria-selected={index === selectedIndex}
                icon={option.icon}
                endIcon={option.endIcon}
                selected={index === selectedIndex}
                style={
                  index === active && index !== selectedIndex
                    ? { backgroundColor: colors.menuHover }
                    : undefined
                }
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
              >
                {option.label}
              </MenuRow>
            ))}
          </ListPaper>
        </ClickAwayListener>
      </Popper>
    </>
  )
}

// Pill trigger showing the selected label (or `placeholder`); the option rows open in an AppMenu.
const AppSelect = ({
  value,
  onChange,
  options = [],
  placeholder = 'Select Option',
  variant = 'tan',
  disabled = false,
  minWidth = 200,
  openOnFocus = false,
  trigger,
  ...menuProps
}) => {
  const selected = options.find(o => String(o.value) === String(value))

  const triggerEl = trigger || (
    <Trigger type="button" variant={variant} disabled={disabled} style={{ minWidth }}>
      <span className="app-select-label">{selected ? selected.label : placeholder}</span>
      <KeyboardArrowDownIcon className="app-select-chevron" />
    </Trigger>
  )

  // Disabled (default pill): render the trigger alone, no menu.
  if (disabled && !trigger) return triggerEl

  if (openOnFocus) {
    return (
      <FocusList
        trigger={triggerEl}
        options={options}
        value={value}
        onChange={onChange}
        minWidth={minWidth}
      />
    )
  }

  return (
    <AppMenu minWidth={minWidth} trigger={triggerEl} {...menuProps}>
      {options.map(option => (
        <AppMenuItem
          key={option.value}
          icon={option.icon}
          endIcon={option.endIcon}
          selected={String(option.value) === String(value)}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </AppMenuItem>
      ))}
    </AppMenu>
  )
}

export default AppSelect
