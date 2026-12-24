import React, { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import Keyboard from 'react-simple-keyboard'
import AppButton from 'Components/AppButton'
import KeyboardIcon from '@mui/icons-material/Keyboard'
import {
  setTouchedIds,
  setAnswers,
  setVirtualKeyboardOnly,
  setVirtualKeyboardOpen,
} from 'Utilities/redux/practiceReducer'
import { learningLanguageSelector } from 'Utilities/common'
import useWindowDimensions from 'Utilities/windowDimensions'
import { breakpoints } from 'Assets/mui_theme/designTokens'
import {
  keyboardLayouts,
  keyboardDisplay,
  mobileKeyboardLayouts,
  mobileKeyboardDisplay,
} from './KeyboardLayouts'
import './PracticeView.scss'

// On-screen keyboard: icon-toggled on desktop; on phones with a mobile layout the only keyboard
// (inputs get inputMode="none"), pinned to the bottom and opened by focusing a blank.
const VirtualKeyboard = () => {
  const learningLanguage = useSelector(learningLanguageSelector)
  const layoutsForLanguage = keyboardLayouts[learningLanguage]
  const { width } = useWindowDimensions()
  const mobileLayout = mobileKeyboardLayouts[learningLanguage]
  const mobile = width <= breakpoints.sheet && Boolean(mobileLayout)
  const mobileOpen = useSelector(({ practice }) => practice.virtualKeyboard.open)
  const panelRef = useRef(null)
  const [panelHeight, setPanelHeight] = useState(0)
  // The assistant bottom sheet (HelperSidebar), if this view has one: the keyboard sits above it.
  const assistantOpen = useSelector(state => state.helperSidebar?.isOpen ?? true)
  const [hasAssistant, setHasAssistant] = useState(false)

  const [keyboard, setKeyboard] = useState(null)
  const [showKeyboard, setShowKeyboard] = useState(false)
  const [keyboardLayout, setKeyboardLayout] = useState(layoutsForLanguage[0].layout)
  const [layoutName, setLayoutName] = useState('default')
  const [modifiers, setModifiers] = useState({ shift: false, capslock: false, ctrlAlt: false })
  const [buttonTheme, setButtonTheme] = useState([])

  const { focusedWord, currentAnswers } = useSelector(({ practice }) => practice)

  const dispatch = useDispatch()

  // Tells the inputs to suppress the OS keyboard while this phone mode is mounted.
  useEffect(() => {
    dispatch(setVirtualKeyboardOnly(mobile))
    return () => dispatch(setVirtualKeyboardOnly(false))
  }, [mobile, dispatch])

  // Always a string: react-simple-keyboard reads this bucket as `inputName || 'default'` in
  // setInput/getInput but as `inputName === undefined ? 'default' : inputName` when a key is
  // pressed, so a numeric 0 (the first token of a snippet) would read and write two buckets.
  const inputName = focusedWord?.ID === undefined ? undefined : `${focusedWord.ID}`

  useEffect(() => {
    const { id, ID } = focusedWord
    if (!keyboard || !currentAnswers[`${ID}-${id}`]) return
    keyboard.setInput(currentAnswers[`${ID}-${id}`].users_answer, inputName)
  }, [focusedWord, keyboard, currentAnswers])

  // The on-screen input is the only honest source of truth when a key is pressed, so re-read
  // the text and the selection off it first. Two things otherwise desync and the edit lands at
  // the wrong offset: ExerciseCloze commits to redux on focus/blur only, so physical typing
  // never reaches `currentAnswers` and the keyboard's copy of the text stays behind; and the
  // keyboard tracks the caret from document keyup/mouseup, which a redux-driven re-render does
  // not fire. `beforeInputUpdate` runs before the key is applied, so this lands in time.
  const syncFromLiveInput = instance => {
    if (inputName === undefined) return

    const active = document.activeElement
    const element =
      active?.tagName === 'INPUT' && active.name === inputName
        ? active
        : document.querySelector(`input[name="${inputName}"]`)
    if (!element) return

    instance.setInput(element.value, inputName)
    instance.setCaretPosition(element.selectionStart, element.selectionEnd)
  }

  const buildActiveModifersString = () =>
    Object.entries(modifiers)
      .reduce(
        (tempString, [modifier, modifierActive]) =>
          modifierActive ? `{${modifier}} ${tempString}` : tempString,
        ''
      )
      .trim()

  const setCorrectButtonTheme = () => {
    const tempTheme = [{ class: 'virtual-keyboard-ctrl-alt', buttons: '{ctrlAlt}' }]
    const anyModifiersIsActive = Object.values(modifiers).some(modifier => modifier)
    if (anyModifiersIsActive) {
      tempTheme.push({
        class: 'virtual-keyboard-active-key',
        buttons: buildActiveModifersString(),
      })
    }
    setButtonTheme(tempTheme)
  }

  const setCorrectLayout = () => {
    const { shift, capslock, ctrlAlt } = modifiers
    if (ctrlAlt && shift) setLayoutName('ctrlAltShift')
    else if (ctrlAlt) setLayoutName('ctrlAlt')
    else if (capslock && shift) setLayoutName('capsShift')
    else if (capslock) setLayoutName('caps')
    else if (shift) setLayoutName('shift')
    else setLayoutName('default')
  }

  useEffect(() => {
    setCorrectButtonTheme()
    setCorrectLayout()
  }, [modifiers])

  useEffect(() => {
    if (mobile && mobileOpen) setHasAssistant(Boolean(document.querySelector('.helper-sidebar')))
  }, [mobile, mobileOpen])

  // Room under the keyboard: sheet + its 30px tab (HelperSidebar.scss: 64px peek, 40vh open).
  const ASSISTANT_TAB = 30
  const ASSISTANT_PEEK = 64
  const bottomOffset = () => {
    if (!hasAssistant) return 0
    return (assistantOpen ? window.innerHeight * 0.4 : ASSISTANT_PEEK) + ASSISTANT_TAB
  }

  // Lifts the focused blank above the pinned keyboard (phone mode); the spacer gives it room.
  useEffect(() => {
    if (!mobile || !mobileOpen || !panelRef.current) return undefined
    const height = panelRef.current.offsetHeight + bottomOffset()
    setPanelHeight(height)
    const timer = setTimeout(() => {
      const input = inputName && document.querySelector(`input[name="${inputName}"]`)
      if (!input) return
      const rect = input.getBoundingClientRect()
      const visibleBottom = window.innerHeight - height - 16
      if (rect.bottom > visibleBottom || rect.top < 64) {
        window.scrollBy({ top: rect.top - visibleBottom / 2, behavior: 'smooth' })
      }
      // 300ms: after the sheet's own slide, so the keyboard has reached its place.
    }, 300)
    return () => clearTimeout(timer)
  }, [mobile, mobileOpen, inputName, hasAssistant, assistantOpen])

  // Modifier keys, plus the phone layout's hide key.
  const handleKeyPress = key => {
    if (key === '{hide}') {
      dispatch(setVirtualKeyboardOpen(false))
      // Blurred so tapping the same blank again refocuses it and reopens the keyboard.
      document.activeElement?.blur()
      return
    }
    if (modifiers.shift) {
      setModifiers({ ...modifiers, shift: false })
    }

    const trimmedKey = key.slice(1, -1)
    if (Object.keys(modifiers).includes(trimmedKey)) {
      setModifiers({
        ...modifiers,
        [trimmedKey]: !modifiers[trimmedKey],
      })
    }
  }

  // react-simple-keyboard calls onChange(input, mouseEvent), so a second argument is always
  // there and is never a word: the exercise being typed into can only come from redux.
  const handleAnswerChange = value => {
    const { surface, id, ID, concept, sentence_id, snippet_id } = focusedWord
    // No exercise focused yet, so the keystroke has nothing to be stored against. Writing it
    // anyway put the answer under `undefined-undefined` and posted it as a junk entry.
    if (!id || ID === undefined) return

    const answerKey = `${ID}-${id}`

    dispatch(setTouchedIds(ID))

    const newAnswer = {
      // Only the typed text changes; the rest of the answer is kept as the view's own handler
      // left it, so fields it sets and this one does not (story_id) survive a virtual keystroke.
      [answerKey]: {
        correct: surface,
        id,
        word_id: ID,
        concept,
        sentence_id,
        snippet_id,
        ...currentAnswers[answerKey],
        users_answer: value,
      },
    }

    dispatch(setAnswers(newAnswer))
  }

  if (mobile) {
    return (
      <>
        {/* Keeps the end of the page scrollable above the pinned keyboard. */}
        {mobileOpen && <div style={{ height: panelHeight }} />}
        <div
          ref={panelRef}
          className="virtual-keyboard-mobile"
          style={{
            display: mobileOpen ? 'block' : 'none',
            bottom: bottomOffset(),
            // Off the screen edge, the home-bar inset isn't needed.
            ...(hasAssistant && { paddingBottom: 6 }),
          }}
          data-cy="onscreen-keyboard-mobile"
        >
          <Keyboard
            keyboardRef={k => setKeyboard(k)}
            layout={mobileLayout}
            layoutName={layoutName === 'shift' ? 'shift' : 'default'}
            inputName={inputName}
            beforeInputUpdate={syncFromLiveInput}
            preventMouseDownDefault
            onChange={handleAnswerChange}
            onKeyPress={handleKeyPress}
            display={mobileKeyboardDisplay}
          />
        </div>
      </>
    )
  }

  return (
    <>
      <KeyboardIcon
        data-cy="onscreen-keyboard"
        onClick={() => setShowKeyboard(!showKeyboard)}
        sx={{ color: '#004085', cursor: 'pointer', mt: '0.2em', fontSize: '3rem' }}
      />
      {showKeyboard && (
        <>
          {layoutsForLanguage.length > 1 &&
            layoutsForLanguage.map(layout => (
              <AppButton key={layout.name} onClick={() => setKeyboardLayout(layout.layout)}>
                {layout.name}
              </AppButton>
            ))}
          <Keyboard
            keyboardRef={k => setKeyboard(k)}
            layout={keyboardLayout}
            layoutName={layoutName}
            inputName={inputName}
            beforeInputUpdate={syncFromLiveInput}
            preventMouseDownDefault
            onChange={handleAnswerChange}
            onKeyPress={handleKeyPress}
            display={keyboardDisplay}
            buttonTheme={buttonTheme}
          />
        </>
      )}
    </>
  )
}

export default VirtualKeyboard
