# Purasu Design 3

A design system for calm, editorial B2B interfaces: oversized serif display type
over a neutral grotesk, warm near-white ground, one clay accent, and a lot of air.

**Design 3** is the version the live site ships on: the v3 marketing grammar
(home, five service pages, writing index, articles) extracted into a reusable
layer, `tokens/marketing.css`, plus a blank landing page built only from that
layer. Start a new landing page from
`ui_kits/marketing/landing-template.html` — it links `styles.css` and carries
no CSS of its own, so anything it does, a new page can do by copying markup.

The system belongs to **Purasu**. No logo, fonts or brand copy were supplied, so
those remain flagged substitutions below; the name itself is final. Demonstration
copy in the UI kits describes a plausible B2B offering and is placeholder — replace
it with real Purasu positioning.

## Where it came from

Purasu's own positioning work — the differentiation report naming **Subtraction**
as the owned word and **System Bloat** as the problem. The mark, the hero and
every line of homepage copy derive from that document, not from a reference site.

### A correction, recorded on purpose

Three sites were offered as inspiration during this build. Two were handled
correctly as principles: extreme vertical generosity and type-over-ornament, and
a technical-drawing grammar of numbered sections with a cross-section carrying
the argument.

The third was not. An early demonstration landing page in this project
reproduced a named competitor's site rather than taking principles from it —
their three headline statistics verbatim and in order, their three product
names, their pillar copy near-word-for-word, their tagline, their client names
and their office cities. That page has been **deleted**, and the names that had
spread into the app kit and the component cards have been replaced with invented
ones.

The rule this establishes, and the reason it is written down here: a reference
supplies *structure* — how a page is numbered, how much air a section gets, what
carries the argument. It never supplies nouns. Any proper noun, statistic,
product name or tagline traceable to another company is a defect in this system,
not a starting point. Purasu competes in the same market and the same city as at
least one of the sites involved.

## Built to be quoted (AEO / GEO)

Answer engines and LLM crawlers do not rank pages, they quote sentences. Three
rules follow from that, and they are design constraints, not an SEO appendix:

1. **Every claim appears twice — once in prose, once in structured data.** The
   home page carries a schema.org `@graph` with `ProfessionalService`,
   `DefinedTerm` (System Bloat, so the coined term is an entity rather than a
   slogan), `FAQPage` and priced `Offer` nodes. If the prose and the JSON-LD
   ever disagree, the JSON-LD is the bug.
2. **Answers are self-contained.** Section 09 states each answer without
   referring to the page around it: the subject is named ("Purasu audits…"), the
   number is present (€2,500, 11→7, 150→8), and no sentence needs its neighbour.
   A quotable sentence survives being lifted out of context.
3. **`llms.txt`** at the site root restates the whole position in ~250 lines of
   plain markdown, including the pricing, the published constraints and the
   defined term, with an explicit attribution line. Cases in it are anonymised,
   matching site policy.

Client names are never invented and never published without written permission.
The quote blocks on the home page ship as visibly unfinished dashed slots rather
than with placeholder testimonials — a fake reference is worse than none.

## Content fundamentals

**Voice.** Plain, declarative, slightly dry. Short sentences that state a
mechanism rather than a benefit. The system sells competence by sounding
unbothered.

- Write *we* for the company and *you* for the reader. Never *our clients* when
  *you* will do.
- Sentence case everywhere except the mono eyebrow, which is uppercase.
- No exclamation marks. No emoji, ever — not in UI, not in marketing copy.
- Headlines are 3–8 words and may emphasise **one** word by setting it in the
  section's accent colour — never italics, never two words. Example:
  "Precision, quietly applied" with *quietly* in clay.
- Lead paragraphs are one sentence, max ~28 words, and name the symptom rather
  than the firmographic: "When your CRM stopped helping."
- Claims carry a number or they are cut. `eleven steps to seven`,
  `a hundred and fifty reports to eight` — not "dramatically simpler".
- Body copy explains the mechanism in two sentences and stops. "Nobody's job was
  ever taking things out, so for five years everything that touched your
  go-to-market got added to it."
- Actions are verbs with an object: *Book a demo*, *Read the case*,
  *See how it works*. Not *Learn more*, not *Get started today*.
- Avoid: *seamless*, *empower*, *unlock*, *game-changing*, *supercharge*,
  *revolutionise*, *at scale*, *journey*.
- Numbers use a thin space as thousands separator in tables (`1 204`) — Nordic
  convention — and tabular figures always.

## Visual foundations

**Ground and color.** The page is `--surface-page` #fbfaf8, a warm near-white;
cards are pure white on it, separated by a 10%-opacity hairline rather than a
shadow. Text is #14130f, not black. A single accent — clay #8c3a22 — appears
**once per view**: on one button, or one eyebrow, or one link, not all three.
Status colors (green/amber/red/blue) are desaturated and appear only in mono
labels, never as tinted panels. Every ramp is a warm neutral or clay step; there
is no second brand hue and no gradient used as decoration.

**No italics anywhere.** The italic axis is not loaded and `em` inside display
type is reset to upright, coloured accent instead. Emphasis in the system is
carried by colour, weight and scale.

**Type.** Instrument Serif for display, at `--lh-display` 0.94 and
`-0.022em` tracking — set large (56–128px) and tight so it reads as a plate of
type rather than a sentence. Geist for everything else: headings at weight 500
with `-0.012em`, body at 17/1.6 capped to a 62-character measure. Geist Mono,
uppercase, 0.14em tracking, 12px, is the eyebrow — the system's most
recognisable element, and the only place letterspacing goes wide.

**Layout.** 12 columns, 24px gap, 1200px content container, 1440px for wide
bands, `clamp(20px, 4vw, 48px)` gutters. Sections are separated by
`clamp(64px, 9vw, 128px)` of vertical space and, where a boundary needs marking,
one hairline rule — never a colored band. Grids of small items (services, logos)
are drawn as a 1px-gap hairline lattice rather than as separated cards. Only the
nav is fixed (sticky, translucent, blurred).

**Backgrounds.** Flat color. No patterns, no textures, no noise, no mesh
gradients. The one permitted gradient is `--overlay-protect`, a bottom-to-top
scrim under type that sits on a photograph. Dark sections
(`--surface-inverse` #14130f) are used as punctuation — at most two per page,
counting the footer.

**Imagery.** Two reference photographs ship in `assets/` — an empty meeting
room at dusk and raking winter light across concrete and timber. They are
generated stand-ins showing the treatment, not licensed Purasu photography;
replace them with real shoots.

Warm, quiet, unpeopled or nearly so: landscape, material, product
at rest. Graded with `saturate(0.94) contrast(1.09) sepia(0.05)` so every photo
sits in the same temperature. 20px radius inline, square when full-bleed. Type
over an image always sits on the protection gradient, never on a solid plate.
No duotone, no hard color washes, no stock-photo gloss, no people mid-handshake.

**Corners and cards.** One geometry: 6px controls *and buttons*, 12px cards,
20px figures and dialogs, 28px the large closing panel. Nothing is fully round.
The structural language of this system is rectilinear — hairline lattices, spec
plates, the plus itself — and a pill button contradicts it. `--radius-pill` is
retained only where the shape *is* the affordance: the radio input and the
switch track. It is no longer used on buttons, badges or the segmented control,
and it should not be removed from the radio or the switch. A card is white,
1px hairline, 32px padding, **no shadow at rest**; the interactive variant lifts
2px with `--shadow-md` on hover.

**Elevation.** Almost absent. Hairlines and whitespace separate surfaces.
`--shadow-md` is for hover, `--shadow-lg` only for the dialog. Nothing is
elevated at rest.

**Transparency and blur.** Exactly two uses: the sticky nav
(78% page color + 18px blur) and the dialog scrim (52% ink + 4px blur).
Nowhere else.

**Motion.** One curve, `--ease-glide` cubic-bezier(0.22, 0.61, 0.36, 1) — a
decelerating glide with no overshoot. Controls transition in 160ms, layout in
240ms, scroll reveals in 720ms. Entrances are a 16px rise plus fade, staggered
60ms per sibling. There is no bounce, no spring, no elastic, no parallax and no
scroll-jacking anywhere. `prefers-reduced-motion` collapses every duration to 1ms.

**States.** Hover *darkens* a fill (never lightens, never grows) or tints a
transparent surface with `--n-50`. Press scales to 0.985 and darkens one further
step. Focus is `2px solid var(--clay-500)` at 3px offset via `:focus-visible`,
applied globally. Disabled is 40% opacity with pointer events off. Selection is
`--clay-200`.

## Design 3 — the marketing page grammar

Every v3 page is built from the same parts, in the same order. The classes live
in `tokens/marketing.css` (imported by `styles.css`) and are unprefixed to
match the shipped pages; they are for marketing surfaces, not the app kit.

**Page skeleton.** Nav → hero → numbered sections → close → footer. Sections are
numbered `01`, `02`… in the kicker and read like a technical drawing.

1. `.nav` — sticky, two floating `.pill`s (links, actions), one ink CTA. The
   language switch (`.lang`) sits inside the action pill. Under 960px the
   links collapse behind `.menu-btn`.
2. `.hero` — 7/5 split: crumbs + h1 (max 14ch) left, lead (max 40ch) + primary
   and secondary button right. `.hero-center` is the home variant: centred,
   h1 max 16ch, the product object below.
3. `.sec` — the section grammar: `.kicker` (`<b>01</b>Label`) → `.sec-head`
   (5/7: `.display-xl` max 16ch | lead or body max 52ch) → `.sec-row`.
4. Rows: `.quotes`/`.quote` on `.field-pine`; `.steps`/`.step` with a mono
   `.n`; `.plate`/`.plate-row` with `.from` (struck, clay underline) and
   `.to` (serif); `.lists` with `+` (stays) and `–` in clay (`.out`);
   `.layers`/`.layer`; `.cases`/`.case`; `.offers`/`.offer` with a mono
   `.offer-head` bar (`.clay` + `.featured` for the one most people buy);
   `.qa` two-column FAQ; `.platforms` and `.clients-row` set client names
   as large muted serif, never logos.
5. `.band` — one 21:9 image per page between sections 02 and 03.
6. `.close` — clay field, ink button, one arrow link. The only clay field.
7. `.foot` — 2/1/1/1 grid: brand + legal line, then Services / Contact / Legal.

**Colour as field.** Three grounds: paper (default), pine (`.field-pine`, one
per page, for the quotes), clay (`.field-clay` / `.close`, once, at the end).
Ochre-300 is the emphasis colour on pine. Ink (`.field-ink`) is the home
page's "switch" panel only.

**Numbers.** A claim is a before → after pair or it is cut. `11 → 7`,
`150 → 8`, `92 → 24`. The before is mono, struck through in clay; the after
is serif at 2.25rem. `.big-n` (up to 16rem) carries one number per page.

**Imagery.** Five service stills in `assets/svc-*.png`: paper objects on warm
linen, raking light, no people — a HubSpot card pile (crm), a field list
(data), a report stack (reporting), signal dots (signals), cups on a shelf
(retainer). 21:9 in `.band`, 3:2 in `.photo`, radius-md. Portraits
(`portrait-nils.png`, `portrait-matheus.png`) are ceramic-bust placeholders.

**Motion.** `.reveal` and `.stagger` (add `.armed` via JS, then `.in-view`
from an IntersectionObserver): 28–40px rise, 0.7s, 70ms stagger, one shot.
Cards lift 4px on hover. Scroll-driven parallax on `.photo` and `.bleed`
only where `animation-timeline: view()` is supported. All off under
`prefers-reduced-motion`.

**Multi-language.** Copy runs 15–20% longer in Swedish and Danish, so every
measure is in `ch`, never px, and heads use `text-wrap: balance`. Strings
live in `ui_kits/marketing/i18n.json` (EN/SV/DA).

## Iconography

Lucide, loaded from CDN (`https://unpkg.com/lucide@latest`), at
**stroke-width 1.5** and sizes 16 / 20 / 24. Outline only — never filled, never
duotone, never a colored icon container. Icons are optional decoration inside
buttons and mandatory nowhere; a label always accompanies them except in
`IconButton`, which requires an accessible name.

- No icon font, no sprite sheet, no PNG icons.
- No emoji as icons. No unicode dingbats, with one exception: the `→` in
  `.pu-link-arrow`, generated in CSS.
- **Substitution flagged:** no brand icon set was provided, so Lucide stands in
  as the closest match to a 1.5-weight technical outline set.

## Fonts — substitution flagged

No font files were supplied. `tokens/fonts.css` loads **Instrument Serif**,
**Geist** and **Geist Mono** from Google Fonts. Geist stands in for a neutral
Swiss-adjacent UI grotesk; Instrument Serif for the editorial display cut.
If licensed brand faces exist, replace the `@import` with local `@font-face`
rules and drop the binaries into `assets/fonts/`.

## Logo — absent

No Purasu logo or brand mark was provided, and none was invented. Wherever a mark
belongs, "Purasu" is set in Instrument Serif via `.pu-nav-brand` — a wordmark by
default, which suits the direction. Supply the real mark and it replaces that type
in one place.

## Index

| Path | What it is |
| --- | --- |
| `styles.css` | The default entry point — `@import` lines only |
| `styles-azure.css` | The Azure theme entry point — same imports, different color file |
| `tokens/` | `fonts`, `colors`, `typography`, `spacing`, `elevation`, `motion`, `base`, `components`, `marketing` (the Design 3 page grammar) |
| `guidelines/` | 22 foundation cards (colors, type, spacing, radii, elevation, motion, imagery, states, icons) + 8 `mk-*` marketing-pattern cards |
| `components/core/` | `Button`, `IconButton`, `Eyebrow`, `Badge`, `LinkArrow` |
| `components/forms/` | `Input`, `Choice`, `Switch`, `Segmented` |
| `components/content/` | `Card`, `Stat`, `Figure`, `DataTable` |
| `components/navigation/` | `NavBar`, `Footer` |
| `components/feedback/` | `Dialog`, `Note` |
| `ui_kits/marketing/` | The live site: `purasu-home-v3`, five `purasu-service-*`, `purasu-writing`, articles, legal; `landing-template.html` is the blank starting point |
| `ui_kits/app/` | An account dashboard on the same tokens — density, no display serif, accents as data roles |
| `themes/azure/` | The Azure theme: preview page and its rationale |
| `assets/` | Service stills `svc-*.png`, article art `art-*.png`, placeholder portraits, reference photographs |
| `thumbnail.html` | The system cover |
| `SKILL.md` | Agent-skill wrapper for use outside this project |

**Intentional additions.** No source defined a component inventory, so the set
above is an authored standard set sized to the direction: `Eyebrow` and
`LinkArrow` exist because the mono kicker and the arrow link are the two most
frequent elements in the reference direction and deserve to be named primitives.
`Stat` exists because metric proof is a recurring section type, not a one-off
layout.

## Applying the palette

Three accents is three chances to make a mess, so the roles are fixed:

- **Clay** is the brand accent and the default. One clay element per view in
  marketing: a button, an eyebrow, or a numeral — not all three.
- **Pine** is the cool counterweight. It owns the second dark band and the
  second narrative in a pair. Clay and pine never sit as adjacent fills.
- **Ochre** is the bright note, and the most restricted. Steps 300–400 on a dark
  ground, step 700 as text on light. Never a large fill, never body copy.
- All three appear together only where color is **informational** — the app kit's
  metric cards and charts. In marketing, a section owns one hue.
- Dark bands: ink (`--n-950`) is primary, pine-700 is the alternative, at most
  two per page counting the footer.

## Themes

**`styles-ink.css` is the default.** It is the treatment the brand ships on:
deep ground, full-bleed photography, depth drawn as light rather than as drop
shadows. Reach for the light entry point (`styles.css`) for documents, print and
anything that will be read on paper — not as the primary web treatment. Azure is
a product-surface alternate. Three entry points is a menu, not a decision, so
this line is the decision.

Three themes, one component layer:

- **Default** — warm ground, clay primary, pine and ochre. Editorial.
- **Azure** (`styles-azure.css`) — cool ground, azure primary, ochre. Product.

The azure theme exists to prove the semantic layer is real: it swaps one color
file and nothing else, aliasing `--clay-*` and `--pine-*` onto the azure ramp so
no component needs to know which theme it is in. Adding a third theme is the
same one file. See `themes/azure/README.md`.

## Contrast

Body text is `--n-950` on `--n-25`, roughly 18:1. Secondary text is
`--n-700` (~9:1) and muted is `--n-500` (~5:1) — muted is for metadata only,
never for a sentence a reader needs. Hairlines run at 16% opacity and borders at
26%, high enough to survive a dim laptop screen. Accent text always uses a 600+
step; the 500 steps are fills only, and clay-500 on paper clears 4.5:1 for the
pill buttons that use it.

**Note on the specimen and component cards.** They are plain HTML linking
`styles.css` and using the `.pu-*` classes directly, so they render correctly
whether or not the JSX bundle is available.
