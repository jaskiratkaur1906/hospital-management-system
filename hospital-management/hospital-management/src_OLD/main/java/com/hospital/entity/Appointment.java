package com.hospital.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Appointment is the most contended entity in the system.
 * Pessimistic locking is applied at the repository layer (see AppointmentRepository)
 * to prevent overbooking when multiple users book the same slot concurrently.
 */
@Entity
@Table(name = "appointments", indexes = {
    @Index(name = "idx_appt_patient",   columnList = "patient_id"),
    @Index(name = "idx_appt_doctor",    columnList = "doctor_id"),
    @Index(name = "idx_appt_datetime",  columnList = "appointment_time"),
    // composite: check conflicts for a doctor at a specific time
    @Index(name = "idx_appt_doctor_time", columnList = "doctor_id, appointment_time")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "doctor_id", nullable = false)
    private Doctor doctor;

    /**
     * Must be in the future — enforced by @Future on the DTO's request field.
     * The entity itself stores whatever the service assigns after validation.
     */
    @NotNull
    @Column(name = "appointment_time", nullable = false)
    private LocalDateTime appointmentTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;        // appointmentTime + slot duration (30 min default)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private AppointmentStatus status = AppointmentStatus.SCHEDULED;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AppointmentType type;

    @Column(columnDefinition = "TEXT")
    private String reason;                // chief complaint / reason for visit

    @Column(columnDefinition = "TEXT")
    private String notes;                 // doctor's notes after visit

    @Column(name = "cancellation_reason", columnDefinition = "TEXT")
    private String cancellationReason;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Status lifecycle ────────────────────────────────
    public void cancel(String reason) {
        this.status = AppointmentStatus.CANCELLED;
        this.cancellationReason = reason;
        this.cancelledAt = LocalDateTime.now();
    }

    public void complete(String doctorNotes) {
        this.status = AppointmentStatus.COMPLETED;
        this.notes = doctorNotes;
    }

    public void markNoShow() {
        this.status = AppointmentStatus.NO_SHOW;
    }

    // ─── Enums ───────────────────────────────────────────
    public enum AppointmentStatus {
        SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW
    }

    public enum AppointmentType {
        GENERAL_CHECKUP, CONSULTATION, FOLLOW_UP, EMERGENCY, SPECIALIST
    }
}
