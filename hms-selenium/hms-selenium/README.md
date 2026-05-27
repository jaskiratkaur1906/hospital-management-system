# HMS Selenium UI Automation
### Selenium 4 + Java + TestNG — Hospital Management System

---

## What This Tests

Maps directly to the 3 key project features:

| Feature | Test Class | Test Cases |
|---|---|---|
| Appointment Booking & Cancellation | `AppointmentBookingTest` | TC-S01, TC-S02 |
| Patient History Tracking | `PatientHistoryTest` | TC-S03a, TC-S03b |
| Doctor Availability Checks | `DoctorAvailabilityTest` | TC-S04a, TC-S04b |

---

## Prerequisites

1. **Java 17+** and **Maven** installed
2. **Google Chrome** installed (WebDriverManager auto-downloads ChromeDriver)
3. **Spring Boot backend** running at `http://localhost:8080`
4. **React frontend** running at `http://localhost:3000`
5. **Admin account** registered: `admin` / `Admin123!`
6. **At least one patient and one doctor** set up in the system

### Important: Doctor must have working hours set

For appointment and availability tests to work, the doctor needs working hours.
Either set them through the UI (Add Doctor form) or in pgAdmin:

```sql
UPDATE doctors
SET work_start_time = '09:00',
    work_end_time   = '17:00'
WHERE id = 1;

INSERT INTO doctor_working_days (doctor_id, day_of_week)
VALUES (1,'MONDAY'),(1,'TUESDAY'),(1,'WEDNESDAY'),(1,'THURSDAY'),(1,'FRIDAY');
```

---

## Setup

```bash
cd hms-selenium
mvn test
```

The browser will open automatically and run through all scenarios.
To watch it run (non-headless), the `--headless` option is commented out in `DriverConfig.java`.

---

## Run Specific Tests

```bash
# Run only appointment tests
mvn test -Dtest=AppointmentBookingTest

# Run only patient history tests
mvn test -Dtest=PatientHistoryTest

# Run only availability tests
mvn test -Dtest=DoctorAvailabilityTest
```

---

## Update Patient/Doctor Names Before Running

In `AppointmentBookingTest.java`, update these lines to match names in your system:

```java
apptPage.selectPatientInForm("Sarah");   // ← change to your patient's first name
apptPage.selectDoctorInForm("Smith");    // ← change to your doctor's last name
```

Same in `PatientHistoryTest.java`:
```java
historyPage.selectPatient("Sarah");      // ← change to your patient's first name
```

---

## Test Results

TestNG generates reports in `target/surefire-reports/`.
Open `target/surefire-reports/index.html` to view results.

---

## Categories of Test Cases

1. Authentication & Authorization Testing
2. Appointment Booking & Conflict Detection Testing
3. Appointment Cancellation Testing
4. Patient History Tracking Testing
5. Medical Record Creation Testing
6. Doctor Availability Slot Testing
7. Booked Slot Classification Testing
8. Input Validation & Error Handling
