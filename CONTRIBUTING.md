# Contributing

Thanks for your interest in improving this project. This is a small
documentation-and-automation repository; keep contributions focused.

## Development workflow

1. Fork and create a branch from `main` (e.g. `docs/fix-webhook-example`,
   `fix/code-node-escaping`).
2. Make your change. Keep documentation and code changes in separate commits
   where practical.
3. Run the test suite (below) — it must pass.
4. Open a pull request describing **what** changed and **why**, and listing
   any manual verification you performed.

## Coding style

- JavaScript: plain ES2020+, no build step, no external dependencies.
  Match the existing style (2-space indent, template literals for HTML).
- Workflow JSON: edit `n8n-workflow/teamup-volunteer-overview.json` only
  through n8n's export if possible; keep the file valid JSON and avoid
  reformatting untouched nodes.
- HTML/CSS: keep the iframe-embedding architecture; dynamic text on the
  frontend page must use `textContent`, never `innerHTML`.

## Documentation language

All documentation, code comments, and commit messages are in **English**.
German user-facing UI strings (if any are introduced deliberately) must be
called out in the PR description.

## Testing requirements

```bash
node tests/test-workflow-xss.js
```

- 54 automated tests, no dependencies (Node.js ≥ 16).
- Any change to the Code nodes, workflow export, frontend, or example data
  must keep all tests green.
- If you change behavior intentionally, update the tests in the same PR.
- See `tests/README.md` for manual verification procedures (demo, import,
  webhook contract) that automated tests cannot cover.

## Security reporting

Do **not** open a public issue for security vulnerabilities. Contact the
repository owner directly. Never include real credentials, real webhook URLs,
or volunteer personal data in issues, PRs, or logs.

## Pull request expectations

- Example/demo data must remain **synthetic** (fictional names only).
- No real credentials, instance metadata, or production webhook URLs.
- No new runtime dependencies without discussion.
- Don't reformat or reorder unrelated workflow nodes.
- Keep the two usage scenarios (public demo / production) consistent across
  `README.md` and `docs/`.

## License

By contributing, you agree that your contributions are licensed under the
project's MIT license.