# MediSlot — Clinic Appointment Booking System

**ITUE301: Advanced Web Development Frameworks · Open-Book Practical Examination · Set B**
CSPIT, CHARUSAT · B.Tech Semester 5 (CE / CSE / IT / AIML) · AY 2026–27

- **Roll No:** 24AIML006 · **Batch:** A
- **GitHub repository:** `itue301-exam-24aiml006--A` (public)

MediSlot is a multi-speciality clinic platform. Patients register/login, book appointments with doctors (in-person or video), and track their bookings. Doctors move appointments through the visit lifecycle. Frequently read doctor data is served from an in-memory cache, and an SMS reminder is simulated in the background without blocking the API response.

**Scenario rules**

- Collections (exact names): `User`, `Doctor`, `Appointment`
- Fee = doctor's `consultationFee`, or **80% rounded** for a video visit (₹500 doctor → ₹400 video). The server computes the fee; any client-sent fee is ignored.
- Allowed time slots: `09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 12:30`
- Appointment status flow: `booked → checked-in → in-consultation → completed` (forward only), plus `cancelled`.

## Tech stack

React (Vite) + React Router · Express.js · MongoDB with Mongoose · `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`

## Project structure

```
.
├── backend/                 # Express + MongoDB API (node server.js)
│   ├── config/db.js         # MongoDB connection (with retry + TLS 1.2 cap for Atlas)
│   ├── models/              # User, Doctor, Appointment schemas (Task 4)
│   ├── middleware/          # requestLogger, authGuard, authorize, validateAppointment
│   ├── routes/              # authRoutes, doctorRoutes, appointmentRoutes
│   ├── events/              # appointmentEvents (shared EventEmitter instance)
│   ├── listeners/           # reminderListener (simulated SMS, 2 seconds)
│   ├── utils/cache.js       # shared node-cache instance (60s TTL)
│   ├── seed.js              # seeds doctors + demo doctor/patient logins
│   ├── server.js            # app entry point (npm start)
│   └── .env.example
├── frontend/                # React (Vite) app
│   ├── src/
│   │   ├── components/      # AppointmentCard, NavBar, ProtectedRoute
│   │   ├── context/         # AuthContext ({ user, token, role }, login/logout)
│   │   ├── pages/           # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
│   │   └── utils/api.js     # API_URL from VITE_API_URL
│   └── .env.example
├── SetB_MediSlot.md         # the Set B question paper, as downloaded
└── README.md
```

## How to run

Prerequisites: Node.js 18+, and a MongoDB database (local MongoDB or a free MongoDB Atlas cluster).

### 1. Backend

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env`:

```dotenv
PORT=5000
MONGO_URI=mongodb://localhost:27017/medislot
JWT_SECRET=any_long_random_secret_you_choose
```

For Atlas, use its SRV connection string and add the database name, e.g. `mongodb+srv://<user>:<password>@<cluster>/medislot?retryWrites=true&w=majority`. Never commit the real `.env` (it is gitignored); only `.env.example` is committed.

```bash
npm install
npm run seed     # optional: inserts 4 doctors (one unavailable) + demo logins below
npm start        # runs: node server.js  ->  http://localhost:5000
```

### 2. Frontend (new terminal)

```bash
cd frontend
cp .env.example .env        # contains: VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev                 # http://localhost:5173
```

Production build check: `npm run build` (output in `frontend/dist/`), preview with `npm run preview`.

### Demo logins (created by `npm run seed`)

| Role    | Email                  | Password     |
|---------|------------------------|--------------|
| Patient | patient@medislot.com   | patient123   |
| Doctor  | doctor@medislot.com    | doctor123    |

The doctor account is created directly by the seed script with `role: 'doctor'`, because `POST /auth/register` always creates patients only (any client-sent role is ignored).

## API endpoints (`/api/v1`, 8 endpoints)

| Method | Endpoint                              | Access          | Purpose                                                        |
|--------|---------------------------------------|-----------------|----------------------------------------------------------------|
| POST   | `/api/v1/auth/register`               | Public          | Register a patient (bcrypt hash, role always `patient`)        |
| POST   | `/api/v1/auth/login`                  | Public          | Verify password, JWT `{id, role}` valid 1h                     |
| GET    | `/api/v1/doctors`                     | Public          | List doctors with fees (cached — see Task 5)                   |
| PATCH  | `/api/v1/doctors/:id`                 | Doctor          | Toggle `isAvailable` (also invalidates the doctors cache)      |
| POST   | `/api/v1/appointments`                | Patient         | Book appointment: 400 unavailable doctor, **409 slot clash**, server-side fee |
| GET    | `/api/v1/appointments/my`             | Patient         | My appointments, newest first, doctor populated                |
| PATCH  | `/api/v1/appointments/:id/cancel`     | Owner only      | Cancel own `booked` appointment (403 if not owner, 400 if not booked) |
| PATCH  | `/api/v1/appointments/:id/status`     | Doctor          | Move status one step forward (backward/skip → 400)             |

Middleware (each in its own file under `backend/middleware/`): `requestLogger` (global, logs `[METHOD] [PATH] [STATUS] [TIME ms]` using `res.on('finish')`), `authGuard` (verifies Bearer JWT → `req.user = {id, role}`, else 401), `authorize(...roles)` (else 403), `validateAppointment` (ObjectId/date-not-past/timeSlot/visitType checks → 400 before any DB call). Unknown routes get a JSON 404 and a global error handler (registered last) maps `ValidationError → 400` with messages, duplicate key `11000 → 409`, `CastError → 400`, always as `{ success: false, message }` with no stack trace. Password hashes are never returned (`select: false`).

## Task 5(a–b): caching evidence

`GET /api/v1/doctors` is cached with `node-cache` (key `doctors:all`, TTL 60s) and returns an `X-Cache: MISS|HIT` header. `PATCH /api/v1/doctors/:id` deletes the key, so the next GET is a MISS with updated availability.

Measured locally against this backend (3 MISS + 3 HIT `GET /doctors` requests):

| Response | Time 1 (ms) | Time 2 (ms) | Time 3 (ms) | Average (ms) |
|----------|------------:|------------:|------------:|-------------:|
| MISS (from MongoDB) | 205.6 | 219.1 | 48.3 | **157.7** |
| HIT (from node-cache) | 6.2 | 5.2 | 6.0 | **5.8** |

**Interpretation:** HIT responses (~5.8 ms avg) are roughly 27× faster than MISS responses (~157.7 ms avg) because they are served from in-memory cache on the API server instead of a MongoDB Atlas round-trip. (Absolute times vary with network; reproduce in Postman by calling GET `/doctors` twice and comparing the `X-Cache` header and response time.)

## Task 5(c): event-driven reminder — log evidence

After an appointment is saved, `appointmentRoutes` emits `appointment-booked` on the shared emitter (`events/appointmentEvents.js`) and immediately sends the 201 response. `listeners/reminderListener.js` (registered once in `server.js`) logs start, waits 2 s simulating an SMS gateway, then logs done; listener errors are caught so the server never crashes. Sample console output — note the request line appears **before** `[REMINDER] done`:

```
[REMINDER] start 2026-12-08T08:30:40.139Z appointmentNo=MS... doctor=Dr. Arjun Patel date=... timeSlot=09:00
[POST] [/api/v1/appointments] [201] [558ms]
...
[REMINDER] done 2026-12-08T08:30:42.142Z SMS reminder sent for MS... with Dr. Arjun Patel at 09:00
```

## Task 3 note: Richardson Maturity Model level

This API reaches **Level 2** of the Richardson Maturity Model: resources have clear URIs (`/api/v1/appointments`, `/api/v1/doctors`) and proper HTTP verbs with meaningful status codes (200/201/400/401/403/404/409).
It is not Level 3 because responses do not contain HATEOAS hypermedia controls (`_links`) guiding the next actions.

## Task 2/5(d): performance + scaling notes

### Bundle size before vs after lazy loading (Task 2)

Measured with `npm run build` in `frontend/`:

| Build | Main JS bundle | DoctorPanel chunk |
|-------|---------------:|------------------:|
| Before lazy loading (static import) | 267.99 kB (gzip 84.90 kB) | — (included in main bundle) |
| After `React.lazy` + `Suspense` | 270.50 kB (gzip 85.63 kB) | **0.61 kB (gzip 0.39 kB), separate file** |

The main bundle grew slightly (~2.5 kB) because the same step also added the filters and 401-handling code, which offsets removing the tiny DoctorPanel from it; the actual code-splitting evidence is the separate `DoctorPanel-[hash].js` chunk, which only downloads when `/doctor` is opened (see the Network-tab screenshot in the report PDF).

### Scaling analysis (Task 5d)

With 3 backend instances behind a load balancer, each instance has its **own** `node-cache`, so one instance's cached doctor list can be stale for up to 60 s after another instance toggles availability — replace it with a shared Redis cache (or pub/sub invalidation). The in-process `EventEmitter` reminder only exists on the instance that took the booking and is lost if that instance dies — replace it with a shared queue (e.g. Redis Streams/BullMQ) processed by stateless workers, keeping services stateless like the JWT auth already is. The slot-clash check is check-then-insert, so two simultaneous requests on different instances can both pass `findOne` and double-book — replace it with an atomic guarantee: a partial unique index on `{doctorId, date, timeSlot}` for non-cancelled appointments (or a transaction), returning 409 on duplicate key.

## Frontend notes

- Routes: `/` LoginPage · `/book` BookAppointmentPage (protected) · `/my-appointments` MyAppointmentsPage (protected) · `/doctor` DoctorPanel (lazy-loaded, doctor role).
- `AppointmentCard` is presentational: props `appointmentNo, doctorName, date (DD/MM/YYYY), timeSlot, visitType, status, fee, onCancel`; coloured status pill via a colour-map, `VIDEO` tag only for video visits, Cancel button only when `booked`.
- Book page fee is **derived during render** from the selected doctor and visit type (no fee state variable); the server recomputes it anyway.
- My Appointments: `useEffect` fetch with Bearer token (401 → `logout()` + redirect `/`), loading/error states, combined status + visit-type client-side filters, cancel via PATCH with state updated from the response (no re-fetch).

## Troubleshooting

- **Atlas TLS handshake failures** (`tlsv1 alert internal error`): this cluster intermittently rejects TLS 1.3 handshakes. `backend/config/db.js` therefore caps TLS at 1.2 (`secureProtocol: "TLSv1_2_method"`) and retries the connection up to 5 times, so plain `node server.js` / `npm start` works.
- **401 right after login:** check `JWT_SECRET` is set in `backend/.env` and restart the backend.
- **Frontend cannot reach API:** confirm `VITE_API_URL` in `frontend/.env` and restart `npm run dev` (Vite reads env at startup).

## Report screenshots checklist (`24AIML006_SetB_Report.pdf`)

1. MyAppointmentsPage with AppointmentCards, status badges and both filters
2. Postman `POST /api/v1/appointments` → 201
3. Postman double-booked slot → 409
4. Build output showing the separate DoctorPanel chunk + DevTools Network tab (Slow 3G) loading it only on `/doctor`
5. Postman headers `X-Cache: MISS` then `HIT`
6. Console log: POST response logged before `[REMINDER] done`
7. MongoDB Compass/Atlas showing a saved Appointment document

Final submission: this public GitHub repo link + final commit SHA, and the PDF report above, both via the faculty Google Form.
