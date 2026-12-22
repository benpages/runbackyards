# backyards.run — Project Memory

## Brand (Dec 2026)

backyards.run is a performance site. Everything we do takes performance apart to understand
the sport and what makes winners. Gamifying it is welcome.

We tell it as stories, because that is how good copy works. We never sound like nerds: break
things down from first principles, in plain words with no jargon, for a lower secondary reading
level. Every page, visual and feature should answer one question: what does this teach about
how to run a backyard better, or why the winner won?

Mobile first. Most traffic comes from Instagram, so design and check every page at phone
width first, then desktop.

## One component, one definition (Dec 2026)

Ben's hard rule. Every button, heading, list, form, nav and card exists once. Change it once and
every page that uses it changes.

- **HTML** for shared components: `src/_includes/components.njk` (macros). Pages call them:
  `{% import "components.njk" as ui with context %}`, then `{{ ui.button("Label", "/url/") }}` or
  `{% call ui.section("Title") %}...{% endcall %}`. Nav and footer are partials used by `base.njk`.
- **CSS**: `src/css/site.css` is the only stylesheet. Colors, font and spacing are variables at the top.
- **Repeated facts** (menu, Instagram link, crew page, photographers): `src/_data/site.json`.
- **Repeated blocks of copy**: a partial, such as `race-finder.njk` or the crew sections in `_includes/crew/`.

Before adding anything, look in `components.njk`. If it is there, use it. If it is nearly there,
extend it. Never write a second style for the same thing, a page-only button or font, a `<style>`
block, or an inline style (except a value worked out from data, such as a bar width).

## Race pages

Every race page is only front matter. `src/_includes/race.njk` is the page for all of them.

- `src/_data/raceData/<slug>.json`: the race's data, one standard shape:
  `{ meta, runners: [{ place, bib, name, sex, nation, loops, time, laps: [seconds...] }] }`.
  loops = loops COMPLETED. laps[i] = seconds for loop i + 1. sex F / M / X.
- `lib/race.js`: works out every number a race page prints. `lib/pace.js`: the pacing guide's
  numbers. `lib/player.js`: runner pages.
- `src/race-laps.njk` writes `/races/<slug>/laps.json` for every data file. All charts read these,
  never a live raceresult feed (most of those are dead).

**Adding a race, in order**
1. Fetch: write `scripts/fetch-<slug>.mjs` from `scripts/fetch-sydney-2026-sept.mjs`. It must write
   the standard shape, take `place` from the official results order, and print PASS/FAIL checks
   (split counts match results, every runner has a place). Ask Ben to run it and paste the output.
2. Check the data: loops completed (not started), duplicate names, unnamed chips, gender counts
   against the results site, and re-fetch before publishing (results stay "live" after a race).
3. Page: copy `src/races/bigs-2026.njk` and change the front matter. The slug must match the data
   file. The race list, search, pace tool, pacing guide and sitemap pick it up by themselves.
   Ask Ben for the timer.
4. Any story copy: we tell performance as stories (see Brand). Write like
   a friend in the community who knows these runners, the way people talk in Instagram comments
   and on the livestream:
   - For every fact, ask why a reader would care, and say it. Help them digest the number
     ("16 runners in two hours: more than one in eight starters"). Cut facts nobody would care about.
   - First name in full the first time (the name the community uses, e.g. Allie Blaze), then the
     first name. Use known nicknames (Andrew Linder, aka Big Tuna).
   - Insider words: "DNF", not "went out". Name loops by number ("loop 17, at 11 pm"), not "the 11 pm loop".
   - Rest banked is not a story. Runners do not talk about it.
   - Weather, prize money, crew, coaches and known names belong in the story when they explain
     why a moment mattered.
   - Notes for Ben (missing data, unpublished results, TODOs) go in chat or Nunjucks {# #}
     comments, never on the page or in HTML comments.
   - Numbers must still be true to the data. Lower secondary reading level, no jargon, no em dashes.
5. Verify: build, check every number on the page against the data, render at 390px and 1440px,
   and check that the other race pages did not change.

## What this is
A static site at backyards.run: Ben's crewing service, loop by loop race results, guides and a pace tool.

## Tech stack
- **Eleventy 3.x**, one build: `npm start` serves the whole site with live reload, `npm run build` builds it
- **Netlify** hosting: deploys from GitHub. Forms are read from the built HTML
- **Chart.js 4.4.1** + chartjs-plugin-annotation (night bands), loaded only by `ui.chartScripts()`
- **GoatCounter** for visits and button clicks (`event` on `ui.button`)

## Structure
```
.eleventy.js            the only build config
lib/                    race, pace and player numbers
src/
  _includes/
    base.njk            page shell for every page (head, nav, footer)
    components.njk      shared components (buttons, sections, forms, lists)
    nav.njk footer.njk
    crew/               the crew sections on the homepage (form, questions, how it works)
    race.njk fight-card.njk   race results page
    race-finder.njk     both finder pages
    player.njk          runner pages (parked)
  _data/                site.json, races.json (finder), raceData/<slug>.json
  css/site.css          the only stylesheet
  js/                   one file per tool
  races/ learn/ ...     pages
  athletes/             runner pages: parked, left out of the build in .eleventy.js
  backyard-ultra-crew.njk   crew page: parked, merged into the homepage, old address redirects
drafts/                 unpublished pages (Longhorn)
design-lab/             old design experiments, not part of the site
public/                 build output, emptied at the start of each build
```

## Look
Set by the homepage. Inter everywhere (400, 500, 700, 800). Paper background, ink text, rust accent,
8px corners. The exact values are the variables at the top of `site.css`.

## raceresult.com API
Two key formats in use:

**G1M format** — key separator ` /// ` (spaces around slashes):
- Key: `"#N_LastName, FirstName /// N Laps /// Total Time: HH:MM:SS"`
- Row: `[col, bib, flag, "LapN", cp, finishTime, rest]` — finishTime at index 5
- Names come as "Last, First" — stored internally as "LastName FirstName"

**Big's format** — key separator `///` (no spaces):
- Key: `"#N_bib///FirstName LastName///NLaps"`
- Row: `[flag, bib, lapNum, cumulativeTime, finishTime, rest]` — finishTime at index 4
- Names come as "First Last" — reversed to "LastName FirstName" for consistency

Parser auto-detects format by `key.includes(" /// ")`.

## Race configs
```js
// Big's Backyard Ultra 2023 — October 2023, Bell Buckle, TN
// r=pid&pid=5 is a single-runner preview; use r=all&l=0 for full pull.
{ id: "Bigs_2023", eventId: "266852", host: "my2",
  apiKey: "c32693b41c83792c4af8a8bcf61c4aa0",
  listname: "Result Lists|Lap Details", page: "F6E602",
  startHour: 7, extraParams: "&r=all&l=0" }

// Legends Backyard Ultra 2025 — April 2025, Retie, Belgium
// "Online|Ronden Details" with r=all returns all athletes' lap splits. r=pid&pid=N fetches one athlete.
{ id: "Legends_2025", eventId: "337369", host: "my2",
  apiKey: "07708f8146716bea0992945f49ba2ead",
  listname: "Online|Ronden Details", page: "4A0932",
  startHour: 10, extraParams: "&r=all&l=0" }

// Big's Backyard Ultra 2025 — October 2025, Bell Buckle, TN
{ id: "Bigs_2025", label: "Big's Backyard Ultra 2025", eventId: "364272",
  host: "my2", apiKey: "e35ba6322adb153e157d76e69096f692",
  listname: "Result Lists|Lap Details", page: "results", startHour: 7,
  extraParams: "&contest=0&r=all&l=0" }

// Legends Backyard Ultra 2026 — April 25, 2026, Retie, Belgium. Winner: Łukasz Wróbel, 114 loops.
// "Result Lists|Lap Details" with r=all returns all athletes' lap splits. r=pid&pid=N fetches one athlete.
{ id: "Legends_2026", eventId: "387219", host: "my1",
  apiKey: "a15c39a3af787ed11ce45bff82407380",
  listname: "Result Lists|Lap Details", page: "details0",
  startHour: 10, extraParams: "&r=all&l=0" }

// Go One More Ultra 2026 — April 10, 2026, Liberty Hill, TX
{ id: "G1M_2026", label: "Go One More 2026", eventId: "390956",
  host: "my4", apiKey: "f545f563e8d28831fb09508cd63b1365",
  listname: "Lists|Detail List", page: "details1", startHour: 12 }

// Sydney Backyard Ultra 2026 — April 18, 2026, St Ives Showground, Australia
// Uses G1M format ( /// separators, details1 page). Winner: Tim Kacprzak, 75 loops.
{ id: "Sydney_2026", label: "Sydney Backyard Ultra 2026", eventId: "392622",
  host: "my2", apiKey: "0a739b84b363738d6c6639ee30acd51e",
  listname: "Laps", page: "details1", startHour: 8 }
```

## Key chart details
- Night bands use the race's first loop time from its front matter
- `src/js/backyard-charts.js` holds the chart setup shared by the pace tool and the pacing guide

## Future ideas
- Blog section
- Cross-race DNF comparison tool
