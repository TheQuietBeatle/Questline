# Screenshot Shot List

Automated screenshots could not be captured in this environment because:

1. Neither Playwright nor a Chromium/Chrome binary is installed locally (`npx --offline playwright` returned `ENOTCACHED`, and no browser executable was found).
2. All workspace screens behind the landing page require Google Sign-In (`signInWithPopup` in `src/App.tsx`).

Once signed in locally (`npm run dev`, then click **Load sample workspace** on the Overview screen to populate the starter data from `src/lib/sampleData.ts`), capture the following screenshots and save them in this folder using the exact filenames below:

| Filename | Viewport | Screen | What to show |
| --- | --- | --- | --- |
| `01-overview-dashboard.png` | `1440x900` | Overview (`/`, signed in) | Welcome banner, 4 KPI cards (Kit Packed, 30-Day Events, Due Within 7 Days, Certs & Reading), AI Quest Briefing card, Upcoming agenda, compact 30-day calendar, and active character card (Rowan Ashwood). |
| `02-sign-in.png` | `1440x900` | Sign-In (`/`, signed out) | Split landing card with Questline tagline, 4 feature summaries, **Continue with Google** button, and desk banner image. |
| `03-characters-sheet.png` | `1440x900` | Characters | Character roster (Rowan Ashwood, Elena Verin, Bren Hale), HP/Energy steppers, 6 attributes grid, skills, backstory, assigned kit, and AI Plot Hooks card. |
| `04-inventory-packing.png` | `1440x900` | Inventory | Packing progress bar, category tabs, character filter dropdown, search input, and gear table with checkboxes, condition, quantity, and weight. |
| `05-certificates-checklist.png` | `1440x900` | Certificates | Checklist view with inline SVG provider logos (AWS, Red Cross, Coursera), earned checkboxes, `Open link` buttons, `+1h` button, and **Import from text** button. |
| `06-projects-to-build.png` | `1440x900` | Projects | Projects to Build checklist view (`LARP Kit QR Inventory Tagging App`, `Autonomous Syllabus & Flashcard Agent`), difficulty/stack metadata, built checkbox, `+25%` button, and **Import from text** button. |
| `07-calendar-30-day.png` | `1440x900` | 30-Day Calendar | Full 30-day rolling grid with category filters (Events, Deadlines, Certs, Books) and sticky day-detail panel. |
| `08-mobile-overview.png` | `390x844` | Mobile Overview | Responsive single-column Overview layout with mobile navigation drawer button and stacked KPI cards. |

## Privacy Checklist Before Committing Screenshots

- Use the built-in sample workspace (`src/lib/sampleData.ts`) rather than personal data.
- Crop or blur your Google account avatar/display name in the sidebar footer if desired.
- Never include browser DevTools, `.env` files, or API keys in any capture.
