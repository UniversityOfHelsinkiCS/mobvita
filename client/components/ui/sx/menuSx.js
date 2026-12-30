import { shadow } from 'Assets/mui_theme/designTokens'

// Phone dropdown under the navbar (left menu and user menu): 248px panel with 36px rows.
export const mobileMenuSx = {
  boxSizing: 'border-box',
  width: '248px',
  minWidth: 0,
  padding: '10px 8px',
  borderRadius: '30px',
  boxShadow: shadow.mid,
  '& .app-menu-row': {
    boxSizing: 'border-box',
    minHeight: '36px',
    padding: '6px 12px',
    gap: '12px',
    lineHeight: '20px',
  },
}
