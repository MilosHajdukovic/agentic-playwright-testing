# Finding and reporting bugs

There are four prompts here: run the full suite against both apps, triage the failures with the flake-triage skill, write one bug report with the bug-reporting skill, and then write the rest of the reports for review.


## Run the full suite against both apps

```
Run the whole Playwright suite against both apps. Don't fix or change anything.

1. booknow-broken (the default):
   PLAYWRIGHT_HTML_OUTPUT_DIR=playwright-report/broken PLAYWRIGHT_HTML_OPEN=never \
   npx playwright test --trace on --reporter=list,html --output=test-results/broken

2. booknow-fixed:
   BOOKNOW_APP=booknow-fixed PLAYWRIGHT_HTML_OUTPUT_DIR=playwright-report/fixed PLAYWRIGHT_HTML_OPEN=never \
   npx playwright test --trace on --reporter=list,html --output=test-results/fixed

Build the summary from the list output. When it's done, open both HTML reports for me.
Run each one as a background command, because show-report keeps running until it's stopped:
   npx playwright show-report playwright-report/broken --port 9323
   npx playwright show-report playwright-report/fixed --port 9324
Give me both URLs. Leave the servers running until I say I'm done with them.

Summarise:
- Passed and failed counts for each app.
- One table of every test that failed on either app: TC ID and title, tags,
  result on broken, result on fixed, and a one-line reason (expected vs actual).
- Group the rows:
  A. Fails on broken, passes on fixed (likely a seeded bug)
  B. Fails on both (a test problem or a defect outside the seeded set)
  C. Passes on broken, fails on fixed (unexpected, so flag it)
  D. Any @open-question test, whatever its result (a question for the product owner, not a bug)
```


## Triage the failures

```
Following @.claude/skills/flake-triage/SKILL.md, triage every failure in groups A, B and C
from the last run. Don't edit any test or app file.

1. Consistency: rerun each failing test 3 times on the app it failed on:
   --repeat-each=3 --trace on --reporter=list --output=test-results/rerun-<app>
   (select tests by file or -g with the TC ID). Never use the default output folder
   or the html reporter here, so the prompt 1 traces and reports are kept.
2. Cause and trace evidence: open the trace for each failure under test-results/<app>/
   (and the reruns under test-results/rerun-<app>/) and cite what it shows: the app's
   real state compared with what the test expected.
3. Classify each failure as REAL BUG or FLAKY TEST, exactly as the skill says.
   For a FLAKY TEST, name the specific fix but don't apply it.
4. If a failure is only about the wording of a message and requirements.md doesn't
   give the exact text, stop and ask me. Don't decide it's a bug on your own.
5. For group B, say whether it's a test problem or a real defect that also exists in
   booknow-fixed. A real defect is a candidate for the @known-defect tag. Don't add the tag yet.

Then group the REAL BUG failures by root cause. Several tests can fail because of the
same defect. Output a table: root cause, the requirement in requirements.md it breaks,
and the TC IDs that fail because of it. Each root cause becomes one bug report.
List the group D open questions separately.
```


## Write one bug report

```
Following @.claude/skills/bug-reporting/SKILL.md, write a report for the highest-severity
root cause from the triage table.

Sources:
- the failing test or tests and their traces under test-results/broken/
- the section of requirements.md that the behavior breaks (this is the Expected result)
- the passing result on booknow-fixed, as extra evidence

Environment: booknow-broken at commit `git rev-parse --short HEAD`, the Chromium
version that Playwright used, and http://localhost:3000.

Steps to reproduce must be UI actions a person can follow without the test code.
Before you finish, walk through the steps with the Playwright MCP browser to confirm
they reproduce the bug. Use the credentials from .env, but write "the practice
credentials from .env.example" in the report instead of the values.

List the TC IDs that caught it under Evidence. Save the report as
bug-reports/BUG-001-<short-slug>.md. Finish with the skill's self-check.
```


## Write the remaining reports

```
Following @.claude/skills/bug-reporting/SKILL.md and the same rules as BUG-001, write a
report for each remaining REAL BUG root cause from the triage table. Save one file per
root cause: bug-reports/BUG-002-<slug>.md, BUG-003-<slug>.md, and so on.

Skip:
- anything triaged as FLAKY TEST
- the group D open questions
- message-wording failures I haven't confirmed as bugs

Then give me:
1. A summary table: bug ID, title, severity, the TC IDs that caught it, and whether
   it also fails on booknow-fixed (a @known-defect candidate).
2. A separate list of the open questions for the product owner.

Don't file, commit or push anything. I'll review every report first.
```

Review gate before filing: check that each bug is real, the steps reproduce it, the severity is right, and the title is specific. The AI drafts, and I sign off.
