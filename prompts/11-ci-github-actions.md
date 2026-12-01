# Shipping to CI with GitHub Actions

There are four prompts here: generate the workflow, review it, put it on a branch and open a PR, and debug a CI failure from the downloaded artifacts.


## Generate the workflow

```
Create a GitHub Actions workflow at .github/workflows/playwright.yml on a new branch
(ci/github-actions). Don't commit anything.

Triggers: push to main, pull requests into main, and manual runs (workflow_dispatch).

1. A lint job: checkout, Node LTS with npm cache, npm ci, npm run lint.
2. A test job with a matrix over BOOKNOW_APP:
   - booknow-fixed is the gate and must pass. Leave out @open-question tests
     (questions for the product owner) and @known-defect tests (bugs that are
     also in the fixed app).
   - booknow-broken runs the full suite with --retries=0 (retrying expected
     failures only wastes time). Failing tests are the expected result there, so
     the job must be green when tests fail and red when every test passes (the
     suite has stopped catching the seeded bugs). Use step-level
     continue-on-error plus a follow-up step that checks steps.<id>.outcome.
     Job-level continue-on-error is not enough: the run stays green, but the
     job still shows as a red check on the PR.
3. Each test job: checkout, Node LTS, npm ci, npx playwright install --with-deps chromium,
   npx playwright test --workers=2. Each test logs in on its own page, so tests are
   independent; one worker made the run far too slow. Chromium only, which matches
   the spec's scope.
4. Do not start the app in the workflow. webServer in playwright.config.ts already
   serves it with --no-port-switching, so a second server would make the run fail.
5. Upload playwright-report/ and test-results/ (traces) as artifacts even when the
   run fails, with names that include the app so the two jobs don't overwrite each other.

Read credentials from the repository secrets BOOKNOW_EMAIL and BOOKNOW_PASSWORD
through the env: block. Never hardcode or echo them. Explain each section after
you write it.
```


## Review the workflow

```
Walk me through .github/workflows/playwright.yml and confirm:
- the triggers (push to main, PRs into main, manual) are correct
- the steps are in a sensible order (install before run)
- there is no step that starts the app by hand
- Chromium is installed with --with-deps
- credentials come ONLY from secrets.BOOKNOW_EMAIL / secrets.BOOKNOW_PASSWORD,
  never hardcoded or printed to the logs
- the booknow-broken job goes green when tests fail and red when they all pass
- the report and traces are uploaded on failure, with a unique name per job
- npm ci succeeds on a clean install (no peer dependency conflicts that only
  a forced local install hid)

Flag anything that does not meet these and fix it.
```

> Repo secrets: GitHub → repo → Settings → Secrets and variables → Actions → add
> `BOOKNOW_EMAIL` and `BOOKNOW_PASSWORD`. Enter only the value (`guest@booknow.com`,
> `stay2026`), not the whole `.env` line: a pasted `BOOKNOW_EMAIL=...` gets typed
> into the login form as is and every logged-in test fails.


## Branch, PR and the first run

```
Show me the diff for the workflow and this prompt file. When I say so, commit them
on ci/github-actions, push the branch and open a PR into main.

Then tell me:
- where to watch the run in the Actions tab and on the PR's checks
- what the booknow-broken job's green or red means
- how to download the report and trace artifacts from the run summary
- how to make "Playwright (booknow-fixed)" a required check on main
  (Settings → Rules → Rulesets) once it has run once
```


## Debug a CI failure from the artifacts

```
A test passed on my machine but failed in the GitHub Actions run. Here is the
downloaded trace and the CI log: [attach/point to them].

Following @.claude/skills/flake-triage/SKILL.md, read the trace and the log and
tell me whether this is:
- a real bug the change introduced,
- an expected failure on booknow-broken (match it to a report in bug-reports/),
- a flaky test, or
- an environment difference between my machine and the clean CI runner
  (missing dependency, timing, missing secret, the app not ready when tests started).

Then propose the specific fix. Don't change anything until I agree.
```

The first runs on this repo hit three environment differences, all diagnosed this way:

1. **Install failed in seconds.** `npm ci` rejected `typescript-eslint@8.36.0` with TypeScript 6
   (peer range `<5.9.0`). The local install had the same conflict, hidden by an earlier forced
   install. Fix: upgrade `typescript-eslint` to `^8.74.0`.
2. **65 of 81 tests failed on the fixed app.** The page snapshot in the trace showed
   `BOOKNOW_EMAIL=guest@booknow.com` typed into the email field: the secrets held the whole
   `.env` line. Fix: re-enter only the values. The broken app hid this, because it accepts any
   credentials (BUG-001).
3. **The broken-app job hit the 20-minute timeout.** One worker and two retries for every
   expected failure. Fix: `--workers=2` for both jobs and `--retries=0` on the broken app,
   bringing the jobs to about 1 and 4 minutes.
