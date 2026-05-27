package com.hospital.selenium.utils;

import org.openqa.selenium.*;
import org.openqa.selenium.support.ui.*;

import java.time.Duration;

/**
 * Reusable wait utilities.
 * Using explicit waits everywhere — implicit waits are unreliable with dynamic React UIs.
 */
public class WaitHelper {

    private final WebDriver driver;
    private final WebDriverWait wait;
    private final WebDriverWait longWait;

    public WaitHelper(WebDriver driver) {
        this.driver   = driver;
        this.wait     = new WebDriverWait(driver, Duration.ofSeconds(10));
        this.longWait = new WebDriverWait(driver, Duration.ofSeconds(20));
    }

    /** Wait until element is visible and return it */
    public WebElement waitForVisible(By locator) {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(locator));
    }

    /** Wait until element is clickable */
    public WebElement waitForClickable(By locator) {
        return wait.until(ExpectedConditions.elementToBeClickable(locator));
    }

    /** Wait until text appears anywhere on the page */
    public boolean waitForText(String text) {
        return wait.until(ExpectedConditions.textToBePresentInElementLocated(
            By.tagName("body"), text));
    }

    /** Wait until element disappears (e.g. modal closing) */
    public boolean waitForInvisible(By locator) {
        return wait.until(ExpectedConditions.invisibilityOfElementLocated(locator));
    }

    /** Wait for URL to contain a path */
    public boolean waitForUrlContains(String path) {
        return wait.until(ExpectedConditions.urlContains(path));
    }

    /** Wait for element with data-testid attribute */
    public WebElement waitForTestId(String testId) {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.cssSelector("[data-testid='" + testId + "']")));
    }

    /** Click element by test ID */
    public void clickByTestId(String testId) {
        waitForClickable(By.cssSelector("[data-testid='" + testId + "']")).click();
    }

    /** Select option from a <select> by visible text */
    public void selectByText(By locator, String text) {
        new Select(waitForVisible(locator)).selectByVisibleText(text);
    }

    /** Select from a <select> by partial visible text */
    public void selectByPartialText(WebElement selectElement, String partial) {
        Select sel = new Select(selectElement);
        sel.getOptions().stream()
            .filter(o -> o.getText().contains(partial))
            .findFirst()
            .ifPresent(o -> sel.selectByVisibleText(o.getText()));
    }

    /** Pause for a set ms — use sparingly, prefer explicit waits */
    public void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) {}
    }
}
