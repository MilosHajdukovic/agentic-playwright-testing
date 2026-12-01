// Turns a Playwright JSON report into a Markdown table for the GitHub run summary.
// Usage: node .github/scripts/test-summary.mjs <results.json> <heading> [intro line]
// The Markdown goes to stdout; the workflow appends it to $GITHUB_STEP_SUMMARY.
import { existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { stripVTControlCharacters as stripAnsi } from 'node:util';

const [file, heading, intro] = process.argv.slice(2);

if (!file || !heading) {
  process.stderr.write('Usage: test-summary.mjs <results.json> <heading> [intro line]\n');
  process.exit(1);
}

if (!existsSync(file)) {
  process.stdout.write(`### ${heading}\n\nNo results: the test step did not produce ${file}.\n\n`);
  process.exit(0);
}

const report = JSON.parse(readFileSync(file, 'utf8'));

/** Every spec in the report, flattened out of the nested describe/file suites. */
function collectSpecs(suites, out = []) {
  for (const suite of suites ?? []) {
    out.push(...(suite.specs ?? []));
    collectSpecs(suite.suites, out);
  }
  return out;
}

const cell = (text) => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

/** First line of the last attempt's error, e.g. "expect(locator).toBeVisible() failed". */
function firstErrorLine(test) {
  const last = test.results?.at(-1);
  const message = last?.error?.message ?? last?.errors?.[0]?.message ?? '';
  return cell(stripAnsi(message).split('\n').find((line) => line.trim()) ?? '');
}

const failed = collectSpecs(report.suites).flatMap((spec) =>
  spec.tests
    .filter((test) => test.status === 'unexpected')
    .map((test) => ({ title: spec.title, location: `${spec.file}:${spec.line}`, error: firstErrorLine(test) })),
);

const { expected = 0, unexpected = 0, flaky = 0, skipped = 0, duration = 0 } = report.stats ?? {};
const lines = [`### ${heading}`, ''];

if (intro) lines.push(intro, '');

lines.push(
  '| Passed | Failed | Flaky | Skipped | Duration |',
  '| ---: | ---: | ---: | ---: | ---: |',
  `| ${expected} | ${unexpected} | ${flaky} | ${skipped} | ${Math.round(duration / 1000)}s |`,
  '',
);

if (failed.length > 0) {
  lines.push(
    `<details><summary>Failed tests (${failed.length})</summary>`,
    '',
    '| Test | Location | First error line |',
    '| --- | --- | --- |',
    ...failed.map((f) => `| ${cell(f.title)} | \`${f.location}\` | ${f.error} |`),
    '',
    '</details>',
    '',
  );
}

process.stdout.write(`${lines.join('\n')}\n`);
