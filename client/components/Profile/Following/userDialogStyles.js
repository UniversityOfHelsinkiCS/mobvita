import { colors, font, shape } from 'Assets/mui_theme/designTokens'

// Shared look of the Following tab dialogs: 40px/60px card padding, 36px regular title.
export const userDialogProps = {
  maxWidth: 'sm',
  titleSx: {
    p: shape.cardPadding,
    pb: '12px',
    fontSize: font.h2,
    fontWeight: 400,
    lineHeight: 1.15,
  },
  contentSx: { px: '60px', pb: '40px' },
  closeSx: { right: 20, top: 20, color: colors.muted },
}

// Lead text under the title, as in AppDialog's subtitle size.
export const leadSx = { fontSize: font.lead, lineHeight: 1.4, color: colors.ink }
