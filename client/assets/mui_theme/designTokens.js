/**
 * Design tokens for the 2026 redesign, from the Figma "Revita 2026" auth mockups.
 * Promote shared values into the MUI theme (`muiTheme.js`) as the redesign spreads.
 * Values marked "derived" were not supplied in Figma — refine them on /design.
 */

export const colors = {
  panel: '#C1DCE6', // brand panel background (blue)
  card: '#FAF8ED', // form card background (cream)
  green: '#B1D3C2', // primary button
  greenHover: '#9CC6B2', // derived — Figma hover not provided
  blue: '#9AC8EA', // derived — accent blue; the brand hue at green's lightness so they read as a pair
  blueHover: '#7FB9E3', // derived — same lightness step as green -> greenHover
  ink: '#2D2C2A', // body text / button text
  muted: '#9D9B92', // labels / secondary text
  border: '#B1D3C2', // input border (same as green)
  focus: '#8FBBA6', // derived — focus border not provided
  error: '#D64545', // derived — error red not provided
  pageBg: '#EDEBE2', // derived — neutral behind the split card
  menuHover: '#ECE3BE', // hover used for menus, folders, etc.
  lavender: '#CACAE0', // Figma "Add New Story" — the Generate-with-AI pill
  progressBarTrack: '#E5EDE4', // derived — progress bar track
  progressBarFill: '#A6CDB4', // derived — progress bar fill
  opponent: '#FF5900', // derived — opponent bar fill
  alert: '#FF7700', // derived — alert background
  alertHover: '#FF5800', // derived — alert hover background
  // Alert's hue at the correction-bubble lightness, so it sits with blue and green as one set.
  // `alert` itself stays vivid: it fills the delete buttons, which carry white text.
  alertSoft: '#F0BF94', // derived — soft alert surface
  alertSoftHover: '#EBAD77', // derived — same lightness step as green -> greenHover

  // Library directory (Figma "Library Directory")
  surface: '#FFFFFF', // folder / story item background
  cardBorder: '#E8E5DC', // item border at rest (2px)
  inputBorder: '#E9E5DC', // search field border — a shade off cardBorder, per the design
  cardBorderActive: '#C6E0D7', // item border when active (4px); also the selected-folder fill
  progressEmpty: '#DBE9DF', // unfilled progress segment; also the folder icon fill
  folderIconStroke: '#8DB19F', // folder icon outline
  progressLabel: '#7C9562', // percentage label inside the progress bar
  emptyState: '#BFBBB0', // icon + text of an empty library folder

  // Reading practice quiz card (Figma "Quiz question" sheet).
  quizCard: '#F7F0D5', // the question card behind the options
  quizCorrect: '#C0DB94', // correct option fill
  quizCorrectBorder: '#649219',
  quizWrong: '#C1DCE6', // tried-and-wrong option fill
  quizWrongBorder: '#6FA4BB',
  quizAlert: '#F6C1B1', // red option state, in the sheet for a hard-wrong answer
  quizAlertBorder: '#95281E',
  highlight: '#FFDD77', // answer location highlighted in the story text

  // Contact form choice icons (Figma "Feedback & Suggestions").
  feedbackContact: '#B4D2AF',
  feedbackBug: '#E5BDAA',
  feedbackSuggestion: '#9DA8CA',

  // Date picker calendar (AppDatePicker); grid lines use cardBorder.
  calendarSelected: '#4E6E59', // derived — selected day fill
  calendarHover: '#EEF4F0', // derived — day hover
  calendarOutsideDay: '#C9C6BC', // derived — days of the previous/next month

  // Every tooltip in the app: change these two to recolour them all.
  tooltipColor: '#FFFFFF', // bubble and arrow
  tooltipTextColor: '#2D2C2A',

  scrollbar: 'rgba(45, 44, 42, 0.15)',
  scrollbarHover: 'rgba(45, 44, 42, 0.3)', // derived — Figma gives no hover state
  
  profileIconOpen: '#80A195',
}

// Typefaces fetched from Google Fonts. `name` drives both the stylesheet URL injected into
// index.html (`fontLinkPlugin` in vite.config.mjs) and the CSS stack below. Each weight is served
// as a separate static face, so a weight that is not on this ladder will not render.
const typefaces = {
  ui: { name: 'Geologica', weights: [300, 400, 500, 600, 700], fallback: 'sans-serif' },

  content: { name: 'Geologica', weights: [300, 400, 500, 600, 700], fallback: 'sans-serif' },
}

// Quote the family name, then append the fallback, so CSS and JS consumers cannot disagree.
const stack = t => `'${t.name}', ${t.fallback}`

// Typefaces the app ships itself rather than fetching. `name` is the `@font-face` family alias,
// which vite also injects into SCSS as `$font-syriac`, so the alias is written exactly once.
const bundledTypefaces = {
  syriac: { name: 'NotoSansSyriacEastern', fallback: 'sans-serif' },
}

// Consumed only by vite.config.mjs, to build the Google Fonts <link> and the SCSS variables.
export const typography = typefaces
export const bundledTypography = bundledTypefaces

// The three font axes: `family` for chrome, `content` for reading surfaces, and `languageContent`
// / `perLanguage` for learning languages whose script `content` cannot draw.
export const font = {
  // UI / chrome font, applied globally via the MUI theme and the `--font-ui` CSS variable.
  family: stack(typefaces.ui),

  // Reading font, also published as the `--font-content` CSS variable by custom.scss.
  content: stack(typefaces.content),

  // Reading font that follows the learner's script. Use this instead of `content` on surfaces that
  // paint learning-language text outside a `getTextStyle()` container; it swaps only the family.
  languageContent: `var(--font-language, ${stack(typefaces.content)})`,

  // Faces for scripts `content` cannot draw. `getTextStyle()` spreads the style keys into an inline
  // `style` — that inline origin beats class rules and MUI `sx`, so they must not move into a
  // class. `href` is not a style key: it is the on-demand stylesheet `useLanguageFont()` injects.
  perLanguage: {
    Syriac: { fontFamily: stack(bundledTypefaces.syriac), fontSize: '1.7rem' },

    Chinese: {
      fontFamily: "'Noto Sans SC', sans-serif",
      href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;700&display=swap',
    },
  },

  // Base size for reading surfaces, in rem against the `html { font-size: 14px }` in base.scss.
  contentSize: '1.15rem',

  brand: 76, // "Revita" wordmark
  title: 28, // derived — card title ("Login"/"Sign Up"), not supplied
  h2: 36, // Figma "H2" — dialog title
  h4: 22, // Figma "H4" — compact dialog title (practice settings)
  lead: 16, // Figma "text 1 Reg" — dialog lead line under the title
  label: 12,
  input: 16,
  button: 16,
  weight: 400, 
}

export const shape = {
  inputRadius: 999, // Figma "360px" ⇒ pill
  buttonRadius: 999, // pill
  cardRadius: 30,
  inputHeight: 36,
  inputPaddingX: 10, // Figma search field "padding-left/right: 10" — pill padding when adorned
  inputIconGap: 8, // derived — Figma gives no icon↔text gap
  fieldGap: 30,
  cardPadding: '40px 60px', // Figma "40,60" — assumed vertical/horizontal; confirm
}

// Screen widths in px, published by vite as `$breakpoint-<key>`. `xs` is the smallest-phone layout;
// `sheet` is where the helper sidebar becomes a bottom sheet and the navbar goes compact.
export const breakpoints = {
  xs: 450,
  sheet: 768,
}

// Figma shadow styles.
export const shadow = {
  mid: '0px 13px 60px 6px rgba(0, 49, 79, 0.35)', // Figma "Shadow Mid" — dialogs
}
