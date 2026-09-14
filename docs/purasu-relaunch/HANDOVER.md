# Handover

## Done, and verified

**Theme `purasu-design-3` is live in portal 25112424 and validates clean.**
28 modules, 6 templates, 5 stylesheets, 3 JS files. Design Manager reports no
errors. The home template renders correctly in the portal — nav, hero, the audit
object running, correct faces and colours.

Four independent reviewers were run against it and their findings are fixed;
[../../purasu-design-3/CHANGELOG.md](../../purasu-design-3/CHANGELOG.md) records
every divergence from the handoff and every review finding, including the two I
rejected and why.

**Verified, not assumed:** `css/main.css` is a byte-identical concatenation of
the eight token files in `styles.css`'s import order; `home.css` and `otr.css`
are byte-identical to their inline source ranges; the JS ports differ only in the
documented edits; and 64 selectors were diffed against the reference at 1440px
and 375px with identical results.

## Left to do, and why I couldn't

Everything below needs either the HubSpot **content** APIs or a decision. The
`hs` CLI only manages Design Manager files, and the HubSpot MCP in this session
is connected to a different portal (Stena Recycling, 6052032). Neither can edit a
live page or a blog post.

### Needs the portal — minutes each

1. **Take down `/sv/kundroster`.** Live with four unfilled placeholder
   testimonials: `[Kundnamn], [Roll] — [Företag]`. Independent of the relaunch.
2. **Retitle the SEO post.** Paste-ready below.
3. **Create the pages** on the new templates, as drafts.
4. **Point the blog** at `blog-index.html` and `blog-post.html`
   (Settings → Website → Blog → Templates).
5. **Load the redirects** from [redirects-no-to-en.csv](redirects-no-to-en.csv).
   Ten of eleven map 1:1; `/no-no/laisalidentest` needs a target.
6. **Serve the new [llms.txt](llms.txt)** at the site root.

### The one thing to check on the first live page

Three nested repeaters — `offers.in_items`, `offers.out_items` and
`columns.links` — carry an explicit `occurrence.default` but have no `default`
array of their own; their content comes from the parent's default rows. Whether
nested groups behave like top-level ones here is **unverified**. On the first
page you build, look for **offer cards with no Included/Switched-off lists** and
**footer columns with headings but no links**. If either is empty, the fix is a
`default` array on the nested group.

---

## Paste-ready: the SEO post retitle

`/blogg/hur-man-väljer-en-seo-firma`

**Now** — this is soliciting SEO business:
```
Title:       SEO-konsulter i Sverige | Vad kostar SEO - Purasu
Description: Behöver du hjälp av SEO-konsulter i Sverige? Få insikter om kostnader
             för SEO-tjänster och hur de kan förbättra din hemsidas synlighet online.
```

**Replace with** — same topic, correct side of the table:
```
Title:       Så väljer du en SEO-byrå (och varför vi inte är en) — Purasu
Description: Vad du ska fråga en SEO-byrå innan du skriver på, och varför vi slutade
             sälja SEO. Vi gör AEO inom go-to-market-arbete, och inget annat.
```

Add at the top of the post:

> **Redaktionell not, 2026.** Vi säljer inte längre fristående SEO. Den här texten
> ligger kvar för att frågorna i den fortfarande är rätt frågor att ställa — till
> någon annan. Vi gör AEO inom go-to-market-arbete, och hänvisar resten vidare.

Same note on the other SEO and website posts listed in
[blog-triage.md](blog-triage.md).

---

## Paste-ready: the Kasthall case page

Built on `case.html`. The post at `/blogg/digitalisera-en-matta` stays where it
is — this is a new page that leads on the half of the story that still holds.

**Case — header**

| Field | Value |
|---|---|
| Breadcrumbs | `Cases` → `/cases` · `Kasthall` (no link) |
| Client line | `Möbel- och inredningstillverkare · Sverige · grundat 1889` |
| Heading | `Ett CRM som kunde använda datan sajten redan samlade in` |
| Lead | `Kasthall hade en online-plattform som genererade data och ett CRM som inte kunde använda den. Vi flyttade dem från Microsoft Dynamics till HubSpot och samlade ihop en spretig martech-stack till en.` |
| Facts | Klient `Kasthall` · Plattform `Microsoft Dynamics → HubSpot` · Uppdrag `CRM-migrering och stackkonsolidering` · Marknad `Internationellt` |

**Plate + lists — the numbers**

The published post carries **no numbers**. Everything below is the structure;
the values are yours to fill, and I have deliberately not invented them:

| What was counted | Before | After |
|---|---|---|
| System i martech-stacken | `?` | `?` |
| CRM-plattformar | `2` | `1` |
| *(add the real reduction pairs)* | | |

*Comes out:* systems retired in the consolidation.
*Stays, with an owner:* what remained and who owns it.

**Prose — how it went**

> Kasthall är en svensk mattillverkare som funnits sedan 1889 och säljer till
> offentliga miljöer och till individer som vill ha det bästa som finns.
>
> Bolaget ville ha ett CRM som faktiskt kunde dra nytta av datan som genererades
> via deras online-plattform. Vi migrerade Kasthall från Microsoft Dynamics till
> HubSpot och integrerade det med övriga tekniska stacken, så att systemet blev
> lättanvänt och datan hamnade i mitten. Vi assisterade också i övergången från
> en något spretig martech-stack till HubSpot marketing automation.

**Do not carry over:** the design and web-development paragraphs. The original
credits Purasu with development and implementation — a portfolio piece for a
service now publicly refused. Repeating it on a new page publishes the
contradiction instead of retiring it.

The same shape applies to Hikki, Arevo, Nordic BIM Group and Textreme: lead on
what was removed or consolidated, put the before → after pair in the plate, and
leave out anything that credits work now declined.
