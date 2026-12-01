import React from 'react'
import Checkbox from '@mui/material/Checkbox'
import { styled } from '@mui/material/styles'
import { colors } from 'Assets/mui_theme/designTokens'

/**
 * AppCheckbox — design-system checkbox: 14px transparent box, 2px ink border (3px radius), 2px ink
 * checkmark. Pass the usual Checkbox props (checked, onChange, disabled, sx, …).
 *
 * `indeterminate` (for parent rows whose children are only partly selected, e.g. the concept tree)
 * draws an ink dash in the same box rather than MUI's filled square.
 */
const CheckBox = styled('span')({
  width: 14,
  height: 14,
  borderRadius: 3,
  border: `2px solid ${colors.ink}`,
  backgroundColor: 'transparent',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
})

const Dash = styled('span')({
  width: 6,
  height: 2,
  borderRadius: 1,
  backgroundColor: colors.ink,
})

// 2px-stroke ink checkmark in a 6px area, leaving 2px of space inside the border.
const Tick = () => (
  <svg width="6" height="6" viewBox="0 0 6 6" fill="none" aria-hidden="true">
    <polyline
      points="1,3.1 2.4,4.5 5,1.5"
      stroke={colors.ink}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const uncheckedIcon = <CheckBox />
const checkedIcon = (
  <CheckBox>
    <Tick />
  </CheckBox>
)
const indeterminateIcon = (
  <CheckBox>
    <Dash />
  </CheckBox>
)

const AppCheckbox = props => (
  <Checkbox
    icon={uncheckedIcon}
    checkedIcon={checkedIcon}
    indeterminateIcon={indeterminateIcon}
    disableRipple
    {...props}
  />
)

export default AppCheckbox
