const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {startSite} = require('./site.cjs');
let browser, site;
before(async () => {
  site = await startSite();
  browser = await chromium.launch({headless: true, ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {})});
});
after(async () => { await browser?.close(); await site?.close(); });
async function openPage(t, initialValue, denied) {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({initialValue, denied}) => {
    if (initialValue !== undefined) sessionStorage.setItem('portfolio-projects', initialValue);
    if (denied === 'read') Object.defineProperty(window, 'sessionStorage', {get() { throw new DOMException('Blocked', 'SecurityError'); }});
    if (denied === 'write') Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  }, {initialValue, denied});
  await page.goto(process.env.PORTFOLIO_URL || site.url);
  await page.getByRole('button', {name: 'Close', exact: true}).click();
  return {page, errors};
}
const sample = {
  title: 'Saved & custom project', summary: 'A project loaded from this browser session.',
  imageUrl: 'assets/chess.svg', repositoryUrl: 'https://github.com/jamesstrohm55/Chess_CPP'
};

test('first load stores three complete project objects and renders their images and links', async t => {
  const {page, errors} = await openPage(t);
  const value = await page.evaluate(() => sessionStorage.getItem('portfolio-projects'));
  assert.equal(typeof value, 'string', 'The project array must be saved as JSON');
  const saved = JSON.parse(value);
  assert.equal(saved.length, 3);
  assert.deepEqual(saved.map(p => p.title), ['ALFRED', 'C++ Chess Engine', 'Personal Portfolio']);
  const cards = page.locator('#projects .project');
  assert.equal(await cards.count(), 3);
  for (let i = 0; i < saved.length; i++) {
    const project = saved[i];
    for (const key of ['title', 'summary', 'imageUrl', 'repositoryUrl']) assert.ok(project[key]?.trim());
    assert.equal(await cards.nth(i).locator('h3').textContent(), project.title + ' ↗');
    assert.equal(await cards.nth(i).locator('p').textContent(), project.summary);
    assert.equal(await cards.nth(i).locator('a').getAttribute('href'), project.repositoryUrl);
    assert.equal(await cards.nth(i).locator('img').getAttribute('src'), project.imageUrl);
  }
  assert.ok(await cards.locator('img').evaluateAll(images => images.every(i => i.complete && i.naturalWidth > 0 && i.alt)));
  assert.deepEqual(errors, []);
});

test('reload parses saved data, preserves it, and updates project-count behavior without duplicates', async t => {
  const {page, errors} = await openPage(t);
  const stored = JSON.stringify([sample]);
  await page.evaluate(value => sessionStorage.setItem('portfolio-projects', value), stored);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await page.getByRole('button', {name: 'Close', exact: true}).click();
    assert.equal(await page.locator('#projects .project').count(), 1);
    assert.equal(await page.locator('#projects h3').textContent(), 'Saved & custom project ↗');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('portfolio-projects')), stored);
    assert.equal(await page.locator('#university-resources').isVisible(), true);
    assert.match(await page.locator('#projects > p').first().textContent(), /^1 project/);
    assert.equal(await page.locator('#project-update').count(), 1);
  }
  assert.deepEqual(errors, []);
});

test('stored markup is rendered as literal title and summary text', async t => {
  const title = '<img src=x onerror=alert(1)>';
  const {page, errors} = await openPage(t, JSON.stringify([{...sample, title, summary: '<script>bad()</script>'}]));
  assert.equal(await page.locator('#projects .project').count(), 1);
  assert.equal(await page.locator('#projects h3').textContent(), title + ' ↗');
  assert.equal(await page.locator('#projects .project p').textContent(), '<script>bad()</script>');
  assert.equal(await page.locator('#projects script, #projects h3 img').count(), 0);
  assert.deepEqual(errors, []);
});

test('malformed JSON and invalid project data recover to usable defaults', async t => {
  for (const value of ['{broken', 'null', '{}', '[null]', JSON.stringify([{...sample, summary: 12}]), JSON.stringify([{...sample, repositoryUrl: 'javascript:alert(1)'}]), JSON.stringify([{...sample, imageUrl: 'data:image/svg+xml,<svg/>'}])]) {
    const {page, errors} = await openPage(t, value);
    assert.equal(await page.locator('#projects .project').count(), 3);
    const recovered = await page.evaluate(() => sessionStorage.getItem('portfolio-projects'));
    assert.notEqual(recovered, value, 'Invalid storage must be replaced');
    const saved = JSON.parse(recovered);
    assert.equal(saved.length, 3);
    assert.equal(saved[0].title, 'ALFRED');
    assert.deepEqual(errors, []);
    await page.close();
  }
});

test('denied session storage reads or writes leave projects and existing controls usable', async t => {
  for (const denied of ['read', 'write']) {
    const {page, errors} = await openPage(t, undefined, denied);
    assert.equal(await page.locator('#projects .project').count(), 3);
    assert.equal(await page.locator('#skills li').count(), 5);
    await page.getByLabel('Dark Mode', {exact: true}).check();
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('dark-mode')), true);
    assert.deepEqual(errors, []);
  }
});

test('a fresh browser session starts with the default projects', async t => {
  const first = await openPage(t, JSON.stringify([sample]));
  assert.equal(await first.page.locator('#projects .project').count(), 1);
  const fresh = await openPage(t);
  assert.equal(await fresh.page.locator('#projects .project').count(), 3);
  assert.equal(await fresh.page.locator('#projects h3').first().textContent(), 'ALFRED ↗');
});
