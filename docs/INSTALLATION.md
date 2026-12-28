# Installation Guide

This guide covers the two official installation paths:

- **[Path A: Public demo](#path-a-public-demo)** — no Teamup account, no
  n8n instance, no configuration. Synthetic data only.
- **[Path B: Production deployment](#path-b-production-deployment)** — real
  Teamup data via your own n8n instance.

---

## Path A: Public demo

### What you need

- Git (or a ZIP download) and any modern browser.
- That's it — no Node.js, no npm, no accounts.

### 1. Download the repository

```bash
git clone https://github.com/miodragsima/n8n-teamup-volunteer-overview.git
cd n8n-teamup-volunteer-overview
```

### 2. Required files

For the demo only these files matter:

| File | Role |
|---|---|
| `examples/sample-response.html` | The complete synthetic overview page (self-contained) |
| `frontend/index.html` | Frontend shell with demo mode |
| `frontend/config.example.js` | Optional — copy to `config.js` if you want demo mode without `?demo=1` |

### 3. Start locally

**Simplest option — open the sample directly:**

```bash
xdg-open examples/sample-response.html   # Linux
open examples/sample-response.html       # macOS
start examples/sample-response.html      # Windows
```

The sample is a fully self-contained HTML document (no scripts, no external
resources), so opening it via `file://` works.

**Option B — via the frontend shell (`?demo=1`):**

Do **not** rely on `file://` for this: the frontend loads
`../examples/sample-response.html` into an iframe, and browsers apply
stricter same-origin rules to `file://` URLs, which can block the embed.
Use a local HTTP server instead:

```bash
cd n8n-teamup-volunteer-overview
python3 -m http.server 8080
# or: npx serve -l 8080 .
```

Then open **http://localhost:8080/frontend/index.html?demo=1**.

> A local HTTP server **is required** for the `?demo=1` frontend mode.
> It is **not required** for viewing `examples/sample-response.html` alone.

### 4. Expected output

A styled table titled "📅 Overview - Community Work" with the columns
📅 Date, ⏰ Time, 📌 Event, 👥 Signups, 🙋 Helpers, filled with **fictional**
data (e.g. "Sample Event Day A", "Erika Mustermann"). Opening the frontend
without `?demo=1` and without a `config.js` shows a "Missing Configuration"
message instead — that is expected behavior, not an error.

### 5. Public hosting considerations

The demo output contains no personal information and is safe to host
publicly. Any static host works (GitHub Pages, Netlify, nginx, Coolify):

- Upload `examples/sample-response.html`, **or**
- Upload the whole repo layout and keep the relative path
  `frontend/` ↔ `examples/` intact (demo mode uses `../examples/...`).

No environment variables, secrets, or server-side components are involved.

---

## Path B: Production deployment

Actions are grouped by where you perform them. ⚠️ marks steps that could
not be verified in this repository's environment and should be double-checked
against your n8n/Teamup versions.

### In Teamup

1. Open your calendar's **API access** settings and generate/copy an **API key**.
   *Expected result:* an API key string (treat it as a secret).
2. Note the **numeric subcalendar ID(s)** for the events you want to display
   (visible in the calendar URL and API settings).
   *Expected result:* one or more numeric IDs.

### In n8n

3. Import the workflow: **Workflows → Import from File** →
   `n8n-workflow/teamup-volunteer-overview.json`.
   *Expected result:* workflow "Teamup Volunteer Overview" with **10 nodes**
   in two parallel chains.
4. Add the credential: **Credentials → Add Credential → Teamup API**, paste
   your API key.
   *Expected result:* credential saved (it is **not** part of the export).
5. Assign the credential to both Teamup nodes (**Get many events** and
   **Get many events1**). ⚠️ *Unverified:* the exact credential-picker UI can
   differ between n8n versions.
6. Replace `YOUR_SUBCALENDAR_ID` in both Teamup nodes with your numeric
   subcalendar ID(s).
7. Review the baked-in defaults and adjust if needed (see
   [CONFIGURATION.md](CONFIGURATION.md)): date ranges (from 2027-01-01),
   event limits (200 and 100), webhook paths
   (`teamup-volunteer-overview`, `teamup-volunteer-overview-2`).
8. Activate the workflow and copy the **Production URL** of the first Webhook
   node.
   *Expected result:* a URL like `https://your-n8n.example.com/webhook/teamup-volunteer-overview`.
9. Initial execution check: open the production URL directly in a browser.
   *Expected result:* a rendered HTML table (`Content-Type: text/html`).
   Empty table ⇒ wrong subcalendar ID or no events in range — not a frontend
   problem.

### In the local repository

10. Create the frontend config:

    ```bash
    cd frontend
    cp config.example.js config.js
    ```

    Edit `config.js`:

    ```js
    window.APP_CONFIG = {
      webhookUrl: "https://your-n8n.example.com/webhook/teamup-volunteer-overview",
      demoMode: false
    };
    ```

    Never commit `config.js` — it is git-ignored.

### In the website hosting environment

11. Upload `frontend/index.html` and `frontend/config.js`. If you also want
    demo mode on the live site, keep `examples/sample-response.html`
    reachable at the sibling path (`../examples/`) or adjust the path in
    `index.html`.
12. Open the hosted page.
    *Expected result:* the live overview loads inside the iframe. On failure
    the page shows a specific status message (Network Error / No Response /
    Empty Response) — see
    [FRONTEND_SETUP.md](FRONTEND_SETUP.md) §8 for troubleshooting.

### Security reminder

The production webhook returns volunteer names. The URL is the only built-in
access control and is **not** sufficient protection for personal data on its
own — add authentication (reverse-proxy auth or the Webhook node's built-in
auth options) if the data is sensitive. See
[ARCHITECTURE.md](ARCHITECTURE.md) and
[FRONTEND_SETUP.md](FRONTEND_SETUP.md) §9–10.