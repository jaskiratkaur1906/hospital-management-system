package com.hospital.selenium.pages;

import com.hospital.selenium.utils.WaitHelper;
import org.openqa.selenium.*;
import java.util.List;
import org.openqa.selenium.JavascriptExecutor;

public class DoctorAvailabilityPage {

    private final WebDriver driver;
    private final WaitHelper wait;

    public DoctorAvailabilityPage(WebDriver driver) {
        this.driver = driver;
        this.wait   = new WaitHelper(driver);
    }

    public void openDoctorsPage() {
        driver.get("http://localhost:3000/doctors");
        wait.waitForTestId("add-doctor-btn");
        System.out.println("▶ Doctors page opened");
    }

    public void clickAvailabilityForFirstDoctor() {
        List<WebElement> btns = driver.findElements(
            By.cssSelector("[data-testid^='availability-btn-']"));
        if (btns.isEmpty()) throw new RuntimeException("No doctors found");
        btns.get(0).click();
        wait.waitForTestId("availability-date-input");
        System.out.println("✓ Availability modal opened");
    }

    /** Sends date in MMDDYYYY format — required for Windows Chrome date input */
    public void setDate(String isoDate) {
    WebElement input = wait.waitForVisible(
        By.cssSelector("[data-testid='availability-date-input']"));
    
    ((JavascriptExecutor) driver).executeScript(
        "arguments[0].value = arguments[1]; " +
        "arguments[0].dispatchEvent(new Event('input', {bubbles: true})); " +
        "arguments[0].dispatchEvent(new Event('change', {bubbles: true}));",
        input, isoDate);
    
    System.out.println("▶ Availability date: " + isoDate);
    wait.sleep(2000);
}

    public boolean areSlotsVisible() {
        try {
            WebElement grid = wait.waitForTestId("availability-slots");
            boolean visible = grid.isDisplayed();
            System.out.println("   Slots grid visible: " + visible);
            return visible;
        } catch (Exception e) {
            System.out.println("   Slots grid not found");
            return false;
        }
    }

    public int countTotalSlots() {
        // Count by data-testid^='slot-' — each slot div has this attribute
        List<WebElement> slots = driver.findElements(
            By.cssSelector("[data-testid^='slot-']"));
        return slots.size();
    }

    public int countAvailableSlots() {
        List<WebElement> slots = driver.findElements(
            By.cssSelector("[data-testid^='slot-']"));
        long count = slots.stream()
            .filter(s -> {
                String style = s.getAttribute("style");
                return style != null && style.contains("teal");
            }).count();
        System.out.println("   Available slots: " + count);
        return (int) count;
    }

    public int countBookedSlots() {
        List<WebElement> slots = driver.findElements(
            By.cssSelector("[data-testid^='slot-']"));
        long count = slots.stream()
            .filter(s -> {
                String style = s.getAttribute("style");
                return style != null && style.contains("fff8f8");
            }).count();
        System.out.println("   Booked slots: " + count);
        return (int) count;
    }

    public void closeModal() {
        driver.findElements(By.cssSelector(".modal-close")).stream()
            .findFirst().ifPresent(WebElement::click);
        wait.sleep(300);
    }
}
