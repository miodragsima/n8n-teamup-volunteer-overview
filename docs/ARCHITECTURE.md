# Architecture Overview

This document describes how the two official usage scenarios are implemented,
based on the actual repository files.

---

## Scenario 1: Public demo (Variant A)

```
examples/sample-response.html   (synthetic data, static snapshot)
        |
        v  (loaded directly, or via iframe in demo mode)
frontend/index.html  (?demo=1 or demoMode: true)
        |
        v
Volunteer overview (fictional table)
```

**Component responsibilities**

- `examples/sample-response.html` — a complete, self-contained HTML document
  with the overview table and inline CSS. It mimics exactly what the
  production webhook returns (same layout, columns, styling), but every name,
  event, and count is fictional. No scripts, no external resources.
- `frontend/index.html` — in demo mode sets the iframe `src` to
  `../examples/sample-response.html` and applies the same load/error/timeout
  handling as in production.

**Data flow:** none at runtime — the "data" is static markup. Nothing is
fetched, nothing is stored, no credentials are involved.

**Security boundary:** the demo crosses no boundary. It contains no personal
data and is safe to host publicly.

**Limitation:** the demo is a snapshot, not an application. It does not
demonstrate live data retrieval, error recovery against a real server, or
authentication.

---

## Scenario 2: Production deployment (Variant B)

```
Teamup Calendar (subcalendar + API key)
        |
        v  HTTPS, Teamup API
n8n Workflow
        |  Webhook trigger (GET, production URL)
        v
Teamup node ("Get many events" / "Get many events1")
   — fetches events in the configured date range, limit per chain
        |
        v
Edit Fields (Set) node — normalization / row mapping:
   Date    = de-DE formatted start_dt          (DD.MM.YYYY)
   Time    = de-DE start–end range            (HH:MM – HH:MM)
   Name    = Teamup event title
   Signups = signup_count + " / " + (signup_limit || "∞")
   Helpers = signups[].name joined with " ; "
        |
        v
Code in JavaScript node — aggregation + HTML generation:
   — escapeHtml() on every Teamup-derived value
   — one <tr> per event row, 5 cells
   — rows alternate group-a/group-b colors per date
   — builds a complete HTML document (toolbar title + table)
        |
        v
Respond to Webhook node — text/html; charset=utf-8, HTTP 200
        |
        v  HTTPS GET (iframe src)
frontend/index.html — iframe embedding, status/error/timeout handling
        |
        v
Volunteer overview (live data)
```

The workflow export contains **two independent, identical-shaped chains**
(differing only in date range, event limit, and table height); each serves
one subcalendar. The frontend embeds whichever chain's URL is in `config.js`.

### Stage details

**Data retrieval.** The Teamup node (`n8n-nodes-teamupcalendar.teamup`)
queries the Teamup API with the stored credential. Only n8n holds the API
key; the key never appears in the workflow export, the webhook response, or
any frontend file.

**Filtering.** None beyond the date range and event limit configured on the
node. No status/category filters exist (see
[CONFIGURATION.md](CONFIGURATION.md#7-optional-filters)).

**Normalization.** The Edit Fields nodes convert raw Teamup event objects
(`start_dt`, `end_dt`, `title`, `signup_count`, `signup_limit`, `signups[]`)
into the five-column row schema. This is the contract documented in
`examples/sample-response.json`.

**Aggregation.** Minimal by design: events are emitted one row each, in API
order. The Code node groups *visually* — it alternates row background colors
whenever the date changes, so events on the same day read as one block.
There is no counting/summing beyond the per-event signup counts.

**HTML generation.** The Code node builds the entire response document:
inline CSS, toolbar with title, sticky-header table. Every value originating
from Teamup passes through `escapeHtml()` (`&`, `<`, `>`, `"` , `'`); the
intentional `<br>` separators between helper names are added *after*
escaping.

**Webhook response.** Respond nodes return the Code node's `html` field as
`text/html; charset=utf-8`, status 200. There is no JSON API.

**Frontend rendering.** `frontend/index.html` embeds the URL in an iframe
(height 1350), and handles: missing `config.js` ("Missing Configuration"),
unreplaced placeholder ("Placeholder Not Replaced"), load errors ("Network
Error"), a 15-second timeout ("No Response"), and same-origin empty
responses ("Empty Response"). All status text is inserted via
`textContent` — never `innerHTML`.

### Security boundaries

```
[Teamup API] --(API key, n8n-side)--> [n8n] --(HTML, unauthenticated GET)--> [Browser]
```

1. **Credential boundary (strong):** the Teamup API key lives only in the
   n8n credential store. Frontend JavaScript runs in the visitor's browser —
   putting a private API key (or the Teamup key) there would expose it to
   every visitor. This is why the frontend talks *only* to the webhook and
   never to Teamup directly.
2. **Webhook boundary (weak by default):** the production webhook accepts
   unauthenticated GET requests; anyone with the URL can fetch the overview,
   which contains volunteer names (personal data, GDPR-relevant). A
   hard-to-guess URL is obfuscation, **not** authentication, and must not be
   relied on as the sole protection.
3. **Rendering boundary (strong):** all Teamup-derived values are escaped in
   the Code node; the frontend page itself uses `textContent` only and
   isolates remote content in an iframe.

### Where authentication belongs

Authentication must be added **server-side, in front of the webhook** —
never in the frontend. Options, in order of preference for iframe embeds:

1. **Reverse-proxy / gateway auth** (nginx/Coolify basic auth, SSO proxy)
   using cookies, because browser iframes cannot easily send custom headers.
2. **n8n Webhook node built-in auth** (Basic Auth / Header Auth) — works for
   direct API access, but header auth is awkward for iframe embeds.

No proxy, gateway, or auth configuration is bundled with this repository.
The optional role of a server-side proxy is exactly this: terminate
authentication before the request reaches n8n, so the webhook URL stops being
the only gate.

### Why the frontend must not contain private credentials

Anything shipped to the browser is public: `config.js`, the page source, and
network requests are all visible to every visitor (View Source / DevTools).
Embedding a Teamup API key or an n8n credential in frontend code would leak
it permanently. The architecture therefore keeps all secrets on the n8n side
and exposes exactly one URL — which is why that URL's access control matters
(above).