package com.hospital.controller;

import com.hospital.dto.DTOs.*;
import com.hospital.entity.*;
import com.hospital.service.*;
import io.swagger.v3.oas.annotations.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// ─────────────────────────────────────────────────────────────────────────────
//  PatientController
// ─────────────────────────────────────────────────────────────────────────────
@RestController
@RequestMapping("/api/v1/patients")
@RequiredArgsConstructor
@Tag(name = "Patients", description = "Create and manage patient records")
@SecurityRequirement(name = "bearerAuth")
class PatientController {

    private final PatientService patientService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST')")
    @Operation(summary = "Register a new patient")
    public ResponseEntity<ApiResponse<PatientResponse>> create(@Valid @RequestBody PatientRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success("Patient registered successfully", patientService.createPatient(req)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST') or @patientSecurity.isOwner(#id)")
    @Operation(summary = "Get a patient by ID")
    public ResponseEntity<ApiResponse<PatientResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(patientService.getPatient(id)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(summary = "Search patients (paginated)", description = "Query by name, email, or phone")
    public ResponseEntity<ApiResponse<PagedResponse<PatientResponse>>> search(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(patientService.searchPatients(q, page, size)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST')")
    @Operation(summary = "Update a patient's information")
    public ResponseEntity<ApiResponse<PatientResponse>> update(
            @PathVariable Long id, @Valid @RequestBody PatientRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Patient updated", patientService.updatePatient(id, req)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Deactivate a patient (soft delete)")
    public ResponseEntity<ApiResponse<Void>> deactivate(@PathVariable Long id) {
        patientService.deactivatePatient(id);
        return ResponseEntity.ok(ApiResponse.success("Patient deactivated", null));
    }

    @GetMapping("/by-email")
    @Operation(summary = "Find patient by email — used to link patient portal accounts")
    public ResponseEntity<ApiResponse<PatientResponse>> getByEmail(@RequestParam String email) {
        return ResponseEntity.ok(ApiResponse.success(patientService.getPatientByEmail(email)));
    }
}

// ─────────────────────────────────────────────────────────────────────────────
//  DoctorController
// ─────────────────────────────────────────────────────────────────────────────
@RestController
@RequestMapping("/api/v1/doctors")
@RequiredArgsConstructor
@Tag(name = "Doctors", description = "Manage doctors and check availability")
@SecurityRequirement(name = "bearerAuth")
class DoctorController {

    private final DoctorService     doctorService;
    private final AppointmentService appointmentService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Register a new doctor")
    public ResponseEntity<ApiResponse<DoctorResponse>> create(@Valid @RequestBody DoctorRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success("Doctor registered", doctorService.createDoctor(req)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a doctor by ID")
    public ResponseEntity<ApiResponse<DoctorResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(doctorService.getDoctor(id)));
    }

    @GetMapping
    @Operation(summary = "List / filter doctors by specialization (paginated)")
    public ResponseEntity<ApiResponse<PagedResponse<DoctorResponse>>> list(
            @RequestParam(required = false) String specialization,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(doctorService.listDoctors(specialization, page, size)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update a doctor's availability status")
    public ResponseEntity<ApiResponse<DoctorResponse>> updateStatus(
            @PathVariable Long id,
            @RequestParam Doctor.DoctorStatus status) {
        return ResponseEntity.ok(ApiResponse.success("Status updated", doctorService.updateStatus(id, status)));
    }

    /**
     * Returns all available time slots for a doctor on a given date.
     * Example: GET /api/v1/doctors/5/availability?date=2025-03-15T00:00:00
     */
    @GetMapping("/{id}/availability")
    @Operation(summary = "Get a doctor's available time slots for a given date")
    public ResponseEntity<ApiResponse<List<AvailabilitySlot>>> availability(
            @PathVariable Long id,
            @RequestParam String date) {
        // Accept both "2026-05-27" and "2026-05-27T00:00:00" formats
        LocalDateTime parsedDate;
        try {
            if (date.contains("T")) {
                parsedDate = LocalDateTime.parse(date);
            } else {
                parsedDate = LocalDate.parse(date).atStartOfDay();
            }
        } catch (Exception e) {
            parsedDate = LocalDate.now().atStartOfDay();
        }
        return ResponseEntity.ok(ApiResponse.success(
            appointmentService.getDoctorAvailability(id, parsedDate)));
    }

    @GetMapping("/{id}/appointments")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR')")
    @Operation(summary = "Get all appointments for a doctor (paginated)")
    public ResponseEntity<ApiResponse<PagedResponse<AppointmentResponse>>> appointments(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(appointmentService.getDoctorAppointments(id, page, size)));
    }
}

// ─────────────────────────────────────────────────────────────────────────────
//  AppointmentController
// ─────────────────────────────────────────────────────────────────────────────
@RestController
@RequestMapping("/api/v1/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointments", description = "Book, cancel, and manage appointments")
@SecurityRequirement(name = "bearerAuth")
class AppointmentController {

    private final AppointmentService appointmentService;
    private final MedicalRecordService medicalRecordService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST','PATIENT')")
    @Operation(summary = "Book a new appointment",
               description = "Validates future date, doctor availability, and prevents double-booking using pessimistic locking.")
    public ResponseEntity<ApiResponse<AppointmentResponse>> book(
            @Valid @RequestBody AppointmentRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success("Appointment booked successfully",
                appointmentService.bookAppointment(req)));
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST','PATIENT','DOCTOR')")
    @Operation(summary = "Cancel an appointment")
    public ResponseEntity<ApiResponse<AppointmentResponse>> cancel(
            @PathVariable Long id,
            @Valid @RequestBody CancelRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Appointment cancelled",
            appointmentService.cancelAppointment(id, req.getReason())));
    }

    @PatchMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR')")
    @Operation(summary = "Mark an appointment as completed and add notes")
    public ResponseEntity<ApiResponse<AppointmentResponse>> complete(
            @PathVariable Long id,
            @Valid @RequestBody CompleteRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Appointment completed",
            appointmentService.completeAppointment(id, req.getNotes())));
    }

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST') or @patientSecurity.isOwner(#patientId)")
    @Operation(summary = "Get all appointments for a patient (paginated, sortable)")
    public ResponseEntity<ApiResponse<PagedResponse<AppointmentResponse>>> byPatient(
            @PathVariable Long patientId,
            @RequestParam(defaultValue = "0")                int page,
            @RequestParam(defaultValue = "10")               int size,
            @RequestParam(defaultValue = "appointmentTime")  String sortBy,
            @RequestParam(defaultValue = "desc")             String sortDir) {
        return ResponseEntity.ok(ApiResponse.success(
            appointmentService.getPatientAppointments(patientId, page, size, sortBy, sortDir)));
    }
}

// ─────────────────────────────────────────────────────────────────────────────
//  MedicalRecordController
// ─────────────────────────────────────────────────────────────────────────────
@RestController
@RequestMapping("/api/v1/medical-records")
@RequiredArgsConstructor
@Tag(name = "Medical Records", description = "Patient history and diagnosis records")
@SecurityRequirement(name = "bearerAuth")
class MedicalRecordController {

    private final MedicalRecordService medicalRecordService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR')")
    @Operation(summary = "Create a medical record after a visit")
    public ResponseEntity<ApiResponse<MedicalRecordResponse>> create(
            @Valid @RequestBody MedicalRecordRequest req) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success("Record created", medicalRecordService.createRecord(req)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST')")
    @Operation(summary = "Get a single medical record")
    public ResponseEntity<ApiResponse<MedicalRecordResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(medicalRecordService.getRecord(id)));
    }

    @GetMapping("/patient/{patientId}/history")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR') or @patientSecurity.isOwner(#patientId)")
    @Operation(summary = "Get full medical history for a patient (paginated, newest first)")
    public ResponseEntity<ApiResponse<PagedResponse<MedicalRecordResponse>>> history(
            @PathVariable Long patientId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            medicalRecordService.getPatientHistory(patientId, page, size)));
    }
}
