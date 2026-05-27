package com.hospital.repository;

import com.hospital.entity.Appointment;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT a FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.status NOT IN ('CANCELLED', 'NO_SHOW')
          AND a.appointmentTime < :endTime
          AND a.endTime        > :startTime
        """)
    List<Appointment> findConflictingAppointments(
        @Param("doctorId")  Long doctorId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime")   LocalDateTime endTime
    );

    /**
     * Same conflict check WITHOUT pessimistic lock — used for availability
     * display only (read-only transaction). Never use this for booking.
     */
    @Query("""
        SELECT a FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.status NOT IN ('CANCELLED', 'NO_SHOW')
          AND a.appointmentTime < :endTime
          AND a.endTime        > :startTime
        """)
    List<Appointment> findBookedSlotsForAvailability(
        @Param("doctorId")  Long doctorId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime")   LocalDateTime endTime
    );

    Page<Appointment> findByPatientId(Long patientId, Pageable pageable);

    Page<Appointment> findByPatientIdAndStatus(
        Long patientId, Appointment.AppointmentStatus status, Pageable pageable);

    @Query("""
        SELECT a FROM Appointment a
        WHERE a.patient.id = :patientId
          AND a.appointmentTime >= :from
          AND a.appointmentTime <= :to
        ORDER BY a.appointmentTime DESC
        """)
    List<Appointment> findPatientAppointmentsInRange(
        @Param("patientId") Long patientId,
        @Param("from")      LocalDateTime from,
        @Param("to")        LocalDateTime to
    );

    Page<Appointment> findByDoctorId(Long doctorId, Pageable pageable);

    @Query("""
        SELECT a FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.status IN ('SCHEDULED','CONFIRMED')
          AND a.appointmentTime >= :from
        ORDER BY a.appointmentTime ASC
        """)
    List<Appointment> findUpcomingForDoctor(
        @Param("doctorId") Long doctorId,
        @Param("from")     LocalDateTime from
    );

    long countByDoctorIdAndStatus(Long doctorId, Appointment.AppointmentStatus status);

    @Query("""
        SELECT COUNT(a) FROM Appointment a
        WHERE a.patient.id = :patientId
          AND a.status = 'COMPLETED'
        """)
    long countCompletedByPatient(@Param("patientId") Long patientId);
}
