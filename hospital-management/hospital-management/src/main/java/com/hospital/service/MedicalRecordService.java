package com.hospital.service;

import com.hospital.dto.DTOs.*;
import com.hospital.entity.*;
import com.hospital.exception.ResourceNotFoundException;
import com.hospital.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MedicalRecordService {

    private final MedicalRecordRepository recordRepo;
    private final PatientRepository       patientRepo;
    private final DoctorRepository        doctorRepo;
    private final AppointmentRepository   appointmentRepo;

    @Transactional
    public MedicalRecordResponse createRecord(MedicalRecordRequest req) {
        Patient patient = patientRepo.findById(req.getPatientId())
            .orElseThrow(() -> new ResourceNotFoundException("Patient", req.getPatientId()));
        Doctor doctor = doctorRepo.findById(req.getDoctorId())
            .orElseThrow(() -> new ResourceNotFoundException("Doctor", req.getDoctorId()));

        Appointment appt = null;
        if (req.getAppointmentId() != null) {
            appt = appointmentRepo.findById(req.getAppointmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", req.getAppointmentId()));
        }

        MedicalRecord record = MedicalRecord.builder()
            .patient(patient).doctor(doctor).appointment(appt)
            .visitDate(LocalDateTime.now())
            .diagnosis(req.getDiagnosis()).prescription(req.getPrescription())
            .treatmentPlan(req.getTreatmentPlan()).labResults(req.getLabResults())
            .followUpRequired(req.getFollowUpRequired() != null && req.getFollowUpRequired())
            .followUpDate(req.getFollowUpDate()).build();

        return toResponse(recordRepo.save(record));
    }

    @Transactional(readOnly = true)
    public PagedResponse<MedicalRecordResponse> getPatientHistory(Long patientId, int page, int size) {
        if (!patientRepo.existsById(patientId)) {
            throw new ResourceNotFoundException("Patient", patientId);
        }
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicalRecord> result = recordRepo.findByPatientIdOrderByVisitDateDesc(patientId, pageable);
        return PagedResponse.<MedicalRecordResponse>builder()
            .content(result.getContent().stream().map(this::toResponse).collect(Collectors.toList()))
            .page(result.getNumber()).size(result.getSize())
            .totalElements(result.getTotalElements())
            .totalPages(result.getTotalPages()).last(result.isLast()).build();
    }

    @Transactional(readOnly = true)
    public MedicalRecordResponse getRecord(Long id) {
        return toResponse(recordRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("MedicalRecord", id)));
    }

    private MedicalRecordResponse toResponse(MedicalRecord r) {
        return MedicalRecordResponse.builder()
            .id(r.getId()).patientId(r.getPatient().getId())
            .patientName(r.getPatient().getFullName())
            .doctorId(r.getDoctor().getId()).doctorName(r.getDoctor().getFullName())
            .visitDate(r.getVisitDate()).diagnosis(r.getDiagnosis())
            .prescription(r.getPrescription()).treatmentPlan(r.getTreatmentPlan())
            .labResults(r.getLabResults()).followUpRequired(r.getFollowUpRequired())
            .followUpDate(r.getFollowUpDate()).createdAt(r.getCreatedAt()).build();
    }
}
