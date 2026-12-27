# Tests

## 1. Automated unit/regression suite (no dependencies)

```bash
node tests/test-workflow-xss.js
```

Runs from the repository root (or any directory — paths are resolved relative
to this file). Requires only Node.js ≥ 16. Covers:

- **Workflow export hygiene** — valid JSON, 10 nodes, no embedded credentials,
  no instance metadata, `YOUR_SUBCALENDAR_ID` placeholders intact, generic
  webhook paths, connections consistent.
- **XSS escaping in both Code nodes** — the Code-node JavaScript is executed in
  a sandbox (`node:vm`) with synthetic Teamup rows containing injection
  payloads (`<script>`, `<img onerror>`, quote/ampersand payloads). Asserts
  payloads are escaped (`&lt;`, `&quot;`, `&#39;`, `&amp;`), that `&` is
  escaped first (no double-escaping), and that the intentional `<br>` helper
  separators survive.
- **Business logic unchanged** — date grouping alternation (`group-a`/`group-b`),
  one row per input item, 5 cells per row, signup-count formatting, and
  byte-identical tables between the two Code nodes.
- **Bundled artifacts** — `examples/sample-response.html` is well-formed and
  contains only synthetic names; `examples/sample-response.json` is valid;
  `frontend/config.example.js` contains placeholders only;
  `frontend/index.html` uses `textContent` (no `innerHTML`) and has no
  hardcoded webhook URL.

## 2. Optional: runtime validation inside n8n

`n8n-runtime-test-workflow.json` is an isolated test workflow you can import
into a **scratch/local** n8n instance (never production). It contains:

1. a Webhook trigger (`GET /webhook/xss-runtime-test`),
2. a **Synthetic Teamup Data** Code node producing rows in the real Edit Fields
   schema (`Datum`, `Zeit`, `Name`, `Angemeldet`, `Helfer`) **including XSS
   payloads**,
3. a byte-identical copy of the patched production `Code in JavaScript` node,
4. a Respond node with the production node's exact parameters
   (`text/html`, HTTP 200).

### Steps

1. Start a local n8n (e.g. `npx n8n` or a Docker container) with a throwaway database.
2. **Workflows → Import from File** → select `tests/n8n-runtime-test-workflow.json`.
3. Activate the workflow and open `http://localhost:5678/webhook/xss-runtime-test`.
4. Verify in the browser (DevTools console):
   - `window.__xssA` … `window.__xssD` are `undefined` (no payload executed),
   - the payload texts are visible as **literal text** inside the table,
   - the table renders 3 rows × 5 columns.
5. Optional API check:
   `curl -s http://localhost:5678/webhook/xss-runtime-test | grep -c '&lt;script&gt;'`
   should return a positive count, and
   `curl -s ... | grep -c '<script>globalThis'` should return `0`.

No Teamup credentials are required — the workflow never calls the Teamup API.

> This validation was performed against n8n 1.123.112 (local instance, synthetic
> data): workflow import, webhook response (`Content-Type: text/html`), and
> browser rendering all passed with payloads inert.