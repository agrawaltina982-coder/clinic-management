# Mini Clinic Management API

Base URL: `http://localhost:5000/api` (local) or your deployed backend URL plus `/api`.

All request and response bodies are JSON. Protected routes need an access token:

```
Authorization: Bearer <accessToken>
```

## Response format

Successful responses return `data` (single object or array) and, for lists, `pagination`:

```json
{ "data": [ ... ], "pagination": { "page": 1, "limit": 20, "total": 42 } }
```

Errors always use this shape:

```json
{ "error": { "code": "SLOT_ALREADY_BOOKED", "message": "This slot was just booked. Please choose another time.", "details": null } }
```

`details` appears only when there is extra information, such as validation failures.

## Roles

| Role    | Can do |
|---------|--------|
| admin   | Manage doctors, view all patients and appointments, change any appointment status, view dashboard |
| doctor  | View own appointments, approve/reject, complete/cancel, write consultations for own appointments |
| patient | Register, manage own profile, browse active doctors and slots, book, view and cancel own appointments |

## Error codes

| HTTP | Code | When |
|------|------|------|
| 400 | `VALIDATION_ERROR` | Request body or query fails validation (see `details`) |
| 400 | `INVALID_ID` | A path id is not a valid ObjectId |
| 400 | `INVALID_JSON` | Body is not valid JSON |
| 401 | `AUTH_REQUIRED` | No bearer token sent |
| 401 | `TOKEN_EXPIRED` | Access token expired (refresh and retry) |
| 401 | `INVALID_TOKEN` | Access token is malformed or signed with another secret |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password, or inactive account on login |
| 401 | `INVALID_REFRESH_TOKEN` | Refresh token invalid or expired |
| 401 | `ACCOUNT_INACTIVE` | Account deactivated or deleted after the token was issued |
| 403 | `FORBIDDEN` | Role or ownership check failed |
| 403 | `FORBIDDEN_TRANSITION` | Role may not set that appointment status |
| 403 | `PROFILE_MISSING` | Account has no linked patient or doctor profile |
| 404 | `ROUTE_NOT_FOUND` | Unknown URL |
| 404 | `DOCTOR_NOT_FOUND` / `PATIENT_NOT_FOUND` / `APPOINTMENT_NOT_FOUND` | Record does not exist or is not visible |
| 409 | `EMAIL_TAKEN` | Email already registered |
| 409 | `SLOT_ALREADY_BOOKED` | Another active booking holds that doctor slot |
| 409 | `PATIENT_DOUBLE_BOOKED` | The patient already has an active booking at that date and time |
| 409 | `INVALID_TRANSITION` | Status change not allowed from the current status |
| 409 | `STATUS_CONFLICT` | Appointment changed since it was read; refresh and retry |
| 409 | `CONSULTATION_NOT_ALLOWED` | Consultation written for an appointment that is not approved or completed |
| 409 | `DOCTOR_HAS_ACTIVE_APPOINTMENTS` | Doctor cannot be deleted while upcoming bookings exist |
| 422 | `SLOT_NOT_IN_AVAILABILITY` | Doctor does not work at that weekday or time |
| 422 | `SLOT_IN_PAST` | Requested date and time has passed |
| 500 | `INTERNAL_ERROR` | Unexpected server error (message is hidden in production) |

## Appointment status rules

```
pending  -> approved, rejected, cancelled
approved -> completed, cancelled
rejected, cancelled, completed -> (terminal)
```

Rejected, cancelled, and completed appointments release their slot, so another patient can book it.

Who may set which status:

| Role | Allowed target statuses |
|------|--------------------------|
| admin | any allowed transition |
| doctor | approved, rejected, completed, cancelled (own appointments only) |
| patient | cancelled (own appointments only) |

---

## Auth

### POST /auth/register
Public. Creates a patient account and profile.

Request:
```json
{
  "fullName": "Priya Sharma",
  "email": "priya@example.com",
  "password": "Patient@123",
  "phone": "+15550101",
  "address": "12 Lake View Road",
  "dateOfBirth": "1994-06-14",
  "gender": "female"
}
```

Response `201`: `{ accessToken, refreshToken, user, profile }`

### POST /auth/login
Public.

Request: `{ "email": "admin@clinic.local", "password": "Admin@123" }`

Response `200`: `{ accessToken, refreshToken, user, profile }`. `profile` is the patient or doctor record, or `null` for admins.

### POST /auth/refresh
Public. Exchanges a refresh token for a new pair.

Request: `{ "refreshToken": "..." }`

Response `200`: `{ accessToken, refreshToken }`

### POST /auth/logout
Returns `200`. Tokens are stateless, so the client discards them.

### GET /auth/me
Any authenticated user. Returns `{ user, profile }`.

---

## Doctors

### GET /doctors
Any authenticated user. Patients see only active doctors. Admins may filter.

Query: `department`, `search`, `active` (`true` or `false`, admin only)

Response `200`: `{ data: [doctor] }`

### GET /doctors/:id
Returns one doctor. Inactive doctors return `404` to non-admins.

### POST /doctors
Admin only. Creates the login account and doctor profile together.

Request:
```json
{
  "email": "dr.new@clinic.local",
  "password": "Doctor@123",
  "fullName": "Dr. New Doctor",
  "department": "Pediatrics",
  "specialization": "General Pediatrics",
  "consultationFee": 300,
  "availability": [
    { "day": "Mon", "slots": ["09:00 AM", "09:30 AM", "10:00 AM"] },
    { "day": "Wed", "slots": ["02:00 PM", "02:30 PM"] }
  ],
  "isActive": true
}
```

`day` is one of `Sun`, `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`. Each slot must look like `11:30 AM`. Each weekday may appear once.

Response `201`: `{ data: doctor }`

### PATCH /doctors/:id
Admin only. Any of the profile fields plus `isActive`. Setting `isActive` also enables or disables the doctor's login.

### DELETE /doctors/:id
Admin only. Returns `204`. Blocked with `409 DOCTOR_HAS_ACTIVE_APPOINTMENTS` while the doctor has pending or approved bookings on or after today.

### GET /doctors/:id/slots?date=YYYY-MM-DD
Any authenticated user. Returns the doctor's slots for that date with status for each.

Response `200`:
```json
{
  "data": {
    "doctorId": "...",
    "date": "2026-12-30",
    "weekday": "Wed",
    "slots": [
      { "time": "09:00 AM", "status": "available" },
      { "time": "10:00 AM", "status": "booked" },
      { "time": "11:00 AM", "status": "past" }
    ]
  }
}
```

`booked` slots never reveal who booked them.

---

## Patients

### GET /patients/me
Patient only. Returns the caller's profile.

### PATCH /patients/me
Patient only. Updates `fullName`, `phone`, `address`, `dateOfBirth`, `gender`. Email cannot be changed here.

### GET /patients
Admin only. Query: `search`, `page` (default 1), `limit` (default 20, max 100).

Response `200`: `{ data: [patient], pagination }`

### GET /patients/:id
- Admin: any patient.
- Doctor: only patients with at least one appointment with that doctor.
- Patient: only their own record.

---

## Appointments

### POST /appointments
Patient only.

Request:
```json
{
  "doctorId": "65f0c0a1e4b0a1b2c3d4e5f6",
  "appointmentDate": "2026-12-30",
  "appointmentTime": "11:00 AM",
  "reason": "Routine checkup"
}
```

Checks run in this order:

1. Doctor exists and is active (`404 DOCTOR_NOT_FOUND`)
2. Slot is in the doctor's availability for that weekday (`422 SLOT_NOT_IN_AVAILABILITY`)
3. Slot has not passed (`422 SLOT_IN_PAST`)
4. Patient has no other active booking at that time (`409 PATIENT_DOUBLE_BOOKED`)
5. The database unique partial index accepts the insert (`409 SLOT_ALREADY_BOOKED`)

Response `201`: `{ data: appointment }` with status `pending`.

### GET /appointments
Any authenticated user, scoped to the caller: patients see their own, doctors see theirs, admins see all.

Query: `status`, `date` (YYYY-MM-DD), `page`, `limit`

Response `200`: `{ data: [appointment], pagination }`. `patientId` and `doctorId` are populated with name fields. A deleted record appears as `null`.

### GET /appointments/:id
Owner, assigned doctor, or admin. Otherwise `403`.

### PATCH /appointments/:id/status
Request: `{ "status": "approved" }` (one of `approved`, `rejected`, `completed`, `cancelled`)

Response `200`: `{ data: appointment }`

Example conflict, when the status changed since it was loaded:
```json
{ "error": { "code": "STATUS_CONFLICT", "message": "This appointment changed while you were viewing it. Refresh and try again." } }
```

---

## Consultations

### GET /appointments/:appointmentId/consultation
Owner doctor, the patient, or admin. Returns `data: null` when no notes exist yet.

### PUT /appointments/:appointmentId/consultation
Doctor only, and only for their own appointment that is `approved` or `completed`.

Request:
```json
{
  "notes": "Blood pressure stable.",
  "diagnosis": "No acute findings",
  "prescriptions": [
    { "medicine": "Vitamin D3 (demo)", "dosage": "1000 IU", "frequency": "Once daily", "duration": "30 days" }
  ],
  "markCompleted": true
}
```

`markCompleted: true` moves an `approved` appointment to `completed`. Prescriptions are demo data only and carry a disclaimer on every record.

Response `200`: `{ data: consultation }`

---

## Admin

### GET /admin/dashboard
Admin only.

Response `200`:
```json
{
  "data": {
    "totalPatients": 2,
    "totalDoctors": 3,
    "totalAppointments": 6,
    "pendingAppointments": 2,
    "completedAppointments": 1,
    "recentAppointments": [ ... up to 10 ... ]
  }
}
```

---

## Health check

### GET /api/health
Public. Returns `{ "status": "ok" }`.
