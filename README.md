# n8n-teamup-volunteer-overview

Volunteer overview for Teamup calendars built with n8n.  
This project reads calendar and event data via the **Teamup API using the official Teamup node in n8n**, aggregates volunteer registrations, groups them by event date, and generates a structured overview to improve planning for community and club events.

## Status

Stable – used in a real-world setup

---

## Problem

Teamup calendars are well suited for scheduling events, but they do not provide a consolidated overview of volunteer or helper registrations across events and days.

For community and club events, this makes planning difficult, as organizers need a quick way to see:
- which events take place on which days
- how many volunteers are registered per event
- where additional helpers may be needed

---

## Solution

This project extends Teamup using an **n8n workflow with the Teamup API**:

- Uses the **Teamup node in n8n** to query calendar and event entries
- Extracts relevant event and participation data
- Normalizes and aggregates volunteer registrations
- Groups helpers by event and date
- Generates a structured overview for planning purposes

The result is a consolidated volunteer overview that is not available natively in Teamup.

---

## Workflow Overview

1. **Teamup Node (API Query)**  
   Reads calendar and event entries directly from Teamup via the provided API.

2. **Data Filtering & Normalization**  
   Relevant fields such as event date, title, and volunteer registrations are extracted and cleaned.

3. **Aggregation Logic**  
   Events and registrations are grouped by day and event.

4. **JavaScript Code Node**  
   Builds a structured table (e.g. HTML or JSON output) representing the complete volunteer overview.

---

## Technologies Used

- **n8n** (workflow automation)
- **Teamup API**
- **n8n Teamup Node**
- **JavaScript** (n8n Code Node)

---

## Repository Structure

```
n8n-teamup-volunteer-overview/
├── n8n-workflow/
│   └── teamup-volunteer-overview.json   # sanitized n8n workflow (import into your instance)
├── frontend/
│   ├── index.html                      # iframe-based overview page
│   └── config.example.js               # copy to config.js and set your webhook URL
├── examples/
│   ├── sample-response.html            # synthetic demo output (demo mode, ?demo=1)
│   └── sample-response.json            # response contract documentation
├── tests/
│   ├── test-workflow-xss.js            # automated regression suite (no dependencies)
│   ├── n8n-runtime-test-workflow.json  # isolated n8n test workflow (optional runtime validation)
│   └── README.md                       # how to run the tests
├── docs/
│   └── FRONTEND_SETUP.md               # setup, hosting, troubleshooting, security notes
├── .gitignore
├── README.md
└── LICENSE
```

---

## Usage

1. Import `n8n-workflow/teamup-volunteer-overview.json` into your n8n instance.
2. Configure the Teamup node with your API credentials and subcalendar IDs
   (replace the `YOUR_SUBCALENDAR_ID` placeholders).
3. Activate the workflow and copy the webhook URL.
4. Configure the frontend: `cp frontend/config.example.js frontend/config.js`
   and set your webhook URL — see [docs/FRONTEND_SETUP.md](docs/FRONTEND_SETUP.md).
5. Open `frontend/index.html` (or `?demo=1` for a synthetic preview without n8n).

---

## Tests

Automated regression tests (workflow hygiene, XSS escaping, unchanged business
logic, bundled artifacts) run without any dependencies:

```bash
node tests/test-workflow-xss.js
```

For an optional end-to-end check inside a local n8n instance, import
`tests/n8n-runtime-test-workflow.json` — see [tests/README.md](tests/README.md).

---

## Notes

- All example data is anonymized.
- No real calendars, event names, or API credentials are included.
- The project is intended as a reusable reference for Teamup-related automation tasks.

---

## Motivation

This project started as a real-world automation to close a functional gap in Teamup calendars.  
It demonstrates how **low-code automation with n8n**, combined with **custom JavaScript logic**, can be used to extend existing SaaS tools in a pragmatic and maintainable way.

---

## License

MIT License
