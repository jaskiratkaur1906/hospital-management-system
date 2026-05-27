package com.hospital.selenium.pages;

import com.hospital.selenium.utils.WaitHelper;
import org.openqa.selenium.*;
import org.openqa.selenium.support.ui.Select;

import java.util.List;

public class PatientHistoryPage {

    private final WebDriver driver;
    private final WaitHelper wait;

    public PatientHistoryPage(WebDriver driver) {
        this.driver = driver;
        this.wait   = new WaitHelper(driver);
    }

    public void open() {
        driver.get("http://localhost:3000/records");
        wait.waitForTestId("history-patient-select");
        System.out.println("▶ Patient History page opened");
    }

    /** Select FIRST real patient in dropdown */
    public String selectFirstPatient() {
        WebElement select = wait.waitForVisible(
            By.cssSelector("[data-testid='history-patient-select']"));
        Select sel = new Select(select);
        List<WebElement> options = sel.getOptions();
        if (options.size() < 2) throw new RuntimeException("No patients in dropdown");
        sel.selectByIndex(1);
        String name = options.get(1).getText().split("·")[0].trim();
        wait.sleep(1500);
        System.out.println("▶ Patient selected: " + name);
        return name;
    }

    // Legacy method
    public void selectPatient(String partial) { selectFirstPatient(); }

    public boolean hasRecords() {
        List<WebElement> records = driver.findElements(
            By.cssSelector("[data-testid^='record-']"));
        System.out.println("   Records found: " + records.size());
        return !records.isEmpty();
    }

    public int getRecordCount() {
        return driver.findElements(By.cssSelector("[data-testid^='record-']")).size();
    }

    public void expandFirstRecord() {
        List<WebElement> records = driver.findElements(
            By.cssSelector("[data-testid^='record-']"));
        if (records.isEmpty()) throw new RuntimeException("No records to expand");
        records.get(0).click();
        wait.sleep(400);
        System.out.println("✓ First record expanded");
    }

    public boolean isLatestBadgeVisible() {
        try {
            return driver.findElement(
                By.xpath("//*[contains(@class,'badge-green') and contains(text(),'Latest')]"))
                .isDisplayed();
        } catch (NoSuchElementException e) { return false; }
    }

    public void clickAddRecord() {
        wait.clickByTestId("add-record-btn");
        wait.waitForTestId("record-form");
        System.out.println("▶ Add record modal opened");
    }

    /** Fill form using FIRST available patient and doctor */
    public void fillRecordFormWithFirstOptions(String diagnosis) {
        // Select first patient
        WebElement patSelect = wait.waitForVisible(
            By.cssSelector("[data-testid='record-patient-select']"));
        Select patSel = new Select(patSelect);
        if (patSel.getOptions().size() > 1) {
            patSel.selectByIndex(1);
            System.out.println("▶ Patient selected: " + patSel.getOptions().get(1).getText());
        }

        // Select first doctor
        WebElement docSelect = driver.findElement(
            By.cssSelector("[data-testid='record-doctor-select']"));
        Select docSel = new Select(docSelect);
        if (docSel.getOptions().size() > 1) {
            docSel.selectByIndex(1);
            System.out.println("▶ Doctor selected: " + docSel.getOptions().get(1).getText());
        }

        // Enter diagnosis
        WebElement diagInput = driver.findElement(
            By.cssSelector("[data-testid='record-diagnosis-input']"));
        diagInput.clear();
        diagInput.sendKeys(diagnosis);
        System.out.println("✓ Diagnosis: " + diagnosis);
    }

    // Legacy method
    public void fillRecordForm(String p, String d, String diagnosis) {
        fillRecordFormWithFirstOptions(diagnosis);
    }

    public void saveRecord() {
        wait.clickByTestId("save-record-btn");
        wait.sleep(2000);
        System.out.println("✓ Save clicked");
    }

    public boolean isSaveSuccessful() {
        try { return wait.waitForText("saved"); }
        catch (Exception e) { return false; }
    }
}
