package com.hospital.service;

import com.hospital.entity.Appointment;
import com.hospital.entity.MedicalRecord;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;

@Service
@Slf4j
public class NotificationService {

    @Value("${twilio.account-sid}")   private String accountSid;
    @Value("${twilio.auth-token}")    private String authToken;
    @Value("${twilio.phone-number}")  private String fromNumber;
    @Value("${twilio.enabled:false}") private boolean twilioEnabled;

    private static final DateTimeFormatter FMT =
        DateTimeFormatter.ofPattern("MMMM d, yyyy 'at' h:mm a");

    @PostConstruct
    public void init() {
        if (twilioEnabled) {
            Twilio.init(accountSid, authToken);
            log.info("Twilio initialized — SMS notifications active");
        } else {
            log.info("Twilio disabled — SMS will be logged only");
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void sendBookingConfirmation(Appointment appointment) {
        String body = String.format(
            "Hello %s, your appointment with %s is confirmed for %s. — City Hospital",
            appointment.getPatient().getFullName(),
            appointment.getDoctor().getFullName(),
            appointment.getAppointmentTime().format(FMT)
        );
        send(appointment.getPatient().getPhone(), body);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void sendCancellationNotice(Appointment appointment) {
        String body = String.format(
            "Hello %s, your appointment with %s on %s has been cancelled. — City Hospital",
            appointment.getPatient().getFullName(),
            appointment.getDoctor().getFullName(),
            appointment.getAppointmentTime().format(FMT)
        );
        send(appointment.getPatient().getPhone(), body);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void sendFollowUpReminder(MedicalRecord record) {
        String body = String.format(
            "Reminder: %s, your follow-up is due on %s. Please call us. — City Hospital",
            record.getPatient().getFullName(),
            record.getFollowUpDate().format(FMT)
        );
        send(record.getPatient().getPhone(), body);
    }

    private void send(String toPhone, String body) {
        if (!twilioEnabled) {
            log.info("[SMS MOCK] To: {} | Message: {}", toPhone, body);
            return;
        }
        try {
            Message message = Message.creator(
                new PhoneNumber(toPhone),
                new PhoneNumber(fromNumber),
                body
            ).create();
            log.info("SMS sent to {} — SID: {}", toPhone, message.getSid());
        } catch (Exception e) {
            log.error("Failed to send SMS to {}: {}", toPhone, e.getMessage());
        }
    }
}
