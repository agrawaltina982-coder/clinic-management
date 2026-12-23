# Mini Clinic Management System

A full-stack clinic booking system with role-based access for admins, doctors, and patients. It prevents double-booking at both the API layer and the database layer.

**Stack:** React (Vite) · Tailwind CSS · Node.js · Express · MongoDB (Mongoose) · JWT · bcryptjs · Zod

## Features by module

| # | Module | What it covers |
|---|--------|----------------|
| 1 | Authentication | Register, login, logout, refresh tokens, bcrypt hashing, role guards on API and React routes |
| 2 | Doctor management | Add, edit, activate/deactivate, delete, department, specialization, fees, weekly availability |
| 3 | Patient management | Self-registration, profile (contact, date of birth, gender), admin search, doctor access to own patients |
| 4 | Appointments | Browse doctors, slot picker with booked slots disabled, booking, history, cancellation, doctor approve/reject |
| 5 | Consultations | Notes, diagnosis, demo prescriptions with disclaimer, completion |
| 6 | Admin dashboard | Totals, pending and completed counts, recent appointments with status badges and filters |

## Double-booking prevention

Two patients can never hold the same doctor at the same date and time.

1. **Service layer** (`backend/src/services/appointmentService.js`): checks the slot is in the doctor's availability, has not passed, and that the patient has no other active booking at that time.
2. **Database layer**: the `appointments` collection has a unique partial index on `{ doctorId, appointmentDate, appointmentTime }`, filtered to `status` in `["pending", "approved"]`. If two requests race, MongoDB rejects the second insert with error 11000, which the API returns as `409 SLOT_ALREADY_BOOKED`.

Rejected, cancelled, and completed bookings drop out of the index, which frees the slot automatically.

## Project structure

```
clinic-management/
├── backend/
│   ├── src/
│   │   ├── app.js, server.js
│   │   ├── config/        env.js, db.js (index sync on startup)
│   │   ├── models/        User, Doctor, Patient, Appointment, Consultation
│   │   ├── middleware/    auth.js, rbac.js, validate.js, errorHandler.js
│   │   ├── validators/    schemas.js (Zod)
│   │   ├── services/      appointmentService.js, profileService.js
│   │   ├── controllers/   auth, doctor, patient, appointment, consultation, dashboard
│   │   ├── routes/        index.js
│   │   ├── seed/          seed.js
│   │   └── utils/         AppError, asyncHandler, time helpers
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/           axios client (token attach, refresh, auto-logout), service wrappers
│   │   ├── context/       AuthContext
│   │   ├── components/    RouteGuard, AppLayout, SlotPicker, StatusBadge, skeletons, empty states
│   │   └── pages/         auth/, admin/, doctor/, patient/
│   ├── .env.example
│   └── package.json
├── docs/API.md
├── postman/               collection + environment
├── .gitignore
└── README.md
```

## Architecture

```
React SPA  ──(Axios + Bearer token)──▶  Express API  ──▶  MongoDB
   │                                      │
   ├─ role guards                         ├─ authenticate (loads user from DB)
   ├─ token refresh on 401                ├─ authorize(role)
   └─ error toasts                        ├─ Zod validation
                                          ├─ controllers → services → models
                                          └─ global error handler
```

The API loads the user on every request, so deactivating an account takes effect immediately, even while its token is still valid.

## Roles

| Role | Access |
|------|--------|
| Admin | Doctors (CRUD), patients (list), all appointments, dashboard |
| Doctor | Own appointments, approve/reject, complete, write consultations |
| Patient | Own profile, browse doctors and slots, book, cancel, view own consultations |

## Setup

### Prerequisites
- Node.js 18.17 or newer (tested on 24.x)
- MongoDB: either a free MongoDB Atlas cluster, or a local server

### 1. Backend

```bash
cd backend
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm install
```

Edit `.env`:

| Variable | Example | Purpose |
|----------|---------|---------|
| `PORT` | `5000` | API port |
| `NODE_ENV` | `development` | Set to `production` when deployed |
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/clinic_management?appName=Cluster0` | Database connection |
| `JWT_ACCESS_SECRET` | 48+ random characters | Signs access tokens |
| `JWT_REFRESH_SECRET` | a different 48+ random characters | Signs refresh tokens |
| `JWT_ACCESS_EXPIRES` | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES` | `7d` | Refresh token lifetime |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed frontend origin (CORS) |

Generate secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Seed the demo data (safe to rerun) and start:
```bash
npm run seed
npm run dev
```

Expected output:
```
MongoDB connected: clinic_management
API listening on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. `VITE_API_URL` must point at the API (default `http://localhost:5000/api`). Vite reads `.env` only at startup, so restart it after editing.

### Demo credentials

Seeded by `npm run seed`. The login page shows these in development builds.

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@clinic.local` | `Admin@123` |
| Doctor (Cardiology) | `dr.asha.menon@clinic.local` | `Doctor@123` |
| Doctor (Dermatology) | `dr.rahul.verma@clinic.local` | `Doctor@123` |
| Doctor (General Medicine) | `dr.neha.kulkarni@clinic.local` | `Doctor@123` |
| Patient | `priya.sharma@example.com` | `Patient@123` |
| Patient | `arjun.patil@example.com` | `Patient@123` |

These accounts exist for evaluation only. Do not deploy with them.

### Using a local database instead of Atlas

If Atlas isn't reachable, run a local MongoDB and set:
```
MONGODB_URI=mongodb://127.0.0.1:27017/clinic_management
```
The application code is identical; only the connection string changes.

## Testing

### Postman

1. Import `postman/clinic-management.postman_collection.json`.
2. Import `postman/clinic-management.postman_environment.json` and select **Mini Clinic - Local**.
3. Run the collection in order using the Collection Runner. Logins save tokens into the environment, so later requests authenticate automatically.

The collection covers authentication, CRUD, role checks (403), validation (400), the double-booking conflicts (409), approval, and consultations.

### Quick smoke test (PowerShell)

```powershell
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/login -ContentType "application/json" -Body '{"email":"admin@clinic.local","password":"Admin@123"}'
```

## Troubleshooting

| Symptom | Cause and fix |
|---------|---------------|
| `bad auth : authentication failed` | Username or password in `MONGODB_URI` is wrong. Recreate the user in Atlas under Database Access, or use a password with only letters and numbers. |
| `querySrv EREFUSED` or `ENOTFOUND` | Host name in `MONGODB_URI` is wrong. Copy the exact string from Atlas Connect. |
| `Could not connect to any servers` | Your current IP is not on Atlas Network Access. Add it and wait about a minute. |
| `Missing required environment variables` | `.env` is missing a variable or has a typo in its name. |
| `Cannot reach the server` on login | The API isn't running, or the frontend's `VITE_API_URL` is wrong. Check `http://localhost:5000/api/health`. |
| CORS error in the browser console | `CLIENT_ORIGIN` doesn't match the frontend address. Restart the backend after changing it. |
| Blank page after login | Hard refresh with Ctrl+F5 to clear stale frontend assets. |
| Local MongoDB data missing after restart | An in-memory database is used during development. Run `npm run seed` again. |

## Deployment

**Database:** MongoDB Atlas. Under Network Access, allow your host's IP range or `0.0.0.0/0` for the demo.

**Backend (Render or Railway):**
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: the same as `.env`, with `NODE_ENV=production` and `CLIENT_ORIGIN` set to your frontend URL
- Run the seed once from a shell (`npm run seed`) if you want demo data, then remove the demo accounts before real use. The seed refuses to run in production unless you change that check.

**Frontend (Vercel or Netlify):**
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://<your-backend-host>/api`
- Set `VITE_SHOW_DEMO` to `false` (or leave it unset) so the demo panel is hidden.

After deploying, set the backend's `CLIENT_ORIGIN` to the exact frontend URL, including `https://`.

## Screenshot checklist

Capture these for the report:

1. Login page with the demo credentials panel
2. Admin dashboard with stat cards and recent appointments
3. Doctors page with the add-doctor form open
4. Patients list with a search applied
5. Appointments page filtered to `pending`
6. Patient booking page with a doctor selected and some slots greyed out as booked
7. Booking error message `This slot was just booked`
8. Doctor appointments page with the Approve button
9. Consultation workspace with notes and a prescription
10. Postman run showing the 409 and 403 tests passing

## Known limitations

- Tokens are stored in `localStorage`. An httpOnly cookie is the safer production choice.
- Logout is client-side only, because the tokens are stateless. A revoked refresh token stays valid until it expires.
- Doctor availability uses one slot list for all selected weekdays.
- Demo prescriptions are sample data and are not medical advice.

## Submission notes

The core concurrency guarantee is the unique partial index on appointments, not the application check. The application check gives clear messages and early exits; the index guarantees correctness even under concurrent requests. Both paths are covered in the Postman collection.
