const EDITABLE = 'input, textarea, [contenteditable]'

// Marks a focused text field so the browser neither spellchecks nor autocorrects it.
const disableOnField = ({ target }) => {
  if (!target.matches?.(EDITABLE)) return
  target.spellcheck = false
  target.setAttribute('autocorrect', 'off')
}

// App-wide: autocorrect doesn't inherit like spellcheck does, so set it on each field at focus.
export const disableTextAssist = () => {
  document.addEventListener('focusin', disableOnField, true)
}
