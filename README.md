# PulseCRM

A sales CRM for small teams: customers, leads, deals, meetings and tasks in one place, with every
deal moving through five stages from first call to won.

![Sign-in page](docs/screenshots/sign-in.jpg)

## Features

- **Customers**: search, filter by status and open a full profile for each account.
- **Leads**: a drag-and-drop board through New, Contacted, Qualified, Proposal Sent, Won and Lost, or a table view.
- **Deals**: a pipeline with value and stage tracking.
- **Meetings and tasks**: scheduling, priorities and a task board.
- **Employees**: admins and managers add the team and set roles (Admin, Manager, Sales Rep).
- **Reports**: revenue, sales, lead conversion, customer growth and team performance, with CSV and PDF export.
- **Accounts**: sign-up, sign-in, and password reset with a one-time code.
- **Appearance**: dark and light themes, five accent colours, and an animated WebGL background
  that can be turned off. It respects reduced-motion settings.

| Dashboard | Reports |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Reports](docs/screenshots/reports.jpg) |

## Tech stack

| Part | Built with |
|---|---|
| Frontend | React 19, TanStack Start and Router, TypeScript, Vite, Tailwind CSS 4, Radix UI, Recharts, Framer Motion, WebGL2 |
| Backend | Java 17, Spring Boot 3.5 (Web, Security, Data JPA, Validation), JWT |
| Database | MySQL 8 |

## Run it locally

You need **Java 17+**, **Node.js 20.19+** and **MySQL 8** running on `localhost:3306`.

**1. Backend** (http://localhost:8080)

```powershell
cd backend
Copy-Item config\application.properties.example config\application.properties
```

Open `backend/config/application.properties` and enter your MySQL password and a random secret of
at least 32 characters. Git ignores this file. Then start the API:

```powershell
.\mvnw spring-boot:run
```

The `stellar_crm` database and its tables are created on first start.

**2. Frontend** (http://localhost:5173)

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and create an account. **The first account becomes the administrator.**

## Deploy

[DEPLOY.md](DEPLOY.md) explains how to put the API and MySQL on Railway and the website on Cloudflare,
and lists every setting the backend reads from environment variables.

## Security

- No passwords or secrets in the code: they come from environment variables, or from the
  git-ignored local file.
- Passwords are hashed with BCrypt, and sign-in uses signed tokens that expire after 24 hours.
- After 5 wrong passwords, sign-in for that email is locked for 15 minutes.
- Reset codes are random, expire after 10 minutes and allow 5 tries.
- In production, `REGISTRATION_OPEN=false` lets only the first account sign up; admins add everyone else.

## License

[MIT](LICENSE)
