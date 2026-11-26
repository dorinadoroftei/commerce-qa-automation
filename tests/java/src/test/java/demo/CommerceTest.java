package demo;

import java.net.URI;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;

public class CommerceTest {
    private WebDriver driver;
    private WebDriverWait wait;
    private static final By CARDS = By.cssSelector("#products li");

    @Before
    public void start() {
        String origin = System.getenv("DEMO_ORIGIN");
        if (origin == null) throw new IllegalStateException("Start with npm run test:java.");
        URI uri = URI.create(origin);
        if (!"http".equals(uri.getScheme()) || !"127.0.0.1".equals(uri.getHost())) {
            throw new IllegalStateException("Use the local demonstration server.");
        }
        String executable = System.getenv("CHROME_DRIVER");
        if (executable != null && !executable.isBlank()) {
            System.setProperty("webdriver.chrome.driver", Path.of(executable).toAbsolutePath().toString());
        }
        ChromeOptions options = new ChromeOptions();
        options.addArguments("--headless=new", "--disable-dev-shm-usage", "--disable-gpu", "--window-size=1280,900");
        if ("1".equals(System.getenv("CHROME_NO_SANDBOX"))) options.addArguments("--no-sandbox");
        String binary = System.getenv("CHROME_BINARY");
        if (binary != null && !binary.isBlank()) options.setBinary(binary);
        driver = new ChromeDriver(options);
        wait = new WebDriverWait(driver, Duration.ofSeconds(8));
        driver.get(origin);
    }

    @After
    public void stop() {
        if (driver != null) driver.quit();
    }

    @Test
    public void discoversDelayedProductsAndDeduplicates() {
        wait.until(ExpectedConditions.numberOfElementsToBe(CARDS, 2));
        wait.until(ExpectedConditions.elementToBeClickable(By.id("more"))).click();
        var cards = wait.until(ExpectedConditions.numberOfElementsToBe(CARDS, 5));
        var skus = cards.stream().map(card -> card.getDomAttribute("data-sku").trim().toUpperCase(Locale.ROOT))
            .distinct().toList();
        assertEquals(List.of("MUG-101", "PEN-102", "BAG-103", "NOTE-104"), skus);
        assertFalse(driver.findElement(button("Out of stock")).isEnabled());
    }

    @Test
    public void cartUpdatesWithoutRefreshAndReturnsToEmpty() {
        wait.until(ExpectedConditions.elementToBeClickable(button("Add Blue pen"))).click();
        wait.until(ExpectedConditions.textToBe(By.id("cart-subtotal"), "$3.50"));
        assertEquals("1", driver.findElement(By.id("cart-count")).getText());
        wait.until(ExpectedConditions.elementToBeClickable(button("Decrease Blue pen"))).click();
        wait.until(ExpectedConditions.textToBe(By.id("cart-subtotal"), "$0.00"));
        assertEquals("0", driver.findElement(By.id("cart-count")).getText());
        assertEquals(0, driver.findElements(By.cssSelector("#cart-lines li")).size());
    }

    private static By button(String label) {
        return By.xpath("//button[normalize-space(.)='" + label + "']");
    }
}
