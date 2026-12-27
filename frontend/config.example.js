// Copy this file to `config.js` (same folder) and replace the
// placeholder values with your own:
//
//   cp config.example.js config.js
//
// Never commit a config.js containing your real webhook path.
// A webhook URL is not a secret by itself — do not treat hiding it
// as a security measure (see docs/FRONTEND_SETUP.md, Security).

window.APP_CONFIG = {
  // Full URL of your n8n production webhook, e.g.:
  // "https://your-n8n.example.com/webhook/teamup-volunteer-overview"
  webhookUrl: "https://YOUR-N8N-DOMAIN/webhook/YOUR-WEBHOOK-PATH",

  // Set to true (or open the page with ?demo=1) to load the bundled
  // synthetic sample instead of a live n8n webhook. No n8n instance needed.
  demoMode: false
};