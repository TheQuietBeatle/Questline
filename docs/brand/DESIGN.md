# Questline design system

Paste this file into a design or coding tool to keep new screens on brand. The values live in `src/index.css`.

## Idea

The product is a line. One running stitch connects LARP prep and study on a single 30-day route. Calm, practical, lightly editorial. No parchment, gothic type, neon, dragons or gold borders.

## Colour

Named after historic cloth dyes. Components use token names, never raw hex.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `canvas` | `#EEF0EF` | `#0E1626` | Page background |
| `surface` | `#FFFFFF` | `#162136` | Panels, inputs |
| `raised` | `#F7F8F7` | `#1B2840` | Row hover, table head |
| `subtle` | `#E9ECEB` | `#22304A` | Tracks, neutral badges |
| `line` | `#DDE2E1` | `#27354F` | Panel borders |
| `line-strong` | `#C3CBCA` | `#3E4F70` | Control borders |
| `seam` | `#B7C1C2` | `#46587A` | Dashed stitch dividers |
| `ink` | `#14213A` | `#EEF2F8` | Headings |
| `body` | `#2F3B52` | `#D2DAE7` | Body text |
| `muted` | `#4E5A70` | `#AAB6CA` | Secondary text |
| `faint` | `#5F6A7E` | `#93A1B9` | Dates, captions |
| `accent` | `#1F4480` | `#8DB2EE` | Woad: buttons, links, events |
| `accent-soft` | `#E6ECF6` | `#1F3252` | Selected rows, event chips |
| `thread` | `#F0BE48` | `#F0BE48` | Weld: the needle only |
| `done` | `#256547` | `#7FCBA2` | Earned, built, packed |
| `warn` | `#825300` | `#F0C265` | Duplicates, repairs, due soon |
| `danger` | `#A3283A` | `#F19AA5` | Deadlines, delete, missing |
| `book` | `#7A5C46` | `#C9A88F` | Books |
| `shell` | `#14213A` | `#0A1120` | Sidebar |

Text on any background must reach 4.5:1.

## Type

Familjen Grotesk for everything, bundled with the app. Use `tabular-nums` for dates, counts and percentages. Monospace is only for pasted or transcribed notes.

- Headline 40 bold, page title 30 bold, panel title 16 semibold
- Body 14.5, detail 13, smallest 12
- Sentence case. No all-caps labels.

## Shape and space

- Corners: badge 5, control 7, panel 12
- Spacing: 4, 8, 12, 16, 20, 24, 32. Panels pad by 20, sections sit 24 apart.
- Flat panels with hairline borders. Only the New entry menu has a shadow.

## The line

- `.stitch-x` and `.stitch-y` draw the running stitch.
- `.needle` marks where the user is: the current page, or today. One per region.
- On the route, LARP events go above the line. Deadlines, courses and books go below.

## Logo

- Files are in `public/brand/`. Use the lockup when there is room and the mark alone below 24px tall.
- Keep clear space of half the ring's width. Don't recolour the needle, rotate the mark or add effects.
