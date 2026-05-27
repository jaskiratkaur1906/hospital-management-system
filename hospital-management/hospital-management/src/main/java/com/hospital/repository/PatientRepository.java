package com.hospital.repository;

import com.hospital.entity.Patient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long>, JpaSpecificationExecutor<Patient> {

    Optional<Patient> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);

    Page<Patient> findByStatus(Patient.PatientStatus status, Pageable pageable);

    @Query("""
        SELECT p FROM Patient p
        WHERE LOWER(p.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(p.lastName)  LIKE LOWER(CONCAT('%', :q, '%'))
           OR LOWER(p.email)     LIKE LOWER(CONCAT('%', :q, '%'))
           OR p.phone             LIKE CONCAT('%', :q, '%')
        """)
    Page<Patient> searchPatients(@Param("q") String query, Pageable pageable);
}
