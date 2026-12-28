# n8n-teamup-volunteer-overview

Reusable volunteer overview for Teamup calendars, built with n8n, JavaScript,
webhooks, and a lightweight HTML frontend. It aggregates volunteer
registrations from Teamup subcalendars, groups them by event and date, and
renders a structured overview page for community and club events.

**Status:** stable — used in a real-world setup.

---

## Problem

Teamup calendars are well suited for scheduling events, but they do not
provide a consolidated overview of volunteer or helper registrations across
events and days. Organizers cannot quickly see which events take place on
which days, how many volunteers are registered, or where additional helpers
may be needed.

## Solution

An n8n workflow queries Teamup subcalendars via the official Teamup node,
normalizes event and signup data, and renders a complete HTML overview page
(dates, time ranges, event titles, signup counts vs. limits, helper names).
A small static frontend embeds that page in an iframe.

## Features

- Two independent webhook chains, one per Teamup subcalendar
  (different table heights / date ranges — see Configuration)
- HTML overview table: Date, Time, Event, Signups, Helpers
- Dates and times formatted de-DE (`DD.MM.YYYY`, `HH:MM – HH:MM`)
- Signup counts shown as `n / limit`, or `n / ∞` when no limit is set
- All Teamup-derived values HTML-escaped in the Code node (XSS-safe)
- Static frontend with placeholder/error states, load timeout, and a
  built-in **demo mode** that needs no n8n instance
- Zero-dependency regression test suite

## Example output

Fully synthetic example (no real data):
[`examples/sample-response.html`](examples/sample-response.html) — open it
directly in a browser, or open `frontend/index.html?demo=1` (Variant A below).
The response contract is documented in
[`examples/sample-response.json`](examples/sample-response.json).

The examples are hand-crafted synthetic samples that mirror the workflow's
actual output format (same layout, columns, and styling as the Code node
produces); they are not captured from a live calendar. The repository
contains **no screenshots** — open the sample HTML to see the real output.

## How it works

1. A **Webhook trigger** receives a `GET` request.
2. The **Teamup node** (`n8n-nodes-teamupcalendar.teamup`) fetches events
   from one subcalendar within a configured date range.
3. **Edit Fields (Set)** nodes map each event to a row: `Date`, `Time`,
   `Name` (event title), `Signups` (count vs. limit), `Helpers`
   (semicolon-separated volunteer names).
4. A **Code in JavaScript** node escapes all values and builds a complete
   HTML document (styled table, de-DE formatting, date grouping).
5. **Respond to Webhook** returns it as `text/html; charset=utf-8`.
6. The frontend embeds the webhook URL in an iframe and handles missing
   config, load errors, timeouts, and empty responses.

## Architecture overview

```
Browser (frontend/index.html, static hosting)
   └── iframe ──GET──▶ n8n Webhook (production URL)
                          └── Teamup node (API key in n8n credentials)
                                └── Edit Fields (row mapping)
                                      └── Code node (escapeHtml + HTML build)
                                            └── Respond to Webhook (text/html)
```

The workflow export contains **no credentials** — your Teamup API key lives
only in your n8n credential store.

## Usage scenarios

### Variant A: Public demo

Explore the overview **without any configuration** — no Teamup account, no
API key, no n8n instance, no webhook:

- Open [`examples/sample-response.html`](examples/sample-response.html)
  directly in a browser, **or**
- Serve `frontend/` plus `examples/` statically and open the page with
  `?demo=1` (or set `demoMode: true` in `config.js`).

Everything shown is synthetic, fictional data. It contains no personal
information and is safe to host publicly. Note: the demo is a *bundled static
sample*, not a live application — the frontend's placeholder and error states
are only exercised in full when a webhook is configured.

### Variant B: Production deployment

Use with real Teamup data and your own n8n instance:

1. Import `n8n-workflow/teamup-volunteer-overview.json` into n8n.
2. Add your **Teamup API credential** and replace the `YOUR_SUBCALENDAR_ID`
   placeholders — see [docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md).
3. Activate the workflow and copy the production webhook URL(s).
4. Configure the frontend (`cp frontend/config.example.js frontend/config.js`,
   set `webhookUrl`). Never commit `config.js` (git-ignored).

**Security:** the webhook response contains volunteer names — treat it as
personal data. The webhook URL is the only built-in access control, and an
obscure URL alone is **not** sufficient protection for personal data. If the
data is sensitive, put authentication in front of n8n (e.g. a reverse-proxy
auth layer or the Webhook node's built-in auth options). No proxy or auth is
bundled with this repository. See the security notes in
[docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md).

### Comparison

| Aspect | Variant A: Public demo | Variant B: Production |
|---|---|---|
| Teamup account / API key | not required | required |
| n8n instance | not required | required (cloud or self-hosted) |
| Webhook | not used | production webhook URL configured |
| Authentication | none (static sample) | webhook URL only by default — add proxy/auth if data is sensitive |
| Data source | bundled synthetic HTML sample | live Teamup API |
| Personal information | none (fictional names) | yes — volunteer names, GDPR-relevant |
| Suitable for public hosting | yes | only with appropriate access controls |

## Quick start

```bash
git clone https://github.com/miodragsima/n8n-teamup-volunteer-overview.git
cd n8n-teamup-volunteer-overview

# Variant A — public demo (no setup needed):
# open examples/sample-response.html in a browser

# Variant B — production:
# 1. import n8n-workflow/teamup-volunteer-overview.json into n8n
# 2. configure credential + subcalendar IDs (docs/FRONTEND_SETUP.md)
# 3. cd frontend && cp config.example.js config.js  # set webhookUrl

# optional — run the test suite (Node.js ≥ 16, no dependencies):
node tests/test-workflow-xss.js
```

## Requirements

- **Variant A:** none (any modern browser)
- **Variant B:**
  - n8n instance (cloud or self-hosted) with the Teamup calendar node
    (`n8n-nodes-teamupcalendar.teamup`) available
  - Teamup account with an API key and at least one subcalendar
  - Static hosting for the frontend (any web server works)
  - Node.js ≥ 16 only if you want to run the test suite

## Repository structure

```
n8n-teamup-volunteer-overview/
├── n8n-workflow/
│   └── teamup-volunteer-overview.json   # sanitized n8n workflow (10 nodes, no credentials)
├── frontend/
│   ├── index.html                      # iframe-based overview page
│   └── config.example.js               # copy to config.js and set your webhook URL
├── examples/
│   ├── sample-response.html            # synthetic demo output (Variant A)
│   └── sample-response.json            # response contract documentation
├── tests/
│   ├── test-workflow-xss.js            # automated regression suite (no dependencies)
│   ├── n8n-runtime-test-workflow.json  # isolated n8n test workflow (optional)
│   └── README.md                       # how to run the tests
├── docs/
│   ├── README.md                       # documentation index
│   ├── INSTALLATION.md                 # installation (demo + production paths)
│   ├── CONFIGURATION.md                # configuration reference
│   ├── ARCHITECTURE.md                 # architecture & security boundaries
│   ├── WEBHOOK_API.md                  # webhook API reference
│   ├── SECURITY.md                     # security & privacy guide
│   ├── TROUBLESHOOTING.md              # troubleshooting (demo + production)
│   └── FRONTEND_SETUP.md               # setup, hosting, troubleshooting, security notes
├── CONTRIBUTING.md                     # contribution guide
├── .gitignore
├── README.md
└── LICENSE
```

## Configuration

All configuration happens in three places:

1. **n8n workflow** — Teamup credential (credential store, never exported),
   subcalendar IDs (`YOUR_SUBCALENDAR_ID` placeholders), date ranges and
   limits per chain. Details: [docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md).
2. **Frontend** — `frontend/config.js` (copy of `config.example.js`,
   git-ignored): `webhookUrl` and `demoMode`.
3. **Webhook paths** — defaults are `teamup-volunteer-overview` and
   `teamup-volunteer-overview-2`; regenerate the webhook IDs if you publish
   the workflow.

## Frontend integration

The frontend is a single static HTML file plus a small config script — no
build step, no dependencies. It loads the webhook URL into an iframe, shows
clear placeholder/error states, and falls back to the bundled sample in demo
mode. Full instructions: [docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md).

## Security and privacy

- No credentials or real calendar data in the repository; all bundled
  examples are synthetic.
- Teamup-derived values are HTML-escaped in the Code node (`escapeHtml()`);
  verified with injection payloads by the test suite.
- The webhook response contains volunteer names in production — treat it as
  personal data. Protect deployments with authentication where appropriate;
  a hard-to-guess URL alone is not sufficient. Full audit and recommendations:
  [docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md) (sections 9–10).

## Documentation

- [docs/README.md](docs/README.md) — documentation index
- [docs/INSTALLATION.md](docs/INSTALLATION.md) — installation guide
  (Path A: public demo, Path B: production)
- [docs/CONFIGURATION.md](docs/CONFIGURATION.md) — configuration reference
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture, data flow,
  and security boundaries
- [docs/WEBHOOK_API.md](docs/WEBHOOK_API.md) — webhook API reference
  (response contract, error handling, CORS)
- [docs/SECURITY.md](docs/SECURITY.md) — security and privacy: implemented
  controls vs. recommended deployment controls
- [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) — symptom/cause/solution
  for demo and production
- [docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md) — frontend setup,
  hosting, integration methods, troubleshooting, security review
- [tests/README.md](tests/README.md) — regression suite and optional
  in-n8n runtime validation

## Known limitations

- The webhook is unauthenticated by default; access control must be added
  externally (proxy, n8n auth options) for sensitive data.
- The workflow responds with a full HTML document, not JSON — there is no
  machine-readable API contract beyond the documented row structure.
- Date ranges, limits, and the de-DE formatting are baked into the workflow
  export; adjust them in the node settings for your use case.
- Demo mode shows a static sample snapshot — it does not reflect live data.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) — development workflow, coding style,
testing requirements (`node tests/test-workflow-xss.js`, 54 tests, no
dependencies), and security reporting.

## License

[MIT](LICENSE) © 2026 Miodrag Sima

## Motivation

This project started as a real-world automation to close a functional gap in
Teamup calendars. It demonstrates how low-code automation with n8n, combined
with custom JavaScript logic, can extend existing SaaS tools in a pragmatic
and maintainable way.