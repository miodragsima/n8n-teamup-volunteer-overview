# Webhook API Reference

Documents the HTTP contract of the n8n webhooks in
`n8n-workflow/teamup-volunteer-overview.json`, verified against the actual
node configuration.

---

## Endpoints

| Chain | Webhook node | Path (default) | Method |
|---|---|---|---|
| 1 (frontend default) | `Webhook1` | `teamup-volunteer-overview` | GET (n8n default — no `httpMethod` override in the export) |
| 2 (taller table) | `Webhook` | `teamup-volunteer-overview-2` | GET |

Full URL: `https://<your-n8n-domain>/webhook/<path>` (production URL of the
**active** workflow). The export ships generic paths; regenerate the webhook
IDs if you publish the workflow.

## Request parameters

**None.** The webhooks accept a plain `GET` with no path parameters, query
parameters, headers, or body. All behavior is determined by the node
configuration (subcalendar ID, date range, limit — see
[CONFIGURATION.md](CONFIGURATION.md)).

## Response contract

### Internal n8n representation vs. actual HTTP response

The Code node returns the n8n item structure:

```json
{ "json": { "html": "<!DOCTYPE html>…" } }
```

This is the **internal** item representation only. The Respond nodes are
configured with `respondWith: "text"` and `responseBody: "={{ $json.html }}"`,
so the **actual HTTP response body is the raw HTML string** — the `json`
wrapper and the `html` key do **not** appear in the HTTP response.

### Actual HTTP response (verified from node parameters)

| Aspect | Value |
|---|---|
| Status | `200` (`responseCode: 200`) |
| Content-Type | `text/html; charset=utf-8` (explicit response header) |
| Body | A complete HTML document: `<!DOCTYPE html>` … toolbar with the title "📅 Overview - Community Work" … a 5-column table (📅 Date, ⏰ Time, 📌 Event, 👥 Signups, 🙋 Helpers) … `</html>` |
| Other body types | **None.** No JSON, no error payloads, no partial responses are defined in the workflow |

### Synthetic example response

A minimal synthetic illustration (the real document contains the full inline
CSS and table — see `examples/sample-response.html` for a complete example):

```html
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><style>…</style></head>
<body>
<div class="toolbar"><div class="title">📅 Overview - Community Work</div></div>
<div class="table-wrapper">
  <table>
    <thead><tr><th>📅 Date</th><th>⏰ Time</th><th>📌 Event</th><th>👥 Signups</th><th>🙋 Helpers</th></tr></thead>
    <tbody>
      <tr class="group-a"><td>05.02.2027</td><td>09:00 – 12:00</td><td>Sample Event Day A</td><td class="signups">2/4</td><td class="helpers">Erika Mustermann<br>Max Beispiel</td></tr>
      <tr class="group-b"><td>12.02.2027</td><td>10:00 – 14:00</td><td>Sample Event B</td><td class="signups">1/4</td><td class="helpers">Solgar Testfall</td></tr>
    </tbody>
  </table>
</div>
</body>
</html>
```

The canonical, fully synthetic example is [`examples/sample-response.html`](../examples/sample-response.html);
the machine-readable contract is [`examples/sample-response.json`](../examples/sample-response.json).

## Expected behavior

- One `GET` → the workflow executes once and returns the rendered document.
- No events in range → HTTP 200 with a valid document containing an empty
  `<tbody>` (the Code node always builds a full page).
- Teamup API failure → n8n handles the error per its workflow settings; the
  Respond nodes are only reached on success, so the caller typically sees an
  n8n error response instead of the overview.

## Error handling

The workflow defines **no custom error responses**. The frontend therefore
handles failures on its side (`frontend/index.html`):

| Frontend state | Trigger |
|---|---|
| "Network Error" | iframe `error` event (URL unreachable, DNS, connection refused) |
| "No Response" | no iframe `load` within 15 000 ms |
| "Empty Response" | same-origin load with empty body and no `<table>` (only detectable for same-origin) |

Cross-origin empty/error bodies cannot be inspected by the frontend by
design (browser security); the iframe displays whatever the server returned.

## Authentication

**None configured.** Neither Webhook node has an `authentication` parameter —
requests are accepted unauthenticated. The URL itself is the only access
control, which is **not** sufficient for personal data. See
[SECURITY.md](SECURITY.md).

## CORS

n8n webhooks respond with permissive CORS headers by default, which is what
allows any static host to embed the URL in an iframe. No CORS configuration
exists in the workflow export. CORS governs *which sites may read the
response in a browser* — it is not access control (see
[SECURITY.md](SECURITY.md#what-the-webhook-url-is-not)).

## Verifying compatibility

1. `curl -sI <production-url>` → expect `200` and
   `Content-Type: text/html; charset=utf-8`.
2. `curl -s <production-url> | head -c 200` → expect `<!DOCTYPE html>`.
3. Open the URL in a browser → expect the styled table.
4. Compare structure against `examples/sample-response.json`
   (`bodyType: "html-document"`, columns, row schema).
5. For frontend changes, run `node tests/test-workflow-xss.js` — it asserts
   the Respond node parameters and the response contract.