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
  // Height the keyboard + assistant cover; kept free at the page end so any blank can scroll up.
  const [coveredHeight, setCoveredHeight] = useState(0)
  // The assistant bottom sheet (HelperSidebar) sits on the keyboard; re-measure when it toggles.
  const assistantOpen = useSelector(state => state.helperSidebar?.isOpen ?? true)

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

  // Publishes the keyboard height; the assistant sheet lifts by it (HelperSidebar.scss).
  useEffect(() => {
    const root = document.documentElement.style
    const height = mobile && mobileOpen && panelRef.current ? panelRef.current.offsetHeight : 0
    root.setProperty('--virtual-keyboard-height', `${height}px`)
    return () => root.setProperty('--virtual-keyboard-height', '0px')
  }, [mobile, mobileOpen])

  // Keeps the focused blank visible above the keyboard and the assistant sheet. Measures their real
  // top edges (the sheet may still be sliding), so it runs after a delay and when the slide ends.
  useEffect(() => {
    if (!mobile || !mobileOpen || !panelRef.current) return undefined
    const sheet = document.querySelector('.helper-sidebar')
    let frame

    const reveal = () => {
      if (!panelRef.current) return
      const coveredTop = Math.min(
        panelRef.current.getBoundingClientRect().top,
        sheet ? sheet.getBoundingClientRect().top : window.innerHeight,
      )
      setCoveredHeight(Math.max(0, window.innerHeight - coveredTop))
      const input = inputName && document.querySelector(`input[name="${inputName}"]`)
      if (!input) return
      // Next frame: the spacer has grown, so a blank near the page end has room to move up.
      frame = requestAnimationFrame(() => {
        const rect = input.getBoundingClientRect()
        const visibleBottom = coveredTop - 12
        if (rect.bottom > visibleBottom || rect.top < 8) {
          const target = Math.max(8, (visibleBottom - rect.height) / 2)
          window.scrollBy({ top: rect.top - target, behavior: 'smooth' })
        }
      })
    }

    const timer = setTimeout(reveal, 350)
    const onSheetMoved = e => e.target === sheet && reveal()
    sheet?.addEventListener('transitionend', onSheetMoved)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      sheet?.removeEventListener('transitionend', onSheetMoved)
    }
  }, [mobile, mobileOpen, inputName, assistantOpen])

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
        {mobileOpen && <div style={{ height: coveredHeight }} />}
        <div
          ref={panelRef}
          className="virtual-keyboard-mobile"
          style={{
            display: mobileOpen ? 'block' : 'none',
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
