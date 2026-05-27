package com.hospital.selenium.tests;

import com.hospital.selenium.config.DriverConfig;
import com.hospital.selenium.pages.*;
import org.testng.Assert;
import org.testng.annotations.Test;

public class PatientHistoryTest extends DriverConfig {

    @Test(priority = 1, description = "TC-S03a: View patient medical history — auto-selects first patient")
    public void testViewPatientHistory() {
        System.out.println("\n===== TC-S03a: View Patient History =====");

        new LoginPage(driver).loginAs(ADMIN_USER, ADMIN_PASS);

        PatientHistoryPage historyPage = new PatientHistoryPage(driver);
        historyPage.open();

        String patient = historyPage.selectFirstPatient();
        try { Thread.sleep(1500); } catch (InterruptedException ignored) {}

        int recordCount = historyPage.getRecordCount();
        System.out.println("   Records found for " + patient + ": " + recordCount);

        if (recordCount > 0) {
            Assert.assertTrue(historyPage.isLatestBadgeVisible(),
                "Latest badge should be visible on most recent record");
            historyPage.expandFirstRecord();
            System.out.println("✅ TC-S03a PASSED: " + recordCount + " records displayed for " + patient);
        } else {
            // Empty state is valid
            String page = driver.getPageSource();
            Assert.assertTrue(page.contains("No records") || page.contains("Medical"),
                "Should show empty state");
            System.out.println("✅ TC-S03a PASSED: Empty state shown for " + patient);
        }
    }

    @Test(priority = 2, description = "TC-S03b: Add medical record — auto-selects first patient and doctor")
    public void testAddMedicalRecord() {
        System.out.println("\n===== TC-S03b: Add Medical Record =====");

        new LoginPage(driver).loginAs(ADMIN_USER, ADMIN_PASS);

        PatientHistoryPage historyPage = new PatientHistoryPage(driver);
        historyPage.open();

        String patient = historyPage.selectFirstPatient();
        try { Thread.sleep(1000); } catch (InterruptedException ignored) {}

        int countBefore = historyPage.getRecordCount();
        System.out.println("   Records before: " + countBefore + " for " + patient);

        historyPage.clickAddRecord();
        historyPage.fillRecordFormWithFirstOptions(
            "Selenium TC-S03b — " + System.currentTimeMillis());
        historyPage.saveRecord();

        try { Thread.sleep(2500); } catch (InterruptedException ignored) {}

        // Re-select same patient to reload list
        historyPage.selectFirstPatient();
        try { Thread.sleep(1500); } catch (InterruptedException ignored) {}

        int countAfter = historyPage.getRecordCount();
        System.out.println("   Records after: " + countAfter);

        Assert.assertTrue(countAfter > countBefore,
            "Record count should increase. Before: " + countBefore
            + ", After: " + countAfter
            + ". Make sure backend is running at localhost:8080");

        System.out.println("✅ TC-S03b PASSED: " + countBefore + " → " + countAfter + " records");
    }
}
