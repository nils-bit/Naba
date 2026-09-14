# Handoff: Purasu marketing site → HubSpot CMS

Target: HubSpot CMS (portal 25112424, EU1). Build a HubSpot theme with modules from the design references in `design/`, upload with the HubSpot CLI, and create the pages as drafts. Nothing is published without the owner's approval.

## About the design files
Everything in `design/` is a **design reference built in HTML**: it shows the final look, copy, motion and behaviour, but it is not production code to paste into a single HubSpot module. The task is to **recreate it as a HubSpot theme** (HubL templates + custom modules with editable fields) so content can be edited in the HubSpot page editor without touching code.

Fidelity: **high**. Recreate pixel-for-pixel. All values come from `styles.css` and `tokens/*.css` (Design 3, warm paper ground, clay accent, Instrument Serif display over Geist). Do not invent colours, type or spacing; use the CSS custom properties as-is.

## Deliverables

1. A HubSpot theme `purasu-design-3/` (`theme.json`, `fields.json`, `css/`, `modules/`, `templates/`).
2. Pages created as drafts: home (`/`), plus `/sv/` and `/da/` language variants using HubSpot multi-language groups, and the Off The Record landing page.
3. HubSpot Files uploads for every asset in `assets/`; all `src` rewritten to the HubSpot file URLs.
4. A short CHANGELOG of what diverged from the reference and why.

## Files

- `design/purasu-home-v3.html` — the home page. Primary reference. Inline `<style>` in the head carries page-specific grammar; site-wide tokens are in `styles.css`.
- `design/off-the-record.html` — CMO-network event landing page (14 sections, form, schema markup).
- `design/landing-template.html` — the skeleton every new landing page starts from. Uses only `tokens/marketing.css` classes; no page CSS. Build this as a template too.
- `design/i18n.json` — Swedish and Danish strings keyed to `data-i18n` attributes in the home markup. English is the source and lives in the markup.
- `design/MARKETING-KIT-README.md` — section order and rationale for the whole site.
- `styles.css`, `tokens/*.css` — the design system. Ship as theme CSS (see below).
- `DESIGN-SYSTEM.md` — full design-system guide: voice, colour rules, type, imagery treatment. Read before building.
- `assets/` — every image the home page references.
- `screenshots/` — reference captures at desktop width. `01–06-home.jpg` walk the home page top to bottom (hero with the audit finished, problem field, offers, cases, FAQ, close + footer); `01–04-otr.jpg` do the same for Off The Record. Use them to check layout, not as pixel sources — the HTML is the source of truth.

## Theme CSS

Concatenate `styles.css` imports (`tokens/fonts.css`, `colors.css`, `typography.css`, `spacing.css`, `marketing.css`, plus whatever `styles.css` lists) into `css/main.css` and load it once from the base layout. Fonts come from Google Fonts (see `tokens/fonts.css`); keep `<link rel="preconnect">`. Move the home page's inline `<style>` block into `css/home.css` and load it only on the home template. Known collision, already fixed: sections use `.sec-band`, not `.band` (`.band` is reserved for 21:9 imagery in `marketing.css`). Do not rename either.

## Module breakdown (home)

Each module maps to one section in `purasu-home-v3.html`. Editable fields listed; everything else stays in the module HTML.

| Module | Reference | Fields |
| --- | --- | --- |
| `global-nav` | `<header class="nav">` | logo link, menu items (repeater: label, anchor), CTA label + URL, language switch (auto from multi-language group) |
| `section-index` | `<nav class="index">` | none (auto from section anchors) |
| `hero-audit` | `<section class="hero">` | kicker, title, lead, primary CTA, secondary CTA, note; the audit object and stat card are fixed markup (their choreography is JS, see below) |
| `field-pine-problem` | `#problem` | kicker number, heading, body, quotes (repeater) |
| `name-plus` | `#name` | none; static |
| `services-layers` | `#services` | heading, lead, three layers (repeater: label, title, body, what-comes-out list) |
| `offers-three-ways` | `#process` | heading, lead, three offers (repeater: head label, step, title, price, body, out/in lists, featured boolean) |
| `bleed-number` | `section.bleed` | image, big number, text |
| `cases` | `#cases` | heading, lead, cases (repeater: client, title, from, to, outcome label, outcome text), checklist (repeater) |
| `people` | `#people` | heading, body, people (repeater: photo, name, role, LinkedIn), clients row (repeater: name, URL) |
| `image-strip` | `div.strip` | image, alt |
| `faq` | `#questions` | heading, questions (repeater: q, a). Also emits FAQPage JSON-LD |
| `close-clay` | `#pricing` | kicker, title, lead, primary CTA, secondary CTA, terms text |
| `global-footer` | `<footer class="foot">` | brand text, four columns (repeater: label, links) |

Price fields must accept formatted strings (`€2,500`, `2 500 €`) — do not use number fields.

## Schema markup

The `<script type="application/ld+json">` block in the home head (ProfessionalService, Services, Persons, WebSite, DefinedTerm, FAQPage) goes into the home template head verbatim, with FAQPage generated from the `faq` module's fields so they never drift. The trailing comma in the last FAQ entry is a bug in the reference; fix it.

## Analytics

HubSpot tracking runs cookieless: keep `window._hsq.push(['doNotTrack', { track: true }])` before the loader (already in the head). No consent banner.

## Interactions & motion

All in the home page's inline `<script>` at the bottom of `purasu-home-v3.html`. Port to `js/home.js`, loaded only on the home template.

- Arrival: CSS-only staggered reveal (`.in`, `--d` delays), `cubic-bezier(0.16,1,0.3,1)`, 0.7–0.9s. Only the hero animates on load.
- Hero audit: sticky stage, 120vh track; scroll position drives which pipeline stages are marked then removed and the stat-card bars; a timer is the fallback when the user does not scroll. Scroll hint pill fades when done.
- Reveals below the hero: IntersectionObserver, one-shot (`.reveal`, `.stagger`).
- Bleed image parallax: CSS scroll-driven animation where supported, no JS fallback.
- Ticker: CSS `@keyframes tick`, 60s linear.
- Clients row: horizontal scroll with prev/next buttons, disabled at ends.
- Mobile nav: `.menu-btn` toggles `.nav.open`.
- Everything is off under `prefers-reduced-motion: reduce` (final states shown).

## Language variants

Create `/sv/` and `/da/` as a HubSpot multi-language group. Translate module field values from `design/i18n.json` (keys map to `data-i18n` attributes). Strings not in `i18n.json` stay English until the owner supplies translations; flag them in the CHANGELOG. Swedish and Danish run 15–20% longer: every text container is sized in `ch`, never px — keep it that way.

## Off The Record

`design/off-the-record.html` is already live on HubSpot as a one-off page. Rebuild it on the same theme as a `landing` template with the `landing-template.html` section modules, then:
- upload `otr-seats.jpg` and `otr-groups.jpg` to HubSpot Files (currently pointing at an external CDN) and swap `src`;
- add a "Vilket tillfälle?" (which date) dropdown to the HubSpot form;
- times are Europe/Stockholm; keep the timezone conversion.

## Open items for the owner (do not guess)

- Case outcome figures (euro, pipeline or time) for the three cases: placeholders are in the reference.
- Slug for the home page (proposal: `/`).
- Whether `.band` → `.sec-band` should also be applied to service and article pages (probably not; they use `.band` correctly).
- Verified participant quote for Off The Record, or remove the draft quote.

## HubSpot CLI

```
npm i -g @hubspot/cli
hs init            # personal access key, portal 25112424
hs upload purasu-design-3 purasu-design-3
hs watch purasu-design-3 purasu-design-3
```
Create pages via the CMS Pages API or the UI, set the theme, assign templates, leave as drafts.
