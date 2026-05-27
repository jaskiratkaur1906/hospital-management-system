package com.hospital.selenium.pages;

import com.hospital.selenium.utils.WaitHelper;
import org.openqa.selenium.*;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.JavascriptExecutor;
import java.util.List;

public class AppointmentsPage {

    private final WebDriver driver;
    private final WaitHelper wait;

    public AppointmentsPage(WebDriver driver) {
        this.driver = driver;
        this.wait   = new WaitHelper(driver);
    }

    public void open() {
        driver.get("http://localhost:3000/appointments");
        wait.waitForTestId("book-appointment-btn");
        System.out.println("▶ Appointments page opened");
    }

    public String selectFirstPatientFilter() {
        WebElement select = wait.waitForVisible(
            By.cssSelector("[data-testid='filter-patient-select']"));
        Select sel = new Select(select);
        List<WebElement> options = sel.getOptions();
        if (options.size() < 2) throw new RuntimeException("No patients in dropdown");
        sel.selectByIndex(1);
        String name = options.get(1).getText().split("·")[0].trim();
        wait.sleep(1200);
        System.out.println("▶ Filter patient: " + name);
        return name;
    }

    public void clickBookAppointment() {
        wait.clickByTestId("book-appointment-btn");
        wait.waitForVisible(By.cssSelector("[data-testid='book-form']"));
        System.out.println("▶ Book modal opened");
    }

    public String selectFirstPatientInForm() {
        WebElement select = wait.waitForVisible(
            By.cssSelector("[data-testid='book-patient-select']"));
        Select sel = new Select(select);
        List<WebElement> options = sel.getOptions();
        if (options.size() < 2) throw new RuntimeException("No patients");
        sel.selectByIndex(1);
        String name = options.get(1).getText().trim();
        System.out.println("▶ Patient: " + name);
        return name;
    }

    public String selectFirstDoctorInForm() {
        WebElement select = wait.waitForVisible(
            By.cssSelector("[data-testid='book-doctor-select']"));
        Select sel = new Select(select);
        List<WebElement> options = sel.getOptions();
        if (options.size() < 2) throw new RuntimeException("No doctors");
        sel.selectByIndex(1);
        String name = options.get(1).getText().trim();
        System.out.println("▶ Doctor: " + name);
        return name;
    }

    /** Sends date in MMDDYYYY format — required for Windows Chrome date input */
    public void setDate(String isoDate) {
    WebElement input = wait.waitForVisible(
        By.cssSelector("[data-testid='book-date-input']"));

    // Use React's native value setter — bypasses React's controlled input
    ((JavascriptExecutor) driver).executeScript(
        "var nativeInputValueSetter = Object.getOwnPropertyDescriptor(" +
        "  window.HTMLInputElement.prototype, 'value').set;" +
        "nativeInputValueSetter.call(arguments[0], arguments[1]);" +
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));" +
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        input, isoDate);

    System.out.println("▶ Date: " + isoDate);
    wait.sleep(2500);
}

    public void clearAndSetDate(String isoDate) {
        WebElement input = driver.findElement(
            By.cssSelector("[data-testid='book-date-input']"));

        ((JavascriptExecutor) driver).executeScript(
            "var nativeInputValueSetter = Object.getOwnPropertyDescriptor(" +
            "  window.HTMLInputElement.prototype, 'value').set;" +
            "nativeInputValueSetter.call(arguments[0], arguments[1]);" +
            "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));" +
            "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
            input, isoDate);

        System.out.println("▶ Date changed: " + isoDate);
        wait.sleep(2500);
    }

    public boolean selectFirstAvailableSlot() {
        try {
            wait.waitForTestId("slot-picker");
            wait.sleep(500);
            List<WebElement> slots = driver.findElements(
                By.cssSelector("[data-testid='slot-picker'] button:not([disabled])"));
            if (slots.isEmpty()) {
                System.out.println("⚠ No available slots");
                return false;
            }
            slots.get(0).click();
            System.out.println("✓ Slot: " + slots.get(0).getText());
            return true;
        } catch (Exception e) {
            System.out.println("⚠ Slot picker error: " + e.getMessage());
            return false;
        }
    }

    public void enterReason(String reason) {
        driver.findElement(By.cssSelector("[data-testid='book-reason-input']"))
              .sendKeys(reason);
    }

    public void confirmBooking() {
        wait.waitForClickable(By.cssSelector("[data-testid='confirm-book-btn']")).click();
        System.out.println("▶ Confirm clicked");
        wait.sleep(2500);
    }

    public void closeModal() {
        try {
            driver.findElement(By.cssSelector(".modal-close")).click();
            wait.sleep(500);
        } catch (Exception ignored) {}
    }

    public void cancelFirstUpcomingAppointment(String reason) {
        List<WebElement> cancelBtns = driver.findElements(
            By.cssSelector("[data-testid^='cancel-btn-']"));
        if (cancelBtns.isEmpty())
            throw new RuntimeException("No cancel buttons found");
        cancelBtns.get(0).click();
        wait.waitForTestId("cancel-reason-input").sendKeys(reason);
        wait.waitForClickable(By.cssSelector("[data-testid='confirm-cancel-btn']")).click();
        wait.sleep(1500);
        System.out.println("✓ Cancelled");
    }

    public boolean hasUpcomingAppointments() {
        return !driver.findElements(
            By.cssSelector("[data-testid^='cancel-btn-']")).isEmpty();
    }

    public int getAppointmentCount() {
        // Count cancel buttons — they only appear on UPCOMING appointments
        // Cancelled/completed appointments move to the past table (no cancel button)
        return driver.findElements(
            By.cssSelector("[data-testid^='cancel-btn-']")).size();
    }

    public void selectPatientInForm(String p) { selectFirstPatientInForm(); }
    public void selectDoctorInForm(String d)  { selectFirstDoctorInForm(); }
    public void selectPatientFilter(String p) { selectFirstPatientFilter(); }
}
