import React from 'react'
import AppProgressBar from 'Components/ui/AppProgressBar'

// `hideLabel` lets a caller render the "n / total" count itself (e.g. to the left of the bar);
// `height` overrides the track height (too thin for the overlaid label, so pair it with hideLabel).
const ProgressBar = ({ snippetProgress, snippetsTotal, progress, hideLabel = false, height }) => (
  <AppProgressBar
    value={snippetsTotal ? (progress || 0) * 100 : 0}
    height={height}
    label={hideLabel || !snippetsTotal ? undefined : `${snippetProgress} / ${snippetsTotal}`}
    labelProps={{ 'data-cy': 'snippet-progress' }}
  />
)

export default ProgressBar
