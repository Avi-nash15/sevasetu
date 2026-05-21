# SevaSetu - Local Service Booking System

SevaSetu is a responsive HTML, CSS and JavaScript project for society residents. A resident can book nearby helpers for daily problems like plumbing, gas leak, sanitation, carpentry, electricity and cleaning.

## How to Run

Open `index.html` in any modern browser.

If the browser blocks JSON loading from local files, run with a simple local server from this folder:

```bash
npx serve .
```

## Main Features

- Resident and helper login
- New resident/helper registration
- Resident service booking form with validation
- Nearby helper auto-assignment based on skill, availability, rating and distance
- Request tracking with Pending, Accepted, Completed and Cancelled status
- Service date and preferred time tracking
- Role-based dashboard with real data for logged-in resident/helper
- Search and filters by status/category
- Dashboard analytics for active, completed and emergency requests
- JSON seed database with localStorage persistence
- Export current JSON database
- Fully responsive UI for mobile and desktop

## Tech Stack

- HTML5
- CSS3
- JavaScript
- JSON database
- Browser localStorage for runtime persistence

## Viva Explanation

This project solves a real society problem. Residents do not need to search manually for a plumber, gas repair helper, sanitation worker or carpenter. They can submit the problem from home. The system stores the request in JSON format, finds an available helper with matching skills, and allows status tracking until the work is completed.

The JSON file works as the initial database. JavaScript loads it, then stores updates in localStorage so that new bookings and status changes remain saved in the browser.

## Demo Login

Resident account:

```text
Phone: 9876501234
Password: 1234
```

Helper account:

```text
Phone: 9811122233
Password: 1234
```

Residents can book services and track their own requests. Helpers can see matching nearby jobs, accept work, and mark the job completed.
