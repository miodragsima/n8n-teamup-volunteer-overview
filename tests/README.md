# Testing

## Automated tests

### Regression suite (dependency-free)

```bash
node tests/test-workflow-xss.js
```

- **Command:** run from the repository root (paths resolve relative to the
  test file, so any directory works).
- **Dependencies:** none. Requires Node.js ≥ 16 only.
- **Expected result:** `ALL TESTS PASSED — 54 passed, 0 failed` and exit
  code 0.

**Actual test inventory (verified — 54 tests):**

| Group | IDs | Count | Covers |
|---|---|---|---|
| Workflow export hygiene | W1–W8 | 8 | valid JSON, exactly 10 nodes, no embedded credentials, no instance metadata, `YOUR_SUBCALENDAR_ID` placeholders intact, generic webhook paths, both Code nodes contain `escapeHtml`, connections consistent |
| Code node execution (×2 nodes) | E0–E17 | 36 | sandbox execution (`node:vm`), XSS payload escaping (`<script>`, `<img onerror>`, quotes, `&`-first ordering, no double-escaping), `<br>` helper joins intact, benign content preserved, signup formatting, single balanced table, 5 header cells, one row per item, 5 cells per row, doctype/head/body present, date-grouping alternation |
| Bundled sample artifacts | S1–S5 | 5 | `sample-response.html` balanced tags, no inline `<script>`, synthetic names only, doctype declared; `sample-response.json` valid |
| Frontend files | C1–C4 | 4 | `config.example.js` placeholders only + valid syntax; `index.html` uses `textContent` (no `innerHTML`), no hardcoded webhook URL |

> **Note on earlier reports:** some development-session reports mentioned
> "38 unit tests, 8 browser XSS tests, 15 frontend regression tests". Those
> numbers do **not** correspond to anything in this repository. The only
> automated suite shipped here is the 54-test suite above. No external or
> temporary test scripts are included.

## Manual tests (not automated — perform yourself)

### 1. Public demo verification (Variant A)

1. `python3 -m http.server 8080` from the repository root.
2. Open `http://localhost:8080/frontend/index.html?demo=1`.
3. Expect: the synthetic sample table renders inside the iframe, no console
   errors, no network requests to any external host.

### 2. Workflow import verification (Variant B, scratch n8n only)

1. Import `n8n-workflow/teamup-volunteer-overview.json` via
   **Workflows → Import from File**.
2. Expect: 10 nodes, two parallel chains, no credentials pre-assigned,
   `YOUR_SUBCALENDAR_ID` placeholders visible in both Teamup nodes.
3. **Never import into a production instance with live data just to test.**

### 3. Frontend verification (Variant B, after your own setup)

1. `cp config.example.js config.js`, set your production webhook URL.
2. Serve `frontend/` over HTTP and open `index.html`.
3. Expect: your real overview renders; DevTools shows exactly one request to
   your webhook URL.

### 4. Webhook contract verification

1. `curl -sI <your-production-url>` → `200`,
   `Content-Type: text/html; charset=utf-8`.
2. `curl -s <your-production-url> | head -c 100` → starts with
   `<!DOCTYPE html>`.
3. Compare structure with `examples/sample-response.json`.

## Not yet verified (from this repository state)

- **n8n runtime validation of
  `n8n-runtime-test-workflow.json`.** The workflow file is bundled and its
  structure is checked indirectly (the production Code node copy inside it is
  byte-identical, asserted by the automated suite), but the end-to-end run —
  import into a live n8n, activate, request the webhook, confirm payloads are
  inert in a real browser — has **not** been performed against the current
  repository state and must be done by you on a scratch instance. An earlier
  development session reported a successful run on a local n8n instance with
  synthetic data; that run is not reproducible from the repository and is
  therefore not claimed here.
- **Jimdo Creator (and other website-builder) integration** — see
  `docs/FRONTEND_SETUP.md` §11; explicitly unverified.
- **Production deployment behavior** (reverse proxy, TLS, auth layer) —
  deployment-specific; see `docs/INSTALLATION.md` Path B.

### Optional runtime XSS test procedure (when you do verify)

1. Start a local/scratch n8n (`npx n8n` or Docker) with a throwaway database.
2. **Workflows → Import from File** → `tests/n8n-runtime-test-workflow.json`.
3. Activate it and open `http://localhost:5678/webhook/xss-runtime-test`.
4. In the browser (DevTools console): `window.__xssA` … `window.__xssD` must
   be `undefined` (no payload executed); payload texts visible as literal
   text; table renders 3 rows × 5 columns.
5. Optional API check:
   `curl -s http://localhost:5678/webhook/xss-runtime-test | grep -c '&lt;script&gt;'`
   → positive count;
   `curl -s ... | grep -c '<script>globalThis'` → `0`.

No Teamup credentials are required — this test workflow never calls the
Teamup API.