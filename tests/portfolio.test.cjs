// Run with Playwright installed: node tests/portfolio.test.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {startSite} = require('./site.cjs');
(async () => {
  const browser = await chromium.launch({headless: true, ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {})});
  const site = await startSite();
  try {
    const page = await browser.newPage();
    const errors = [], alerts = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', async dialog => {
      if (dialog.type() === 'prompt') { alerts.push('Unexpected name prompt'); await dialog.dismiss(); }
      else { alerts.push(dialog.message()); await dialog.accept(); }
    });
    const url = process.env.PORTFOLIO_URL || site.url;
    await page.clock.install();
    await page.clock.pauseAt(new Date());
    await page.goto(url);
    // The welcome dialog replaces prompt(), traps focus, and supports Close/Escape.
    const modal = page.locator('#welcome-modal');
    const closeModal = page.getByRole('button', {name: 'Close', exact: true});
    assert.equal(await modal.count(), 1, 'A custom welcome modal must exist');
    assert.equal(await modal.isVisible(), true);
    assert.match(await modal.innerText(), /This page is a work in progress/);
    assert.equal(await modal.evaluate(el => el.matches(':modal')), true);
    assert.equal(await closeModal.evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Tab');
    // Native dialogs may move focus to browser chrome, but never to page controls.
    assert.equal(await page.evaluate(() => document.activeElement === document.body || document.getElementById('welcome-modal').contains(document.activeElement)), true);
    await closeModal.click();
    assert.equal(await modal.isVisible(), false);

    assert.deepEqual(await page.locator('#about #skills li').allTextContents(), ['HTML', 'CSS', 'JavaScript', 'Git', 'GitHub']);
    assert.equal(await page.locator('#about + #featured').count(), 1);
    assert.equal(await page.locator('#university-resources').isVisible(), false);
    assert.equal(await page.locator('#personal-projects').isVisible(), true);
    assert.equal(await page.locator('#personal-projects a:has(img)').count(), 2);
    assert.ok(await page.locator('#personal-projects img').evaluateAll(images => images.every(i => i.complete && i.naturalWidth > 0 && i.alt)));
    const colors = () => page.evaluate(() => ({background: getComputedStyle(document.body).backgroundColor, text: getComputedStyle(document.body).color}));
    const light = await colors();
    await page.getByLabel('Dark Mode', {exact: true}).check();
    assert.deepEqual(await colors(), {background: 'rgb(16, 24, 32)', text: 'rgb(237, 244, 248)'});
    await page.reload();
    assert.equal(await modal.isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await modal.isVisible(), false);
    assert.equal(await page.getByLabel('Dark Mode', {exact: true}).isChecked(), true);
    assert.deepEqual(await colors(), {background: 'rgb(16, 24, 32)', text: 'rgb(237, 244, 248)'});
    await page.getByLabel('Dark Mode', {exact: true}).uncheck();
    await page.reload();
    await closeModal.click();
    assert.equal(await page.getByLabel('Dark Mode', {exact: true}).isChecked(), false);

    assert.deepEqual(await colors(), light);
    // DOM updates must add one project note and modify both existing elements.
    assert.equal(await page.locator('#project-update').count(), 1);
    assert.match(await page.locator('#project-update').innerText(), /ongoing projects/);
    assert.equal(await page.locator('#projects-heading').innerText(), 'Projects in practice');
    assert.ok(await page.locator('#projects > p').first().evaluate(p => p.classList.contains('project-intro')));
    const originalURL = page.url();
    const submit = page.locator('button[type=submit]');
    const status = page.locator('#form-status');
    const tooltip = page.getByRole('tooltip');
    assert.equal(await tooltip.isVisible(), false);
    await submit.hover();
    assert.equal(await tooltip.innerText(), 'Click to send your message!');
    assert.equal(await tooltip.isVisible(), true);
    await tooltip.hover();
    assert.equal(await tooltip.isVisible(), true, 'Tooltip stays visible while reading it');
    await page.keyboard.press('Escape');
    assert.equal(await tooltip.isVisible(), false, 'Escape dismisses the tooltip');
    await page.mouse.move(0, 0);
    assert.equal(await tooltip.isVisible(), false);
    await submit.focus();
    assert.equal(await tooltip.isVisible(), true);
    assert.equal(await submit.getAttribute('aria-describedby'), await tooltip.getAttribute('id'));
    await page.keyboard.press('Tab');
    assert.equal(await tooltip.isVisible(), false);

    await submit.click();
    await page.clock.runFor(3000);
    assert.equal(await status.innerText(), '', 'Invalid form must not confirm');
    await page.getByLabel('Your name').fill('Taylor & Morgan');
    await page.getByLabel('Email address').fill('taylor@example.com');
    await page.getByLabel('Subject', {exact: true}).fill('A & B?');
    await page.getByLabel('Message', {exact: true}).fill('Hello\nSecond line');
    await submit.click();
    assert.equal(await status.innerText(), 'Preparing your message…');
    assert.equal(await status.locator('#contact-feedback').count(), 1);
    assert.equal(await submit.isDisabled(), true);
    assert.equal(await page.locator('#email-draft').isVisible(), false);
    await page.clock.runFor(2499);
    assert.equal(await status.innerText(), 'Preparing your message…');
    await page.clock.runFor(1);
    assert.equal(await status.innerText(), 'Thank you, Taylor & Morgan! Your draft is ready. Open it in your email app to review and send.');
    assert.equal(await submit.isEnabled(), true);
    assert.equal(page.url(), originalURL);
    const draft = new URL(await page.locator('#email-draft').getAttribute('href'));
    assert.equal(draft.searchParams.get('subject'), 'A & B?');
    assert.equal(draft.searchParams.get('body'), 'From: Taylor & Morgan <taylor@example.com>\n\nHello\nSecond line');
    // An edit during the delay cancels the pending confirmation and draft.
    await page.getByLabel('Your name').fill('Canceled');
    await submit.click(); await page.clock.runFor(1000);
    await page.getByLabel('Your name').fill('Keyboard');
    assert.equal(await submit.isEnabled(), true);
    await page.clock.runFor(3000);
    assert.equal(await status.innerText(), '');
    assert.equal(await page.locator('#email-draft').isVisible(), false);
    await page.getByLabel('Your name').press('Enter');
    await page.clock.runFor(2500);
    assert.match(await status.innerText(), /Thank you, Keyboard!/);
    assert.equal(await status.locator('#contact-feedback').count(), 1);
    assert.equal(page.url(), originalURL);
    await page.getByLabel('Your name').fill('   ');
    await submit.click(); await page.clock.runFor(3000);
    assert.match(await status.innerText(), /not just spaces/);
    assert.equal(await page.locator('#email-draft').isVisible(), false);
    assert.deepEqual(alerts, [], 'Inline confirmation replaces the previous alert');
    for (const width of [1440, 375]) {
      await page.setViewportSize({width, height: 1000});
      for (const dark of [false, true]) {
        await page.getByLabel('Dark Mode', {exact: true}).setChecked(dark);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow');
      }
    }
    assert.deepEqual(errors, []);
    await page.reload();
    assert.equal(await modal.isVisible(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mobile modal fits');
    await page.close();
    // Storage restrictions must not break the modal, theme toggle, or existing features.
    const restricted = await browser.newPage();
    const restrictedErrors = [];
    restricted.on('pageerror', error => restrictedErrors.push(error.message));
    await restricted.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {get() { throw new DOMException('Blocked', 'SecurityError'); }});
    });
    await restricted.goto(url);
    await restricted.getByRole('button', {name: 'Close', exact: true}).click();
    await restricted.getByLabel('Dark Mode', {exact: true}).check();
    assert.equal(await restricted.locator('body').evaluate(el => el.classList.contains('dark-mode')), true);
    assert.equal(await restricted.locator('#skills li').count(), 5);
    assert.deepEqual(restrictedErrors, []);
    await restricted.close();

    // Exercise the actual load-time branch with different stored project arrays.
    for (const count of [0, 2, 3, 4]) {
      const projects = Array.from({length: count}, (_, i) => ({
        title: 'Project ' + (i + 1), summary: 'A stored project for the resource test.',
        imageUrl: 'assets/portfolio.svg', repositoryUrl: 'https://github.com/jamesstrohm55/portfolio'
      }));
      const branch = await browser.newPage();
      await branch.addInitScript(projects => {
        sessionStorage.setItem('portfolio-projects', JSON.stringify(projects));
      }, projects);
      await branch.goto(url);
      await branch.getByRole('button', {name: 'Close', exact: true}).click();
      assert.equal(await branch.locator('#projects .project').count(), count);
      assert.equal(await branch.locator('#university-resources').isVisible(), count < 3, `Resources for ${count} projects`);
      assert.equal(await branch.locator('#personal-projects').isVisible(), true);
      await branch.close();
    }
    console.log('PASS: welcome modal/Close/Escape/focus, hover/focus tooltip, persisted dark/light reloads, denied storage, load branches 0/2/3/4, skills, image links, dark/light, dynamic DOM, 2.5s click/Enter confirmation, edit cancellation, validation, draft encoding, no refresh, mobile/desktop; zero page errors.');
  } finally { await browser.close(); await site.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
