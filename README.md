# Commerce QA Automation

[![Commerce QA](https://github.com/dorinadoroftei/commerce-qa-automation/actions/workflows/commerce.yml/badge.svg?branch=main)](https://github.com/dorinadoroftei/commerce-qa-automation/actions/workflows/commerce.yml)

A self-contained storefront on loopback, with intentionally duplicated catalog cards, delayed catalog loading, integer-cent cart quotes, inventory limits, and an optional human review step. The repository demonstrates browser automation, API contracts, and data quality with synthetic data.

## Run the demo

Use Node.js 22 or later. Start with `npm start` and open `http://127.0.0.1:4173`. The fixture server binds to loopback. The catalog comes in two batches and the cart resets on page reload.

## Run the checks

| Check | Prerequisites | Command |
|---|---|---|
| API and catalog data quality | Node.js 22+ | `npm test` |
| Selenium C# | .NET 8 SDK, Chrome or Chromium, and compatible ChromeDriver | `npm run test:csharp` |
| Selenium Java | JDK 17+, Maven 3.9+, Chrome or Chromium, and compatible ChromeDriver | `npm run test:java` |
| Playwright TypeScript | Node.js 22+ and Playwright Chromium | `npm ci`, then `npx playwright install chromium`, then `npm run test:playwright` |

Each browser runner starts and stops its own local fixture on an ephemeral port. Set `CHROME_DRIVER` and optionally `CHROME_BINARY` to absolute executable paths to use a preinstalled matching pair. Without those variables, Selenium attempts standard browser and driver discovery. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` only to use an explicitly compatible local Chromium installation. On Linux, use `npx playwright install --with-deps chromium` if system libraries are missing. In a restricted, disposable local test environment only, `CHROME_NO_SANDBOX=1` opts the Selenium browser process out of its own sandbox. Leave it unset during regular use.

### Human-in-the-loop scenario

Run `npm run test:csharp -- --manual` from an interactive desktop terminal. In the visible Chrome window for CS-03 select **Confirm demo session**, then press Enter in the terminal. The runner resumes and asserts that the catalog is visible. The default automated suite clicks the synthetic confirmation itself so it can run without a person in CI.

### Outputs

- C# writes diagnostic PNGs to `artifacts/csharp/`, including a controlled screenshot probe. Its exit code reflects the suite verdict.
- Java records Surefire XML and text reports in `tests/java/target/surefire-reports/`.
- Playwright writes JUnit XML to `artifacts/playwright/junit.xml` and retains diagnostic screenshots and traces on failure.
- [Test cases](docs/TEST_CASES.md) specify expected outcomes. [Execution results](docs/TEST_RESULTS.md) describe the runs actually observed.

## What the repository demonstrates

| From prior practice | Newly implemented in this repository |
|---|---|
| C# and Selenium browser flows, conditional waits, DOM extraction, deduplication, cart checks and diagnostic screenshots | Standalone synthetic implementation with explicit assertions, a screenshot probe and repeatable local server |
| Java, Maven and Selenium browser exercises | Independently authored JUnit tests laid out under Maven's test source directory and run with Surefire |
| Pausing then resuming an automated workflow after a manual action | Optional interactive review gate and an automated control path |
| Catalog and form validation experience | JSON contract tests, deterministic data-quality fixtures and negative API cases |
| Playwright and TypeScript experience cited by the portfolio owner | Newly written tests against the demonstration storefront |

The project was created with AI-assisted development. Source and fixtures were authored for this repository, with automated validations reported separately. Commercial pages, customer data, historical screenshots, proprietary code and prior Git history were excluded.

## Limits

The storefront holds its cart in the tab and provides a stateless quote API. It covers catalog display, cart math and failure states. Payment, checkout, authentication, persistence, concurrency between users, accessibility conformance and a cross-browser matrix are outside the demonstration. GitHub Actions configuration is included, with hosted runs available after repository publication.
