# Job Portal Management System

A web application that connects job seekers, employers and an administrator.

**Live demo:** https://job-portal-ts4j.onrender.com
(Hosted on Render's free plan. The first load can take up to a minute while the server wakes up, and data you create may be reset when the server restarts.)

## Tech stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Database: SQLite (Node.js built-in `node:sqlite`)
- Security: bcrypt password hashing, JWT authentication, role-based access control
- Hosting: GitHub (source code) and Render (live demo)

## How to run locally
1. Install Node.js 22.13 or newer.
2. Open a terminal in the `backend` folder and run: `npm install`
3. Copy `backend/.env.example` to `backend/.env` and set `JWT_SECRET` to any long random text.
4. Start the server: `npm run dev`
5. Open http://localhost:5000

On the first start with an empty database, the admin account and demo data are created automatically. You can also load them manually with `node utils/seed.js`.

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@test.com | admin123 (on the live demo, the password is set by the site owner) |
| Employer | hr@technova.com | demo123 |
| Job seeker | amit@demo.com | demo123 |

## Features
- Registration, login and profile management
- Job posting with search, filters, pagination, editing, closing and deleting
- Applications with resume upload (PDF/DOC/DOCX, max 2 MB) and status tracking
- Candidate management: shortlist, accept or reject with remarks
- Interview scheduling (online or in-person), rescheduling, cancelling and completion, with notifications
- Skill-based job recommendations
- Skill Match Score with skill-gap analysis, and applicants ranked by match
- In-app notifications
- Admin dashboard: reports, block/unblock and delete users, manage jobs and applications

## Project structure
- `backend/` - Express server, routes, controllers, middleware, database setup
- `frontend/` - HTML pages, CSS and JavaScript
- `backend/test.http` - API test requests (VS Code REST Client extension)

## Deployment
The app is deployed on Render as a Web Service.
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `JWT_SECRET`, `ADMIN_PASSWORD`, `NODE_VERSION=22`

Render's free plan has a temporary filesystem, so the database and uploaded resumes are reset on every restart or redeploy. The app re-creates the admin account and demo data automatically on start.

## Known limitations
- A blocked user's existing login token stays valid until it expires (1 day).
- No password reset or email verification.
- Skill matching is exact text matching.
- Interview times have no time zone handling, and there are no email reminders.
- On the free hosting plan, data is not permanent.

## Future improvements
- A hosted database such as PostgreSQL for permanent storage
- Email notifications and interview reminders
- Password reset
- A React frontend