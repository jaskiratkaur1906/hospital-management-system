package com.hospital.service;

import com.hospital.dto.DTOs.*;
import com.hospital.entity.*;
import com.hospital.exception.*;
import com.hospital.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AppointmentService {

    private final AppointmentRepository appointmentRepo;
    private final PatientRepository     patientRepo;
    private final DoctorRepository      doctorRepo;
    private final NotificationService   notificationService;

    @Value("${app.appointment.slot-duration-minutes:30}")
    private int slotDurationMinutes;

    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public AppointmentResponse bookAppointment(AppointmentRequest req) {
        Patient patient = patientRepo.findById(req.getPatientId())
            .orElseThrow(() -> new ResourceNotFoundException("Patient", req.getPatientId()));
        Doctor doctor = doctorRepo.findById(req.getDoctorId())
            .orElseThrow(() -> new ResourceNotFoundException("Doctor", req.getDoctorId()));

        validateDoctorAvailability(doctor, req.getAppointmentTime());
        validateWorkingHours(doctor, req.getAppointmentTime());

        LocalDateTime endTime = req.getAppointmentTime().plusMinutes(slotDurationMinutes);

        List<Appointment> conflicts = appointmentRepo.findConflictingAppointments(
            doctor.getId(), req.getAppointmentTime(), endTime);

        if (!conflicts.isEmpty()) {
            throw new AppointmentConflictException(
                "Doctor " + doctor.getFullName() + " is already booked at " + req.getAppointmentTime());
        }

        Appointment appointment = Appointment.builder()
            .patient(patient).doctor(doctor)
            .appointmentTime(req.getAppointmentTime()).endTime(endTime)
            .type(req.getType()).reason(req.getReason())
            .status(Appointment.AppointmentStatus.SCHEDULED).build();

        appointment = appointmentRepo.save(appointment);
        log.info("Appointment #{} booked", appointment.getId());
        notificationService.sendBookingConfirmation(appointment);
        return toResponse(appointment);
    }

    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public AppointmentResponse cancelAppointment(Long appointmentId, String reason) {
        Appointment appt = appointmentRepo.findById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("Appointment", appointmentId));
        if (appt.getStatus() == Appointment.AppointmentStatus.CANCELLED)
            throw new IllegalStateException("Appointment is already cancelled.");
        if (appt.getStatus() == Appointment.AppointmentStatus.COMPLETED)
            throw new IllegalStateException("Cannot cancel a completed appointment.");
        appt.cancel(reason);
        appointmentRepo.save(appt);
        notificationService.sendCancellationNotice(appt);
        return toResponse(appt);
    }

    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public AppointmentResponse completeAppointment(Long appointmentId, String notes) {
        Appointment appt = appointmentRepo.findById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("Appointment", appointmentId));
        if (appt.getStatus() != Appointment.AppointmentStatus.SCHEDULED
            && appt.getStatus() != Appointment.AppointmentStatus.CONFIRMED)
            throw new IllegalStateException("Only SCHEDULED or CONFIRMED appointments can be completed.");
        appt.complete(notes);
        return toResponse(appointmentRepo.save(appt));
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySlot> getDoctorAvailability(Long doctorId, LocalDateTime date) {
        Doctor doctor = doctorRepo.findById(doctorId)
            .orElseThrow(() -> new ResourceNotFoundException("Doctor", doctorId));
        if (doctor.getStatus() != Doctor.DoctorStatus.AVAILABLE)
            throw new DoctorUnavailableException("Doctor is not currently available.");

        LocalDateTime dayStart = date.toLocalDate().atTime(
            doctor.getWorkStartTime() != null ? doctor.getWorkStartTime() : java.time.LocalTime.of(9, 0));
        LocalDateTime dayEnd = date.toLocalDate().atTime(
            doctor.getWorkEndTime() != null ? doctor.getWorkEndTime() : java.time.LocalTime.of(17, 0));

        // Use the READ-ONLY query (no pessimistic lock) — display only, not for booking
        List<Appointment> booked = appointmentRepo.findBookedSlotsForAvailability(doctorId, dayStart, dayEnd);

        List<AvailabilitySlot> slots = new ArrayList<>();
        LocalDateTime cursor = dayStart;
        while (!cursor.plusMinutes(slotDurationMinutes).isAfter(dayEnd)) {
            final LocalDateTime slotStart = cursor;
            final LocalDateTime slotEnd   = cursor.plusMinutes(slotDurationMinutes);
            boolean isFree = booked.stream().noneMatch(a ->
                a.getAppointmentTime().isBefore(slotEnd) && a.getEndTime().isAfter(slotStart));
            slots.add(AvailabilitySlot.builder()
                .startTime(slotStart).endTime(slotEnd).available(isFree).build());
            cursor = slotEnd;
        }
        return slots;
    }

    @Transactional(readOnly = true)
    public PagedResponse<AppointmentResponse> getPatientAppointments(
            Long patientId, int page, int size, String sortBy, String sortDir) {



        Sort sort = sortDir.equalsIgnoreCase("asc")
            ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            // Use a safe default sort field to avoid JPA sort injection errors
        //String safeSortBy = "appointmentTime"; // always sort by this field
        //Sort sort = sortDir.equalsIgnoreCase("asc")
            //? Sort.by(safeSortBy).ascending() : Sort.by(safeSortBy).descending();


        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Appointment> result = appointmentRepo.findByPatientId(patientId, pageable);
        return PagedResponse.<AppointmentResponse>builder()
            .content(result.getContent().stream().map(this::toResponse).collect(Collectors.toList()))
            .page(result.getNumber()).size(result.getSize())
            .totalElements(result.getTotalElements())
            .totalPages(result.getTotalPages()).last(result.isLast()).build();
    }

    @Transactional(readOnly = true)
    public PagedResponse<AppointmentResponse> getDoctorAppointments(Long doctorId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("appointmentTime").descending());
        Page<Appointment> result = appointmentRepo.findByDoctorId(doctorId, pageable);
        return PagedResponse.<AppointmentResponse>builder()
            .content(result.getContent().stream().map(this::toResponse).collect(Collectors.toList()))
            .page(result.getNumber()).size(result.getSize())
            .totalElements(result.getTotalElements())
            .totalPages(result.getTotalPages()).last(result.isLast()).build();
    }

    private void validateDoctorAvailability(Doctor doctor, LocalDateTime time) {
        if (doctor.getStatus() != Doctor.DoctorStatus.AVAILABLE)
            throw new DoctorUnavailableException("Doctor " + doctor.getFullName() + " is not available.");
        if (doctor.getWorkingDays() != null && !doctor.getWorkingDays().isEmpty()
            && !doctor.getWorkingDays().contains(time.getDayOfWeek()))
            throw new DoctorUnavailableException("Doctor does not work on " + time.getDayOfWeek() + ".");
    }

    private void validateWorkingHours(Doctor doctor, LocalDateTime time) {
        if (doctor.getWorkStartTime() == null || doctor.getWorkEndTime() == null) return;
        if (time.toLocalTime().isBefore(doctor.getWorkStartTime())
            || time.toLocalTime().isAfter(doctor.getWorkEndTime().minusMinutes(slotDurationMinutes)))
            throw new InvalidAppointmentTimeException(
                "Appointment time is outside working hours "
                    + doctor.getWorkStartTime() + " – " + doctor.getWorkEndTime());
    }

    public AppointmentResponse toResponse(Appointment a) {
        return AppointmentResponse.builder()
            .id(a.getId()).patientId(a.getPatient().getId())
            .patientName(a.getPatient().getFullName())
            .doctorId(a.getDoctor().getId()).doctorName(a.getDoctor().getFullName())
            .doctorSpecialization(a.getDoctor().getSpecialization())
            .appointmentTime(a.getAppointmentTime()).endTime(a.getEndTime())
            .status(a.getStatus()).type(a.getType()).reason(a.getReason())
            .notes(a.getNotes()).createdAt(a.getCreatedAt()).build();
    }
}
