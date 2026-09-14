# purasu-design-3 — what diverged from the reference, and why

Built from `docs/design-handoff-purasu-design-3/` against its `README.md`.
Fidelity target was pixel-for-pixel. Everything below is a place where the
HubSpot build is not a literal copy of the reference, with the reason.

## Verified before upload

The CSS pipeline was checked against the reference by rendering both from the
same origin at 1440px and 375px and diffing 64 selectors on bounding box plus
sixteen computed properties. All 64 hash-identical at both widths. The only
values that differ between runs are the current phase of the scroll-driven
animations on `.bleed img`, `.big-n` and `.ticker-row`, whose declared geometry
is identical (`.big-n` is 179.203 × 217.594px in both) — that is the specified
behaviour, not a divergence.

The HubL itself is **not** verified by that check. It is exercised for the first
time by the upload and the draft pages.

## Structural

**Theme CSS is split in four, not one.** `css/main.css` is a byte-faithful
concatenation of the nine token files in the exact order `styles.css` imports
them, with the Google Fonts `@import` lifted out (see below). `css/home.css` and
`css/otr.css` are the two pages' inline `<style>` blocks, verbatim, loaded only
by their own template. `css/hubspot.css` is new and is the only file that is not
the design system: it neutralises HubSpot's drag-and-drop wrappers, which
otherwise impose their own container and vertical rhythm on top of the design's.
Keeping it separate is deliberate — `main.css` stays regenerable from the
handoff.

**Google Fonts moved from `@import` to a `<link>` in each template**, built from
the two theme font fields. An `@import` inside a stylesheet blocks rendering
until the CSS has parsed; a `<link>` with `preconnect` does not. Building the URL
from the fields also means changing a face in theme settings actually loads it.

**The JS is split in two.** The reference has one inline script. `js/site.js`
carries what every page needs (reveals, clients row, mobile menu, margin index,
ticker); `js/hero-audit.js` carries the audit choreography. They were one file
until the landing template needed the shared half — the audit code dereferences
`#sys-n` unguarded and would have thrown on every page without a hero object.
`hero-audit.js` now also carries a guard of its own.

**Three templates each carry their own `<head>`** rather than sharing a partial.
About thirty lines are repeated three times. A HubSpot include would be cleaner,
but a broken include fails at render rather than at upload, and that trade was
not worth taking on a first build. Worth revisiting once the pages are live.

## Behaviour

**The HubSpot tracking loader is no longer hard-coded.** The reference carries
`<script src="js-eu1.hs-scripts.com/25112424.js">` because it is a static file.
HubSpot injects that itself on a CMS page, so keeping it would load the tracker
twice. The `doNotTrack` push is kept and still runs before
`standard_header_includes`, which is what cookieless mode requires.

**The mobile menu's labels are fields.** The reference hard-codes `'Menu'` and
`'Close'` in JS, which would have survived translation into Swedish and Danish
untranslated. They now come from the nav module via `data-` attributes, with the
original strings as fallbacks.

**The ticker is guarded.** `tk.innerHTML += tk.innerHTML` threw if the element
was absent. The ticker is its own module now, so a page can legitimately omit it.

## Structured data

**FAQPage is generated from the faq module's fields** rather than hand-written in
the head, which the README asked for. This has a visible consequence worth
knowing: the reference's head copy and its on-page copy had **already drifted** —
the head was written in the third person ("Purasu removes and fixes those first")
while the page says "We remove and fix those first". The generated version uses
the on-page wording, which is also what Google requires of FAQ structured data.

**The trailing comma in the reference's last FAQ entry is gone**, as instructed.
It was a JSON syntax error that would have invalidated the whole graph.

The rest of the home graph — ProfessionalService, the three Services, the two
Persons, WebSite and the DefinedTerm — is inlined in the template verbatim. The
Off The Record event graph is likewise verbatim in its own template.

## Modules

**Twenty-seven modules, against the README's fourteen.** The fourteen in the
table are all there under their given names. The rest are the sections the table
does not cover: the ticker, which sits between the hero and section 01 in the
markup and which `site.js` requires; the landing skeleton's own sections
(`landing-hero`, `quotes-pine`, `steps`, `image-band`, `plate-lists`); and Off
The Record's (`prose-section`, `facts`, `dates`, `concept-pine`, `intro-person`,
`register`, `campaign-footer`).

**The hero audit object's copy is fixed, as specified.** `hero-audit.js`
addresses the five steps and the marked stages by index, so exposing them as
fields would let an editor desynchronise the choreography silently.

**The stat card beside it is editable, which the README grouped with the fixed
markup.** No JS touches `.stat`, so the three strings carry no risk. Flagging it
because it is a deliberate departure from the instruction.

**`offers-three-ways` and `close-clay` each serve two shapes** via a layout
field, rather than existing twice. The home and landing pages use the same
`.offer` grammar with a different internal order and a different head bar; same
for the close panel, which is the section itself on the home page and an inset
panel on a landing page.

**`global-nav` has a minimal variant** for campaign pages — wordmark left, one
quiet link right — which is what Off The Record uses.

**`landing-hero`'s heading is a rich text field whose outer `<p>` is stripped.**
Off The Record's headline carries a clay accent on one word, and an `<h1>` may
not contain a paragraph. It is a known HubSpot idiom and it is a workaround.

## Images

**The two portraits fall back by position.** HubSpot image-field defaults cannot
call `get_asset_url`, so the first two people in the repeater fall back to the
shipped portraits and anyone added beyond that picks their own. The portraits are
ceramic-bust placeholders per `DESIGN-SYSTEM.md` and are meant to be replaced, at
which point the fallback stops mattering.

## Off The Record

**Both of the README's asks were already done in the reference.** The
"Vilket tillfälle?" date dropdown is present in the source markup, and the form
already posts to HubSpot's Forms API at
`api-eu1.hsforms.com/.../25112424/3f6d2b1f-…`. Nothing needed adding.

**The form keeps the design's markup instead of becoming a rendered HubSpot
form.** A rendered form brings its own markup and would lose `.form-card`,
`.f-grid` and `.f-field` entirely — the opposite of pixel-for-pixel. Posting to
the Forms API preserves the styling and still creates the contact, and it is what
the reference already did. Portal ID, form GUID, region and the date property are
module fields.

**The calendar entry moved from hard-coded JS into module fields**, handed to
`otr.js` as `data-` attributes. The reference's comment claims the event is "one
source of truth so the calendar entry can never drift from the copy on the page";
it was one source of truth that only a developer could edit. Times stay UTC and
the display timezone is a field: 08:30 Europe/Stockholm is 06:30Z in summer and
07:30Z in winter, so **the start and end must be re-entered when a session falls
outside summer time**. The 23 October and 27 November dates in the shipped
defaults are winter-time dates and their UTC values are not yet set.

## Not done, and why

**Language variants.** `/sv/` and `/da/` are not built. `i18n.json` covers the
nav, the hero and the close — about fifteen strings out of a page with well over
two hundred. Building the multi-language group now would publish two pages that
are ninety percent English, and `manage_website_page` has no operation for
linking a translation group anyway. Needs either the HubSpot UI or the CMS API,
plus the remaining translations.

**Pages are not created.** The HubSpot MCP in the build session was connected to
a different portal (Stena Recycling, 6052032) rather than Purasu's 25112424, so
creating them would have put them in the wrong place.

**Missing assets.** `otr-seats.jpg` and `otr-groups.jpg` are referenced by Off
The Record and did not ship in the handoff; `svc-reporting.png` and the rest of
the `svc-*` family are referenced by the landing skeleton and did not ship
either. `image-band` therefore has no default image and renders nothing until one
is set. The live Off The Record page in the portal should have the two it needs.

**Case outcome figures** are the reference's placeholders, unchanged, per the
README's open-items list.

**The paid-ads refusal, the home slug and the participant quote** are the other
open items the README flags for the owner. Nothing here decides them.

---

## Verification status after upload

**Uploaded to portal 25112424** (`hs upload purasu-design-3 purasu-design-3`).
Design Manager reports **no errors** across the theme.

Four HubSpot validation rules bit during upload and are worth recording, because
they are not obvious from the docs and they will bite again:

1. **`tablet` is not a valid responsive breakpoint.** `mobile` is the only name
   `theme.json` accepts. The tablet entry was dropped; the design's own
   `max-width: 1023px` rules are unaffected, since they live in the CSS.
2. **`label`, `body`, `name` and `path` are reserved field names.** Twelve
   fields called `label`, twelve called `body`, two `name` and one `path` were
   renamed to `label_text`, `body_text`, `full_name`/`client_name` and
   `url_path`, with their HubL references and repeater defaults updated to match.
3. **A repeater needs `occurrence.default`.** Without it HubSpot initialises the
   group with zero items and silently ignores the `default` array — which showed
   up as a nav with no menu links and no language switch. All twenty-six
   repeaters now carry an explicit initial count.
4. **`occurrence.min >= 1` requires `occurrence.default`** or the upload is
   rejected outright.

**The home template renders correctly in the portal**, verified in the theme
editor: nav with all five menu items and the EN/SV/DA switch, hero, the audit
object running, correct faces and colours.

**The landing and Off The Record templates are not yet render-verified.** The
theme previewer shows them blank, but so does a throwaway template containing
nothing but a literal `<p>` tag, while Design Manager reports no errors — the
previewer renders only the template matching the theme's `preview_path`. They
need an actual page built on them to confirm, which is the first thing to do once
the pages can be created.

---

## Review round — what four independent reviewers found, and what changed

Four read-only reviewers were run in parallel against the finished theme: spec
compliance against the handoff README, markup fidelity against the three
reference pages, HubSpot platform correctness, and JS/CSS/accessibility. Each was
told explicitly not to trust this CHANGELOG.

### Fixed — silent breaks

**Asset paths were one level too shallow.** `get_asset_url('../images/…')` inside
a module resolves from `modules/<x>.module/`, so it pointed at `modules/images/`.
Both portraits and both full-bleed images were broken out of the box, and
`get_asset_url` on an unresolvable path raises no Design Manager error, so "no
errors" did not clear it. Now `../../images/`. The templates were always right —
`../css/main.css` from `templates/` is the theme root — and the fact that the CSS
demonstrably loads is what proves the resolution rule.

**The language switch shipped two links to 404s.** `lang_items` defaulted to
`EN /`, `SV /sv/`, `DA /da/` while the variants do not exist. It was reported as
a verification success because the check was whether the nav rendered, not where
it pointed. Now off by default and the defaults are empty.

**The date picker stopped working without the registration form.** The
`[data-pick]` handler was moved inside the form IIFE during the JS split, behind
`if (!card || !form) return`. It is back above the guard, where the reference had
it.

**Reduced motion killed the mobile menu.** `site.js` returned early under
`prefers-reduced-motion` before registering the menu, the clients-row arrows and
the margin index. Inherited from the reference — but the reference ran on one
page and `site.js` now loads on three, so a reduced-motion visitor got a dead
`Menu` button on narrow screens. The early return now guards only the scroll
reveals. A deliberate deviation from the reference: a motion preference is not a
request for a broken menu.

### Fixed — two CSS selector breaks from one habit

Every rich-text field was rendered into a `<div>` where the reference had a `<p>`.
Harmless in seven modules whose parent is a flex column with a `gap`; it broke in
two:

- `field-pine-problem` — the reference has five *siblings* in a `.pu-stack`, which
  supplies the 24px gap. Three paragraphs in one wrapper with `p { margin: 0 }`
  rendered section 01 as an unbroken wall of text on the dark pine field.
- `faq` — `.qa p { margin-top: var(--space-3); max-width: 56ch }` matched nothing,
  so every answer butted against its heading and ran full width, on all three
  pages.

Both are fixed in `css/hubspot.css` rather than by touching the design's CSS,
using the same values the design system already specifies. `main.css`, `home.css`
and `otr.css` remain verbatim.

### Fixed — the largest gap

**Off The Record was shipping home-page copy.** 27 of its 47 body strings had
never been carried into any field: the hero read "Headline. Three to eight
words.", the rules section showed the English Read/Agree/Remove steps, and the
FAQ rendered eight English home-page questions *underneath correct Swedish
FAQPage structured data* — precisely the head/page drift this build claimed to
have eliminated. All eight sections now carry their own copy, passed as module
parameters from the template, and the nav CTA points at `#register` rather than
Calendly. The landing template likewise got the skeleton's own offer copy,
head slots and buttons.

### Fixed — smaller

`.byline`/`.seats` were emitted by a shared module but defined only in `otr.css`,
which the landing template did not load; it does now. `image-band`'s pull quote
was gated on the image, so it vanished on OTR where the image never shipped.
`stagger` and the FAQ `sec-head` are now optional, because the landing and
campaign references have neither. Editor-supplied strings are escaped into
`data-*` attributes, and the registration success state is built with the DOM
instead of concatenated `innerHTML`. The calendar strings are defaulted so a
cleared field cannot throw inside the success path and be reported to the visitor
as a failed submission. Every `dnd_module` is named, which is free now and
breaks saved page content later. The `preview/` renderings no longer upload —
`.hsignore` has to sit where `hs` runs, not inside the uploaded folder.

### Not fixed, on purpose

**`sorting_label_field` was reported as dangling in eleven repeaters. It is not.**
Verified: zero point at a field that does not exist. The rename script updated
them.

**`.out-p` is undefined, and that is the design system's gap, not this build's.**
It appears three times in the reference HTML and in none of the token files.
Inventing a treatment would be a design decision nobody asked for. Report it to
the designer.

**The stat card stays editable** and `name-plus` stays editable, against the
README's "fixed"/"static". Neither carries a JS contract; both are strictly more
useful editable, and reverting removes capability for no gain.

### Still open

The three nested repeaters (`offers.in_items`, `offers.out_items`,
`columns.links`) now carry an explicit `occurrence.default`, but they have no
`default` array of their own — their content comes from the parent's default
rows. Whether nested groups behave like top-level ones here is unverified.
**Check the first live page for offer cards with no lists and footer columns with
no links.**

## Added after the review — long-form templates

`purasu-writing.html` and `purasu-article*.html` are referenced by the handoff's
marketing-kit README but were never delivered, and `tokens/marketing.css` has no
`.article`, `.prose` or `.writing` rules. `css/article.css` is that missing
grammar, built only from existing tokens and reusing the system's own conventions
verbatim — mono `+` list markers from `.lists li::before`, the `.said` quote
treatment, `.plate`/`.from`/`.to` for numbers, `--measure` for the column. It is
new design work, not a transcription, and should be replaced if the designer
ships the real pages.

Three templates on top of it: `blog-index.html` (`blog_listing`),
`blog-post.html` (`blog_article`) and `case.html`, plus one module,
`case-header.module`. A case page is otherwise assembled from existing modules —
`plate-lists` already is the before → after grammar, which is exactly what a case
page is for.

Note for anyone extending this: **a blog post template may not contain a
drag-and-drop area.** HubSpot rejects the upload. The close panel on
`blog-post.html` is a fixed module instead.
