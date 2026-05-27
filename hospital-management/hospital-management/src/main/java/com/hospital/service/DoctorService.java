package com.hospital.service;

import com.hospital.dto.DTOs.*;
import com.hospital.entity.Doctor;
import com.hospital.exception.DuplicateResourceException;
import com.hospital.exception.ResourceNotFoundException;
import com.hospital.repository.DoctorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DoctorService {

    private final DoctorRepository doctorRepo;

    @Transactional
    public DoctorResponse createDoctor(DoctorRequest req) {
        if (doctorRepo.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Email " + req.getEmail() + " is already registered.");
        }
        if (doctorRepo.existsByLicenseNumber(req.getLicenseNumber())) {
            throw new DuplicateResourceException("License number " + req.getLicenseNumber() + " already exists.");
        }
        Doctor doctor = Doctor.builder()
            .firstName(req.getFirstName()).lastName(req.getLastName())
            .email(req.getEmail()).phone(req.getPhone())
            .specialization(req.getSpecialization()).licenseNumber(req.getLicenseNumber())
            .yearsOfExperience(req.getYearsOfExperience())
            .consultationFee(req.getConsultationFee())
            .workStartTime(req.getWorkStartTime()).workEndTime(req.getWorkEndTime())
            .workingDays(req.getWorkingDays()).build();
        return toResponse(doctorRepo.save(doctor));
    }

    @Transactional(readOnly = true)
    public DoctorResponse getDoctor(Long id) {
        return toResponse(doctorRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Doctor", id)));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DoctorResponse> listDoctors(String specialization, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("lastName").ascending());
        Page<Doctor> result = (specialization == null || specialization.isBlank())
            ? doctorRepo.findAll(pageable)
            : doctorRepo.findBySpecializationIgnoreCase(specialization, pageable);
        return PagedResponse.<DoctorResponse>builder()
            .content(result.getContent().stream().map(this::toResponse).collect(Collectors.toList()))
            .page(result.getNumber()).size(result.getSize())
            .totalElements(result.getTotalElements())
            .totalPages(result.getTotalPages()).last(result.isLast()).build();
    }

    @Transactional
    public DoctorResponse updateStatus(Long id, Doctor.DoctorStatus status) {
        Doctor doctor = doctorRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Doctor", id));
        doctor.setStatus(status);
        return toResponse(doctorRepo.save(doctor));
    }

    public DoctorResponse toResponse(Doctor d) {
        return DoctorResponse.builder()
            .id(d.getId()).firstName(d.getFirstName()).lastName(d.getLastName())
            .fullName(d.getFullName()).email(d.getEmail()).phone(d.getPhone())
            .specialization(d.getSpecialization()).licenseNumber(d.getLicenseNumber())
            .yearsOfExperience(d.getYearsOfExperience()).consultationFee(d.getConsultationFee())
            .workStartTime(d.getWorkStartTime()).workEndTime(d.getWorkEndTime())
            .workingDays(d.getWorkingDays()).status(d.getStatus()).createdAt(d.getCreatedAt()).build();
    }
}
