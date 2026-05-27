package com.hospital.service;

import com.hospital.dto.DTOs.*;
import com.hospital.entity.Patient;
import com.hospital.exception.DuplicateResourceException;
import com.hospital.exception.ResourceNotFoundException;
import com.hospital.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PatientService {

    private final PatientRepository patientRepo;

    @Transactional
    public PatientResponse createPatient(PatientRequest req) {
        if (patientRepo.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("A patient with email " + req.getEmail() + " already exists.");
        }
        Patient patient = Patient.builder()
            .firstName(req.getFirstName())
            .lastName(req.getLastName())
            .email(req.getEmail())
            .phone(req.getPhone())
            .dateOfBirth(req.getDateOfBirth())
            .gender(req.getGender())
            .address(req.getAddress())
            .bloodGroup(req.getBloodGroup())
            .allergies(req.getAllergies())
            .build();
        return toResponse(patientRepo.save(patient));
    }

    @Transactional(readOnly = true)
    public PatientResponse getPatientByEmail(String email) {
        return toResponse(patientRepo.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("No patient record found for: " + email)));
    }

    @Transactional(readOnly = true)
    public PatientResponse getPatient(Long id) {
        return toResponse(patientRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Patient", id)));
    }

    @Transactional(readOnly = true)
    public PagedResponse<PatientResponse> searchPatients(String query, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("lastName").ascending());
        Page<Patient> result = (query == null || query.isBlank())
            ? patientRepo.findAll(pageable)
            : patientRepo.searchPatients(query, pageable);
        return PagedResponse.<PatientResponse>builder()
            .content(result.getContent().stream().map(this::toResponse).collect(Collectors.toList()))
            .page(result.getNumber()).size(result.getSize())
            .totalElements(result.getTotalElements())
            .totalPages(result.getTotalPages()).last(result.isLast()).build();
    }

    @Transactional
    public PatientResponse updatePatient(Long id, PatientRequest req) {
        Patient patient = patientRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Patient", id));
        if (!patient.getEmail().equals(req.getEmail()) && patientRepo.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Email " + req.getEmail() + " is already in use.");
        }
        patient.setFirstName(req.getFirstName());
        patient.setLastName(req.getLastName());
        patient.setEmail(req.getEmail());
        patient.setPhone(req.getPhone());
        patient.setDateOfBirth(req.getDateOfBirth());
        patient.setGender(req.getGender());
        patient.setAddress(req.getAddress());
        patient.setBloodGroup(req.getBloodGroup());
        patient.setAllergies(req.getAllergies());
        return toResponse(patientRepo.save(patient));
    }

    @Transactional
    public void deactivatePatient(Long id) {
        Patient patient = patientRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Patient", id));
        patient.setStatus(Patient.PatientStatus.INACTIVE);
        patientRepo.save(patient);
    }

    public PatientResponse toResponse(Patient p) {
        return PatientResponse.builder()
            .id(p.getId()).firstName(p.getFirstName()).lastName(p.getLastName())
            .fullName(p.getFullName()).email(p.getEmail()).phone(p.getPhone())
            .dateOfBirth(p.getDateOfBirth()).gender(p.getGender())
            .address(p.getAddress()).bloodGroup(p.getBloodGroup())
            .allergies(p.getAllergies()).status(p.getStatus())
            .totalAppointments(p.getAppointments().size())
            .createdAt(p.getCreatedAt()).build();
    }
}
