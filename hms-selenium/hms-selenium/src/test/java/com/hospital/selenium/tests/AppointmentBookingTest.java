package com.hospital.selenium.tests;

import com.hospital.selenium.config.DriverConfig;
import com.hospital.selenium.pages.*;
import org.openqa.selenium.By;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.testng.Assert;
import org.testng.annotations.Test;

import java.time.Duration;
import java.time.LocalDate;

public class AppointmentBookingTest extends DriverConfig {

    @Test(priority = 1, description = "TC-S01: Book appointment end-to-end")
    public void testBookAppointmentEndToEnd() {
        System.out.println("\n===== TC-S01: Book Appointment =====");

        new LoginPage(driver).loginAs(ADMIN_USER, ADMIN_PASS);

        AppointmentsPage apptPage = new AppointmentsPage(driver);
        apptPage.open();

        String patient = apptPage.selectFirstPatientFilter();
        try { Thread.sleep(1500); } catch (InterruptedException ignored) {}
        int countBefore = apptPage.getAppointmentCount();
        System.out.println("   Appointments before: " + countBefore);

        apptPage.clickBookAppointment();
        apptPage.selectFirstPatientInForm();
        apptPage.selectFirstDoctorInForm();

        apptPage.setDate(LocalDate.now().plusDays(1).toString());
        boolean slotSelected = apptPage.selectFirstAvailableSlot();
        if (!slotSelected) {
            apptPage.clearAndSetDate(LocalDate.now().plusDays(2).toString());
            slotSelected = apptPage.selectFirstAvailableSlot();
        }
        if (!slotSelected) {
            System.out.println("⚠ SKIP: No slots available");
            apptPage.closeModal();
            return;
        }

        apptPage.enterReason("Selenium TC-S01");
        apptPage.confirmBooking();

        try {
            new WebDriverWait(driver, Duration.ofSeconds(6))
                .until(ExpectedConditions.invisibilityOfElementLocated(
                    By.cssSelector(".modal-overlay")));
        } catch (Exception ignored) {}

        try { Thread.sleep(1500); } catch (InterruptedException ignored) {}

        apptPage.selectFirstPatientFilter();
        try { Thread.sleep(1500); } catch (InterruptedException ignored) {}

        int countAfter = apptPage.getAppointmentCount();
        System.out.println("   Appointments after: " + countAfter);

        Assert.assertTrue(countAfter > countBefore,
            "Count should increase. Before: " + countBefore + ", After: " + countAfter
            + ". Check Spring Boot terminal for errors.");

        System.out.println("✅ TC-S01 PASSED: " + patient + " — " + countBefore + " → " + countAfter);
    }

    @Test(priority = 2, description = "TC-S02: Cancel an existing appointment")
    public void testCancelAppointment() {
        System.out.println("\n===== TC-S02: Cancel Appointment =====");

        new LoginPage(driver).loginAs(ADMIN_USER, ADMIN_PASS);

        AppointmentsPage apptPage = new AppointmentsPage(driver);
        apptPage.open();

        String patient = apptPage.selectFirstPatientFilter();
        try { Thread.sleep(1500); } catch (InterruptedException ignored) {}

        if (!apptPage.hasUpcomingAppointments()) {
            System.out.println("▶ No upcoming appointments — booking one first...");
            apptPage.clickBookAppointment();
            apptPage.selectFirstPatientInForm();
            apptPage.selectFirstDoctorInForm();
            apptPage.setDate(LocalDate.now().plusDays(3).toString());
            boolean slot = apptPage.selectFirstAvailableSlot();
            if (!slot) {
                apptPage.clearAndSetDate(LocalDate.now().plusDays(4).toString());
                slot = apptPage.selectFirstAvailableSlot();
            }
            if (!slot) {
                System.out.println("⚠ SKIP: No slots to book");
                apptPage.closeModal();
                return;
            }
            apptPage.enterReason("Pre-cancel");
            apptPage.confirmBooking();
            try { Thread.sleep(3000); } catch (InterruptedException ignored) {}
            apptPage.selectFirstPatientFilter();
            try { Thread.sleep(1500); } catch (InterruptedException ignored) {}
        }

        int before = apptPage.getAppointmentCount();
        System.out.println("   Before cancel: " + before);

        apptPage.cancelFirstUpcomingAppointment("Patient rescheduling — TC-S02");
        try { Thread.sleep(2000); } catch (InterruptedException ignored) {}

        int after = apptPage.getAppointmentCount();
        System.out.println("   After cancel: " + after);

        Assert.assertTrue(after < before,
            "Count should decrease. Before: " + before + ", After: " + after);

        System.out.println("✅ TC-S02 PASSED: Cancelled for " + patient);
    }
}
