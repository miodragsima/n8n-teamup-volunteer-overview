# Troubleshooting Guide

Covers both usage scenarios. Each entry lists **symptom → possible cause →
verification → solution**. None of the recommendations below weaken security;
where authentication is involved, the fix is to add it correctly (see
[SECURITY.md](SECURITY.md)), not to remove safeguards.

---

## Variant A: Public demo

### 1. Demo does not load (blank iframe or "Network Error")

- **Cause:** opened via `file://` where the browser blocks the iframe to
  `../examples/sample-response.html`, or the `examples/` folder is missing /
  at the wrong relative path.
- **Verification:** check the browser console for blocked-frame messages;
  confirm `examples/sample-response.html` sits as a sibling of `frontend/`.
- **Solution:** serve the repository over HTTP (`python3 -m http.server 8080`
  from the repo root) and open
  `http://localhost:8080/frontend/index.html?demo=1`. To view the sample
  alone, open `examples/sample-response.html` directly — it is
  self-contained and works via `file://`.

### 2. "Missing Configuration" instead of the demo

- **Cause:** demo mode not activated — URL lacks `?demo=1` and `config.js`
  either is absent or has `demoMode: false`.
- **Verification:** check the URL bar and `config.js` contents.
- **Solution:** add `?demo=1` to the URL, or copy
  `config.example.js` → `config.js` and set `demoMode: true`.

---

## Variant B: Production

### 3. Workflow import fails

- **Symptom:** n8n rejects the file or imports an empty/corrupted workflow.
- **Cause:** wrong file selected, or an incompatible n8n version.
- **Verification:** the file is valid JSON (`node -e "JSON.parse(require('fs').readFileSync('n8n-workflow/teamup-volunteer-overview.json'))"`).
- **Solution:** import `n8n-workflow/teamup-volunteer-overview.json` via
  **Workflows → Import from File**. If the Teamup node type is unknown,
  install/update the community node `n8n-nodes-teamupcalendar` (Settings →
  Community Nodes) — it is a dependency your n8n instance must provide.

### 4. Teamup credentials rejected

- **Symptom:** Teamup node errors with 401/403 on Execute Step.
- **Cause:** wrong/expired API key, or credential not assigned to the node.
- **Verification:** run the Teamup node alone (Execute Step); check both
  **Get many events** and **Get many events1** have the credential assigned.
- **Solution:** regenerate the API key in Teamup's API access settings and
  re-enter it in the n8n credential. Do not paste the key anywhere else
  (never into the frontend).

### 5. Calendar events missing / empty table

- **Symptom:** HTTP 200 with a valid page but an empty `<tbody>`, or fewer
  events than expected.
- **Cause:** wrong `YOUR_SUBCALENDAR_ID` still in place; events outside the
  configured date range (from 2027-01-01); or the `limit` (200/100) cut them
  off.
- **Verification:** open the webhook URL directly; compare against the
  Teamup calendar; check the node's start/end dates and limit.
- **Solution:** set the correct numeric subcalendar ID; widen the date range
  or raise the limit in the node parameters (see
  [CONFIGURATION.md](CONFIGURATION.md)).

### 6. Webhook returns an error (non-200)

- **Symptom:** browser/iframe shows an n8n error page.
- **Cause:** workflow not **Active**, Teamup API failure, or expression
  errors after editing nodes.
- **Verification:** `curl -sI <production-url>` for the status code; check
  the n8n execution log for the failed node.
- **Solution:** activate the workflow; fix the failing node; re-test with
  `curl`. The workflow defines no custom error responses by design
  ([WEBHOOK_API.md](WEBHOOK_API.md#error-handling)).

### 7. Webhook returns an empty response

- **Symptom:** frontend shows "Empty Response" (same-origin only) or a blank
  iframe.
- **Cause:** workflow executed but produced no rows (see #5), or a Respond
  node was misconfigured.
- **Verification:** open the URL directly; `curl -s <url> | wc -c` — the
  normal document is several KB even with zero events.
- **Solution:** fix the data source (#5); verify the Respond nodes still use
  `respondWith: text`, body `={{ $json.html }}`, header
  `text/html; charset=utf-8` (run `node tests/test-workflow-xss.js` — it
  asserts this contract).

### 8. Frontend cannot reach webhook ("Network Error" / "No Response")

- **Symptom:** status message after load error or the 15 s timeout.
- **Cause:** wrong URL in `config.js`, workflow inactive, n8n host down, or
  a reverse proxy blocking the path.
- **Verification:** open the `webhookUrl` from `config.js` directly in a
  browser tab — it must render the table on its own.
- **Solution:** correct `config.js` (must start with `https://` or
  `http://` and contain no `YOUR-N8N-DOMAIN`), activate the workflow, check
  proxy routing.

### 9. CORS errors in the browser console

- **Symptom:** console shows a cross-origin block when embedding.
- **Cause:** an intermediate reverse proxy (Coolify/nginx) stripping or not
  forwarding n8n's CORS headers.
- **Verification:** `curl -sI <url> | grep -i access-control` — n8n's
  default response includes permissive CORS headers; if they are missing,
  your proxy removed them.
- **Solution:** fix the proxy to pass n8n's response headers through. Do
  **not** try to "solve" this by restricting CORS further, and do not disable
  HTTPS — CORS is not an access-control mechanism (see
  [SECURITY.md](SECURITY.md#the-webhook-url-is-not-a-security-boundary)).

### 10. Authentication errors (proxy/gateway in front)

- **Symptom:** 401/403 or a login redirect inside the iframe.
- **Cause:** the proxy auth you added (recommended for personal data) is
  rejecting the browser session.
- **Verification:** open the webhook URL directly in a tab — if the login
  flow works there but not in the iframe, the iframe context is the issue
  (cookies blocked / third-party cookie policy).
- **Solution:** prefer same-site cookie settings or serve the frontend page
  from the same domain as the proxied webhook. Do not remove the auth layer
  to make the embed work; if cookie-based auth cannot work in iframes on
  your setup, link out to the page instead of embedding it.

### 11. Incorrect date grouping

- **Symptom:** rows of the same day are not visually grouped, or group
  colors alternate unexpectedly.
- **Cause:** the Code node groups by exact `Date` string match; differing
  formats (e.g. manually edited rows) break grouping. Grouping is
  order-sensitive — it compares each row to the previous one.
- **Verification:** inspect the `Date` column values in the response — they
  must be identical strings for the same day (`DD.MM.YYYY`, de-DE).
- **Solution:** keep date formatting in the Edit Fields node unchanged;
  sorting is inherited from the Teamup API response order.

### 12. Missing volunteer registrations

- **Symptom:** a known signup does not appear in the Helpers column.
- **Cause:** the Teamup node's event options/limit truncated signups, or the
  signup was added after the last workflow execution (the page is generated
  per request, so this is rare), or the name contains `;` which is the
  helper separator.
- **Verification:** check the same event in the Teamup calendar UI; inspect
  the raw API response via the Teamup node's Execute Step.
- **Solution:** raise the node `limit`; note that helper names containing
  semicolons will be split — rename the entry or accept the split.

### 13. Unexpected HTML output

- **Symptom:** garbled page, or visible tags like `&lt;script&gt;`.
- **Cause:** visible escaped tags are **correct behavior** — injection
  payloads render as literal text. Genuine garbling usually means a modified
  Code node or wrong charset.
- **Verification:** `node tests/test-workflow-xss.js`; check the response
  header says `charset=utf-8`.
- **Solution:** restore the shipped Code node from the workflow export if it
  was modified; keep `escapeHtml()` on every Teamup-derived value in any
  future edit.

### 14. Incorrect configuration

- **Symptom:** "Placeholder Not Replaced" message, or nothing loads.
- **Cause:** `config.js` missing (→ "Missing Configuration") or still
  contains `YOUR-N8N-DOMAIN` (→ "Placeholder Not Replaced").
- **Verification:** `cat frontend/config.js`.
- **Solution:** `cp config.example.js config.js`, set the real production
  URL, never commit the file (git-ignored).

### 15. Access denied by proxy or gateway

- **Symptom:** 403 from your reverse proxy/CDN in front of n8n.
- **Cause:** path rules, IP allowlists, or WAF rules blocking
  `/webhook/...`.
- **Verification:** `curl -sI <url>` — a 403 with proxy branding identifies
  the layer.
- **Solution:** allow the webhook path at the proxy. If you added auth there
  (recommended), configure the frontend/proxy session accordingly (#10) —
  do not open the path anonymously if the data is personal.