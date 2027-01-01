# Questline

## Adding items for the user

When asked to add an event, assignment, certificate, book or project, run the command below. Don't edit code or open a browser.

```
node questline-cli.mjs add event "Title" --date 2027-01-20 --end 2027-01-21 --time "10:00" --location "Cairo"
node questline-cli.mjs add assignment "Title" --due 2027-01-20 --course "CSEN702" --priority high
node questline-cli.mjs add certificate "Title" --provider "AWS" --status earned
```

- `node questline-cli.mjs help` lists every option. `node questline-cli.mjs status` shows what is waiting, saved or failed.
- "Saved to Questline" means it is in the account. "Waiting" means Questline is closed or signed out: tell the user to open it, and don't add the item again.
- If the date is missing or unclear, ask. Don't guess it.
- It can only add. Changing, deleting and listing items happen in the app.

## Working on the code

- Install with `npm install --legacy-peer-deps`. Check with `npx tsc --noEmit` and `npm run build`.
- Design rules are in `docs/brand/DESIGN.md`: no gradients, no purple, desktop only.
