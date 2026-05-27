package com.hospital.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.hospital.entity.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

/**
 * All DTOs in one file for brevity.
 * In a larger project, split into separate files under dto/request and dto/response.
 */
public class DTOs {

    // ═══════════════════════════════════════════════════════
    //  AUTH
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank private String username;
        @NotBlank private String password;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class AuthResponse {
        private String accessToken;
        private String tokenType = "Bearer";
        private long expiresIn;
        private String role;
        private String username;
    }

    // ═══════════════════════════════════════════════════════
    //  PATIENT
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class PatientRequest {
        @NotBlank @Size(min = 2, max = 50) private String firstName;
        @NotBlank @Size(min = 2, max = 50) private String lastName;
        @NotBlank @Email                   private String email;
        @NotBlank @Pattern(regexp = "^\\+?[1-9]\\d{1,14}$") private String phone;
        @NotNull  @Past                    private LocalDate dateOfBirth;
        @NotNull                           private Patient.Gender gender;
        private String address;
        private String bloodGroup;
        private String allergies;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class PatientResponse {
        private Long id;
        private String firstName;
        private String lastName;
        private String fullName;
        private String email;
        private String phone;
        private LocalDate dateOfBirth;
        private Patient.Gender gender;
        private String address;
        private String bloodGroup;
        private String allergies;
        private Patient.PatientStatus status;
        private int totalAppointments;
        private LocalDateTime createdAt;
    }

    // ═══════════════════════════════════════════════════════
    //  DOCTOR
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class DoctorRequest {
        @NotBlank @Size(min = 2, max = 50) private String firstName;
        @NotBlank @Size(min = 2, max = 50) private String lastName;
        @NotBlank @Email                   private String email;
        @NotBlank @Pattern(regexp = "^\\+?[1-9]\\d{1,14}$") private String phone;
        @NotBlank                          private String specialization;
        @NotBlank                          private String licenseNumber;
        @Min(0) @Max(60)                   private Integer yearsOfExperience;
        @DecimalMin("0.0")                 private Double consultationFee;
        private LocalTime workStartTime;
        private LocalTime workEndTime;
        private Set<DayOfWeek> workingDays;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class DoctorResponse {
        private Long id;
        private String firstName;
        private String lastName;
        private String fullName;
        private String email;
        private String phone;
        private String specialization;
        private String licenseNumber;
        private Integer yearsOfExperience;
        private Double consultationFee;
        private LocalTime workStartTime;
        private LocalTime workEndTime;
        private Set<DayOfWeek> workingDays;
        private Doctor.DoctorStatus status;
        private LocalDateTime createdAt;
    }

    // ═══════════════════════════════════════════════════════
    //  APPOINTMENT
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class AppointmentRequest {
        @NotNull               private Long patientId;
        @NotNull               private Long doctorId;

        /**
         * @Future enforced here (Bean Validation API).
         * Custom validator FutureWorkingHoursValidator additionally checks
         * the time falls within the doctor's working hours.
         */
        @NotNull @Future(message = "Appointment must be scheduled in the future")
        private LocalDateTime appointmentTime;

        @NotNull               private Appointment.AppointmentType type;
        @Size(max = 500)       private String reason;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class AppointmentResponse {
        private Long id;
        private Long patientId;
        private String patientName;
        private Long doctorId;
        private String doctorName;
        private String doctorSpecialization;
        private LocalDateTime appointmentTime;
        private LocalDateTime endTime;
        private Appointment.AppointmentStatus status;
        private Appointment.AppointmentType type;
        private String reason;
        private String notes;
        private LocalDateTime createdAt;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class CancelRequest {
        @NotBlank @Size(max = 500) private String reason;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class CompleteRequest {
        @NotBlank private String notes;
    }

    // ═══════════════════════════════════════════════════════
    //  MEDICAL RECORD
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class MedicalRecordRequest {
        @NotNull               private Long patientId;
        @NotNull               private Long doctorId;
        private Long appointmentId;
        @NotBlank              private String diagnosis;
        private String prescription;
        private String treatmentPlan;
        private String labResults;
        private Boolean followUpRequired;
        private LocalDateTime followUpDate;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class MedicalRecordResponse {
        private Long id;
        private Long patientId;
        private String patientName;
        private Long doctorId;
        private String doctorName;
        private LocalDateTime visitDate;
        private String diagnosis;
        private String prescription;
        private String treatmentPlan;
        private String labResults;
        private Boolean followUpRequired;
        private LocalDateTime followUpDate;
        private LocalDateTime createdAt;
    }

    // ═══════════════════════════════════════════════════════
    //  AVAILABILITY
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class AvailabilitySlot {
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private boolean available;
    }

    // ═══════════════════════════════════════════════════════
    //  GENERIC API RESPONSE WRAPPER
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class ApiResponse<T> {
        private boolean success;
        private String message;
        private T data;

        public static <T> ApiResponse<T> success(T data) {
            return ApiResponse.<T>builder().success(true).data(data).build();
        }

        public static <T> ApiResponse<T> success(String message, T data) {
            return ApiResponse.<T>builder().success(true).message(message).data(data).build();
        }

        public static <T> ApiResponse<T> error(String message) {
            return ApiResponse.<T>builder().success(false).message(message).build();
        }
    }

    // ═══════════════════════════════════════════════════════
    //  PAGINATION META
    // ═══════════════════════════════════════════════════════

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class PagedResponse<T> {
        private List<T> content;
        private int page;
        private int size;
        private long totalElements;
        private int totalPages;
        private boolean last;
    }
}
