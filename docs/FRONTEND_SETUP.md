# Frontend Setup Guide

This guide walks you through connecting the frontend in `frontend/` to your own
n8n workflow and hosting it.

---

## 1. Import the workflow into n8n

1. Open your n8n instance (cloud or self-hosted).
2. Go to **Workflows → Import from File** and select
   `n8n-workflow/teamup-volunteer-overview.json`.
3. The workflow contains **10 nodes** arranged as two parallel chains:

   ```
   Webhook  → Get many events1 → Edit Fields1 → Code in JavaScript1  → Respond to Webhook
   Webhook1 → Get many events  → Edit Fields2 → Code in JavaScript   → Respond to Webhook1
   ```

   Each chain reads one Teamup subcalendar and renders an HTML table.
   The frontend embeds the **first chain** (`teamup-volunteer-overview`);
   the second is kept for a separate calendar/table variant (taller table).

## 2. Configure Teamup credentials

1. In n8n, open **Credentials → Add Credential → Teamup API**.
2. Enter your Teamup API key (see your Teamup calendar's *API access* settings).
3. Assign the credential to both **Get many events** and **Get many events1** nodes.

> The exported workflow contains **no credentials** — you must attach your own.

## 3. Set your calendar IDs

Both Teamup nodes contain the placeholder `YOUR_SUBCALENDAR_ID`.
Replace it with the numeric ID(s) of your Teamup subcalendar(s)
(visible in the Teamup calendar URL and API settings).

## 4. Activate the webhooks and copy the URLs

1. Set the workflow to **Active**.
2. Open a Webhook node and copy its **Production URL**.
   - Default paths after import: `teamup-volunteer-overview` and
     `teamup-volunteer-overview-2`.
   - **Regenerate the webhook IDs** in the node settings if you publish the
     workflow publicly — the URL itself acts as a shared secret.
3. The webhook responds with a **fully rendered HTML document**
   (`Content-Type: text/html`), not JSON. That is by design: the Code node
   builds the complete overview page.

## 5. Configure the frontend

```bash
cd frontend
cp config.example.js config.js
```

Edit `config.js`:

```js
window.APP_CONFIG = {
  webhookUrl: "https://YOUR-N8N-DOMAIN/webhook/YOUR-WEBHOOK-PATH",
  demoMode: false
};
```

- `webhookUrl` — the production URL of the first Webhook node.
- `demoMode: true` — loads the bundled synthetic sample instead of the
  webhook (equivalent to opening `index.html?demo=1`). Useful for previews
  without a running n8n instance.

**Never commit `config.js`** — it is already covered by `.gitignore`.

## 6. Host the frontend

Any static hosting works. The frontend is a single HTML file plus a small
config script — no build step, no dependencies.

- **Simple**: copy `index.html`, `config.js`, and `../examples/sample-response.html`
  (needed for demo mode) to any static server.
- **Coolify / Docker / nginx**: serve the `frontend/` directory (and keep
  `examples/` reachable at the sibling path the demo mode expects, or adjust
  the path in `index.html`).

## 7. Test locally

```bash
cd frontend
python3 -m http.server 8080
# open http://localhost:8080            → setup/placeholder states
# open http://localhost:8080/?demo=1   → synthetic demo table (no n8n needed)
```

## 8. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| "Konfiguration fehlt" | `config.js` missing — copy `config.example.js`. |
| "Platzhalter nicht ersetzt" | `webhookUrl` still contains `YOUR-N8N-DOMAIN`. |
| "Netzwerkfehler" / "Keine Antwort" | Workflow not **Active**, wrong URL, or the host/CORS setup blocks the embed. n8n webhooks allow cross-origin GET by default; if you run n8n behind a reverse proxy, check its access rules. |
| Table loads but is empty | No events in the configured subcalendar, or wrong `YOUR_SUBCALENDAR_ID`. Test the webhook URL directly in a browser tab. |
| Teamup node errors | Credential missing/invalid, or the API key lacks access to the subcalendar. |

## 9. Security notes and known limitations

- **The webhook URL is the only access control.** Anyone who knows the URL can
  fetch the overview (which contains volunteer names). Treat it as a secret:
  use long random paths, regenerate them if leaked, and consider adding an
  authentication hook or reverse-proxy auth in front of n8n if the data is
  sensitive. The frontend cannot restrict access by itself.
- **The webhook returns HTML, not JSON.** Error handling in `index.html`
  therefore covers load failures, timeouts, and empty responses — there is no
  "invalid JSON" case because no JSON is exchanged.
- **HTML escaping in the workflow's Code node (fixed).** The Code node builds
  the HTML table by concatenating Teamup-derived strings (event titles,
  volunteer names, signup counts). These values are now passed through an
  `escapeHtml()` helper that escapes `&`, `<`, `>`, `"` and `'` before
  interpolation, so a malicious calendar entry can no longer inject markup or
  scripts into the rendered page. The intentional `<br>` separators between
  volunteer names are added *after* escaping and remain unaffected. Verified
  with synthetic injection payloads in Node and in a real browser (payloads
  render as literal text; no script executes). If you modify the Code node,
  keep escaping every value that originates from Teamup.
- **The frontend itself is XSS-safe**: all status text is inserted via
  `textContent` only, and remote content is isolated inside the iframe.

---

## 10. Webhook security review (summary)

Audit of the shipped workflow export and frontend (December 2026):

| Aspect | Finding |
|---|---|
| Webhook authentication | **Not configured.** Both Webhook nodes accept unauthenticated `GET` requests; the URL itself is the only access control. |
| Public accessibility | Anyone who knows the URL can fetch the overview. n8n webhooks allow cross-origin `GET` by default (required for the iframe embed from any static host). |
| Personal data in response | **Yes** — volunteer/helper names, event titles, dates, and signup counts are returned in the HTML. Treat the data as personal data (GDPR) if your event is in scope. |
| Sensitive info exposure | No API keys, tokens, or credentials appear in the workflow export or the webhook response. Teamup credentials live only in your n8n credential store. |
| Frontend URLs | `frontend/config.example.js` contains placeholders only; no private webhook URLs are shipped. Your real URL must go into the git-ignored `config.js`. |

**Recommended deployment configuration** (no changes required to use the repo as-is):

1. Use long, random webhook paths — regenerate the webhook IDs in the node
   settings if a URL ever leaks.
2. If the volunteer data is sensitive, add authentication in front of n8n:
   the Webhook node's built-in **Basic Auth / Header Auth** options, or an
   auth layer in your reverse proxy (e.g. Coolify/nginx basic auth, SSO).
   Note: browser-based iframe embeds cannot easily send custom headers, so
   prefer cookie-based proxy auth or a path secret over header auth.
3. Enforce HTTPS and add rate limiting at the reverse proxy to blunt scraping.
4. Keep the workflow **Active** only as long as the overview is needed.
5. Remember: escaping in the Code node protects the *rendered page* from
   malicious calendar entries; it does not restrict *who* may call the webhook.