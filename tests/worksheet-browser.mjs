import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChrome } from './helpers/chrome.mjs';

const release = path.resolve('EATIF_FRAMEWORK_ALIGNMENT_RELEASE');
const directory = await fs.realpath(path.join(release, 'worksheet'));
const output = process.argv[2] ? path.resolve(process.argv[2]) : directory;
const browser = await launchChrome(directory, output);
const startedAt = new Date().toISOString();
const checks = [];
const file = filename => path.join(directory, filename);

async function check(name, verify) {
  try {
    await verify();
    checks.push({ name, status: 'PASS' });
  } catch (error) {
    checks.push({ name, status: 'FAIL', error: error.message });
    throw error;
  }
}

try {
  await browser.command('Page.navigate', { url: pathToFileURL(file('rcea-worksheet.html')).href });
  await browser.waitFor('document.querySelectorAll("details.section").length === 11');
  const blank = JSON.parse(await fs.readFile(file('blank-rcea-worksheet.json'), 'utf8'));
  const selected = '[data-section="requirements"] textarea[name="condition"]';
  await check('The browser opens the standalone local file with the exact neutral blank data', async () => {
    assert.deepEqual(await browser.evaluate('readWorksheet()'), blank);
    assert.equal(await browser.evaluate('document.location.protocol'), 'file:');
  });
  await browser.screenshot('worksheet-desktop.png');

  await check('Additional entries support separate records and retain zero as a literal', async () => {
    await browser.click('[data-section="requirements"] summary');
    await browser.evaluate(`document.querySelector(${JSON.stringify(selected)}).value = "0"`);
    await browser.click('[data-section="requirements"] .add-row');
    await browser.evaluate(`document.querySelectorAll(${JSON.stringify(selected)})[1].value = "Fictional planning note <context> & evidence"`);
    const data = await browser.evaluate('readWorksheet()');
    assert.deepEqual(data.sections.requirements.map(row => row.condition), ['0', 'Fictional planning note <context> & evidence']);
  });

  const savedName = path.join(browser.downloads, 'eatif-rcea-worksheet.json');
  await check('The export downloads versioned JSON with input text and no data submission', async () => {
    await browser.click('#export');
    await browser.waitFor('document.querySelector("#message").textContent.includes("downloaded")');
    let downloaded = null;
    for (let attempt = 0; attempt < 25; attempt++) {
      try { downloaded = JSON.parse(await fs.readFile(savedName, 'utf8')); break; } catch { await new Promise(resolve => setTimeout(resolve, 40)); }
    }
    assert.equal(downloaded.schema_version, 'site.eatif.worksheet.v1');
    assert.equal(downloaded.sections.requirements[0].condition, '0');
  });

  await check('The exported file reopens with both entries and decisions stay blank', async () => {
    await browser.command('Page.reload');
    await browser.waitFor('document.querySelectorAll("details.section").length === 11');
    await browser.upload('#file', savedName);
    await browser.waitFor('document.querySelector("#message").textContent.includes("loaded")');
    const data = await browser.evaluate('readWorksheet()');
    assert.equal(data.sections.requirements.length, 2);
    assert.equal(data.sections.requirements[1].condition, 'Fictional planning note <context> & evidence');
    assert.equal(data.sections.decisions[0].disposition, '');
  });

  await check('A wrong-version import leaves entered records unchanged', async () => {
    const invalid = path.join(browser.temp, 'wrong-version.json');
    await fs.writeFile(invalid, JSON.stringify({ ...blank, schema_version: 'unknown' }));
    await browser.upload('#file', invalid);
    await browser.waitFor('document.querySelector("#message").textContent.includes("left unchanged")');
    assert.equal(await browser.evaluate('readWorksheet().sections.requirements[0].condition'), '0');
  });

  await check('An oversized import is rejected and leaves the workspace unchanged', async () => {
    const large = path.join(browser.temp, 'large-worksheet.json');
    await fs.writeFile(large, Buffer.alloc(6 * 1024 * 1024 + 1, ' '));
    await browser.upload('#file', large);
    await browser.waitFor('document.querySelector("#message").textContent.includes("six MiB exchange limit")');
    assert.equal(await browser.evaluate('readWorksheet().sections.requirements[0].condition'), '0');
  });

  await check('A replacement may be cancelled without losing edits', async () => {
    browser.acceptDialogs(false);
    await browser.upload('#file', file('blank-rcea-worksheet.json'));
    for (let attempt = 0; attempt < 25 && !browser.dialogs.length; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    assert.equal(browser.dialogs.at(-1)?.accepted, false);
    assert.equal(await browser.evaluate('readWorksheet().sections.requirements[1].condition'), 'Fictional planning note <context> & evidence');
    browser.acceptDialogs(true);
  });

  await check('Printing renders the complete by-section content as literal text', async () => {
    const printed = await browser.evaluate(`(() => {
      renderPrint();
      const page = document.querySelector("#print-sheet");
      return { sections: page.querySelectorAll("h2").length, textPresent: page.textContent.includes("Fictional planning note <context> & evidence"), escaped: !page.querySelector("context") };
    })()`);
    assert.deepEqual(printed, { sections: 11, textPresent: true, escaped: true });
    const pdf = await browser.command('Page.printToPDF', { printBackground: false, preferCSSPageSize: true });
    assert.equal(Buffer.from(pdf.data, 'base64').subarray(0, 5).toString(), '%PDF-');
  });

  await check('Mobile width preserves access to every labelled field without horizontal overflow', async () => {
    await browser.viewport(390, 844, true);
    const valid = await browser.evaluate('document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("textarea")].every(input => input.labels.length === 1)');
    assert.equal(valid, true);
    await browser.screenshot('worksheet-mobile.png');
  });

  await check('No external browser requests or uncaught errors were observed', async () => {
    assert.deepEqual(browser.requests.filter(item => /^(http|https):/.test(item.url)), []);
    assert.deepEqual(browser.errors, []);
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  const report = {
    schema_version: 'site.eatif.worksheet-browser-checks.v1',
    browser: browser.version.Browser,
    started_at_utc: startedAt,
    finished_at_utc: new Date().toISOString(),
    stylesheet_and_document_sha256: createHash('sha256').update(await fs.readFile(file('rcea-worksheet.html'))).digest('hex'),
    status: process.exitCode ? 'FAIL' : 'PASS',
    method: 'Real Chrome over DevTools Protocol with file navigation, actual download/import, and PDF print output.',
    http_requests: browser.requests.filter(item => /^(http|https):/.test(item.url)).length,
    checks,
  };
  await fs.writeFile(path.join(output, 'worksheet-browser-checks.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  console.log(JSON.stringify({ status: report.status, checks: checks.length, browser: report.browser }));
}
