// eslint-disable-next-line no-unused-vars
import React, { useRef, useState } from 'react'
import AppTooltip from 'Components/ui/AppTooltip'

/**
 * AppTruncatedText — one-line text that the caller's CSS cuts with an ellipsis; on hover it shows
 * the full text in AppTooltip, but only when the text is actually truncated.
 *
 *   component : element to render (default 'span'); className/style/other props go onto it.
 *   tooltip   : tooltip content (defaults to `children`).
 *   placement, maxWidth : forwarded to AppTooltip.
 */
// Opens the tooltip only if the rendered text overflows its box.
const AppTruncatedText = ({
  component: Component = 'span',
  tooltip,
  placement = 'top-start',
  maxWidth = 360,
  children,
  ...rest
}) => {
  const textRef = useRef(null)
  const [open, setOpen] = useState(false)

  // Measured on hover, so it stays correct after resizes without a ResizeObserver.
  const handleOpen = () => {
    const el = textRef.current
    if (el && el.scrollWidth > el.clientWidth) setOpen(true)
  }

  return (
    <AppTooltip
      title={tooltip ?? children}
      placement={placement}
      maxWidth={maxWidth}
      open={open}
      onOpen={handleOpen}
      onClose={() => setOpen(false)}
    >
      <Component ref={textRef} {...rest}>
        {children}
      </Component>
    </AppTooltip>
  )
}

export default AppTruncatedText
