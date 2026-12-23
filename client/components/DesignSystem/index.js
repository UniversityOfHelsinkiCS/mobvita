import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Navigate } from 'react-router'
import MicNoneIcon from '@mui/icons-material/MicNone'
import AppButton from 'Components/AppButton'
import AppProgressBar from 'Components/ui/AppProgressBar'
import AppTextField from 'Components/ui/AppTextField'
import AppSearchField from 'Components/ui/AppSearchField'
import AppDatePicker from 'Components/ui/AppDatePicker'
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined'
import AppCheckbox from 'Components/ui/AppCheckbox'
import AppRadio from 'Components/ui/AppRadio'
import AppTable from 'Components/ui/AppTable'
import {
  RadioGroup,
  FormControlLabel,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@mui/material'
import AppMenu, { AppMenuItem } from 'Components/ui/AppMenu'
import AppDialog from 'Components/ui/AppDialog'
import AppActionCard from 'Components/ui/AppActionCard'
import ChatBubble from 'Components/ui/ChatBubble'
import ChatInput, { PredefinedRequestButton } from 'Components/ui/ChatInput'
import AppToast from 'Components/ui/AppToast'
import AppSelect from 'Components/ui/AppSelect'
import AppSwitch from 'Components/ui/AppSwitch'
import AppSlider from 'Components/ui/AppSlider'
import AppThemeSwitch from 'Components/ui/AppThemeSwitch'
import AppTabs from 'Components/ui/AppTabs'
import AppPagination from 'Components/ui/AppPagination'
import AppIconButton from 'Components/ui/AppIconButton'
import AppLemma from 'Components/ui/AppLemma'
import AppStepper from 'Components/ui/AppStepper'
import AppTooltip from 'Components/ui/AppTooltip'
import AppSpinner from 'Components/ui/AppSpinner'
import AppIcon from 'Components/ui/AppIcon'
import AppDescriptionList from 'Components/ui/AppDescriptionList'
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import EloChart from 'Components/HomeView/EloChart'
import LoginForm from 'Components/AccessControl/LoginForm'
import SignUpForm from 'Components/AccessControl/SignUpForm'
import { images } from 'Utilities/common'
import { colors, font, shape } from 'Assets/mui_theme/designTokens'

/**
 * DesignSystem (/design) — dev-only live gallery of the design system.
 *
 * Renders every ui/ primitive and each pure presentational component in all of its states, inside
 * the real app (real MUI theme, IntlProvider, CSS). Replaces Storybook. Add a row here whenever a
 * new primitive or presentational component lands.
 */
// Slug used both for the section's anchor id and the left-nav links.
const slugify = title =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

// `noCard` skips the cream card wrapper (e.g. AppTabs already renders its own background).
const Section = ({ title, children, noCard = false }) => {
  const content = (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'flex-start' }}>
      {children}
    </div>
  )
  return (
    <section
      id={slugify(title)}
      data-ds-section={title}
      // Keep the heading clear of the sticky app navbar when jumped to via an anchor.
      style={{ marginBottom: '2.5rem', scrollMarginTop: '4rem' }}
    >
      <h2 style={{ borderBottom: '1px solid #ddd', paddingBottom: '0.3em', marginBottom: '1em' }}>
        {title}
      </h2>
      {noCard ? (
        content
      ) : (
        // Cream card so each component is reviewed against the real app surface colour.
        <div
          style={{
            backgroundColor: colors.card,
            borderRadius: shape.cardRadius,
            padding: '24px 28px',
          }}
        >
          {content}
        </div>
      )}
    </section>
  )
}

const Card = ({ children }) => (
  <div
    style={{
      backgroundColor: colors.card,
      borderRadius: shape.cardRadius,
      padding: shape.cardPadding,
      width: 360,
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
)

// Only the fields the dialog reads; the description has two paragraphs to check wrapping.
const SAMPLE_STORY = {
  title: 'Vierailuun valmistautumista',
  description:
    'Päiväkahvin jälkeen opiskelija menee rouva Mäen huoneeseen.\n\n' +
    'Rouva Mäki on 84-vuotias ja hän odottaa tyttärensä vierailua.',
  author: null,
  URL: 'https://www.kielibuusti.fi/fi/opi-suomea',
  date: 'Fri, 22 May 2026 00:00:00 GMT',
  category: 'Science',
  difficulty: 'low',
  percent_cov: 40,
  percent_perf: 75,
}

// The gallery page: one <Section> per primitive or presentational component, in all its states.
const DesignSystem = () => {
  const [login, setLogin] = useState({ email: '', password: '', remember: false })
  const [signup, setSignup] = useState({ email: '', username: '', password: '', passwordAgain: '' })
  const [accepted, setAccepted] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [chatMessage, setChatMessage] = useState('')
  const [selectValue, setSelectValue] = useState('')
  const [searchDemo, setSearchDemo] = useState('Kalevala')
  const [dateDemo, setDateDemo] = useState(new Date())
  const [titleDemo, setTitleDemo] = useState('My summer in Helsinki')
  const [tab, setTab] = useState('public')
  const [switchOn, setSwitchOn] = useState(true)
  const [sliderValue, setSliderValue] = useState(40)
  const [darkMode, setDarkMode] = useState(false)
  const [radioValue, setRadioValue] = useState('a')
  const [pageDemo, setPageDemo] = useState(3)
  // Left-nav entries, collected from the rendered <Section> anchors after the gallery mounts.
  const [sections, setSections] = useState([])

  // /design is a dev-only tool. Hide it behind a 404 for anyone without full developer scope
  // (same gate as the /dashboard admin page). Wait for the user fetch so we don't flash a 404.
  const developerScope = useSelector(state => state.user?.data?.user?.developer_of_language)
  const userPending = useSelector(state => state.user?.pending)

  // Build the nav from the section anchors once the gallery is actually rendered (i.e. once the
  // dev-scope gate below has passed) — deps re-run the query when that state resolves.
  useEffect(() => {
    if (userPending || developerScope !== 'all') return
    const found = Array.from(document.querySelectorAll('[data-ds-section]')).map(el => ({
      id: el.id,
      title: el.getAttribute('data-ds-section'),
    }))
    setSections(found)
  }, [userPending, developerScope])
  if (userPending) return null
  if (developerScope !== 'all') return <Navigate to="/404" replace />

  return (
    <div
      style={{
        maxWidth: 1320,
        margin: '0 auto',
        padding: '2rem',
        fontFamily: font.family,
        display: 'flex',
        alignItems: 'flex-start',
        gap: '2.5rem',
      }}
    >
      {/* Sticky left nav — jump links to each component section. */}
      <nav
        style={{
          position: 'sticky',
          top: '4rem',
          flexShrink: 0,
          width: 200,
          maxHeight: 'calc(100vh - 5rem)',
          overflowY: 'auto',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 13, color: colors.muted, marginBottom: 10 }}>
          COMPONENTS
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 1 }}>
          {sections.map(s => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                style={{
                  display: 'block',
                  padding: '6px 10px',
                  borderRadius: 8,
                  fontSize: 13,
                  color: colors.ink,
                  textDecoration: 'none',
                }}
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '2rem' }}>
        <h1>Design System</h1>
        <p style={{ color: '#666' }}>
          Live gallery of <code>ui/</code> primitives and pure presentational components. Dev-only —
          this is where we review new components and token changes against the Figma.
        </p>

        <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem' }}>
          <AppButton size="sm" variant="secondary" onClick={() => setPending(p => !p)}>
            Toggle pending
          </AppButton>
          <AppButton size="sm" variant="secondary" onClick={() => setError(e => !e)}>
            Toggle error
          </AppButton>
        </div>

        <Section title="Icons — custom SVGs (new)" noCard>
          {(() => {
            const newIcons = [
              'menu2',
              'buttonCircle',
              'sendActive',
              'sendInactive',
              'circleSettings',
              'settingsContrast',
              'folderEmpty',
              'folderFull',
              'helpCircle',
              'asterisk02',
              'mail05',
              'alertCircle',
              'xClose',
              'activityHeart',
              'analytics',
              'inherit',
              'key',
              'bookmark',
              'bookOpen',
              'cardsIcon',
              'fileCheck',
              'flag01',
              'grid01',
              'iconEdit',
              'trash03',
              'isClosedYes',
              'isClosedNo',
              'bell04',
              'brush01',
              'logOut01',
              'settings02',
              'user01',
              'users01',
              'edit03',
              'fileCheck03',
              'target04',
              'trophy01',
              'waves',
              'place1',
              'place2',
              'place3',
              'flipBackward',
              'flipBackCircle',
              'folder',
              'folderPlus',
              'bookOpenGreen',
              'bulb',
              'bulbEmpty',
              'bug',
              'star06',
              'starBlack',
              'globe',
              'upload',
              'paste',
              'play',
              'star06Pick',
              'lock01',
              'globe02',
              'users01Pick',
              'brush01Pick',
              'globe04',
              'microscope',
              'trophy01Pick',
              'faceCorrect',
              'faceIncorrect',
              'faceNeutral',
              'flip',
              'speaker',
              'wordnest',
              'plusOutline',
              'quick',
              'translate01',
              'dotpoints01',
              'playCircle',
              'arrowLeft',
              'arrowRight',
              'checkCircle',
              'screwdriverAndWrench',
              'note',
              'group',
              'envelope',
              'openBook',
              'letter',
              'letterGreen',
              'level1',
              'level2',
              'level3',
              'question',
              'iconHome',
              'layersThree',
              'libraryBig',
              'rocket',
              'route',
              'universityOfHelsinki',
              'playCircleColored',
              'wavesColored',
              'bookOpenColored',
              'layersThreeColored',
              'flashcardsColored',
              'lessonsColored',
              'libraryBigColored',
              'magnifier',
              'star06Colored',
              'users01Colored',
              'sequre',
              'globe5',
              'menu3',
              'infoIcon',
            ]
            // Alphabetical, so a tile is found by name no matter where it was added above.
            const sortedIcons = [...newIcons].sort((a, b) => a.localeCompare(b))
            return (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {sortedIcons.map(name => (
                  <div
                    key={name}
                    style={{
                      width: 104,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      padding: 12,
                      backgroundColor: '#fff',
                      border: '1px solid #eee',
                      borderRadius: 12,
                    }}
                  >
                    <img src={images[name]} alt={name} style={{ width: 30, height: 30 }} />
                    <span
                      style={{
                        fontSize: 11,
                        color: '#666',
                        textAlign: 'center',
                        wordBreak: 'break-word',
                      }}
                    >
                      {name}
                    </span>
                  </div>
                ))}
              </div>
            )
          })()}
        </Section>

        <Section title="Flags — language icons (new SVGs)" noCard>
          {(() => {
            const flags = [
              'flagFinnish',
              'flagErzya',
              'flagKomizyrian',
              'flagSakha',
              'flagTatar',
              'flagTatarnew',
              'flagUdmurt',
              'flagUdmurtarch',
              'flagLivvi',
              'flagMeadowmari',
              'flagNorthsaami',
              'flagCatalan',
              'flagGerman',
              'flagKazakh',
              'flagPortuguese',
              'flagRussian',
              'flagSpanish',
              'flagSwedish',
              'flagFrench',
              'flagTurkish',
              'flagItalian',
              'flagSyriac',
              'flagChinese',
              'flagEnglish',
            ]
            return (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
                {flags.map(name => (
                  <div
                    key={name}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      width: 96,
                    }}
                  >
                    <img src={images[name]} alt={name} style={{ width: 40, height: 40 }} />
                    <span style={{ fontSize: 11, color: '#666', textAlign: 'center' }}>
                      {name.replace(/^flag/, '')}
                    </span>
                  </div>
                ))}
              </div>
            )
          })()}
        </Section>

        <Section title="AppIcon — one asset, any token colour (ready for a dark theme)">
          <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
            {[
              { color: colors.ink, label: 'ink' },
              { color: colors.green, label: 'green' },
              { color: colors.muted, label: 'muted' },
              { color: colors.error, label: 'error' },
            ].map(({ color, label }) => (
              <div
                key={label}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
              >
                <AppIcon src={images.cardsIcon} color={color} size={28} />
                <span style={{ fontSize: 12, color: colors.muted }}>{label}</span>
              </div>
            ))}
            <div style={{ fontSize: 12, color: colors.muted, maxWidth: 260 }}>
              The same <code>cards.svg</code> in four colours. An <code>&lt;img&gt;</code> would
              need four files and could not follow a theme.
            </div>
          </div>
        </Section>

        <Section title="AppIcon — flip (one asset, mirrored)">
          <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
            {[undefined, 'horizontal', 'vertical', 'both'].map(flip => (
              <div
                key={flip || 'none'}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
              >
                <AppIcon src={images.flipBackward} flip={flip} size={28} />
                <span style={{ fontSize: 12, color: colors.muted }}>{flip || 'none'}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="AppButton — design variants (active / disabled)">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              'tan',
              'contrast',
              'contrast-outline',
              'contrast-outline-green',
              'tan-outline',
              'card',
              'danger',
              'alert',
              'link',
              'transparent',
            ].map(v => (
              <div key={v} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ width: 160, color: '#666', fontSize: 13 }}>{v}</span>
                <AppButton variant={v}>
                  <MicNoneIcon />
                  Button L
                </AppButton>
                <AppButton variant={v} disabled>
                  <MicNoneIcon />
                  Button L
                </AppButton>
              </div>
            ))}
          </div>
        </Section>

        <Section title="AppButton — sizes (sm / md / lg)">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <AppButton variant="tan" size="sm">
              Button
            </AppButton>
            <AppButton variant="tan">Button</AppButton>
            <AppButton variant="tan" size="lg">
              Button
            </AppButton>
          </div>
        </Section>

        <Section title="AppButton — multiline (long labels wrap onto several rows)">
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              maxWidth: 320,
            }}
          >
            {/* Default: one line at a fixed height; a label too long ends in "…". */}
            <AppButton variant="tan" block>
              Default — this long answer text does not fit on one row, so it ends in dots
            </AppButton>
            {/* `multiline`: the height is a minimum and the label wraps, one row stays as tall. */}
            <AppButton variant="tan" block multiline>
              multiline — this long answer text does not fit on one row, so the button grows
            </AppButton>
            <AppButton variant="tan" block multiline>
              multiline, one row
            </AppButton>
            <AppButton variant="tan-outline" size="sm" block multiline>
              size sm, multiline — a long label in the small size wraps as well
            </AppButton>
            <AppButton variant="contrast" size="lg" block multiline>
              size lg, multiline — a long label in the large size wraps as well
            </AppButton>
            {/* `multiline="rounded"`: same wrapping, but the corners of a one-row pill. */}
            <AppButton variant="tan" block multiline="rounded">
              multiline=&quot;rounded&quot; — the long answer wraps, but keeps the corners of the
              standard button
            </AppButton>
            <AppButton variant="tan" block multiline="rounded">
              multiline=&quot;rounded&quot;, one row
            </AppButton>
            <AppButton variant="tan-outline" size="sm" block multiline="rounded">
              size sm, multiline=&quot;rounded&quot; — 12px corners when it grows
            </AppButton>
            <AppButton variant="contrast" size="lg" block multiline="rounded">
              size lg, multiline=&quot;rounded&quot; — 24px corners when it grows
            </AppButton>
          </div>

          {/* How to use — beside the examples (wraps below them on narrow screens). */}
          <div style={{ flex: '1 1 300px', maxWidth: 460, fontSize: 14, lineHeight: 1.5 }}>
            <p style={{ marginTop: 0 }}>
              Every <code>AppButton</code> size has a <b>fixed height</b> (24 / 36 / 48px), so by
              default a label longer than the button spills out of it. Add <code>multiline</code>{' '}
              wherever the label can be long — answer options, user content, translated text:
            </p>
            <ul style={{ paddingLeft: '1.2em', margin: '0 0 1em' }}>
              <li>
                the height becomes a <b>minimum</b>: a one-row label stays exactly as tall as
                without it;
              </li>
              <li>the label wraps onto several rows and stays centred;</li>
              <li>a single very long word breaks instead of widening the button;</li>
              <li>
                works with every <code>variant</code> and <code>size</code>; pair with{' '}
                <code>block</code> (or a width) so there is a width to wrap at.
              </li>
            </ul>
            <p>Two shapes for the wrapped button:</p>
            <ul style={{ paddingLeft: '1.2em', margin: '0 0 1em' }}>
              <li>
                <code>multiline</code> — keeps the pill radius (999), so several rows make a
                stadium with fully round ends;
              </li>
              <li>
                <code>multiline=&quot;rounded&quot;</code> — the radius a one-row pill shows (half
                the height: 12 / 18 / 24px for sm / md / lg), so it grows as a rounded rectangle with
                the standard button&apos;s corners. A one-row label looks the same either way.
              </li>
            </ul>
            <pre
              style={{
                margin: 0,
                padding: '12px 14px',
                overflowX: 'auto',
                backgroundColor: '#ffffff',
                border: '1px solid #e8e5dc',
                borderRadius: 8,
                fontFamily: 'monospace',
                fontSize: 13,
                lineHeight: 1.45,
              }}
            >
              {`import AppButton from 'Components/AppButton'

<AppButton variant="tan" block multiline onClick={onAnswer}>
  {choice.option}
</AppButton>

// Same wrapping, standard-button corners (rounded rectangle):
<AppButton variant="tan" block multiline="rounded">
  {choice.option}
</AppButton>

// Small / large sizes wrap the same way:
<AppButton size="sm" variant="tan-outline" multiline="rounded">
  {longLabel}
</AppButton>`}
            </pre>
            <p style={{ marginBottom: 0 }}>
              In use: the test answer buttons (<code>Tests/MultipleChoice.js</code>). Leave it off for
              icon-only and short fixed labels — those rely on the exact height.
            </p>
          </div>
        </Section>

        <Section title="AppButton — hover prop (transparent, tan on hover)">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <AppButton variant="transparent">
              <MicNoneIcon />
              No hover
            </AppButton>
            <AppButton variant="transparent" hover="tan">
              <MicNoneIcon />
              hover=&quot;tan&quot;
            </AppButton>
          </div>
        </Section>

        <Section title="AppButton — inverse (dark background)" noCard>
          <div
            style={{
              display: 'flex',
              gap: 14,
              padding: 24,
              borderRadius: 16,
              backgroundColor: colors.ink,
            }}
          >
            <AppButton variant="inverse">
              <MicNoneIcon />
              Button L
            </AppButton>
            <AppButton variant="inverse" disabled>
              <MicNoneIcon />
              Button L
            </AppButton>
          </div>
        </Section>

        <Section title="AppButton — legacy aliases (should match design variants)">
          <AppButton variant="primary">primary → tan</AppButton>
          <AppButton variant="secondary">secondary → contrast</AppButton>
          <AppButton variant="outline">outline → contrast-outline</AppButton>
          <AppButton variant="link">link</AppButton>
        </Section>

        <Section title="AppTextField">
          <div style={{ width: 240 }}>
            <AppTextField label="Email" placeholder="you@example.com" />
          </div>
          <div style={{ width: 240 }}>
            <AppTextField label="Password" type="password" placeholder="Password" />
          </div>
          <div style={{ width: 240 }}>
            <AppTextField label="Error state" error placeholder="Invalid" />
          </div>
          <div style={{ width: 240 }}>
            <AppTextField label="Disabled" disabled placeholder="Disabled" />
          </div>
          <div style={{ width: 240 }}>
            <AppTextField
              label="Muted label (labelSx)"
              labelSx={{ color: colors.muted }}
              placeholder="Enter story title..."
            />
          </div>
        </Section>

        <Section title="AppTextField — seamless (editable text in place of a heading)">
          <div style={{ width: 420, fontSize: 26, fontWeight: 500, color: colors.ink }}>
            <AppTextField
              seamless
              value={titleDemo}
              onChange={e => setTitleDemo(e.target.value)}
              placeholder="Untitled"
            />
          </div>
          <div style={{ width: 420, fontSize: 26, fontWeight: 500, color: colors.ink }}>
            <AppTextField seamless value="" onChange={() => {}} placeholder="Untitled" />
          </div>
        </Section>

        <Section title="AppSearchField">
          <div style={{ width: 360 }}>
            <AppSearchField
              value={searchDemo}
              onChange={setSearchDemo}
              placeholder="Search stories, essays, words…"
            />
          </div>
          <div style={{ width: 360 }}>
            <AppSearchField value="" onChange={() => {}} placeholder="Empty — no clear button" />
          </div>
          <div style={{ width: 360 }}>
            <AppSearchField value="disabled" onChange={() => {}} disabled />
          </div>
        </Section>

        <Section title="AppDatePicker">
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <AppDatePicker value={dateDemo} onChange={setDateDemo} />
            {/* Inside the analytics date pill, which restyles the field via custom.scss. */}
            <div className="date-pickers-container" style={{ margin: 0 }}>
              <span className="group-analytics-date-pill">
                <CalendarTodayOutlinedIcon className="group-analytics-date-icon" />
                <AppDatePicker value={dateDemo} onChange={setDateDemo} popperOffset={6} />
              </span>
            </div>
            <AppDatePicker value={dateDemo} onChange={() => {}} disabled />
          </div>
        </Section>

        <Section title="AppActionCard">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: 420 }}>
            <AppActionCard icon={<img src={images.wavesColored} alt="" />}>Dive in</AppActionCard>
            <AppActionCard icon={<img src={images.layersThreeColored} alt="" />}>
              Flashcards
            </AppActionCard>
            <AppActionCard icon={<img src={images.libraryBigColored} alt="" />} disabled>
              Disabled
            </AppActionCard>
          </div>
        </Section>

        <Section title="AppSwitch">
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#666' }}>
              off <AppSwitch checked={false} readOnly />
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#666' }}>
              on <AppSwitch checked readOnly />
            </span>
            <label
              style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: colors.ink }}
            >
              Interactive
              <AppSwitch checked={switchOn} onChange={e => setSwitchOn(e.target.checked)} />
            </label>
            Disabled
            <AppSwitch disabled checked />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#666' }}>
              onColor / offColor
              <AppSwitch
                checked={switchOn}
                onChange={e => setSwitchOn(e.target.checked)}
                onColor={colors.lavender}
                offColor={colors.alertSoft}
              />
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 16 }}>
            {['sm', 'md', 'lg'].map(size => (
              <span
                key={size}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#666' }}
              >
                {size}
                <AppSwitch size={size} checked={false} readOnly />
                <AppSwitch size={size} checked readOnly />
              </span>
            ))}
          </div>
        </Section>

        <Section title="AppSlider">
          <div style={{ width: 320 }}>
            <div style={{ color: '#666' }}>Interactive ({sliderValue})</div>
            <AppSlider value={sliderValue} onChange={(_, v) => setSliderValue(v)} />
          </div>
          <div style={{ width: 320 }}>
            <div style={{ color: '#666' }}>Disabled</div>
            <AppSlider value={60} disabled />
          </div>
          <div style={{ width: 320 }}>
            <div style={{ color: '#666' }}>muted (locked setting)</div>
            <AppSlider value={60} disabled muted />
          </div>
        </Section>

        <Section title="AppThemeSwitch (light / dark)">
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#666' }}>
              light <AppThemeSwitch checked={false} readOnly />
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#666' }}>
              dark <AppThemeSwitch checked readOnly />
            </span>
            on/off switch<AppThemeSwitch checked={darkMode} onChange={e => setDarkMode(e.target.checked)} />
          </div>
        </Section>

        <Section title="AppPagination">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <AppPagination page={pageDemo} count={5} onChange={setPageDemo} />
            <AppPagination page={pageDemo} count={12} onChange={setPageDemo} />
            {/* Long range: the ellipsis coins halve the distance to each end. */}
            <AppPagination page={pageDemo} count={100} onChange={setPageDemo} />
          </div>
        </Section>

        <Section title="Navigation buttons (AppIconButton)">
          {/* 36x36, 24px ink icon; hover (or Tab to it) shows the menu-hover tint. */}
          <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
            {[
              { caption: 'back', props: { label: 'Back' } },
              { caption: 'forward (flip)', props: { label: 'Forward', flip: 'horizontal' } },
              { caption: 'info', props: { label: 'Info', icon: images.infoIcon } },
              { caption: 'settings', props: { label: 'Settings', icon: images.settings02 } },
              { caption: 'disabled', props: { label: 'Back', disabled: true } },
            ].map(({ caption, props }) => (
              <div
                key={caption}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
              >
                <AppIconButton {...props} />
                <span style={{ fontSize: 12, color: colors.muted }}>{caption}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="AppTabs" noCard>
          {(() => {
            const tabs = [
              { value: 'public', label: 'Public', icon: <PublicOutlinedIcon /> },
              { value: 'private', label: 'Private', icon: <LockOutlinedIcon /> },
              { value: 'group', label: 'Group', icon: <GroupsOutlinedIcon />, badge: 2 },
            ]
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
                <div>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    Default — hugs its content, so the bar is only as wide as the segments.
                  </div>
                  <AppTabs tabs={tabs} value={tab} onChange={setTab} />
                </div>
                <div style={{ maxWidth: 620 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>fullWidth</code> — spans its container and splits the segments evenly.
                  </div>
                  <AppTabs tabs={tabs} value={tab} onChange={setTab} fullWidth />
                </div>
                <div style={{ maxWidth: 620 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    Inner tab panel (<code>bordered</code>) — a green outline so the bar reads when
                    it sits inside a cream card or modal (e.g. Flashcards, the learning-settings
                    modal). Shown on a cream surface, which is the only place the outline earns its
                    keep.
                  </div>
                  <div style={{ backgroundColor: colors.card, borderRadius: 30, padding: 20 }}>
                    <AppTabs tabs={tabs} value={tab} onChange={setTab} fullWidth bordered />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>variant=&quot;inner&quot;</code> — one joined 36px pill: a green outline
                    around the bar, hairline dividers between the segments and no gap, so the active
                    segment fills its cell edge to edge and takes the bar&apos;s rounding at either
                    end. For a switch between views of the same page.
                  </div>
                  <div style={{ backgroundColor: colors.card, borderRadius: 30, padding: 20 }}>
                    <AppTabs
                      tabs={[
                        { value: 'public', label: 'Timeline' },
                        { value: 'private', label: 'Vocabulary Progress' },
                        { value: 'group', label: 'Exercise History' },
                        { value: 'test', label: 'Test History' },
                      ]}
                      value={tab}
                      onChange={setTab}
                      variant="inner"
                      fullWidth
                    />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    Sizes — <code>xs</code> / <code>sm</code> / <code>md</code> (default) /{' '}
                    <code>lg</code>.
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      alignItems: 'flex-start',
                    }}
                  >
                    {['xs', 'sm', 'md', 'lg'].map(s => (
                      <AppTabs key={s} tabs={tabs} value={tab} onChange={setTab} size={s} />
                    ))}
                  </div>
                </div>
                <div style={{ maxWidth: 620 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    Long labels (<code>fullWidth</code>) — the bar grows past its container rather
                    than clipping a label, and the cream background always covers every segment. Put
                    it in an <code>overflow-x: auto</code> wrapper so it scrolls, and reach for{' '}
                    <code>size=&quot;sm&quot;</code> to buy room before it comes to that.
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <AppTabs
                      tabs={[
                        { value: 'public', label: 'Group exercise summary' },
                        { value: 'private', label: 'Group vocabulary summary' },
                        { value: 'group', label: 'Group grammar progress' },
                      ]}
                      value={tab}
                      onChange={setTab}
                      fullWidth
                    />
                  </div>
                </div>
                <div style={{ maxWidth: 620 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>iconOnlyXs</code> — on the smallest screens (≤450px) inactive tabs show
                    only their icon and the active tab keeps its label (e.g. the library and
                    flashcards tabs). Narrow the window to see it.
                  </div>
                  <AppTabs tabs={tabs} value={tab} onChange={setTab} fullWidth iconOnlyXs />
                </div>
                <div style={{ maxWidth: 360 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>variant=&quot;dropdown&quot;</code> — mobile form: a green pill with the
                    active tab; the tabs open as a list. <code>fullWidth</code> stretches it.
                  </div>
                  <AppTabs tabs={tabs} value={tab} onChange={setTab} variant="dropdown" fullWidth />
                </div>
                <div style={{ maxWidth: 260 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>variant=&quot;dropdown&quot; size=&quot;sm&quot;</code> — compact pill
                    that hugs its label and cuts a long one with &quot;…&quot; (with{' '}
                    <code>fullWidth</code>: the learning settings dialog on phones).
                  </div>
                  <AppTabs
                    tabs={[
                      { value: 'public', label: 'Finnish 1 (Level A2.1) Laurea-2026' },
                      { value: 'private', label: 'Listening exercises' },
                      { value: 'group', label: 'Grammar topics' },
                    ]}
                    value={tab}
                    onChange={setTab}
                    variant="dropdown"
                    size="sm"
                  />
                </div>
                <div style={{ maxWidth: 360 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>variant=&quot;stacked&quot;</code> — mobile form: equal cells, icon over
                    label, the active one a green block.
                  </div>
                  <AppTabs tabs={tabs} value={tab} onChange={setTab} variant="stacked" />
                </div>
                <div style={{ maxWidth: 300 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>stacked</code>, too many for one row (below <code>minTabWidth</code>,
                    76px) — split evenly into two rows (profile tabs on phones).
                  </div>
                  <AppTabs
                    tabs={[
                      ...tabs,
                      { value: 'account', label: 'Account', icon: <AccountCircleOutlinedIcon /> },
                      { value: 'settings', label: 'Settings', icon: <SettingsOutlinedIcon /> },
                    ]}
                    value={tab}
                    onChange={setTab}
                    variant="stacked"
                  />
                </div>
                <div style={{ maxWidth: 620 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    <code>iconOnly</code> — the same icon-only inactive tabs at every width, for a
                    page squeezed by a side panel (the library with the assistant open).
                  </div>
                  <AppTabs tabs={tabs} value={tab} onChange={setTab} fullWidth iconOnly />
                </div>
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: 30,
                    padding: 24,
                    maxWidth: 620,
                    color: '#666',
                  }}
                >
                  Content for the <strong style={{ color: colors.ink }}>{tab}</strong> tab goes in a
                  separate cream block below the tab bar.
                </div>
              </div>
            )
          })()}
        </Section>

        <Section title="AppSpinner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 40, padding: '4px 12px' }}>
            <AppSpinner size={24} />
            <AppSpinner size={48} />
            <AppSpinner size={72} />
            <AppSpinner size={48} text="Loading stories…" />
            <AppSpinner
              size={48}
              text="Custom colour"
              color={colors.alert}
              textColor={colors.muted}
            />
          </div>
          {/* On a blue surface the default sage-green reads weakly — use cream for contrast. */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 40,
              padding: '20px 12px',
              marginTop: 16,
              background: colors.panel,
              borderRadius: shape.cardRadius,
            }}
          >
            <AppSpinner size={24} color={colors.ink} />
            <AppSpinner size={48} color={colors.ink} />
            <AppSpinner size={72} color={colors.ink} />
          </div>
        </Section>

        <Section title="AppStepper">
          {(() => {
            const steps = [
              { label: 'Lesson Themes' },
              { label: 'Vocabulary Level' },
              { label: 'Grammar Topics' },
            ]
            const label = { fontSize: 12, color: '#666', marginBottom: 10 }
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
                <div>
                  <div style={label}>vertical</div>
                  <div style={{ width: 260 }}>
                    <AppStepper activeIndex={1} steps={steps} />
                  </div>
                </div>
                <div>
                  <div style={label}>horizontal</div>
                  <div style={{ maxWidth: 520 }}>
                    <AppStepper orientation="horizontal" activeIndex={1} steps={steps} />
                  </div>
                </div>
                <div>
                  <div style={label}>horizontal, connected</div>
                  <div style={{ maxWidth: 520 }}>
                    <AppStepper orientation="horizontal" activeIndex={1} steps={steps} connected />
                  </div>
                </div>
                <div>
                  <div style={label}>vertical, connected</div>
                  <div style={{ width: 260 }}>
                    <AppStepper activeIndex={1} steps={steps} connected />
                  </div>
                </div>
              </div>
            )
          })()}
        </Section>

        <Section title="AppTooltip">
          {(() => {
            // Every demo uses the alertCircle (i-in-a-circle) icon as the trigger.
            const cell = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }
            const label = { fontSize: 12, color: '#666', textAlign: 'center' }
            // forwardRef + prop spread so MUI Tooltip can anchor to (and drive) the icon.
            const Icon = React.forwardRef((props, ref) => (
              <AppIcon
                ref={ref}
                src={images.alertCircle}
                size={26}
                style={{ cursor: 'pointer' }}
                {...props}
              />
            ))

            return (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 72, padding: '64px 48px' }}>
                {/* Content: single row */}
                <div style={cell}>
                  <AppTooltip title="Your answers will be timed" placement="top">
                    <Icon />
                  </AppTooltip>
                  <span style={label}>Single row</span>
                </div>

                {/* Content: multiple rows */}
                <div style={cell}>
                  <AppTooltip
                    title={
                      <span>
                        This exercise is timed.
                        <ul>
                          <li>Answer before the timer ends</li>
                          <li>Unanswered items are marked wrong</li>
                          <li>You can restart at any time</li>
                        </ul>
                      </span>
                    }
                    placement="top"
                  >
                    <Icon />
                  </AppTooltip>
                  <span style={label}>Multiple rows</span>
                </div>

                {/* Placement: arrow position (top / bottom / left / right) */}
                {['top', 'bottom', 'left', 'right'].map(placement => (
                  <div key={placement} style={cell}>
                    <AppTooltip title="Your answers will be timed" placement={placement}>
                      <Icon />
                    </AppTooltip>
                    <span style={label}>Arrow: {placement}</span>
                  </div>
                ))}
              </div>
            )
          })()}
        </Section>

        <Section title="AppLemma">
          <div style={{ maxWidth: 420, width: '100%' }}>
            <AppLemma
              lemma="painaa"
              lemmaHref="#"
              translations={['press', 'push', 'print', 'weigh', 'go', 'run', 'rush']}
              onSpeak={() => {}}
              onKnow={() => {}}
              onDontKnow={() => {}}
              dictionaryHref="#"
              onWordNest={() => {}}
            />
          </div>
        </Section>

        <Section title="AppSelect — variants (active / disabled)">
          {(() => {
            const opts = [
              { value: '1', label: 'Option 1' },
              { value: '2', label: 'Option 2' },
              { value: '3', label: 'Option 3' },
            ]
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {['tan', 'contrast', 'contrast-outline', 'tan-outline'].map(v => (
                  <div key={v} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ width: 130, color: '#666', fontSize: 13 }}>{v}</span>
                    <div style={{ width: 220 }}>
                      <AppSelect
                        variant={v}
                        value={selectValue}
                        onChange={setSelectValue}
                        options={opts}
                      />
                    </div>
                    <div style={{ width: 220 }}>
                      <AppSelect variant={v} disabled options={opts} />
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}
        </Section>

        <Section title="AppSelect — inverse (dark background)" noCard>
          <div style={{ padding: 24, borderRadius: 16, backgroundColor: colors.ink, width: 300 }}>
            <AppSelect
              variant="inverse"
              value={selectValue}
              onChange={setSelectValue}
              options={[
                { value: '1', label: 'Option 1' },
                { value: '2', label: 'Option 2' },
              ]}
            />
          </div>
        </Section>

        <Section title="ChatBubble variants">
          {(() => {
            // Each row names the variant it renders, so the page doubles as the prop reference.
            const VARIANTS = [
              {
                variant: 'bot',
                note: 'Assistant reply. Left, cream. The default.',
                body: "Hi! I'm Vita. Ask me anything.",
              },
              {
                variant: 'user',
                note: 'The user’s message. Right, warm grey, squared top-right corner. Over four lines it collapses behind a fade — click to expand.',
                body: 'How is my progress?',
              },
              {
                variant: 'hint',
                note: 'A hint or standing bit of context. Left, warm yellow, squared top-left corner.',
                body: 'A hint to help you along.',
              },
              {
                variant: 'comment',
                note: "The assistant's comment on a correction. Left, warm grey, squared top-left corner.",
                body: 'Change the case of this word.',
              },
              {
                variant: 'note',
                note: 'Feedback / system note. Left, blue panel tint.',
                body: 'Feedback note about your sentence.',
              },
              {
                variant: 'user-note',
                note: 'The user’s own note. Right, cream tint.',
                body: 'My own note (removable).',
                onRemove: true,
              },
              {
                variant: 'controlled-note',
                note: 'A pasted note in controlled practice. Right, tan, with a paste glyph and its actions in a ⋮ menu rather than inline.',
                body: 'My controlled note (editable and removable).',
                onEdit: true,
                onRemove: true,
              },
              {
                variant: 'options',
                note: 'Holds action content rather than a message: full width, no background, shadow, padding or gutter.',
                body: 'See-through bubble that holds action content.',
              },
              {
                variant: 'correction-replacement',
                note: 'Essay correction — a word swapped for another, and any multi-token correction.',
                body: 'Correction: a word swapped for another.',
              },
              {
                variant: 'correction-insertion',
                note: 'Essay correction — a missing word or mark to add.',
                body: 'Correction: a missing word/punctuation to add.',
              },
              {
                variant: 'correction-deletion',
                note: 'Essay correction — a word to remove.',
                body: 'Correction: a word to remove.',
              },
            ]

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <p style={{ fontSize: 13, color: '#666', maxWidth: 560, margin: 0 }}>
                  Pass <code>onEdit</code> and/or <code>onRemove</code> to show the edit/delete
                  actions in the top-right (a <code>⋮</code> menu on{' '}
                  <code>controlled-note</code>). Correction variants carry the matching correction
                  type’s colour, so a bubble about a correction reads as the same thing as the
                  correction itself.
                </p>

                {VARIANTS.map(({ variant, note, body, onEdit, onRemove }) => (
                  <div key={variant} style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                    <div style={{ width: 240, flexShrink: 0 }}>
                      <code style={{ fontSize: 12 }}>variant=&quot;{variant}&quot;</code>
                      <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>{note}</div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        width: 340,
                        padding: 16,
                        backgroundColor: colors.card,
                        borderRadius: 16,
                      }}
                    >
                      <ChatBubble
                        variant={variant}
                        onEdit={onEdit ? () => {} : undefined}
                        onRemove={onRemove ? () => {} : undefined}
                      >
                        {body}
                      </ChatBubble>
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}
        </Section>

        <Section title="AppToast">
          {/* Preview inside a mock toast card — the real card comes from .Toastify__toast in custom.scss. */}
          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 12 }}>
            {[
              { message: 'Every toast is a cream card with ink text.', icon: images.globe04 },
              { message: 'Without an icon, just the message.' },
            ].map(({ message, icon }) => (
              <div
                key={message}
                style={{
                  width: 320,
                  padding: '14px 16px',
                  backgroundColor: '#faf8ed',
                  border: '1px solid #b1d3c2',
                  borderRadius: 16,
                  boxShadow: '0 8px 24px rgba(45, 44, 42, 0.14)',
                }}
              >
                <AppToast message={message} icon={icon} />
              </div>
            ))}
          </div>
        </Section>

        <Section title="ChatInput">
          {(() => {
            const label = { fontSize: 12, color: '#666', marginBottom: 10 }
            const panel = {
              width: 340,
              padding: 16,
              backgroundColor: colors.card,
              borderRadius: 16,
            }
            // `func` is dispatched on click, so the demo leaves it out — the rows are inert here.
            const requests = [
              { msgId: 'What Should I Do Next?' },
              { msgId: 'Explain This Sentence' },
              { msgId: 'Give Me A Hint' },
            ]

            return (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 36 }}>
                <div>
                  <div style={label}>default</div>
                  <div style={panel}>
                    <ChatInput
                      value={chatMessage}
                      onChange={setChatMessage}
                      onSubmit={() => setChatMessage('')}
                      placeholder="Ask Assistant…"
                    />
                  </div>
                </div>

                <div>
                  <div style={label}>with predefined requests (burger opens the menu)</div>
                  <div style={panel}>
                    <ChatInput
                      value={chatMessage}
                      onChange={setChatMessage}
                      onSubmit={() => setChatMessage('')}
                      placeholder="Ask Assistant…"
                      predefinedChatbotRequests={requests}
                    />
                  </div>
                </div>

                <div>
                  <div style={label}>PredefinedRequestButton</div>
                  <div style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {requests.map(r => (
                      <PredefinedRequestButton key={r.msgId} type="button">
                        {r.msgId}
                      </PredefinedRequestButton>
                    ))}
                  </div>
                </div>
              </div>
            )
          })()}
        </Section>

        <Section title="Progress card (EloChart — connected)">
          <div style={{ width: 380 }}>
            <EloChart width="100%" />
          </div>
        </Section>

        <Section title="AppRadio">
          <RadioGroup row value={radioValue} onChange={e => setRadioValue(e.target.value)}>
            <FormControlLabel value="a" control={<AppRadio />} label="Option A" />
            <FormControlLabel value="b" control={<AppRadio />} label="Option B" />
            <FormControlLabel value="c" control={<AppRadio />} label="Option C" disabled />
          </RadioGroup>
          {/* Every static state side by side, matching the Figma radio. */}
          <div style={{ display: 'flex', gap: 24, marginTop: 12 }}>
            <FormControlLabel control={<AppRadio checked={false} />} label="Unchecked" />
            <FormControlLabel control={<AppRadio checked />} label="Checked" />
            <FormControlLabel control={<AppRadio checked={false} />} label="Disabled" disabled />
            <FormControlLabel control={<AppRadio checked />} label="Disabled checked" disabled />
          </div>
        </Section>

        <Section title="AppCheckbox">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AppCheckbox defaultChecked /> Checked
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AppCheckbox /> Unchecked
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AppCheckbox indeterminate /> Indeterminate
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AppCheckbox disabled checked /> Disabled
          </label>
        </Section>

        <Section title="AppTable">
          {(() => {
            const rows = [
              { level: 'A1', correct: 8, total: 10 },
              { level: 'A2', correct: 6, total: 10 },
              { level: 'B1', correct: 3, total: 10 },
            ]
            const body = rows.map(row => (
              <TableRow key={row.level}>
                <TableCell>{row.level}</TableCell>
                <TableCell align="right">{row.correct}</TableCell>
                <TableCell align="right">{row.total}</TableCell>
              </TableRow>
            ))
            const head = (
              <TableHead>
                <TableRow>
                  <TableCell>Level</TableCell>
                  <TableCell align="right">Correct</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
            )
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%' }}>
                {[
                  { title: 'default — green header, cream body', props: {} },
                  { title: 'default + striped', props: { striped: true } },
                  { title: 'default + hover (pair with a row onClick)', props: { hover: true } },
                  { title: 'plain — no fills, hairline rows only', props: { plain: true } },
                  {
                    title: 'plain + striped + bordered',
                    props: { plain: true, striped: true, bordered: true },
                  },
                  { title: 'density="standard" (taller rows)', props: { density: 'standard' } },
                  { title: 'size="auto" (shrinks to content)', props: { size: 'auto' } },
                  { title: 'size={260} (raw width)', props: { size: 260 } },
                ].map(({ title, props }) => (
                  <div key={title} style={{ maxWidth: 420 }}>
                    <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                      {title}
                    </div>
                    <AppTable {...props}>
                      {head}
                      <TableBody>{body}</TableBody>
                    </AppTable>
                  </div>
                ))}
                <div style={{ maxWidth: 420 }}>
                  <div style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>
                    Too many columns — the <code>TableContainer</code> scrolls horizontally , so a
                    wide table never breaks the page layout. This is what the group summary table
                    relies on.
                  </div>
                  <AppTable striped bordered>
                    <TableHead>
                      <TableRow>
                        {[
                          'Email',
                          'Username',
                          'XP',
                          'Snippets',
                          'Correct %',
                          'Exercises',
                          'CEFR',
                        ].map(col => (
                          <TableCell key={col}>{col}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {['aino@example.com', 'väinö@example.com'].map(email => (
                        <TableRow key={email}>
                          <TableCell>{email}</TableCell>
                          <TableCell>{email.split('@')[0]}</TableCell>
                          <TableCell align="right">1240</TableCell>
                          <TableCell align="right">86</TableCell>
                          <TableCell align="right">74.5</TableCell>
                          <TableCell align="right">302</TableCell>
                          <TableCell>B1</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </AppTable>
                </div>
              </div>
            )
          })()}
        </Section>

        <Section title="AppMenu (click the burger)">
          <AppMenu
            trigger={
              <AppIcon
                src={images.menu2}
                size={24}
                style={{ cursor: 'pointer', display: 'block' }}
              />
            }
            closeIcon={<AppIcon src={images.xClose} size={22} style={{ display: 'block' }} />}
          >
            <AppMenuItem icon={<AppIcon src={images.helpCircle} size={22} />}>Help</AppMenuItem>
            <AppMenuItem icon={<AppIcon src={images.asterisk02} size={22} />}>
              About Revita
            </AppMenuItem>
            <AppMenuItem icon={<AppIcon src={images.mail05} size={22} />}>Contact Us</AppMenuItem>
            <AppMenuItem icon={<AppIcon src={images.alertCircle} size={22} />}>
              Terms &amp; Conditions, Privacy Policy
            </AppMenuItem>
          </AppMenu>
        </Section>

        <Section title="AppDialog">
          <AppButton variant="primary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </AppButton>
          <AppDialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Example dialog">
            <p style={{ color: colors.ink }}>
              This is an AppDialog — cream card, ink text, rounded corners, close button. Long
              content scrolls inside while the title stays fixed.
            </p>
          </AppDialog>
        </Section>

        <Section title="AppDescriptionList">
          <div style={{ width: 420 }}>
            <AppDescriptionList
              caption="Story"
              items={[
                { id: 'author', label: 'Author', value: 'Aleksis Kivi' },
                { id: 'language', label: 'Language', value: 'Finnish' },
                { id: 'copyright', label: 'Copyright (null — row hidden)', value: null },
                { id: 'flashcards', label: 'Flashcards (0 — row shown)', value: 0 },
                {
                  id: 'long',
                  label: 'Long value',
                  value: 'Wraps onto several lines while the label stays on the first line.',
                },
              ]}
            />
          </div>
        </Section>


        <Section title="AppProgressBar">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 420 }}>
            <AppProgressBar value={20} />
            <AppProgressBar value={50} label="3 / 6" />
            <AppProgressBar value={80} />
            <AppProgressBar value={100} label="Done" />
          </div>
        </Section>

        <Section title="LoginForm (presentational)" noCard>
          <Card>
            <LoginForm
              email={login.email}
              password={login.password}
              onEmailChange={v => setLogin(s => ({ ...s, email: v }))}
              onPasswordChange={v => setLogin(s => ({ ...s, password: v }))}
              onSubmit={() => {}}
              onForgotPassword={() => {}}
              onSwitchToSignUp={() => {}}
              onTryRevita={() => {}}
              rememberMe={login.remember}
              onRememberMeChange={v => setLogin(s => ({ ...s, remember: v }))}
              pending={pending}
              error={error}
              errorMessage="Invalid credentials"
            />
          </Card>
        </Section>

        <Section title="SignUpForm (presentational)" noCard>
          <Card>
            <SignUpForm
              email={signup.email}
              username={signup.username}
              password={signup.password}
              passwordAgain={signup.passwordAgain}
              onFieldChange={(name, v) => setSignup(s => ({ ...s, [name]: v }))}
              onSubmit={() => {}}
              onSwitchToLogin={() => {}}
              accepted={accepted}
              onAcceptedChange={setAccepted}
              pending={pending}
              error={error}
              errorMessage="Please check the highlighted fields"
            />
          </Card>
        </Section>
      </div>
    </div>
  )
}

export default DesignSystem
