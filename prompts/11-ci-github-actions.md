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
   - booknow-broken runs the full suite and is expected to fail. Mark it
     continue-on-error so it never blocks a merge; its report is the evidence
     that the suite catches the seeded bugs.
3. Each test job: checkout, Node LTS, npm ci, npx playwright install --with-deps chromium,
   npx playwright test. Chromium only, which matches the spec's scope.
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
- only the booknow-broken job is allowed to fail
- the report and traces are uploaded on failure, with a unique name per job

Flag anything that does not meet these and fix it.
```

> Repo secrets: GitHub → repo → Settings → Secrets and variables → Actions → add
> `BOOKNOW_EMAIL` and `BOOKNOW_PASSWORD` (the values in `.env.example`).


## Branch, PR and the first run

```
Show me the diff for the workflow and this prompt file. When I say so, commit them
on ci/github-actions, push the branch and open a PR into main.

Then tell me:
- where to watch the run in the Actions tab and on the PR's checks
- why the booknow-broken job shows red while the workflow still passes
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
