import { useEffect, useRef } from 'react'

// Ref for an element scrolled into view (only if off-screen) whenever `key` changes to non-null.
export default function useScrollIntoView(key) {
  const ref = useRef(null)

  useEffect(() => {
    if (key == null) return
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [key])

  return ref
}
