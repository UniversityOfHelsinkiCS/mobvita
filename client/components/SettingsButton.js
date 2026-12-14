// eslint-disable-next-line no-unused-vars
import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FormattedMessage, useIntl } from 'react-intl'
import AppMenu, { AppMenuItem } from './ui/AppMenu'
import AppIconButton from './ui/AppIconButton'
import {
  images,
  learningLanguageSelector,
  dictionaryLanguageSelector,
  translatableLanguages,
} from 'Utilities/common'
import { updateDictionaryLanguage } from 'Utilities/redux/userReducer'
import { colors, font } from 'Assets/mui_theme/designTokens'

/**
 * SettingButton — the flashcards translation-language picker. The round gear button opens a small
 * settings dropdown that shows a "Translate into" heading followed by the language list, instead of
 * dropping straight into the bare options. Selecting a language updates the dictionary language and
 * closes the menu (AppMenuItem defers its own close, so the dispatch always registers first).
 */
const headingStyle = {
  padding: '2px 12px 10px',
  fontFamily: font.family,
  fontWeight: 600,
  fontSize: 13,
  color: colors.muted,
  whiteSpace: 'nowrap',
}

// Gear button + translation-language dropdown; `onSelect` replaces the default language update.
const SettingButton = ({
  style,
  className = 'flashcard-settings-trigger',
  dataCy = 'flashcards-dictionary-language',
  onSelect,
}) => {
  const dispatch = useDispatch()
  const intl = useIntl()
  const learningLanguage = useSelector(learningLanguageSelector)
  const dictionaryLanguage = useSelector(dictionaryLanguageSelector)

  const options = translatableLanguages[learningLanguage]
    ? translatableLanguages[learningLanguage].map(element => ({
        value: element,
        label: intl.formatMessage({ id: element }),
      }))
    : []

  // The DS icon button (36px, menu-hover tint), like the story-page and assistant gears.
  const gear = (
    <AppIconButton
      icon={images.settings02}
      label={intl.formatMessage({ id: 'Settings' })}
      className={className}
      style={style}
    />
  )

  return (
    // inline-flex, not the default block: a block wrapper's line box is taller than the 32px icon,
    // which left the gear off the centre line of whatever it sits beside.
    <div
      data-cy={dataCy}
      style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
    >
      <AppMenu trigger={gear} minWidth={220}>
        <div style={headingStyle}>
          <FormattedMessage id="translate-into" defaultMessage="Translate into" />
        </div>
        {options.map(option => (
          <AppMenuItem
            key={option.value}
            selected={String(option.value) === String(dictionaryLanguage)}
            onClick={() =>
              onSelect ? onSelect(option.value) : dispatch(updateDictionaryLanguage(option.value))
            }
          >
            {option.label}
          </AppMenuItem>
        ))}
      </AppMenu>
    </div>
  )
}

export default SettingButton
