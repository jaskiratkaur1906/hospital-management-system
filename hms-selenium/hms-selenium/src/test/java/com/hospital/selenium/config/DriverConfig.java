package com.hospital.selenium.config;

import io.github.bonigarcia.wdm.WebDriverManager;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.BeforeMethod;

import java.time.Duration;

/**
 * Base class for all Selenium tests.
 * Every test class extends this — it handles driver setup and teardown.
 */
public class DriverConfig {

    protected WebDriver driver;
    protected static final String BASE_URL = "http://localhost:3000";
    protected static final String ADMIN_USER = "admin";
    protected static final String ADMIN_PASS = "Admin123";

    @BeforeMethod
    public void setUp() {
        WebDriverManager.chromedriver().setup();   // auto-downloads correct ChromeDriver

        ChromeOptions options = new ChromeOptions();
        // Comment out headless to watch the browser run:
        // options.addArguments("--headless");
        options.addArguments("--window-size=1400,900");
        options.addArguments("--no-sandbox");
        options.addArguments("--disable-dev-shm-usage");

        driver = new ChromeDriver(options);
        driver.manage().timeouts().implicitlyWait(Duration.ofSeconds(8));
        driver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(15));
        driver.manage().window().maximize();

        System.out.println("✓ Chrome started");
    }

    @AfterMethod
    public void tearDown() {
        if (driver != null) {
            driver.quit();
            System.out.println("✓ Chrome closed");
        }
    }
}
