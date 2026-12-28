# Tubesheetly: project brief

Paste this at the start of every AI chat about this project, plus the file(s) you are changing.

## What it is
A field tool for baghouse service techs. Map a baghouse tubesheet, record bag faults and replacements per position, track bag age, and list the parts needed. Print a branded customer report and a replacement quote from any visit. Target user: a small service shop or distributor ("Jimmy").

## Naming
The product is Tubesheetly. The old name, "Baghouse Mapper", is retired.
The storage key `bhm.v1` must never change. Renaming it would hide users' saved data.

## Principles
1. Offline first. It must work with no signal, on a tablet, with gloves.
2. Everything optional. No required fields beyond a baghouse name. The app serves the tech, not the other way round.
3. Data is always exportable, and never trapped. Backup and restore must always work.
4. Never break saved data. Any change to the data shape needs a migration.
5. Boring tech. Plain HTML/CSS/JS, no build step, until a real need appears.

## Design direction
- Users: techs with gloves, in dusty light, in baghouse darkness, and offline.
- Mood: [TO FILL]
- Rules: big tap targets, high contrast.
- Phone and tablet come first, in office mode too. A desktop screen is a bonus. Check every screen at 360, 390 and 768 wide.

- Text is English, so dates and numbers always use `en-GB` (`LOC` in app.js), never the language of the device. Saved dates stay YYYY-MM-DD.

## Two modes
- Field: for the tech inside the baghouse. Dark by default, one job per screen, no stats and no history. Nothing that gets tapped is under 56px. If a feature needs reading or typing, it belongs in office mode.
- Field mode keeps the screen on (Screen Wake Lock). It needs HTTPS or localhost.
- Office: for planning and quoting. Stats, dates, notes, history, backup. Follows the light or dark setting of the computer by default.
- Office mode on a phone (under 760 wide) shows one part at a time: Summary, Map, Bags, Visits. Tables turn into cards, and lesser actions sit under the ... button. Wider screens show everything at once. On the baghouse list, light/dark, Shop and Backup are in the header from 600 wide.
- In field mode a baghouse can be edited by tapping its name. Deleting one is office only, because a gloved tap should never be able to do it.
- Light or dark can be switched in both modes. Each mode remembers its own choice on that device.
- Both modes edit the same data. The chosen mode is a preference of the device, so it is not part of a backup.
- Marking in the field is "paint": pick a status once, then tap every bag that has it. Tapping a bag twice must stay harmless.
- Walk mode shows one row at a time and goes on to the next compartment by itself. Leaving it keeps the place, until the last row is done or the inspection is finished.
- A status always shows its icon as well as its color. Colors alone fail in dust, headlamp light and for colorblind techs.

## Files
- index.html: shell and PWA tags
- style.css: styles (colors via CSS variables; field rules start with `[data-ui=field]`; no CSS nesting, older tablets ignore it)
- data.js: THE ONLY storage code. API: `Data.load()`, `Data.save(state)` (both async), `Data.exportText(state)`, `Data.checkText(text)` (reads a backup without saving anything), `Data.importText(text)`, `Data.bad()` (set when the saved data can't be read), `Data.fresh()` (empty start after that), plus `Data.loadPrefs()` and `Data.savePrefs(prefs)` for device preferences
- app.js: state, actions and pieces both modes share. Must never touch localStorage directly.
- field.js: field mode screens
- office.js: office mode screens
- setup.js: the map setup screen, shared by both modes
- patterns.js: checks whether failed bags are grouped in a way that points to a cause. Each rule names its source and stays silent unless the grouping is unlikely to be chance (under 1 in 100). Never add a rule without a source, or mark it as our own reasoning.
- report.js: visit report and quote, shop details, printing and saving. The same HTML is the preview, the printout and the saved file. Its styles live in `REPCSS` in that file, because the saved file needs them too.
- sw.js: offline cache. Bump `CACHE` on every deploy.
- manifest.webmanifest and icons: installable app. The logo is a T marked on an 8 x 8 tubesheet, drawn in icon.svg. The PNGs are copies of it: rounded (icon-192, icon-512), square for iPhone (apple-touch-icon), and smaller with a full background for Android (icon-maskable-512).

## Data model (schema version 7)
`{ v, seeded, shop: { name, info, logo, cur, tax, terms, prices: { item: price } }, bh: [ { id, name, site, comps, rows, cols, stag, org, rot, walk: [], inlet, visits: [ { id, d, tech, cust, end?, bk?, note?, notes?, why?, q? } ], pos: { "comp.row.bag": { st, inst, media, note, ev: [ { d, t, st?, vi? } ] } } } ] }`
- A new baghouse opens map setup right after saving. It can be skipped.
- org: corner of row 1, bag 1 as seen from the access door: "tl", "tr", "bl" or "br" (t is far from the door, b is near it). 
- rot: 0 when rows run side to side as seen from the door, 1 when they run away from it. org and rot only change how the map is drawn, never the position keys.
- walk: walkways. "r3" lies between rows 3 and 4, "b5" cuts through every row after bag 5. 0 and the last number mean along the edge.
- inlet: the end where dirty gas comes in: "r1", "rn", "b1" or "bn" (first or last row, first or last bag), or "" when not known. It belongs to the tubesheet, so turning the map does not change it.
- visits: one per inspection. d is its date. end is the date it was finished; a visit without end is the open one, at most one per baghouse. bk marks a visit entered later with an earlier date, so its changes get that date instead of today's.
- visit.note: remarks for the customer. notes and why: show bag notes, and the pattern checks, on the report. q: the quote `{ no, d, until, tax, terms, full, lines: [ { n: item, q: quantity, p: unit price or "" } ] }`. A visit has no q until someone edits its quote; before that the quote follows the parts needed.
- shop.logo: a small data URL (shrunk before saving). shop.prices: the last price used per item.
- ev.vi: id of the visit a change belongs to. Missing means it was made outside a visit, which is allowed.
- st: 0 OK, 1 UV leak, 2 torn bag, 3 damaged cage, 4 plugged
- inst: install date (YYYY-MM-DD); media: media and part number
- ev.t: "status" (with st), "bag" (bag replaced), "cage" (cage replaced)
- Positions are stored sparsely: a missing key means OK, no history.

## Changing the data shape
1. Append a function to `MIG` in data.js that upgrades version N to N+1. Never edit old entries.
2. Test: load old exported data, check it opens and nothing is lost.
3. Test export then import round trip.

## Dev setup
- Editor: OpenCode desktop with DeepSeek V4.1 Flash.
- Preview: `npx live-server`.
- Deploy: GitHub Pages from main. Bump `CACHE` in sw.js on each deploy.

## Deploy (free)
GitHub repo, then Settings > Pages > deploy from main branch, root folder. HTTPS is required for offline mode, and Pages provides it. Bump `CACHE` in sw.js on each deploy. Android: browser menu > Install. iPhone/iPad: Share > Add to Home Screen.

## Reports
A report shows the baghouse as it was at the end of that visit, replayed from each bag's history (`atVisit`). Work done later must never change an old report.
PDF comes from the device's own print screen. Save file makes one HTML file that opens and prints anywhere, with no signal.

## Backup files
Backup saves or shares a .json file. Where a browser refuses to share .json, it shares the same text as .txt. Restore reads both, shows what is inside, and asks before it replaces anything.

## Unreadable data
If the saved data can't be read, the app shows only a warning. It adds no demo and `Data.save` refuses to write, so the original stays under `bhm.v1` until the user restores a backup or starts empty. That needs a copy first: under `bhm.v1.corrupt` (then `.corrupt.2` and so on, an earlier copy is never replaced), or saved as a file when there is no room.

## Working with AI chat
One small feature per chat. Ask for complete files, not patches. Commit to git after each working change. Test export/import every time.

## Roadmap
1. Flexible tubesheet editor: blanked holes, uneven rows, custom labels
2. Bigger tap targets, pinch zoom, glove and sunlight testing
3. Photos per bag (needs IndexedDB, change data.js only)
4. Accounts and cloud sync (Supabase or Firebase), once a shop asks for sharing
5. Renamable statuses per shop

## Questions for shop interviews
How long does a report take today? What does it look like? Which fault names and bag numbering do you use? Which baghouse types do you service? How many techs share one job? What would you pay to skip the paperwork?
