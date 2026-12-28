# Configuration Reference

Every setting in this project, where it lives, and how to verify it.
Settings are split into **demo configuration** and **production
configuration** at the end of this document.

> There are **no environment variables** in this project and no build step.
> Configuration happens in exactly three places: the n8n workflow nodes,
> `frontend/config.js`, and (for the demo) nothing at all.

---

## Production configuration

### 1. Teamup API credential

| | |
|---|---|
| **Purpose** | Authenticates n8n against the Teamup API |
| **Location** | n8n → Credentials → *Teamup API* (never in the repository or workflow export) |
| **Required?** | Yes (Path B only) |
| **Example value** | your Teamup API key string |
| **Security** | Secret. Stored only in the n8n credential store; the exported workflow JSON contains no credentials. Never paste it into `config.js` or any frontend file — the frontend runs in the visitor's browser. |
| **Verification** | Run the Teamup node once (Execute Step); it should return events without an auth error. |

### 2. Subcalendar ID (`subcalendarId`)

| | |
|---|---|
| **Purpose** | Selects which Teamup subcalendar to read |
| **Location** | Both Teamup nodes: **Get many events** and **Get many events1** → *Subcalendar ID* |
| **Required?** | Yes — the export ships the placeholder `YOUR_SUBCALENDAR_ID` |
| **Example value** | `123456` (numeric ID from your Teamup calendar URL / API settings) |
| **Security** | Not a secret by itself, but reveals calendar structure if the workflow is ever leaked |
| **Verification** | Executing the node returns events from the intended subcalendar |

### 3. Date range (`startDate` / `endDate`)

| | |
|---|---|
| **Purpose** | Limits which events the Teamup node retrieves |
| **Location** | Both Teamup nodes |
| **Required?** | Yes (defaults are baked in) |
| **Example values (as shipped)** | Chain 1 (*Webhook1 → Get many events*): start `2027-01-01T00:00:00` (expression), end `2029-04-03T20:27:42`. Chain 2 (*Webhook → Get many events1*): start `2027-01-01T00:00:00`, end `2040-04-01T00:00:00`. |
| **Security** | None |
| **Verification** | Table shows only events within the range; adjust for your event season |

**Limitation:** these values are hardcoded in the workflow export — there is
no external config file for them. Edit them in the node parameters.

### 4. Event limit (`limit`)

| | |
|---|---|
| **Purpose** | Maximum number of events fetched per chain |
| **Location** | Both Teamup nodes |
| **Required?** | Yes (defaults baked in) |
| **Example values (as shipped)** | Chain 1: `={{ 200 }}` (expression). Chain 2: `100`. |
| **Security** | None |
| **Verification** | Increase if your calendar has more events than the limit |

### 5. Webhook path & activation

| | |
|---|---|
| **Purpose** | Defines the public endpoint URL |
| **Location** | **Webhook** node → *Path*; **Webhook1** node → *Path*; workflow *Active* toggle |
| **Required?** | Yes |
| **Example values (as shipped)** | `teamup-volunteer-overview` and `teamup-volunteer-overview-2`; response mode `responseNode` (the Respond nodes return the HTML) |
| **Security** | The URL is the **only** access control. A hard-to-guess path is obfuscation, **not** authentication — see [ARCHITECTURE.md](ARCHITECTURE.md#security-boundaries). Regenerate webhook IDs if a URL leaks. |
| **Verification** | `curl -sI <production-url>` → `200`, `Content-Type: text/html; charset=utf-8` |

### 6. Frontend config (`frontend/config.js`)

Copy of `frontend/config.example.js` (git-ignored). Two keys — these are the
only frontend settings that exist:

```js
window.APP_CONFIG = {
  webhookUrl: "https://YOUR-N8N-DOMAIN/webhook/YOUR-WEBHOOK-PATH",
  demoMode: false
};
```

| Key | Purpose | Required | Example | Notes |
|---|---|---|---|---|
| `webhookUrl` | URL embedded in the iframe | Yes (Path B) | production URL of the **first** chain | Must start with `https://` or `http://` and must not contain `YOUR-N8N-DOMAIN` — otherwise the page shows "Placeholder Not Replaced". Verify by loading the page: the table should appear. |
| `demoMode` | `true` loads the bundled synthetic sample instead of the webhook | No (default `false`) | `true` | Equivalent to `?demo=1` in the URL. |

**Security:** `config.js` contains your webhook URL. Anyone who can read the
file can call the webhook. Keep it out of version control (already
git-ignored) and serve it only over HTTPS.

### 7. Optional filters

**There are no configurable filters.** The workflow fetches all events in the
configured date range from the configured subcalendar; no status filter,
keyword filter, or category filter is implemented. Filtering, if needed, must
be added by the user as new n8n nodes — this is a documented limitation, not
a hidden feature.

### 8. Date and time handling

Dates and times are produced by the **Edit Fields** nodes and are hardcoded:

- **Date:** `Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })` on `start_dt` → `DD.MM.YYYY`
- **Time:** same formatter on `start_dt` + `' – '` + on `end_dt` → `HH:MM – HH:MM`

**Localization behavior:** the locale `de-DE` is fixed in the node
expressions — there is no language setting. To change formatting (or the
column labels/emoji in the Code node), edit the respective node. Table
grouping alternates row colors per date (`group-a`/`group-b`); this logic is
hardcoded in the Code node.

### 9. Table height / layout variant

The two chains differ only in the Code node's `.table-wrapper` max-height:
chain 1 renders a **700px** table, chain 2 a **1300px** table (plus different
date ranges/limits). Choose the chain whose webhook URL you put into
`config.js`, or edit the CSS value in the Code node. Hardcoded — no setting.

---

## Demo configuration

The demo (Variant A) requires **no configuration at all**:

- `examples/sample-response.html` is self-contained synthetic data.
- The frontend demo mode is activated by either:
  - the URL parameter `?demo=1`, or
  - `demoMode: true` in `config.js`.
- There is no way to customize the demo data through configuration; the
  sample HTML is a static snapshot. Changing it means editing the example
  file itself (keep it synthetic).

---

## Verification checklist (production)

1. `node tests/test-workflow-xss.js` → all tests pass (placeholders intact,
   no credentials, escaping present).
2. Teamup node *Execute Step* → returns events.
3. Webhook URL in browser → HTML table renders.
4. `frontend/index.html` with configured `config.js` → table appears in the
   iframe; without config → "Missing Configuration" message.