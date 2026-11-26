using System.Diagnostics;
using System.Globalization;
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;

return new CommerceSuite().Run(args);

internal sealed class CommerceSuite
{
    private readonly string origin = Environment.GetEnvironmentVariable("DEMO_ORIGIN")
        ?? throw new InvalidOperationException("Start with npm run test:csharp.");
    private readonly string artifacts = Path.GetFullPath("../../artifacts/csharp");

    public int Run(string[] args)
    {
        var endpoint = new Uri(origin);
        if (!endpoint.IsLoopback || endpoint.Scheme != "http")
            throw new InvalidOperationException("Use the local demonstration server.");

        bool manual = args.Contains("--manual");
        (string Id, Action<IWebDriver> Test)[] cases =
        [
            ("CS-01 discovery and deduplication", DiscoverCatalog),
            ("CS-02 cart quantity and totals", ValidateCart),
            ("CS-03 manual-review gate", driver => ReviewGate(driver, manual)),
            ("CS-04 diagnostic PNG output", DiagnosticOutput)
        ];
        int passed = 0;
        foreach (var (id, test) in cases)
        {
            ChromeDriver? driver = null;
            try
            {
                driver = OpenBrowser(manual && id.StartsWith("CS-03", StringComparison.Ordinal));
                test(driver);
                passed++;
                Console.WriteLine($"PASS {id}");
            }
            catch (Exception error)
            {
                Console.Error.WriteLine($"FAIL {id}: {error.Message}");
                if (driver is not null)
                {
                    try { Console.Error.WriteLine($"Screenshot: {SaveScreenshot(driver, id[..5])}"); }
                    catch (Exception diagnostic) { Console.Error.WriteLine($"Screenshot unavailable: {diagnostic.Message}"); }
                }
            }
            finally
            {
                try { driver?.Dispose(); }
                catch (WebDriverException error) { Console.Error.WriteLine($"Browser cleanup: {error.Message}"); }
            }
        }
        Console.WriteLine($"C# SUMMARY: {passed} passed, {cases.Length - passed} failed.");
        return passed == cases.Length ? 0 : 1;
    }

    private static ChromeDriver OpenBrowser(bool visible)
    {
        var options = new ChromeOptions();
        if (!visible) options.AddArgument("--headless=new");
        options.AddArgument("--disable-dev-shm-usage");
        options.AddArgument("--disable-gpu");
        if (Environment.GetEnvironmentVariable("CHROME_NO_SANDBOX") == "1") options.AddArgument("--no-sandbox");
        options.AddArgument("--window-size=1280,900");
        if (Environment.GetEnvironmentVariable("CHROME_BINARY") is { Length: > 0 } binary)
            options.BinaryLocation = binary;
        return Environment.GetEnvironmentVariable("CHROME_DRIVER") is { Length: > 0 } driverPath
            ? new ChromeDriver(ChromeDriverService.CreateDefaultService(
                Path.GetDirectoryName(Path.GetFullPath(driverPath))!, Path.GetFileName(driverPath)), options)
            : new ChromeDriver(options);
    }

    private void DiscoverCatalog(IWebDriver driver)
    {
        driver.Navigate().GoToUrl(origin);
        Wait(driver, d => Cards(d).Count == 2, "first catalog batch");
        Clickable(driver, By.Id("more")).Click();
        Wait(driver, d => Text(d, "catalog-status") == "All products loaded", "second catalog batch");
        var cards = Cards(driver);
        Same(5, cards.Count, "raw card count");
        var skus = cards.Where(card => int.Parse(card.GetDomAttribute("data-stock")!, CultureInfo.InvariantCulture) > 0)
            .Select(card => card.GetDomAttribute("data-sku")!.Trim().ToUpperInvariant())
            .Distinct(StringComparer.Ordinal).ToArray();
        Same("MUG-101,PEN-102,BAG-103", string.Join(',', skus), "in-stock SKU sequence");
    }

    private void ValidateCart(IWebDriver driver)
    {
        driver.Navigate().GoToUrl(origin);
        Clickable(driver, Button("Add Morning mug")).Click();
        ExpectCart(driver, "1", "$12.99");
        Clickable(driver, Button("Increase Morning mug")).Click();
        ExpectCart(driver, "2", "$25.98");
        Clickable(driver, Button("Add Blue pen")).Click();
        ExpectCart(driver, "3", "$29.48");
        Clickable(driver, Button("Decrease Blue pen")).Click();
        ExpectCart(driver, "2", "$25.98");
        Same(1, driver.FindElements(By.CssSelector("#cart-lines li")).Count, "remaining cart lines");
    }

    private void ReviewGate(IWebDriver driver, bool manual)
    {
        driver.Navigate().GoToUrl(origin + "/?review=1");
        var approve = Clickable(driver, By.Id("approve"));
        Same(false, driver.FindElement(By.Id("catalog")).Displayed, "catalog hidden before confirmation");
        if (manual)
        {
            Console.WriteLine("Select Confirm demo session in Chrome, then press Enter here.");
            if (Console.ReadLine() is null) throw new InvalidOperationException("An interactive terminal is required.");
        }
        else approve.Click();
        Wait(driver, d => Cards(d).Count == 2, "catalog after confirmation");
        Same(false, driver.FindElement(By.Id("review")).Displayed, "review hidden after confirmation");
    }

    private void DiagnosticOutput(IWebDriver driver)
    {
        driver.Navigate().GoToUrl(origin);
        Wait(driver, d => Cards(d).Count == 2, "first catalog batch");
        const string probe = "controlled-diagnostic-probe";
        try { Same(99, Cards(driver).Count, probe); }
        catch (InvalidOperationException error) when (error.Message.StartsWith(probe, StringComparison.Ordinal))
        {
            var path = SaveScreenshot(driver, "diagnostic-probe");
            var signature = File.ReadAllBytes(path).Take(8);
            if (!signature.SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }))
                throw new InvalidOperationException("Unexpected diagnostic file format.");
            return;
        }
        throw new InvalidOperationException("The diagnostic probe did not trigger its controlled mismatch.");
    }

    private string SaveScreenshot(IWebDriver driver, string name)
    {
        Directory.CreateDirectory(artifacts);
        string file = Path.Combine(artifacts, $"{name}-{DateTime.UtcNow:yyyyMMddHHmmssfff}.png");
        ((ITakesScreenshot)driver).GetScreenshot().SaveAsFile(file);
        return file;
    }

    private static void ExpectCart(IWebDriver driver, string count, string subtotal) =>
        Wait(driver, d => Text(d, "cart-count") == count && Text(d, "cart-subtotal") == subtotal,
            $"cart count {count} and subtotal {subtotal}");

    private static IWebElement Clickable(IWebDriver driver, By by)
    {
        IWebElement? target = null;
        Wait(driver, d =>
        {
            target = d.FindElements(by).FirstOrDefault(element => element.Displayed && element.Enabled);
            return target is not null;
        }, $"clickable {by}");
        return target!;
    }

    private static void Wait(IWebDriver driver, Func<IWebDriver, bool> ready, string description)
    {
        var timer = Stopwatch.StartNew();
        while (timer.Elapsed < TimeSpan.FromSeconds(8))
        {
            try { if (ready(driver)) return; }
            catch (StaleElementReferenceException) { }
            Thread.Sleep(75);
        }
        throw new TimeoutException($"Timed out waiting for {description}.");
    }

    private static void Same<T>(T expected, T actual, string label)
    {
        if (!EqualityComparer<T>.Default.Equals(expected, actual))
            throw new InvalidOperationException($"{label}: expected {expected}, observed {actual}.");
    }

    private static IReadOnlyCollection<IWebElement> Cards(IWebDriver driver) =>
        driver.FindElements(By.CssSelector("#products li"));
    private static string Text(IWebDriver driver, string id) => driver.FindElement(By.Id(id)).Text;
    private static By Button(string name) => By.XPath($"//button[normalize-space(.)='{name}']");
}
