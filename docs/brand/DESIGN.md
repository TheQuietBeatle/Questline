# Questline design system

Paste this file into a design or coding tool to keep new screens on brand. The values live in `src/index.css`.

## Idea

The product is a line. One running stitch connects study, projects and events on a single 30-day route. Calm, practical, lightly editorial.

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
| `done` | `#256547` | `#7FCBA2` | Done, earned, built |
| `warn` | `#825300` | `#F0C265` | Duplicates, due soon |
| `danger` | `#A3283A` | `#F19AA5` | Deadlines, delete, overdue |
| `book` | `#7A5C46` | `#C9A88F` | Books |
| `night` | `#14213A` | `#14213A` | Sign-in background |

Text on any background must reach 4.5:1.

## Never

- NEVER use a gradient, glow or background blob. Flat solid colours only.
- NEVER use purple, violet, indigo or pink.
- No emoji, stock photos, 3D art, decorative icons or invented metrics.

## Type

San Francisco through the system font stack, with Inter bundled as the fallback for non-Apple devices. Use `tabular-nums` for dates, counts and percentages. Monospace is only for pasted or transcribed notes.

- Headline 40 bold, page title 30 bold, panel title 16 semibold
- Body 14.5, detail 13, smallest 12
- Sentence case. No all-caps labels.

## Shape and space

- Corners: badge 8, field 12, panel 20, glass 22 to 28. Buttons and tabs are capsules.
- Spacing: 4, 8, 12, 16, 20, 24, 32. Panels pad by 20, sections sit 24 apart.
- Content panels are solid, with hairline borders and no shadow.

## Liquid Glass

- Use `<Glass>` only for things that float: sidebar, top controls, menus, drawers, dialogs, toasts, the sign-in card. Content stays on solid panels.
- Never put glass inside glass. Use `thick` for forms and long text.
- Glass needs something flat and colourful behind it. The sidebar has the giant mark; the sign-in card has the route.
- It takes its tone from what is behind it: light over light, dark over dark.
- Chromium bends the backdrop at the rim. Safari and Firefox show blurred glass. Reduce Transparency and Increase Contrast turn it solid.
- Glass never fades in. Menus grow from their button, drawers slide, highlights glide to the active item. Reduce Motion removes all of it.

## The line

- `.stitch-x` and `.stitch-y` draw the running stitch.
- `.needle` marks where the user is: the current page, or today. One per region.
- On the route, Events go above the line. Deadlines, courses and books go below.

## Logo

- Files are in `public/brand/`. Use the lockup when there is room and the mark alone below 24px tall.
- Keep clear space of half the ring's width. Don't recolour the needle, rotate the mark or add effects.
