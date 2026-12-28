# Security and Privacy

Separates the security controls that are **implemented in this repository**
from the controls that **you must add for a production deployment**. Every
"implemented" claim below was verified against the actual workflow export and
frontend files.

> This project is **not fully secure out of the box** for personal data.
> The production webhook is unauthenticated by default; see
> [The webhook URL is not a security boundary](#the-webhook-url-is-not-a-security-boundary).

---

## Implemented security controls (verified)

### 1. HTML escaping in both Code nodes (XSS prevention)

The workflow previously interpolated Teamup-derived strings directly into
HTML. The fix — verified present in **both** `Code in JavaScript` and
`Code in JavaScript1` — defines:

```js
const escapeHtml = v =>
  String(v)
    .replace(/&/g, "&amp;")   // & first — prevents double-escaping
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
```

- **Which values are escaped:** every value originating from Teamup — event
  titles (`Name`), helper names (`Helpers`), signup counts (`Signups`), and
  the date/time strings — plus all interpolated cell values (`escapeHtml(raw)`).
- **Which characters:** `&`, `<`, `>`, `"`, `'` (the five characters needed
  for HTML text and attribute contexts).
- **Why it is necessary:** Teamup calendar entries are user-editable input;
  without escaping, a malicious entry (e.g. `<script>…</script>` in an event
  title) would execute in the browser of every viewer of the overview.
- **Volunteer names:** escaped individually — the `Helpers` string is split
  on `;`, each name trimmed and escaped, then rejoined.
- **Line breaks:** the intentional `<br>` separators between helper names are
  added *after* escaping (`formatHelpers`), so they survive as real markup
  while user content stays inert.
- **Protected rendering context:** the HTML **text/content context** of the
  generated table page only.
- **Contexts needing additional validation:** escaping here does **not**
  protect other contexts — e.g. if you later embed values into URLs,
  JavaScript, or CSS contexts, or if you modify the Code node to output JSON,
  context-appropriate encoding is required. Escaping is not a substitute for
  input validation.
- **Verification:** `node tests/test-workflow-xss.js` executes both Code
  nodes in a sandbox (`node:vm`) with injection payloads and asserts the
  escaping; `tests/n8n-runtime-test-workflow.json` allows the same check
  inside a real n8n instance.

**Important:** HTML escaping protects the *rendered page* from malicious
calendar content. It does **not** authenticate callers, does **not** encrypt
data, and does **not** restrict *who* may read the overview.

### 2. Frontend XSS-safe rendering

`frontend/index.html` inserts all status/error text via `textContent` only
(never `innerHTML`), and remote content is isolated inside an iframe.
Verified by tests C3/C4 (no `innerHTML` usage for dynamic text, no
hardcoded webhook URL).

### 3. Credential isolation

- The workflow export contains **no credentials** (all 10 nodes have
  `credentials: null` — verified). The Teamup API key lives only in the n8n
  credential store.
- `frontend/config.example.js` contains placeholders only; the real
  `config.js` is git-ignored.
- No `.env` files, secrets, or instance metadata are shipped.

### 4. Synthetic-only example data

`examples/sample-response.html` and `.json` contain exclusively fictional
names ("Erika Mustermann", "Max Beispiel", "Solgar Testfall") and events.
Verified by the test suite (bundle-artifact checks).

---

## Recommended deployment controls (NOT implemented here)

These must be added by the operator for Variant B (production). None of them
exists in this repository.

### Authentication and authorization

- **The webhook URL is not authentication.** See the section below.
- Add authentication **in front of** the webhook: reverse-proxy auth
  (cookie-based basic auth, SSO/OIDC proxy) or the n8n Webhook node's
  built-in Basic/Header Auth. Prefer cookie-based methods — browser iframes
  cannot easily send custom headers.
- Enforce authorization (who may see volunteer data) at that same layer.
- **Never** place authentication secrets in frontend JavaScript — anything
  served to the browser is public.

### The webhook URL is not a security boundary

The current implementation uses the webhook URL as its only access control.
Verified: neither Webhook node defines any `authentication` parameter.
Implications:

- **URL secrecy is not authentication.** There is no identity, no session,
  no credential check — possession of the URL *is* access.
- **URLs leak through browser developer tools.** Every visitor sees the
  iframe's `src` in the network tab and page source.
- **URLs leak through logs.** Reverse proxies, CDNs, and n8n execution logs
  record request URLs.
- **Client-side JavaScript is inspectable.** `config.js` is readable by every
  visitor; the URL inside it cannot be kept secret from users.
- **CORS is not authentication.** Permissive CORS (n8n's default) exists to
  *allow* iframe embedding; it verifies nothing about the caller. Do not
  "secure" the webhook by tightening CORS — that neither authenticates nor
  protects non-browser callers.
- **HTTPS protects transport, not authorization.** It encrypts the request
  but every caller with the URL still gets the full response.
- **HTML escaping does not restrict access.** It protects the page from
  malicious *content*, not from unauthorized *readers*.

**Conclusion:** an obscure URL provides obfuscation only. For personal data
it is insufficient; deploy behind an authenticating proxy or gateway.

### Conceptual proxy architecture (not bundled — you must provide it)

```
Browser
   |
   v
Authenticated Application / Proxy     ← you add: login, authorization,
   |                                     rate limiting, data minimization
   v
Protected n8n Webhook                ← only reachable by the proxy
   |
   v
Teamup Data Processing               ← API key stays in n8n
```

A proxy/gateway can: authenticate users; enforce authorization; keep backend
credentials private; forward only approved requests; minimize exposed data
(e.g. serve a cached or filtered page); apply rate limiting. **No proxy is
included in this repository** — this is a deployment recommendation, not a
feature.

### Personal information and data minimization

- The production response contains **volunteer/helper names, event titles,
  dates, and signup counts**. Names and registration information may
  constitute **personal data** depending on jurisdiction and context.
- **Data minimization:** the workflow fetches entire events including all
  signup names. If helpers' names are not needed for your planning, consider
  modifying the `Helpers` mapping (e.g. count only) — that is a user change,
  not shipped here.
- Keep the workflow **Active** only as long as the overview is needed.
- Regenerate webhook IDs immediately if a URL leaks.

### Legal compliance

Technical safeguards (escaping, credential isolation, HTTPS) **do not by
themselves establish GDPR or any other legal compliance**. Compliance depends
on lawful basis, consent/information duties, data processing agreements,
retention, and hosting location — consult qualified advice for your situation.
No compliance claims are made for this project.

### Logging considerations

- n8n execution logs may contain workflow input/output; webhook request URLs
  (including the path) appear in proxy/server access logs.
- If volunteer data flows through the workflow, treat n8n execution data and
  proxy logs as potentially containing personal data; restrict log access and
  retention accordingly.

### Secret management

- Teamup API key: n8n credential store only; rotate in Teamup if exposed.
- Webhook URL: treat as a secret for production; store in the git-ignored
  `frontend/config.js`; never in repositories, tickets, or chat logs.

---

## Scenario comparison

| | Variant A: Public demo | Variant B: Production |
|---|---|---|
| Private webhook required | no | yes |
| Credentials required | none | Teamup API key (n8n-side) |
| Data | synthetic only (verified) | real volunteer names — personal data |
| Authentication | not applicable | **required** — add proxy/gateway auth |
| Public hosting suitability | suitable (no personal data) | only with access controls |