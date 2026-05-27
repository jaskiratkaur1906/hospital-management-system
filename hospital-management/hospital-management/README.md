# 🏥 Hospital Management System

A production-ready Spring Boot REST API for managing patients, doctors, and appointments with JWT security, Twilio SMS notifications, and Docker support.

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Project Structure](#project-structure)
3. [Tech Stack](#tech-stack)
4. [Key Concepts Explained](#key-concepts-explained)
5. [Getting Started](#getting-started)
6. [API Reference](#api-reference)
7. [Security & Roles](#security--roles)
8. [Database Schema](#database-schema)
9. [Running with Docker](#running-with-docker)
10. [Extra Mile Features](#extra-mile-features)
11. [Interview Talking Points](#interview-talking-points)

---

## Architecture Overview

```
Client (Postman / Swagger UI / Frontend)
         │
         ▼
┌─────────────────────────────────────────┐
│         Spring Boot Application         │
│                                         │
│  ┌──────────────────────────────────┐   │
│  │      Security Layer (JWT)        │   │
│  │  JwtAuthFilter → SecurityContext │   │
│  └──────────────────────────────────┘   │
│                  │                      │
│  ┌───────────────▼──────────────────┐   │
│  │         REST Controllers         │   │
│  │  /auth  /patients  /doctors      │   │
│  │  /appointments  /medical-records │   │
│  └───────────────┬──────────────────┘   │
│                  │ @Valid DTOs           │
│  ┌───────────────▼──────────────────┐   │
│  │          Service Layer           │   │
│  │  @Transactional business logic   │   │
│  │  Pessimistic locking             │   │
│  │  Twilio SMS (REQUIRES_NEW)       │   │
│  └───────────────┬──────────────────┘   │
│                  │                      │
│  ┌───────────────▼──────────────────┐   │
│  │       Repository Layer           │   │
│  │  Spring Data JPA + custom JPQL   │   │
│  │  Pagination (Pageable)           │   │
│  └───────────────┬──────────────────┘   │
└──────────────────┼──────────────────────┘
                   │
          ┌────────▼────────┐
          │   PostgreSQL    │
          │  (Docker vol.)  │
          └─────────────────┘
```

---

## Project Structure

```
hospital-management/
├── src/main/java/com/hospital/
│   ├── HospitalManagementApplication.java   # Entry point
│   │
│   ├── config/
│   │   ├── SecurityConfig.java              # Spring Security 6 + JWT setup
│   │   └── SwaggerConfig.java              # OpenAPI 3 / Swagger UI config
│   │
│   ├── controller/
│   │   ├── AuthController.java             # POST /auth/login, /auth/register
│   │   └── Controllers.java               # Patient, Doctor, Appointment, MedicalRecord
│   │
│   ├── dto/
│   │   └── DTOs.java                      # All request/response DTOs with @Valid
│   │
│   ├── entity/
│   │   ├── Patient.java                   # @Entity with indexes, enums
│   │   ├── Doctor.java                    # Working hours, working days
│   │   ├── Appointment.java              # Status lifecycle, pessimistic locking target
│   │   ├── MedicalRecord.java            # Immutable visit history
│   │   └── AppUser.java                  # Security user with roles
│   │
│   ├── exception/
│   │   └── GlobalExceptionHandler.java   # @RestControllerAdvice + all custom exceptions
│   │
│   ├── repository/
│   │   └── Repositories.java             # JPA repos with JPQL, Pageable, @Lock
│   │
│   ├── security/
│   │   ├── JwtUtil.java                  # Token generation + validation (jjwt 0.12)
│   │   └── JwtAuthFilter.java            # OncePerRequestFilter + UserDetailsService
│   │
│   └── service/
│       ├── AppointmentService.java       # Core booking logic with transactions
│       ├── PatientAndDoctorService.java  # CRUD for patients and doctors
│       └── MedicalAndNotificationService.java  # Records + Twilio SMS
│
├── src/main/resources/
│   └── application.yml                  # All config (DB, JWT, Twilio, Swagger)
│
├── Dockerfile                           # Multi-stage build (JDK build → JRE runtime)
├── docker-compose.yml                  # App + PostgreSQL + pgAdmin
└── pom.xml                             # All Maven dependencies
```

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | Spring Boot 3.2 | Auto-config, embedded Tomcat, production-ready |
| ORM | Spring Data JPA (Hibernate) | Complex entity relationships, JPQL, pagination |
| Security | Spring Security 6 + JWT | Stateless auth, role-based access control |
| API Docs | SpringDoc OpenAPI 3 (Swagger UI) | Interactive testing at `/swagger-ui.html` |
| Database | PostgreSQL 16 | Production-grade RDBMS |
| SMS | Twilio SDK 9.x | Real-world third-party integration |
| Containers | Docker + Docker Compose | Reproducible environments |
| Utilities | Lombok | Eliminates boilerplate |

---

## Key Concepts Explained

### 1. @Transactional — The Core of Booking

```java
@Transactional(
    propagation = Propagation.REQUIRED,   // join or create a transaction
    rollbackFor = Exception.class         // rollback on ALL exceptions
)
public AppointmentResponse bookAppointment(AppointmentRequest req) {
    // If ANY line below throws, the ENTIRE operation is rolled back.
    // No half-booked appointments.

    Patient patient = patientRepo.findById(req.getPatientId())...;
    Doctor doctor   = doctorRepo.findById(req.getDoctorId())...;
    validateDoctorAvailability(doctor, req.getAppointmentTime());  // throws if unavailable
    checkConflicts(doctor, time, endTime);  // PESSIMISTIC lock here
    appointmentRepo.save(appointment);      // only committed if no exceptions
    notificationService.sendSMS(appointment); // REQUIRES_NEW — runs independently
}
```

**Propagation levels used:**
- `REQUIRED` (default) — joins caller's transaction, or creates one. Used for all booking/cancellation.
- `REQUIRES_NEW` — always creates a fresh transaction. Used for SMS so a Twilio API failure doesn't roll back the booking.
- `readOnly = true` — hint to Hibernate to skip dirty-checking. Used on all `GET` methods for performance.

---

### 2. Pessimistic Locking — No Overbooking

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)  // SELECT ... FOR UPDATE in SQL
@Query("SELECT a FROM Appointment a WHERE a.doctor.id = :doctorId ...")
List<Appointment> findConflictingAppointments(...);
```

**What this solves:**

Without locking, two users can book the same slot simultaneously:
```
User A: reads — slot is free ✓
User B: reads — slot is free ✓
User A: writes — appointment saved ✓
User B: writes — ANOTHER appointment saved ← DOUBLE BOOKING!
```

With `PESSIMISTIC_WRITE`, User B's query BLOCKS until User A's transaction commits, then re-reads and finds the conflict.

---

### 3. Bean Validation — @Valid + Custom Constraints

```java
// DTO field
@Future(message = "Appointment must be scheduled in the future")
private LocalDateTime appointmentTime;

// Spring automatically checks these before the controller method runs.
// On failure → 400 Bad Request with field-level error map.
```

The `@Future` constraint from the **Bean Validation API (jakarta.validation)** ensures no past dates can reach the service layer at all.

---

### 4. Pagination & Sorting

Every list endpoint supports:
```
GET /api/v1/patients?page=0&size=10
GET /api/v1/appointments/patient/1?page=0&size=5&sortBy=appointmentTime&sortDir=desc
```

Implementation:
```java
Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy).descending());
Page<Appointment> result = appointmentRepo.findByPatientId(patientId, pageable);

// Response wraps Page<T> into a clean PagedResponse with metadata:
// { content: [...], page: 0, size: 10, totalElements: 47, totalPages: 5 }
```

---

## Getting Started

### Prerequisites
- Java 17+
- Maven 3.8+
- Docker Desktop (for containerized run)
- PostgreSQL (if running locally without Docker)

### Option A: Run with Docker (Recommended)

```bash
# Clone
git clone https://github.com/yourname/hospital-management
cd hospital-management

# Build and start everything
docker compose up --build

# App:      http://localhost:8080
# Swagger:  http://localhost:8080/swagger-ui.html
# DB:       localhost:5432 (postgres/postgres)
```

### Option B: Run Locally

```bash
# 1. Create PostgreSQL database
createdb hospitaldb

# 2. Set environment variables (or edit application.yml)
export DB_HOST=localhost
export DB_USER=postgres
export DB_PASSWORD=yourpassword

# 3. Build and run
./mvnw spring-boot:run
```

### First Steps After Starting

```bash
# 1. Register an admin account
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin123!"}'

# 2. Login to get your JWT token
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin123!"}'

# Response:
# { "data": { "accessToken": "eyJhbGci...", "role": "PATIENT" } }

# 3. Use the token in all subsequent requests
export TOKEN="eyJhbGci..."
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/v1/patients
```

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | Login → returns JWT |
| POST | `/api/v1/auth/register` | Register new user |

### Patients
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/patients` | ADMIN, RECEPTIONIST | Register patient |
| GET | `/api/v1/patients/{id}` | All roles | Get patient |
| GET | `/api/v1/patients?q=&page=&size=` | ADMIN, DOCTOR | Search patients |
| PUT | `/api/v1/patients/{id}` | ADMIN, RECEPTIONIST | Update patient |
| DELETE | `/api/v1/patients/{id}` | ADMIN | Deactivate patient |

### Doctors
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/doctors` | ADMIN | Register doctor |
| GET | `/api/v1/doctors` | Public | List/filter doctors |
| GET | `/api/v1/doctors/{id}/availability?date=` | Public | Get free slots |
| GET | `/api/v1/doctors/{id}/appointments` | ADMIN, DOCTOR | Doctor's schedule |
| PATCH | `/api/v1/doctors/{id}/status` | ADMIN | Update availability |

### Appointments
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/appointments` | ADMIN, RECEPTIONIST, PATIENT | Book appointment |
| PATCH | `/api/v1/appointments/{id}/cancel` | All roles | Cancel + reason |
| PATCH | `/api/v1/appointments/{id}/complete` | ADMIN, DOCTOR | Complete + notes |
| GET | `/api/v1/appointments/patient/{id}` | ADMIN, DOCTOR, own | Patient's appointments |

### Medical Records
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/v1/medical-records` | ADMIN, DOCTOR | Create record |
| GET | `/api/v1/medical-records/{id}` | ADMIN, DOCTOR | Get record |
| GET | `/api/v1/medical-records/patient/{id}/history` | ADMIN, DOCTOR, own | Patient history |

---

## Security & Roles

| Role | Permissions |
|------|-------------|
| `ADMIN` | Full access to all endpoints |
| `DOCTOR` | View own schedule, complete appointments, create medical records |
| `RECEPTIONIST` | Manage patients, book/cancel appointments |
| `PATIENT` | View own appointments and medical history |

Role-based enforcement uses Spring Security's `@PreAuthorize`:
```java
@PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST') or @patientSecurity.isOwner(#id)")
```

---

## Database Schema

```sql
patients          -- demographics, contact info, status
doctors           -- specialization, working hours, license
doctor_working_days -- M:1 to doctors (Set<DayOfWeek>)
appointments      -- FK to patient + doctor, times, status, type
medical_records   -- FK to patient + doctor + appointment, diagnosis
app_users         -- username, BCrypt password, role, optional FK to patient/doctor
```

**Key indexes:**
- `idx_appt_doctor_time` — composite index on `(doctor_id, appointment_time)` makes conflict checks extremely fast
- `idx_patient_email` — unique index used by duplicate check on registration

---

## Running with Docker

```bash
# Start app + database
docker compose up -d

# View logs
docker compose logs -f app

# Start with pgAdmin GUI
docker compose --profile tools up -d
# pgAdmin at http://localhost:5050 (admin@hospital.com / admin)

# Rebuild after code changes
docker compose up --build app

# Tear down completely
docker compose down -v   # -v removes the database volume
```

---

## Extra Mile Features

### Twilio SMS

Enable in `docker-compose.yml` or `application.yml`:
```yaml
twilio:
  enabled: true
  account-sid: ACxxxxxxxxxx
  auth-token: your_token
  phone-number: "+15005550006"
```

SMS is sent at three points:
- **Booking confirmation** — time, doctor, instructions
- **Cancellation notice** — encourages rebooking
- **Follow-up reminder** — sent via a scheduled job (cron)

Uses `Propagation.REQUIRES_NEW` so Twilio failures NEVER roll back bookings.

### Pagination Example Response

```json
{
  "success": true,
  "data": {
    "content": [...],
    "page": 0,
    "size": 10,
    "totalElements": 142,
    "totalPages": 15,
    "last": false
  }
}
```

### Adding the Maven Wrapper

```bash
mvn wrapper:wrapper
```
This creates `mvnw` and `.mvn/` which let the Docker build run without Maven installed in the image.

---

## Interview Talking Points

| Interviewer Question | Your Answer |
|---|---|
| "How do you prevent double-booking?" | Pessimistic locking with `@Lock(PESSIMISTIC_WRITE)` on the conflict query — rows are locked for the duration of the transaction, serializing concurrent bookings for the same slot. |
| "What's the difference between `REQUIRED` and `REQUIRES_NEW`?" | `REQUIRED` joins the caller's transaction (atomic together). `REQUIRES_NEW` always starts a fresh transaction — used for SMS so Twilio errors don't roll back the booking. |
| "How does validation work?" | Jakarta Bean Validation annotations (`@Future`, `@NotBlank`, `@Email`) on DTOs, triggered by `@Valid` in controllers. Failures are caught by `@RestControllerAdvice` and returned as structured 400 responses. |
| "Why Docker?" | Reproducible environments — same behaviour on dev, CI, and production. Multi-stage builds keep the image small (JDK for build, JRE for runtime). `depends_on` with health checks ensures the app waits for Postgres. |
| "How is security implemented?" | Stateless JWT with `OncePerRequestFilter`. Each request extracts and validates the token, loads the user, and populates `SecurityContextHolder`. `@PreAuthorize` enforces method-level RBAC. |
