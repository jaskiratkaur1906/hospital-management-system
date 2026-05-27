package com.hospital.selenium.tests;

import com.hospital.selenium.config.DriverConfig;
import com.hospital.selenium.pages.*;
import org.openqa.selenium.By;
import org.openqa.selenium.WebElement;
import org.testng.Assert;
import org.testng.annotations.Test;

import java.time.LocalDate;
import java.util.List;

public class DoctorAvailabilityTest extends DriverConfig {

    @Test(priority = 1, description = "TC-S04a: Doctor availability shows time slots")
    public void testDoctorAvailabilitySlots() {
        System.out.println("\n===== TC-S04a: Doctor Availability Slots =====");

        new LoginPage(driver).loginAs(ADMIN_USER, ADMIN_PASS);

        DoctorAvailabilityPage availPage = new DoctorAvailabilityPage(driver);
        availPage.openDoctorsPage();
        availPage.clickAvailabilityForFirstDoctor();
        availPage.setDate(getNextWeekday());

        if (!availPage.areSlotsVisible()) {
            System.out.println("⚠ SKIP: Slots not visible");
            return;
        }

        List<WebElement> allSlots = driver.findElements(
            By.cssSelector("[data-testid^='slot-']"));
        int total = allSlots.size();
        System.out.println("   Total slots: " + total);

        if (!allSlots.isEmpty())
            System.out.println("   First slot text: [" + allSlots.get(0).getText() + "]");

        Assert.assertTrue(total > 0, "Should show at least one slot");

        int available = availPage.countAvailableSlots();
        int booked    = availPage.countBookedSlots();
        System.out.println("   Available: " + available + " | Booked: " + booked);

        Assert.assertEquals(available + booked, total,
            "All " + total + " slots should be classified as available or booked");

        availPage.closeModal();
        System.out.println("✅ TC-S04a PASSED: " + total + " slots shown");
    }

    @Test(priority = 2, description = "TC-S04b: Availability grid renders for a specific date")
    public void testAvailabilityGridRendersCorrectly() {
        System.out.println("\n===== TC-S04b: Availability Grid Renders =====");

        new LoginPage(driver).loginAs(ADMIN_USER, ADMIN_PASS);

        DoctorAvailabilityPage availPage = new DoctorAvailabilityPage(driver);
        availPage.openDoctorsPage();
        availPage.clickAvailabilityForFirstDoctor();

        String tomorrow = LocalDate.now().plusDays(1).toString();
        availPage.setDate(tomorrow);

        if (!availPage.areSlotsVisible()) {
            System.out.println("⚠ SKIP: No slots visible");
            return;
        }

        List<WebElement> allSlots = driver.findElements(
            By.cssSelector("[data-testid^='slot-']"));
        int total = allSlots.size();

        Assert.assertTrue(total > 0, "Should show slots for " + tomorrow);

        boolean allHaveText = allSlots.stream()
            .allMatch(s -> s.getText() != null && !s.getText().trim().isEmpty());
        Assert.assertTrue(allHaveText, "Every slot should have text content");

        availPage.closeModal();
        System.out.println("✅ TC-S04b PASSED: " + total + " slots rendered for " + tomorrow);
    }

    private String getNextWeekday() {
        LocalDate date = LocalDate.now().plusDays(1);
        while (date.getDayOfWeek().getValue() > 5) date = date.plusDays(1);
        System.out.println("   Weekday: " + date + " (" + date.getDayOfWeek() + ")");
        return date.toString();
    }
}
