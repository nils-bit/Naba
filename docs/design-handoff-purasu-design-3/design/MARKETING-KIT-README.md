# Marketing site kit — Design 3

The live site, all on `../../styles.css`:

- `purasu-home-v3.html` — home. Centred hero with the audit object, colour
  fields, offers, cases, FAQ, clay close.
- `purasu-service-crm/-data/-reporting/-signals/-retainer.html` — the five
  service pages. Same skeleton: split hero → pine quotes → steps → band →
  plate + lists → platforms → questions → close.
- `purasu-writing.html`, `purasu-article*.html` — writing index and articles.
- `purasu-privacy.html`, `purasu-audit-terms.html` — legal.
- `landing-template.html` — **the starting point for a new landing page.** No
  page CSS; every class comes from `tokens/marketing.css`. Replace the copy,
  swap the `.band` image for the relevant `assets/svc-*.png`, cut sections
  you don't need. Keep the order.
- `i18n.json`, `articles.json`, `sitemap.xml`, `robots.txt`,
  `redirects.txt`, `llms.txt` — site data.

The pages still carry their grammar inline (they predate the extraction); the
rules are identical to `tokens/marketing.css`, so either wins harmlessly. The
developer can delete the inline blocks once the CMS links `styles.css`.

## Section order, and why

Nav → hero → 01 what we hear (pine) → 02 what we do (steps) → band →
03 what comes out (plate + lists) → 04 platforms or offers → 05 questions →
06 close (clay) → footer. The pine field comes first because the reader's own
sentence should appear before ours; the clay field comes last because there is
one action and it should be the last thing on the page. Numbers appear only as
before → after pairs. Client names are set in muted serif, never as logos, and
never published without written permission.

Older treatments kept for reference: `purasu-home.html`, `purasu-home-v2.html`
(technical-drawing home), `purasu-home-ink.html` (dark treatment).
