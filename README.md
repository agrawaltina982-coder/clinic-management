# Mini Clinic Management System

A web app for booking clinic appointments. Patients book visits, doctors approve them and write consultation notes, and admins manage doctors, patients, and appointments. The system blocks double booking at both the API and database levels.

Features :
Role-based login for Admin, Doctor, and Patient,
Patient self-registration,
Doctor management (admin),
Slot picker with booked times disabled,
Approve, reject, complete, and cancel appointments,
Consultation notes and demo prescriptions,
Admin dashboard with live counts.

Tech Stack :
React (Vite) · Tailwind CSS · Node.js · Express · MongoDB (Mongoose) · JWT

Getting Started
Requirements: Node.js 18 or newer, and a MongoDB database (a free MongoDB Atlas cluster works).

1. Set up the backend
bash
cd backend
cp .env.example .env

Open .env and set MONGODB_URI to your database connection string and both JWT_*_SECRET values to long random strings. Then run:

bash
npm install
npm run seed
npm run dev

The API runs at http://localhost:5000.

2. Set up the frontend
In a second terminal:

bash
cd frontend
npm install
npm run dev

Open http://localhost:5173 in your browser.

Demo Accounts
| Role    | Email                       | Password    |
|---------|-----------------------------|-------------|
| Admin   | admin@clinic.local          | Admin@123   |
| Doctor  | dr.asha.menon@clinic.local  | Doctor@123  |
| Patient | priya.sharma@example.com    | Patient@123 |

Patients can also create their own account from the welcome page.

Project Structure
clinic-management/
├── backend/     Express API, MongoDB models, and seed script
├── frontend/    React app
├── docs/        API documentation (API.md)
└── postman/     Postman collection and environment

API and Testing
Full endpoint reference: docs/API.md
Import postman/clinic-management.postman_collection.json and the environment file into Postman to test every endpoint, including role checks and booking conflicts.

Author

Tina Agrawal B.Tech, Computer Science and Engineering (AI & ML) GHRCE, Nagpur
