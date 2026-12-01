# Agentic Playwright Testing

[![Playwright Tests](https://github.com/MilosHajdukovic/capstone/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/MilosHajdukovic/capstone/actions/workflows/playwright.yml?query=branch%3Amain)

This project demonstrates setting up a Playwright testing framework with MCP and Claude Code. The demo app used for testing is BookNow, a simple hotel-booking app. There are two versions of the app, `booknow-broken` with seeded bugs and `booknow-fixed` without the seeded bugs.

**Tech stack:** Playwright with TypeScript, Playwright MCP, Claude Code, ESLint.

## Project layout

```
.
├── booknow-broken/               # the app under test, with seeded bugs
├── booknow-fixed/                # the same app with the seeded bugs fixed (same structure and element IDs)
├── tests/
│   ├── pages/                    # page objects: LoginPage, RoomsPage, BookingPage, ConfirmPage, NavBar
│   ├── support/                  # helpers, e.g. booking dates built relative to today
│   ├── fixtures.ts               # shared fixtures: page objects, credentials and a logged-in page
│   └── *.spec.ts                 # one spec per feature: login, rooms, booking, confirm
├── prompts/                      # the prompts used in each phase, numbered in the order they were run
├── .claude/skills/               # project skills the agent follows (see Project skills)
├── bug-reports/                  # one report per confirmed defect
├── docs/images/                  # screenshots used in this README
├── requirements.md               # the Sprint 1 spec, the source of truth
├── qa-exploration-notes.md       # notes from phases 1 and 2: how the app actually behaves
├── test-cases-draft-review.md    # the test cases from phase 3, reviewed and approved by the tester
├── playwright.config.ts          # picks the app with BOOKNOW_APP and starts its server
└── .env.example                  # the public practice credentials
```

## Setup

Prerequisites:
- [Node.js](https://nodejs.org/) (the project was built on Node 22)
- [Claude Code](https://claude.com/claude-code), only for the agent-assisted phases. You don't need it to run the tests.

Install dependencies:

    npm install
    npx playwright install chromium

Create your `.env` file from the example. The tests read the login credentials from it and stop with an error if they are missing:

    cp .env.example .env

## Running the apps

BookNow is plain static files (`index.html`, `app.js`, `style.css`) with no backend or build step, so any static server works. From the repo root:

    npx serve booknow-broken -l 3000     # app under test, http://localhost:3000
    npx serve booknow-fixed -l 3001      # corrected app, http://localhost:3001

Each app has its own port, so both can run at the same time. `booknow-broken` is the app under test. `booknow-fixed` is used only to confirm that the tests pass once the bugs are fixed.

You only need to start a server by hand to explore an app in the browser. For test runs, Playwright starts the right server itself (`webServer` in `playwright.config.ts`). The `BOOKNOW_APP` environment variable picks the app, and the default is `booknow-broken`. The same suite runs against either app without any code changes.

## Running the tests

The suite runs in Chromium only, which matches the scope of `requirements.md`. Add `BOOKNOW_APP=booknow-fixed` in front of any command below to run it against the fixed app.

    npx playwright test                              # the whole suite
    npx playwright test tests/login.spec.ts          # one spec file
    npx playwright test -g "TC-LOGIN-01"             # tests whose title matches the text
    npx playwright test --headed                     # watch the browser while the tests run
    npx playwright test --ui                         # interactive UI mode
    npx playwright test --debug                      # step through a test in the inspector
    npx playwright show-report                       # open the HTML report of the last run

## Linting

The specs are checked with ESLint and `eslint-plugin-playwright`:

    npm run lint          # report problems
    npm run lint:fix      # fix what can be fixed automatically

## Continuous integration

[`.github/workflows/playwright.yml`](.github/workflows/playwright.yml) runs on every push to `main` and every pull request into `main`. The credentials come from the `BOOKNOW_EMAIL` and `BOOKNOW_PASSWORD` repository secrets.

| Check | What it runs | Green means |
| --- | --- | --- |
| Lint | `npm run lint` | No ESLint errors |
| Playwright (booknow-fixed) | The suite without `@open-question` and `@known-defect` tests | The corrected app passes every gated test |
| Playwright (booknow-broken) | The full suite | The suite still catches the seeded bugs. It turns red if every test passes. |

A green badge does not mean the app has no known issues:
- **Known defects:** `@known-defect` tests fail on both apps because of a real defect outside the seeded set (currently BUG-012). They are kept out of the gate but not hidden.
- **Open questions:** `@open-question` tests propose answers that the product owner hasn't confirmed.

The `booknow-fixed` job still runs both groups in a separate step that can't fail the job.

Each run's **Summary** page (Actions tab → open a run) shows a table per job:
- pass and fail counts
- every failing test with its first error line
- the known issues on `booknow-fixed`

The HTML report and traces are attached to the run as artifacts. The full list of known bugs is in the [Bug summary](#bug-summary).

## Credentials

| Email | Password |
| --- | --- |
| `guest@booknow.com` | `stay2026` |

This is a static practice app with no backend to protect, so these credentials are public on purpose. The project still follows these good practices:

- Playwright tests read the credentials from environment variables instead of hardcoding them:
  - `process.env.BOOKNOW_EMAIL`
  - `process.env.BOOKNOW_PASSWORD`
- The test-authoring skill forbids hardcoded credentials, and prompt 09 tells the agent to read them from `process.env` with no default values.
- `.gitignore` excludes `.env*` files, which can contain credentials and API keys. `.env.example` is still committed.
- `.gitignore` excludes Playwright output that could expose sensitive data:
  - `/playwright/.auth/`: saved login sessions, including cookies and local storage
  - `/test-results/`, `/playwright-report/` and `/blob-report/`: screenshots, videos or traces that can capture values entered during tests.

## Playwright MCP

Claude Code drives the browser through the [Playwright MCP server](https://github.com/microsoft/playwright-mcp).
It is configured at **local scope**, so the config lives in the user's `~/.claude.json`, not in this repo, and there is no `.mcp.json`.

Why local scope:
- It keeps machine-specific tool config out of the repo.
- The setup is documented and reproducible through a prompt instead.

To set it up on your machine, run the prompt in [`prompts/01-set-up-mcp.md`](prompts/01-set-up-mcp.md) in Claude Code, or run:

    claude mcp add --scope local playwright -- npx @playwright/mcp@latest
    npx playwright install chromium

The MCP server writes page snapshots and screenshots to `.playwright-mcp/`, which is gitignored.

## How testing works in this project

Prompts are used to direct the process. The source of truth for expected behavior is [`requirements.md`](requirements.md), the Sprint 1 spec for BookNow. The testing process has five phases:
1. Agent-assisted exploration of the app
2. Closing the coverage gap against `requirements.md`
3. Test case design
4. Implementing the test cases as Playwright specs
5. Running the suite, triaging failures and reporting bugs

In every phase the agent drafts and the tester reviews. Nothing is saved until the tester is satisfied with it.

### Project skills

Project skills are written instructions that Claude Code loads for a specific kind of task. They keep the agent's output consistent from one run to the next. Four skills were created for this project:

| Skill | File | Used in phase | What it defines |
| --- | --- | --- | --- |
| test-case-design | [`.claude/skills/test-case-design/SKILL.md`](.claude/skills/test-case-design/SKILL.md) | 3 | Positive, negative and edge cases in the `TC-<FEATURE>-<NN>` format, based on `requirements.md` and the exploration notes |
| test-authoring | [`.claude/skills/test-authoring/SKILL.md`](.claude/skills/test-authoring/SKILL.md) | 4 | Rules for Playwright specs: locators, assertions, page objects, fixtures and credentials |
| flake-triage | [`.claude/skills/flake-triage/SKILL.md`](.claude/skills/flake-triage/SKILL.md) | 5 | How to decide from reruns and traces whether a failure is a real bug or a flaky test |
| bug-reporting | [`.claude/skills/bug-reporting/SKILL.md`](.claude/skills/bug-reporting/SKILL.md) | 5 | The format of a developer-ready bug report |

### Agent-assisted exploration of the app

**Prompts:** [`02-scouting-prompt.md`](prompts/02-scouting-prompt.md), [`03-log-in-section-exploration-and-notes.md`](prompts/03-log-in-section-exploration-and-notes.md), [`04-available-rooms-exploration-and-notes.md`](prompts/04-available-rooms-exploration-and-notes.md), [`05-booking-form-exploration-and-notes.md`](prompts/05-booking-form-exploration-and-notes.md), [`06-confirmation-page-exploration-and-notes.md`](prompts/06-confirmation-page-exploration-and-notes.md)

The initial exploration does not use any requirement document, but relies on checks conducted by the agent.
When the exploration is done, the agent outputs draft notes. It is up to the tester to decide whether the notes are correct and useful before saving them in `qa-exploration-notes.md`.

```mermaid
flowchart TD
    Start(["Start"])
    S1[/"1. Tester instructs agent to explore app or app section"/]
    S2[/"2. Playwright drives browser through MCP and collects data"/]
    S3[/"3. Agent outputs notes draft"/]
    S4{"4. Is the tester satisfied with the notes?"}
    S4a{"Significant errors in the notes draft?"}
    S4b[/"Review the prompt and go to 1."/]
    S4c[/"Correct notes by hand and go to 5."/]
    S5[("5. Notes are saved in qa-exploration-notes.md")]
    End(["End"])

    Start --> S1 --> S2 --> S3 --> S4
    S4 -- Yes --> S5
    S4 -- No --> S4a
    S4a -- Yes --> S4b --> S1
    S4a -- No --> S4c --> S5
    S5 --> End

    classDef tester fill:#EEEDFE,stroke:#534AB7,color:#26215C
    classDef agent fill:#E6F1FB,stroke:#185FA5,color:#042C53
    classDef artifact fill:#F1EFE8,stroke:#5F5E5A,color:#2C2C2A
    class S1,S4b,S4c tester
    class S2,S3 agent
    class S5 artifact
```

### Closing the coverage gap against `requirements.md`

**Prompt:** [`07-checking-coverage-against-requirements.md`](prompts/07-checking-coverage-against-requirements.md)

The first exploration catches the usual mistakes without looking at any spec. This phase checks the notes against `requirements.md`, requirement by requirement. The agent explores any requirement that was not checked yet, marks each checked one PASS or FAIL, and ties every surprise in the notes to the requirement it breaks.

```mermaid
flowchart TD
    Start(["Start"])
    S6[/"6. Tester instructs agent to verify notes against requirements.md"/]
    S7[/"7. Agent reports coverage gaps"/]
    S8{"8. Is the coverage gap closed?"}
    S8a{"Significant part of requirements is not covered?"}
    S8b[/"Review the prompt and go to 6."/]
    S8c[/"Correct the notes by hand and go to 9."/]
    S9[("9. Notes are saved in qa-exploration-notes.md")]
    End(["End"])

    Start --> S6 --> S7 --> S8
    S8 -- Yes --> S9
    S8 -- No --> S8a
    S8a -- Yes --> S8b --> S6
    S8a -- No --> S8c --> S9
    S9 --> End

    classDef tester fill:#EEEDFE,stroke:#534AB7,color:#26215C
    classDef agent fill:#E6F1FB,stroke:#185FA5,color:#042C53
    classDef artifact fill:#F1EFE8,stroke:#5F5E5A,color:#2C2C2A
    class S6,S8b,S8c tester
    class S7 agent
    class S9 artifact
```

### Test case design

**Prompt:** [`08-test-cases-draft.md`](prompts/08-test-cases-draft.md)

The agent designs the test cases from `requirements.md`, the exploration notes and the test-case-design skill. Where the app behaves differently from `requirements.md`, the expected result follows the requirement and the case is flagged as a planned regression. Where the requirement is silent or ambiguous, the case is marked OPEN QUESTION instead of guessed.

```mermaid
flowchart TD
    Start(["Start"])
    S10[/"10. Tester instructs agent to create test cases draft from requirements.md, notes and the test-case-design skill"/]
    S11[/"11. Agent outputs the test cases draft"/]
    S12{"12. Is the tester satisfied with the test cases draft?"}
    S12a{"Significant errors in test cases draft?"}
    S12b[/"Review the test-case-design skill and go to 10."/]
    S12c[/"Correct test cases by hand and go to 13."/]
    S13[("13. Test cases are reviewed and saved in test-cases-draft-review.md")]
    End(["End"])

    Start --> S10 --> S11 --> S12
    S12 -- Yes --> S13
    S12 -- No --> S12a
    S12a -- Yes --> S12b --> S10
    S12a -- No --> S12c --> S13
    S13 --> End

    classDef tester fill:#EEEDFE,stroke:#534AB7,color:#26215C
    classDef agent fill:#E6F1FB,stroke:#185FA5,color:#042C53
    classDef artifact fill:#F1EFE8,stroke:#5F5E5A,color:#2C2C2A
    class S10,S12b,S12c tester
    class S11 agent
    class S13 artifact
```

### Implementing the test cases as Playwright specs

**Prompt:** [`09-create-and-review-test-cases.md`](prompts/09-create-and-review-test-cases.md)

The agent first builds the shared test code, then writes specs only for the feature sections the tester marked `Status: APPROVED` in `test-cases-draft-review.md`. Before the first run, the agent reviews its own specs for fragile locators, weak assertions, false greens, and planned regressions that were weakened to match the broken app.

```mermaid
flowchart TD
    Start(["Start"])
    S14[/"14. Tester instructs agent to set up config, page objects and fixtures with the test-authoring skill"/]
    S15[/"15. Agent creates tests/pages/ and tests/fixtures.ts"/]
    S16[/"16. Tester instructs agent to write specs for the APPROVED test cases with the test-authoring skill"/]
    S17[/"17. Agent writes the specs"/]
    S18[/"18. Tester instructs agent to review the specs"/]
    S19[/"19. Agent reviews the specs before the first run"/]
    S20{"20. Is the tester satisfied with the specs?"}
    S20a[/"Pick the review fixes to apply and go to 18."/]
    S21[("21. Specs are saved in tests/*.spec.ts")]
    End(["End"])

    Start --> S14 --> S15 --> S16 --> S17 --> S18 --> S19 --> S20
    S20 -- Yes --> S21
    S20 -- No --> S20a --> S18
    S21 --> End

    classDef tester fill:#EEEDFE,stroke:#534AB7,color:#26215C
    classDef agent fill:#E6F1FB,stroke:#185FA5,color:#042C53
    classDef artifact fill:#F1EFE8,stroke:#5F5E5A,color:#2C2C2A
    class S14,S16,S18,S20a tester
    class S15,S17,S19 agent
    class S21 artifact
```

### Running the suite, triaging failures and reporting bugs

**Prompt:** [`10-finding-and-reporting-bugs.md`](prompts/10-finding-and-reporting-bugs.md)

The suite runs against both apps, and every failure is compared across them. A test that fails on `booknow-broken` but passes on `booknow-fixed` most likely found a seeded bug. Each failure is rerun three times and its trace is read before it is classified as a real bug or a flaky test. If a failure is only about the wording of a message and `requirements.md` does not give the exact text, the agent asks the tester instead of deciding. Several tests can fail because of one defect, so real bugs are grouped by root cause, and each root cause gets one report.

```mermaid
flowchart TD
    Start(["Start"])
    S22[/"22. Tester instructs agent to run the suite against both apps"/]
    S23[/"23. Agent compares the results and groups the failures"/]
    S24[/"24. Tester instructs agent to triage the failures with the flake-triage skill"/]
    S25[/"25. Agent reruns each failure, reads the traces and classifies it"/]
    S26{"26. Real bug?"}
    S26a[/"Flaky test: fix the flaky tests and go to 22."/]
    S27[/"27. Agent drafts one report per root cause with the bug-reporting skill and confirms the steps in the browser"/]
    S28{"28. Is the tester satisfied with the report?"}
    S28a{"Significant errors in the report?"}
    S28b[/"Review the prompt or skill and go to 27."/]
    S28c[/"Correct the report by hand and go to 29."/]
    S29[("29. Reports are saved in bug-reports/")]
    End(["End"])

    Start --> S22 --> S23 --> S24 --> S25 --> S26
    S26 -- No --> S26a --> S22
    S26 -- Yes --> S27 --> S28
    S28 -- Yes --> S29
    S28 -- No --> S28a
    S28a -- Yes --> S28b --> S27
    S28a -- No --> S28c --> S29
    S29 --> End

    classDef tester fill:#EEEDFE,stroke:#534AB7,color:#26215C
    classDef agent fill:#E6F1FB,stroke:#185FA5,color:#042C53
    classDef artifact fill:#F1EFE8,stroke:#5F5E5A,color:#2C2C2A
    class S22,S24,S26a,S28b,S28c tester
    class S23,S25,S27 agent
    class S29 artifact
```

## Test results

The same Playwright suite (104 tests, Chromium) was run against both apps. The screenshots below are from the Playwright HTML reports of those runs.

### booknow-broken: 28 passed, 76 failed

![Playwright HTML report for booknow-broken: 104 tests, 28 passed, 76 failed](docs/images/playwright-report-broken.png)

### booknow-fixed: 94 passed, 10 failed

![Playwright HTML report for booknow-fixed: 104 tests, 94 passed, 10 failed](docs/images/playwright-report-fixed.png)

The 10 failures on `booknow-fixed` are 9 `@open-question` tests (questions for the product owner, not bugs) and 1 `@known-defect` test (a real defect that exists in both apps, BUG-012).

### Bug summary

Each confirmed defect has a full report in [`bug-reports/`](bug-reports/), with steps to reproduce, the requirement it breaks and the tests that caught it.

| ID | Bug | Severity | Also in booknow-fixed |
| --- | --- | --- | --- |
| [BUG-001](bug-reports/BUG-001-login-accepts-any-credentials.md) | Login accepts wrong, empty or malformed credentials and shows no error | Critical | No |
| [BUG-002](bug-reports/BUG-002-protected-pages-reachable-without-login.md) | Rooms, Booking and Confirmation pages open without logging in | High | No |
| [BUG-003](bug-reports/BUG-003-navbar-visible-before-login.md) | Navigation bar is visible on the login page before sign-in | Medium | No |
| [BUG-004](bug-reports/BUG-004-password-not-masked.md) | Password field shows typed characters in plain text | High | No |
| [BUG-005](bug-reports/BUG-005-discount-calculated-wrong.md) | Discounted prices are too high on room cards and in the booking summary | High | No |
| [BUG-006](bug-reports/BUG-006-nights-and-total-never-update.md) | Nights and Estimated Total don't update when dates are picked | High | No |
| [BUG-007](bug-reports/BUG-007-booking-form-has-no-validation.md) | Booking is confirmed with empty or invalid fields and no field errors | Critical | No |
| [BUG-008](bug-reports/BUG-008-confirmation-missing-reference-and-summary.md) | Confirmation page shows no booking reference and no summary | High | No |
| [BUG-009](bug-reports/BUG-009-deluxe-room-image-broken.md) | Deluxe Room card image fails to load | Medium | No |
| [BUG-010](bug-reports/BUG-010-family-suite-description-cut-off.md) | Family Suite description is cut off mid-word | Low | No |
| [BUG-011](bug-reports/BUG-011-tab-title-untitled.md) | Browser tab title reads "Untitled" on every page | Low | No |
| [BUG-012](bug-reports/BUG-012-confirmation-renders-guest-input-as-html.md) | Confirmation summary renders HTML typed into the guest name | Medium | Yes (`@known-defect`) |

## Authors

- [@MilosHajdukovic](https://github.com/MilosHajdukovic)
