# Read to Speak 2.0: design system

This file describes the look of the site and the rules for new screens. The source of truth is `src/app/globals.css`.

## Identity

- **Name:** اقرأ لتتكلم / Read to Speak. **Line:** Your Journey to Fluency.
- **Logo:** `src/components/brand/Logo.tsx`. It is a speech bubble with an open book inside, drawn in the accent colour, so it follows the theme.
- **Tone:** calm, clear and honest. Show no guaranteed results and no invented reviews or numbers.

## Colour

Use only the tokens below, through Tailwind classes (`bg-surface`, `text-muted`, `border-line` and so on). Never write a hex value in a component. Every pair below was checked for contrast (text ≥ 4.5:1) in both themes.

| Token | Light | Dark | Use |
|---|---|---|---|
| `ground` | #F7F8FC | #0B1120 | page background |
| `surface` / `surface-2` | #FFFFFF / #F1F3F9 | #121A2E / #1A2440 | cards / quiet areas |
| `ink` / `muted` | #101B32 / #56647A | #E8ECF5 / #A3AFC2 | text / secondary text |
| `line` / `line-strong` | #E2E6EF / #8A94A6 | #26324F / #6B7894 | borders / form borders |
| `accent` / `accent-strong` | #6D5BE8 / #5541D2 | #8B7CF6 / #A598FF | primary actions / accent text |
| `accent-soft` | #EEEBFD | #2A2550 | selected and highlighted backgrounds |
| `highlight` (+ `-soft`, `-text`) | #F59E0B | #FBBF24 | streak, due reviews, small emphasis |
| `success` / `danger` (+ `-soft`) | #047857 / #DC2626 | #34D399 / #F87171 | right and wrong answers |
| `navy` | #101B32 | — | the dark band on the home page (`.navy-band`) |

Use `accent-strong`, not `accent`, for small accent text on light backgrounds.

## Type

- Arabic: **IBM Plex Sans Arabic** (`--font-arabic`), for all interface text.
- English learning text: **Inter**, through the `.en` class (LTR, isolated). Put `.en` on an inline `<span>` inside an Arabic block; on a block element it aligns to the left.
- Headings: the display font, **Plus Jakarta Sans** for Latin with IBM Plex Sans Arabic for Arabic (`font-display`).

## Components (in `globals.css`)

- `.card`: the standard surface, with a 1rem radius, a 1px border and a light shadow. `.hero-card` is the large card (the "continue" card, the hero).
- `.btn` with `.btn-primary`, `.btn-secondary` or `.btn-ghost`, sized by `.btn-sm` or `.btn-lg`. Every button is at least 44px tall.
- `.badge`, with `.badge-accent`, `.badge-success` or `.badge-highlight`. `.chip` is a selectable pill.
- `.eyebrow`: the small label above a section title. `PageHeader` (`src/components/PageHeader.tsx`) is a page's title block.
- `.field`: text inputs. `.bar > span`: progress bars.
- Icons: `<Icon name="…" />` from `src/components/ui/Icon.tsx`, built on Lucide. Add a new icon there, by name, and nowhere else.

## Layout

- **Public site:** route group `src/app/(site)`. It has a header (`SiteHeader`) with a menu on phones, and a footer.
- **Student app:** route group `src/app/(app)`. On desktop it has a sidebar (`AppNav`, at the start side, 16rem). On phones it has a top bar and a bottom bar with five tabs, the last of which opens "المزيد". A page never shows two copies of the same navigation.
- Content width: `max-w-6xl` on the public site and `max-w-5xl` in the app.

## Rules

- Respect `prefers-reduced-motion`, and keep focus visible.
- Before showing a feature, check that it works. For example, the play button appears only when the browser can speak.
- Test every new screen at 390px and at desktop width, in light and dark.
