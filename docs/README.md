# Documentation index

## Available

- **[INSTALLATION.md](INSTALLATION.md)** — installation guide with two
  paths: Path A (public demo, no setup) and Path B (production deployment),
  grouped by where each step is performed (Teamup / n8n / repository /
  hosting).
- **[CONFIGURATION.md](CONFIGURATION.md)** — configuration reference: every
  actual setting (Teamup credential, subcalendar IDs, date ranges, limits,
  webhook paths, `config.js` keys), with purpose, location, required/optional,
  example values, security implications, and verification. Includes demo vs.
  production split and documented limitations (hardcoded values, no filters).
- **[ARCHITECTURE.md](ARCHITECTURE.md)** — architecture reference for both
  usage scenarios: component responsibilities, data flow (retrieval →
  normalization → aggregation → HTML generation → response → rendering),
  security boundaries, where authentication belongs, and why the frontend
  must never contain private credentials.
- **[FRONTEND_SETUP.md](FRONTEND_SETUP.md)** — frontend guide: public demo
  mode (section 0), workflow import, Teamup configuration, webhook setup,
  hosting, troubleshooting, security review, and supported integration
  methods (including an explicitly unverified Jimdo Creator note).
- **[WEBHOOK_API.md](WEBHOOK_API.md)** — webhook API reference: endpoints,
  request parameters, the exact HTTP response contract (internal n8n item
  structure vs. actual HTML body), error handling, authentication and CORS
  considerations, and compatibility verification steps.
- **[SECURITY.md](SECURITY.md)** — security and privacy: implemented controls
  (verified) vs. recommended deployment controls (not bundled); why the
  webhook URL is not a security boundary; the HTML-escaping fix in detail;
  personal-data and data-minimization notes.
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** — symptom → cause →
  verification → solution for both usage scenarios (demo, production,
  proxy/gateway issues).
- **[../tests/README.md](../tests/README.md)** — how to run the dependency-free
  regression suite and the optional in-n8n runtime validation.

## Not planned as separate files

Content that is intentionally kept inline rather than duplicated:

- The machine-readable response contract remains in
  [examples/sample-response.json](../examples/sample-response.json);
  [FRONTEND_SETUP.md](FRONTEND_SETUP.md) §8–10 remains the compact
  troubleshooting/security summary referenced from the frontend itself.
- Contribution guidance lives in [../CONTRIBUTING.md](../CONTRIBUTING.md)
  (linked from the root README).