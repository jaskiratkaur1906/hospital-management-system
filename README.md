# 🏥 Hospital Management System

A full-stack hospital management application built with **Spring Boot**, **React**, and **PostgreSQL** — featuring appointment booking, patient history tracking, doctor availability checks, and automated Selenium UI tests.

---

## 📁 Project Structure

```
hospital-management-system/
│
├── hospital-management/        ← Spring Boot REST API (Backend)
├── hospital-frontend/          ← React + Vite (Frontend)
└── hms-selenium/               ← Selenium UI Automation Tests
```

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 📅 Appointment Booking | Book appointments with real-time slot availability |
| ❌ Appointment Cancellation | Cancel with reason, instant status update |
| 📋 Patient History Tracking | Full medical record history per patient |
| 🩺 Doctor Availability | Visual time slot grid per doctor per date |
| 🔐 Role-Based Access | Admin, Doctor, Receptionist, Patient portals |
| 📱 Patient Self-Service | Patients can book/cancel their own appointments |
| 📲 SMS Notifications | Twilio integration for booking confirmations |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Java 17, Spring Boot 3.2, Spring Security (JWT) |
| Database | PostgreSQL 16 |
| ORM | Spring Data JPA + Hibernate |
| API Docs | Swagger UI (SpringDoc OpenAPI 3) |
| Frontend | React 18, Vite, React Router |
| HTTP Client | Axios |
| UI Tests | Selenium 4, TestNG, WebDriverManager |
| Containerization | Docker + Docker Compose |

---

## ⚙️ Prerequisites

Install these before starting:

| Tool | Version | Download |
|---|---|---|
| Java JDK | 17+ | https://adoptium.net |
| Maven | 3.8+ | https://maven.apache.org |
| Node.js | 18+ | https://nodejs.org (pick LTS) |
| PostgreSQL | 14+ | https://www.postgresql.org/download |
| Google Chrome | Latest | https://www.google.com/chrome |
| Git | Latest | https://git-scm.com |

**Verify installations:**
```bash
java -version       # should say 17+
mvn -version        # should say 3.8+
node -version       # should say 18+
psql --version      # should say 14+
```

---

## 🚀 Setup Guide (Step by Step)

### Step 1 — Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/hospital-management-system.git
cd hospital-management-system
```

---

### Step 2 — Set Up the Database

Open **pgAdmin** or **psql** and run:

```sql
CREATE DATABASE hospitaldb;
```

Then add test doctors with working hours:

```sql
-- Insert 4 doctors
INSERT INTO doctors (first_name, last_name, email, phone, specialization, license_number,
                     years_of_experience, consultation_fee, work_start_time, work_end_time,
                     status, created_at, updated_at)
VALUES
  ('James',   'Smith',    'james.smith@cityhospital.com',    '+14165551001', 'Cardiology',       'LIC-001', 12, 150.00, '09:00:00', '17:00:00', 'AVAILABLE', NOW(), NOW()),
  ('Priya',   'Patel',    'priya.patel@cityhospital.com',    '+14165551002', 'General Medicine', 'LIC-002',  8, 100.00, '08:00:00', '16:00:00', 'AVAILABLE', NOW(), NOW()),
  ('Michael', 'Chen',     'michael.chen@cityhospital.com',   '+14165551003', 'Orthopedics',      'LIC-003', 15, 175.00, '10:00:00', '18:00:00', 'AVAILABLE', NOW(), NOW()),
  ('Sarah',   'Williams', 'sarah.williams@cityhospital.com', '+14165551004', 'Dermatology',      'LIC-004',  6, 120.00, '09:00:00', '17:00:00', 'AVAILABLE', NOW(), NOW());

-- Add Mon–Fri working days for all doctors
INSERT INTO doctor_working_days (doctor_id, day_of_week)
SELECT id, day FROM doctors
CROSS JOIN (VALUES ('MONDAY'),('TUESDAY'),('WEDNESDAY'),('THURSDAY'),('FRIDAY')) AS days(day)
ON CONFLICT DO NOTHING;
```

---

### Step 3 — Configure the Backend

Open `hospital-management/src/main/resources/application.yml`

Update the database password if yours is different:
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/hospitaldb
    username: postgres
    password: postgres   # ← change this if your password is different
```

---

### Step 4 — Start the Backend

```bash
cd hospital-management
mvn wrapper:wrapper      # only needed once
.\mvnw spring-boot:run   # Windows
./mvnw spring-boot:run   # Mac/Linux
```

Wait for:
```
Started HospitalManagementApplication in X seconds
```

✅ Backend is running at **http://localhost:8080**
📖 Swagger UI at **http://localhost:8080/swagger-ui.html**

---

### Step 5 — Start the Frontend

Open a **new terminal**:

```bash
cd hospital-frontend
npm install        # only needed once
npm run dev
```

Wait for:
```
VITE ready in XXX ms
➜ Local: http://localhost:3000/
```

✅ Frontend is running at **http://localhost:3000**

---

### Step 6 — Create Your Admin Account

1. Go to **http://localhost:3000**
2. Click **Register** tab
3. Select **I'm a Patient** (all accounts start as Patient)
4. Register with username: `admin` password: `Admin123!`
5. In **pgAdmin**, run:
```sql
UPDATE app_users SET role = 'ADMIN' WHERE username = 'admin';
```
6. Log in — you now have full admin access

---

### Step 7 — Register Test Patients

Log in as admin → click **Patients** → **+ Register Patient**

Register at least one patient. Use their **email as username** so the patient portal links automatically.

---

## 👤 User Roles

| Role | How to Set | What They Can Do |
|---|---|---|
| **ADMIN** | SQL: `UPDATE app_users SET role='ADMIN'` | Full access to everything |
| **DOCTOR** | SQL: `UPDATE app_users SET role='DOCTOR'` | View schedule, complete appointments, add records |
| **RECEPTIONIST** | SQL: `UPDATE app_users SET role='RECEPTIONIST'` | Manage patients, book appointments |
| **PATIENT** | Default on registration | Book own appointments, view own history |

---

## 🧪 Running the Selenium Tests

**Make sure both backend and frontend are running first.**

Open a **third terminal**:

```bash
cd hms-selenium
mvn test
```

Chrome will open automatically and run 6 test scenarios:

| Test | Feature | What it does |
|---|---|---|
| TC-S01 | Appointment Booking | Logs in → selects patient & doctor → picks slot → books |
| TC-S02 | Appointment Cancellation | Finds upcoming appointment → cancels with reason |
| TC-S03a | Patient History | Selects patient → verifies history displays |
| TC-S03b | Add Medical Record | Adds diagnosis record → verifies count increases |
| TC-S04a | Doctor Availability | Opens availability modal → verifies slot grid |
| TC-S04b | Availability Grid | Checks all slots render with text |

**View test report after running:**
```
hms-selenium/target/surefire-reports/index.html
```

---

## 🐳 Running with Docker (Optional)

Instead of Steps 2–4, you can use Docker:

```bash
cd hospital-management
docker compose up --build
```

This starts PostgreSQL + Spring Boot automatically. Then run the frontend separately (Step 5).

---

## 📖 API Documentation

Once the backend is running, visit:

**http://localhost:8080/swagger-ui.html**

You can test all endpoints directly from the browser. Click **Authorize** and enter your JWT token after logging in.

### Quick API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login → get JWT token |
| POST | `/api/v1/patients` | Register patient |
| GET | `/api/v1/patients?q=name` | Search patients |
| POST | `/api/v1/doctors` | Register doctor |
| GET | `/api/v1/doctors/{id}/availability?date=` | Get available slots |
| POST | `/api/v1/appointments` | Book appointment |
| PATCH | `/api/v1/appointments/{id}/cancel` | Cancel appointment |
| GET | `/api/v1/appointments/patient/{id}` | Get patient appointments |
| POST | `/api/v1/medical-records` | Add medical record |
| GET | `/api/v1/medical-records/patient/{id}/history` | Get patient history |

---

## 🗄️ Database Schema

```
app_users          → login accounts (username, password, role)
patients           → patient demographics and medical info
doctors            → doctor profiles and working hours
doctor_working_days → which days each doctor works
appointments       → bookings linking patients + doctors
medical_records    → visit history, diagnoses, prescriptions
```

---

## 🔧 Troubleshooting

**Backend won't start**
- Check PostgreSQL is running: `pg_isready`
- Check `application.yml` password matches your PostgreSQL password
- Make sure port 8080 is not in use

**Frontend shows blank page**
- Make sure backend is running first
- Check browser console for errors (F12)
- Try clearing browser cache

**Slots not showing when booking**
- Doctors need working hours set in the database
- Run the SQL from Step 2 to add working hours
- Make sure you selected a weekday (Mon–Fri)

**Selenium tests failing**
- Make sure both backend (port 8080) AND frontend (port 3000) are running
- If frontend runs on port 3001, update `BASE_URL` in `DriverConfig.java`
- Chrome must be installed

---

## 📂 Project Architecture

```
Client (Browser)
      │
      ▼
React Frontend (port 3000)
      │  Axios HTTP calls via Vite proxy
      ▼
Spring Boot Backend (port 8080)
      │
      ├── Spring Security (JWT Auth)
      ├── REST Controllers
      ├── Service Layer (@Transactional)
      ├── JPA Repositories (Pessimistic Locking)
      │
      ▼
PostgreSQL Database (port 5432)
```

---

## 📝 License

MIT — free to use for learning and portfolio purposes.
