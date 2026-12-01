# Job Portal Management System

A web application that connects job seekers, employers and an administrator.

## Tech stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Database: SQLite
- Security: bcrypt password hashing, JWT authentication, role-based access control

## How to run
1. Install Node.js (LTS version).
2. Open a terminal in the `backend` folder and run: `npm install`
3. Copy `backend/.env.example` to `backend/.env` and set `JWT_SECRET` to any long random text.
4. Load the admin account and demo data: `node utils/seed.js`
5. Start the server: `npm run dev`
6. Open http://localhost:5000

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@test.com | admin123 |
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

## Known limitations
- A blocked user's existing login token stays valid until it expires (1 day).
- No password reset or email verification.
- Skill matching is exact text matching.
- Interview times have no time zone handling, and there are no email reminders.