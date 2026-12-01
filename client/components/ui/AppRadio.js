import React from 'react'
import Radio from '@mui/material/Radio'
import { styled } from '@mui/material/styles'
import { colors } from 'Assets/mui_theme/designTokens'

/**
 * AppRadio — design-system radio: a 24px box holding a 20px ink ring (2px) on a transparent fill,
 * with a 12px ink dot when selected. Pass the usual Radio props (checked, value, onChange, …).
 */
// 24px icon box; the ring sits centred inside it with 2px of space around.
const IconBox = styled('span')({
  width: 24,
  height: 24,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
})

const RadioCircle = styled('span')({
  width: 20,
  height: 20,
  borderRadius: '50%',
  border: `2px solid ${colors.ink}`,
  backgroundColor: 'transparent',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  '.Mui-disabled &': { opacity: 0.4 },
})

const Dot = styled('span')({
  width: 12,
  height: 12,
  borderRadius: '50%',
  backgroundColor: colors.ink,
})

const uncheckedIcon = (
  <IconBox>
    <RadioCircle />
  </IconBox>
)
const checkedIcon = (
  <IconBox>
    <RadioCircle>
      <Dot />
    </RadioCircle>
  </IconBox>
)

const AppRadio = props => (
  <Radio icon={uncheckedIcon} checkedIcon={checkedIcon} disableRipple {...props} />
)

export default AppRadio
