# Execution results

Final successful local runs on 26 November 2026. The host was Windows 11, using Node.js 24.20.0, the .NET 8 target, Maven 3.9.7 with JDK 22 and Java 17 release compilation, and Chromium Headless Shell 158. Browser traffic was directed to the loopback demo.

| Suite | Cases passed | Failures | Evidence |
|---|---:|---:|---|
| Node API and data quality | 8 / 8 | 0 | API-01 through API-05 and DQ-01 through DQ-03 passed. |
| Selenium C# | 4 / 4 | 0 | CS-01 through CS-04 passed. The screenshot probe saved a valid PNG. |
| Selenium Java JUnit | 2 / 2 | 0 | Surefire reported two tests, zero failures, errors or skips. |
| Playwright TypeScript | 3 / 3 | 0 | The JUnit reporter recorded three tests, zero failures or errors. |

[Observed browser cases](evidence/BROWSER_CASE_RESULTS.json) and the [C# diagnostic PNG](evidence/selenium-csharp-diagnostic.png) are included. The browser case names and statuses were distilled from the recorded runners. The full local XML reports may include host-specific paths and are generated afresh by the test commands.

## Run limits

- The CS-03 automated control path and PW-03 passed. A person did not perform the interactive C# path during these runs.
- Standard Chrome exited during initial Windows sandbox attempts. The final suites ran on Chromium Headless Shell, and Playwright then completed cleanly with the fixture server managed by the shared runner.
- Java Selenium reported a DevTools-version warning for Chromium 158. Both tests completed through WebDriver without using the Java DevTools API.
- GitHub Actions workflows are included for future hosted execution. These results are from local execution.
