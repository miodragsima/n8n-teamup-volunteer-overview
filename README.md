# n8n-teamup-volunteer-overview
Volunteer overview for Teamup calendars built with n8n. Aggregates event registrations via webhooks, groups volunteers by event date, and generates a structured overview to improve planning for community events and volunteer coordination.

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

n8n-teamup-volunteer-overview/
├── n8n-workflow/
│   └── teamup-volunteer-overview.json
├── code/
│   └── buildTable.js
├── docs/
│   └── example-output.png
├── README.md
└── LICENSE

---

## Usage

1. Import the workflow JSON into your n8n instance.
2. Configure the Teamup node with your API credentials.
3. Adjust calendar IDs, event filters, or aggregation logic if required.
4. Use the generated output in a frontend, dashboard, or internal planning view.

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
