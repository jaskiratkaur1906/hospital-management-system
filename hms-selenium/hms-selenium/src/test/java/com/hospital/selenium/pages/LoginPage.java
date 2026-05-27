package com.hospital.selenium.pages;

import com.hospital.selenium.utils.WaitHelper;
import org.openqa.selenium.*;
import org.openqa.selenium.support.ui.*;

import java.time.Duration;

/**
 * Page Object for the Login page (localhost:3000/login)
 * Encapsulates all login interactions so tests stay clean.
 */
public class LoginPage {

    private final WebDriver driver;
    private final WaitHelper wait;

    public LoginPage(WebDriver driver) {
        this.driver = driver;
        this.wait   = new WaitHelper(driver);
    }

    public void open() {
        driver.get("http://localhost:3000/login");
        wait.waitForVisible(By.cssSelector(".login-card"));
        System.out.println("▶ Login page opened");
    }

    public void enterUsername(String username) {
        WebElement field = wait.waitForVisible(By.cssSelector("input[name='username']"));
        field.clear();
        field.sendKeys(username);
    }

    public void enterPassword(String password) {
        WebElement field = driver.findElement(By.cssSelector("input[name='password']"));
        field.clear();
        field.sendKeys(password);
    }

    public void clickSignIn() {
        driver.findElement(By.cssSelector(".submit-btn")).click();
    }

    /** Full login flow — enters credentials and waits for dashboard */
    public void loginAs(String username, String password) {
        open();
        enterUsername(username);
        enterPassword(password);
        clickSignIn();
        // Wait for dashboard to load
        new WebDriverWait(driver, Duration.ofSeconds(10))
            .until(ExpectedConditions.urlToBe("http://localhost:3000/"));
        System.out.println("✓ Logged in as: " + username);
    }

    public boolean isErrorDisplayed() {
        try {
            return driver.findElement(By.cssSelector(".form-error")).isDisplayed();
        } catch (NoSuchElementException e) {
            return false;
        }
    }

    public String getErrorMessage() {
        return driver.findElement(By.cssSelector(".form-error")).getText();
    }
}
