package com.hospital.repository;

import com.hospital.entity.Doctor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long>, JpaSpecificationExecutor<Doctor> {

    Optional<Doctor> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByLicenseNumber(String licenseNumber);

    Page<Doctor> findBySpecializationIgnoreCase(String specialization, Pageable pageable);
    Page<Doctor> findByStatus(Doctor.DoctorStatus status, Pageable pageable);

    @Query("SELECT DISTINCT d.specialization FROM Doctor d ORDER BY d.specialization")
    List<String> findAllSpecializations();

    @Query("""
        SELECT d FROM Doctor d
        WHERE d.status = 'AVAILABLE'
          AND LOWER(d.specialization) LIKE LOWER(CONCAT('%', :spec, '%'))
        """)
    Page<Doctor> findAvailableBySpecialization(@Param("spec") String specialization, Pageable pageable);
}
