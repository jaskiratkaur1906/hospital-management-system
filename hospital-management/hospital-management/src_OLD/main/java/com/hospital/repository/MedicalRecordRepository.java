package com.hospital.repository;

import com.hospital.entity.MedicalRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {

    Page<MedicalRecord> findByPatientIdOrderByVisitDateDesc(Long patientId, Pageable pageable);

    Page<MedicalRecord> findByDoctorIdOrderByVisitDateDesc(Long doctorId, Pageable pageable);

    Optional<MedicalRecord> findByAppointmentId(Long appointmentId);

    @Query("""
        SELECT m FROM MedicalRecord m
        WHERE m.patient.id = :patientId
          AND m.visitDate >= :from
        ORDER BY m.visitDate DESC
        """)
    List<MedicalRecord> findRecentHistory(
        @Param("patientId") Long patientId,
        @Param("from")      LocalDateTime from
    );

    @Query("""
        SELECT m FROM MedicalRecord m
        WHERE m.followUpRequired = true
          AND m.followUpDate BETWEEN :from AND :to
        """)
    List<MedicalRecord> findPendingFollowUps(
        @Param("from") LocalDateTime from,
        @Param("to")   LocalDateTime to
    );
}
