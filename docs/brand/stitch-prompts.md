# Google Stitch prompts for Questline

Sixteen prompts, one per screen. Each one works alone.

1. Start a web project in Stitch and give it `DESIGN.md` from this folder as the design system.
2. Paste one prompt at a time, in order. Check each screen before the next.
3. If a screen drifts, paste the cleanup prompt at the end.

## 1. Sign-in

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Sign-in.

GOAL: sign in with one click.
LAYOUT
- Full-screen flat #14213A background.
- On the left, one dark glass card, 440px wide, radius 32px, vertically centred: logo lockup, headline "One line from class to career." (40px bold), one sentence "Your classes, certificates, projects and deadlines on one line, so you can see what comes next.", one solid button "Continue with Google", small note "Only you can see what you save."
- Behind it, one dashed route line crosses the whole screen. It passes behind the card, where it blurs and bends, then climbs to the top right, with four ring stops labelled Workshop, Lab report, Hackathon, Cloud exam. The first half of the line is yellow, the rest #34456A. It ends at a yellow diamond labelled "First job offer". Labels never touch the line.
- Nothing else. No feature list, no second button, no footer.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 2. Overview

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Overview.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Overview.

GOAL: see what is next within five seconds.
LAYOUT, top to bottom
1. Date "Friday, January 1", headline "Weekly Ethics Reading Summary is due tomorrow" (40px bold), line "3 deadlines this week, 5 events in the next 30 days." Outline button "Write AI briefing" on the right.
2. Full-width panel, the 30-day route. One horizontal dashed line with the day numbers 1 to 30 sitting on it. Today is a yellow diamond. Days with items are solid circles. Stems go UP from the line for events and DOWN for study items, each with a title and a small "in 5d" label. Labels never overlap or cross a stem.
   Up, blue #1F4480: React Performance Workshop (3), Hackathon Team Planning (5), Campus AI Hackathon (bar across 6 to 8), Cloud Developers Meetup (15), Mock Technical Interview (23).
   Down: red deadlines Weekly Ethics Reading Summary (2), Distributed Cache Lab Report (4), Update CV and LinkedIn (5), Technical Writing Essay (11). Green certificates Azure AI Fundamentals (13), AWS Cloud Practitioner (20). Brown book The Hobbit (10).
3. One row of five plain figures between two dashed lines, not cards: 3 due within 7 days (red), 5 events in 30 days, 3 courses in progress, 2 projects in progress, 2 books open.
4. Two columns, 7/12 and 5/12. Left: "Coming up" list joined by a vertical dashed thread, checkboxes for tasks and blue rings for events, due date on the right. Under it, "AI briefing" with one sentence and a button. Right: "Study and reading" with five thin progress bars, then "Projects to build" with three rows.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 3. 30-Day Calendar

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: 30-Day Calendar.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: 30-Day Calendar.

GOAL: see the next 30 days as real weeks and pick a day.
LAYOUT
- Title "30-Day Calendar", line "15 open items from Jan 1 to Jan 30." Segmented filter on the right: All items, Events, Deadlines, Certificates, Books.
- Main panel: month-style grid, seven columns Sun to Sat, hairline cells, blank cells before Jan 1 (Friday). Today's number sits in a solid blue circle. The selected day has a 2px blue outline.
- Items are flat tinted chips, max three per day, then "2 more". Blue events, red deadlines, green certificates, brown books. Campus AI Hackathon is ONE continuous bar across Jan 6 to 8.
- Right panel, 320px: the selected day "Jan 6, in 5d", its items with a 3px coloured left edge, type, title and place, then an outline button "Add event on Jan 6".

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 4. AI Advisor

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: AI Advisor.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: AI Advisor.

GOAL: ask a planning question, or turn a photo or PDF into text.
LAYOUT
- Title "AI Advisor", line "Ask about your deadlines, courses and projects. Answers come from what you've tracked." Primary button "Refresh briefing".
- Left 7/12, three stacked panels:
  1. "Ask a planning question": four outline chips (Summarize everything coming up in the next 14 days; Which certificate should I finish first?; Build a study plan around my classes and certificates; Which project would look best on my CV?), a text input and an "Ask" button. Below, one answer: "Azure first, then AWS", two sentences, two numbered next steps.
  2. "Transcribe an image or PDF": dashed dropzone "Drop images or PDFs here, click to browse, or paste a screenshot", limits "Up to 5 files, 6 MB per image, 10 MB per PDF", note "Files are discarded after transcription and never saved". Below, an editable transcript box with Copy, Ask about it and Save insight.
  3. "Full workspace briefing": headline, short summary, numbered priorities, plain suggestions.
- Right 5/12: "Saved insights", a plain list with type, title, two lines and a delete icon.
- It looks like a work tool, not a chatbot: no avatars, bubbles, sparkle backgrounds or robot art.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 5. Assignments

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Assignments.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Assignments.

GOAL: see what is due and tick it off.
LAYOUT
- Title "Assignments", line "5 open deliverables across classes and personal projects." Segmented filter All, Classes, Personal. Primary button "Add task". A small "Show completed" checkbox.
- One panel of rows split by hairlines, sorted by due date. Each row: 20px checkbox, title (semibold), course, priority badge, one line of notes, progress column with a thin bar and percent, due date on the right (relative in bold, date below), edit and delete icons.
- Rows: Weekly Ethics Reading Summary, PHIL 108, High, 80%, Tomorrow. Distributed Cache Lab Report, CS 310, High, 55%, In 3d. Update CV and LinkedIn, Job search, Medium, 70%, In 4d. Technical Writing Essay, ENG 214, Medium, 20%, In 10d. Publish Portfolio Case Study #2, Personal Website, Low, 10%, In 16d.
- Add one finished row: green filled checkbox and struck-through title.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 6. Certificates, checklist view

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Certificates, checklist view.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Certificates.

GOAL: scan many courses, filter them and log study time.
LAYOUT
- Title "Certificates", line "1 of 9 earned, 43.5 study hours logged". Buttons: outline "Import text / file", primary "Add certificate".
- Inline notice, flat #FDF3DA with a thin amber border: "1 duplicate certificate found." with "Review" and a solid amber "Remove 1 duplicate".
- Toolbar row 1: tabs All, Wishlist, Studying, Scheduled, Earned. Search field. Toggle Checklist (active) / Cards. Row 2: dropdowns All companies, All topics, All prices, All lengths, Sort. Counter "9 / 9" on the right.
- One panel of rows. Each row: checkbox, 36px white square tile for the company logo, title, one line of plain facts (company, topic, price, hours, target date) spaced apart without dots, a 144px progress column with status and percent, then "Open link", "+1h", edit and delete.
- Rows: Azure AI Fundamentals (AI-900), Microsoft, $99 exam, Scheduled 80%. AWS Certified Cloud Practitioner, Amazon Web Services, $100 exam, Studying 62%. Claude Code in Action, Anthropic, Free, Studying 50%. Google UX Design Certificate, Coursera, $49/mo, Wishlist 15%. IBM Full Stack Developer, IBM, $49/mo, Wishlist badge. Generative AI Explained, NVIDIA, Free, green Earned badge, struck through.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 7. Certificates, cards view

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Certificates, cards view.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Certificates.

GOAL: the same certificates with more detail per item.
LAYOUT
- Same title, buttons and toolbar as the checklist view, with the toggle on Cards.
- Two-column grid, 16px gap. Each card: checkbox, 36px company logo tile, company and topic, title (18px semibold), hours, price and target date, one line of notes. Then a dashed divider, "Readiness progress" with percent and a thin bar, outline buttons "+1h / +5%" and "+2h / +10%", and a text link "Open link".
- Show six cards using Azure AI Fundamentals, AWS Cloud Practitioner, Claude Code in Action, Google UX Design, IBM Full Stack Developer, Google Cloud Digital Leader.
- Cards are equal height and quiet: no coloured headers, shadows or hover effects.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 8. Import drawer, open over Certificates

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Import drawer, open over Certificates.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Certificates.

GOAL: paste a messy list and get a clean checklist.
LAYOUT
- The Certificates screen sits behind a flat dark scrim at 50%.
- A 512px thick glass drawer floats on the right, 12px from the edges, radius 28px. Header "Import certificates", one line of help, close icon, dashed divider.
- Segmented toggle: Paste text (active), Image or PDF.
- Monospace text area with four pasted lines. Note "Only keeps real https:// links found in your text." Primary button "Extract list".
- Dashed divider, then "2 new selected, 1 already in list" and a "Clear all" link.
- Bordered preview list: two checked rows with logo tile, title, company and price, and one greyed-out row with a disabled checkbox and the label "Already added".
- Footer, right-aligned: outline "Cancel", primary "Add 2 certificates".

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 9. Books

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Books.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Books.

GOAL: log pages and see what to finish.
LAYOUT
- Title "Books", line "4 books, 484 pages read." Tabs All books, Reading, To read, Finished. Primary button "Add book".
- Two-column grid of plain panels. Each: genre, status and finish-by date on one line, title (18px semibold), author, one line of notes, dashed divider, "184 / 310 pages (59%)", rating as "5/5" with one small star, a thin brown #7A5C46 bar, outline buttons "+15 pages" and "+40 pages".
- Books: The Hobbit, J.R.R. Tolkien, 184/310. Designing Data-Intensive Applications, Martin Kleppmann, 95/590. The Design of Everyday Things, Don Norman, 0/368, to read. A Wizard of Earthsea, Ursula K. Le Guin, 205/205, green bar, no page buttons.
- No book cover art.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 10. Projects

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Projects.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Projects.

GOAL: pick the next thing to build and keep it moving.
LAYOUT
- Title "Projects", line "1 of 4 built, 2 in progress". Buttons: outline "Import text / file", primary "Add project".
- Toolbar row 1: tabs All, Ideas, Building, Built. Search. Toggle Checklist (active) / Cards. Row 2: dropdowns All categories, All difficulties, All links, Sort. Counter "4 / 4".
- One panel of rows. Each row: checkbox, title, category, difficulty (Beginner green, Intermediate amber, Advanced red, as plain text), stack, one line of notes, 144px progress column, then "+25%", edit and delete.
- Rows: Home energy dashboard, Hardware, Advanced, ESP32 MQTT React, Building 70%. Course Notes Search App, Web App, Beginner, React Firebase Tailwind, Building 45%. Autonomous Syllabus & Flashcard Agent, AI Agents, Intermediate, Python Gemini API MCP, Idea badge. Recipe scaler CLI, Tooling, Beginner, TypeScript, green Built badge, struck through.
- No code-window mockups.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 11. Events

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Events.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Events.

GOAL: see upcoming events and move each one towards done.
LAYOUT
- Title "Events", line "5 events on your calendar." Tabs All, Events, Workshops, Meetups, Prep. Primary button "Add event".
- One panel of rows. Each row: date block on the left ("Jan 6 – Jan 8" bold, "In 5d" below), a vertical dashed divider, then type in blue, title (18px semibold), time and place, one line of notes. On the right, one outline status button (Planned, Confirmed, Ready or Done), edit and delete.
- Rows: Campus AI Hackathon, Fri 4:00 PM to Sun 2:00 PM, Engineering Building, Confirmed. React Performance Workshop, Jan 3, Online, Planned. Hackathon Team Planning, Jan 5, Library Room 2, Planned. Cloud Developers Meetup, Jan 15, City Tech Hub, Confirmed. Mock Technical Interview, Jan 23, Online, Planned.
- No event photos or maps.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 12. New certificate form drawer

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: New certificate form drawer.

APP FRAME (same on every signed-in screen)
- Floating light glass sidebar, 236px wide, 12px from the window edges, radius 26px. Top: Questline logo, a #14213A ring Q with a yellow needle tail, and the wordmark in #14213A.
- Menu groups: Workspace (Overview, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5). Counts are right-aligned.
- A vertical dashed thread runs down the left of the menu. A yellow diamond sits on it beside the active item. Active row: soft grey capsule, #14213A semibold text.
- Sidebar bottom: "Run as desktop app" outline button, light/dark/system theme icons, user name, sign-out icon.
- No top bar background. A glass capsule with the breadcrumb floats top left, a blue tinted-glass capsule "New entry" floats top right, and content scrolls under both.
- Content is left-aligned, max width 1360px, 32px padding.
- Active menu item: Certificates.

GOAL: add or edit an entry without leaving the page. This form is the pattern for all entry types.
LAYOUT
- The Certificates screen sits behind a flat dark scrim at 50%.
- A 512px thick glass drawer floats on the right, 12px from the edges, radius 28px. Header "New certificate", line "Changes sync directly to your workspace.", close icon, dashed divider.
- Fields with 13px labels above, two per row where short: Title *, Company, Topic, Status, Progress %, Hours logged, Target date, Price, Link, Notes.
- Title has a visible focus ring, #1F4480. Link shows an error below in #A3283A: "Use a link that starts with https://".
- Footer: outline "Cancel", primary "Save".

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 13. States sheet

```text
Design ONE desktop web, 1440 x 900, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: States sheet.

GOAL: show the shared states as one tidy reference sheet, without the app frame.
SHOW EIGHT LABELLED PANELS IN A TWO-COLUMN GRID
1. Empty: a short dashed line with one yellow diamond, "No certificates yet", one sentence, one primary button.
2. Loading: three flat grey #E9ECEB placeholder rows, no shimmer.
3. No matches: "No certificates match your filters." with a "Clear filters" link.
4. Offline: flat amber bar, "You're offline. Changes won't save until you reconnect."
5. Toast: glass capsule, small yellow diamond, "Certificate added."
6. Delete dialog, thick glass, radius 28px: "Delete entry?", one sentence, outline "Cancel", solid red "Delete".
7. AI error: flat red-tinted notice, "Couldn't reach the AI advisor. Try again in a minute." with "Try again".
8. New entry menu, open, glass, radius 22px: New event, New assignment, New project, New certificate, New book.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 14. Mobile, sidebar open

```text
Design ONE mobile web, 390 x 844, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Mobile, sidebar open.

MOBILE FRAME: no top bar background. A glass capsule with menu icon, small Q mark and page name floats top left, a blue "New entry" capsule top right. No sidebar, no bottom tab bar. 16px side padding, touch targets at least 44px, nothing scrolls sideways.
LAYOUT
- A 280px light glass drawer floats on the left, 8px from the edges, radius 28px. The Overview shows behind a flat dark scrim.
- Logo and close icon on top. Groups: Workspace (Overview active, 30-Day Calendar, AI Advisor), Study (Assignments 5, Certificates 7, Books 2), Career (Projects 3, Events 5).
- A dashed vertical thread on the left with a yellow diamond beside Overview. Theme icons, user name and sign-out at the bottom.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 15. Mobile, Overview

```text
Design ONE mobile web, 390 x 844, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Mobile, Overview.

MOBILE FRAME: no top bar background. A glass capsule with menu icon, small Q mark and page name floats top left, a blue "New entry" capsule top right. No sidebar, no bottom tab bar. 16px side padding, touch targets at least 44px, nothing scrolls sideways.
LAYOUT, one column
- Date, headline "Weekly Ethics Reading Summary is due tomorrow" (30px bold), "3 deadlines this week, 5 events in the next 30 days."
- Five plain figures in two columns between dashed lines: 3 due within 7 days, 5 events in 30 days, 3 courses in progress, 2 projects in progress, 2 books open.
- "Coming up": the 30-day route turned vertical. A dashed thread down the left, checkboxes for tasks, blue rings for events, due dates on the right, eight items.
- Then "AI briefing", "Study and reading" and "Projects to build" as stacked panels.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## 16. Mobile, Certificates checklist

```text
Design ONE mobile web, 390 x 844, screen for Questline, a personal study and career tracker for a computer engineering student. Screen: Mobile, Certificates checklist.

MOBILE FRAME: no top bar background. A glass capsule with menu icon, small Q mark and page name floats top left, a blue "New entry" capsule top right. No sidebar, no bottom tab bar. 16px side padding, touch targets at least 44px, nothing scrolls sideways.
LAYOUT, one column
- Title "Certificates", "1 of 9 earned, 43.5 study hours logged", buttons "Import text / file" and "Add certificate".
- Status tabs that scroll inside their own strip, a search field with the Checklist / Cards toggle, and dropdowns that wrap to two per row.
- One panel of rows: checkbox, logo tile and title on top, facts below, then a full-width progress bar with status and percent, then "Open link", "+1h", edit and delete.
- Rows: Azure AI Fundamentals, Scheduled 80%. AWS Certified Cloud Practitioner, Studying 62%. Claude Code in Action, Studying 50%. Generative AI Explained, Earned.

STYLE RULES (MUST follow)
- Look: Apple Liquid Glass, as in iOS 26 and macOS Tahoe. Font: SF Pro, or Inter if it is unavailable. Tabular figures for numbers. Sentence case, no all-caps labels.
- Glass is ONLY for floating layers: sidebar, top bar capsules, menus, drawers, dialogs, toasts. Glass is translucent white, background blur 18px, 1px bright edge, soft thin shadow. NEVER put glass inside glass.
- Content panels are solid #FFFFFF, 1px border #DDE2E1, radius 20px, no shadow. Canvas #EEF0EF.
- NEVER use a gradient, glow or colour blob. What shows through the glass is a giant flat Q logo behind the page: ring #BDCDE8, needle #F4D288, crisp edges.
- NEVER use purple, violet, indigo or pink.
- Buttons and segmented tabs are capsules. Primary: solid #1F4480, white text. Secondary: white, border #C3CBCA. Fields: radius 12px.
- Text: #14213A headings, #2F3B52 body, #4E5A70 secondary.
- Status: done #2F7A57, due soon #825300 on #FDF3DA, deadline or danger #B93347, books #7A5C46.
- Yellow #F0BE48 is only for the small diamond needle that marks "you are here".
- No emoji, stock photos, illustrations, 3D art, icons in circles, marketing copy or fake testimonials.
- Use only the content listed here. Do not add sections, metrics, charts or features.
```

## Cleanup prompt

```text
Keep the layout and content. Fix only the style: replace every gradient and glow with a flat solid colour. Keep glass only on the sidebar, top capsules, menus and drawers; make every content panel solid white. Replace any purple, violet, indigo or pink with #1F4480. Use SF Pro or Inter everywhere. Remove emoji, decorative icons, and any section or metric I did not ask for.
```
