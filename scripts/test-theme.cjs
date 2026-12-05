// Optional browser regression: RADWETTER_PLAYWRIGHT_TEST or @playwright/test.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium, expect } = require(process.env.RADWETTER_PLAYWRIGHT_TEST || '@playwright/test');
const root = path.join(__dirname, '../dist');
const theme = require(path.join(root, 'app-theme.js'));
const types = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json'};
async function run() {
  const server = http.createServer(async (req, res) => {
    try {
      const file = (req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]).slice(1);
      if (!/^[\w.-]+$/.test(file)) throw Error();
      const raw = await fs.readFile(path.join(root, file));
      res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(raw);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch(process.env.RADWETTER_CHROME ? {executablePath:process.env.RADWETTER_CHROME} : {});
    const page = await browser.newPage({colorScheme:'light'});
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.route(/https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
    await page.addInitScript(() => {
      if (!sessionStorage.testSetup) {
        localStorage.setItem('rw-theme', '"dark"');
        localStorage.setItem('rw-test-sentinel', 'keep');
        sessionStorage.testSetup = '1';
      }
    });
    await page.goto(url);
    const html = page.locator('html');
    const settings = () => page.locator('#settingsButton').click();
    await expect(html).toHaveAttribute('data-theme','dark');
    await expect(page.locator('body')).toHaveCSS('background-color','rgb(16, 26, 22)');
    await expect(page.locator('header')).toHaveCSS('background-image',
      'linear-gradient(112deg, rgb(16, 36, 27) 0%, rgb(32, 71, 55) 65%, rgb(60, 80, 51) 100%)');
    await settings();
    await page.locator('#theme').selectOption('light');
    await expect(page.locator('body')).toHaveCSS('background-color','rgb(246, 247, 241)');
    await expect(page.locator('header')).toHaveCSS('background-image',
      'linear-gradient(112deg, rgb(19, 51, 40) 0%, rgb(40, 84, 65) 62%, rgb(75, 96, 59) 100%)');
    await page.locator('#theme').selectOption('system');
    await page.emulateMedia({colorScheme:'dark'});
    await expect(page.locator('body')).toHaveCSS('background-color','rgb(16, 26, 22)');
    await page.emulateMedia({colorScheme:'light'});
    await expect(page.locator('body')).toHaveCSS('background-color','rgb(246, 247, 241)');
    const palette = theme.createTheme();
    palette.name = 'Radwetter Test';
    palette.palettes.light.background = '#e9eadb';
    palette.palettes.dark.background = '#161020';
    palette.palettes.dark.statusBar = '#161020';
    palette.gradients = {dark: {angle: 115, stops: [{color:'#111122',at:0},{color:'#444466',at:100}]}};
    const upload = (obj) => page.locator('#themeFile').setInputFiles({
      name:'rad-theme.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))
    });
    await upload(palette);
    await expect(page.locator('#themeStatus')).toContainText('Radwetter Test');
    await expect(html).toHaveAttribute('data-theme','light');
    await expect(page.locator('body')).toHaveCSS('background-color','rgb(233, 234, 219)');
    await page.emulateMedia({colorScheme:'dark'});
    await expect(html).toHaveAttribute('data-theme','dark');
    await expect(page.locator('header')).toHaveCSS('background-image',
      'linear-gradient(115deg, rgb(17, 17, 34) 0%, rgb(68, 68, 102) 100%)');
    await upload({...palette,version:99});
    await expect(page.locator('#themeStatus')).toContainText('nicht übernommen');
    await expect(html).toHaveAttribute('data-custom-theme','');
    await page.locator('#theme').selectOption('light');
    await expect(html).toHaveAttribute('data-theme','light');
    await page.reload();
    await settings();
    await expect(page.locator('#theme')).toHaveValue('light');
    await expect(page.locator('#themeLibrary').locator('option:checked')).toHaveText('Radwetter Test');
    await page.locator('#themeRemove').click();
    await expect(page.locator('#themeLibrary')).toHaveValue('');
    await expect(page.locator('#theme')).toHaveValue('system');
    await expect(html).not.toHaveAttribute('data-custom-theme','');
    assert.equal(await page.evaluate(() => localStorage.getItem('rw-test-sentinel')), 'keep');
    await page.locator('#closeSettings').click();
    await page.locator('#radarTab').click();
    await expect(page.locator('#radar')).toBeVisible();

    // Exercise the WebView-facing payload without touching a device.
    await page.route('**/theme-bars?**', route => route.fulfill({status:204}));
    const bars = page.waitForRequest(request => request.url().includes('/theme-bars?'));
    await page.goto(url+'/?android=1&androidDark=1', {waitUntil:'commit'});
    assert.equal(new URL((await bars).url()).searchParams.get('status'), '#10241b');
    await settings();
    await expect(page.getByRole('button',{name:'Design-JSON auswählen'})).toBeVisible();
    await expect(html).toHaveAttribute('data-theme','dark');
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('radwetter:system-mode',{detail:false})));
    await expect(html).toHaveAttribute('data-theme','light');
    const request = page.waitForRequest(r => r.url().includes('/theme-bars?') &&
      new URL(r.url()).searchParams.get('status') === '#161020');
    await page.evaluate(obj => document.dispatchEvent(new CustomEvent('radwetter:theme-file',
      {detail:['device.json', JSON.stringify(obj)]})), {...palette, mode:'dark'});
    const params = new URL((await request).url()).searchParams;
    assert.equal(params.get('darkStatusIcons'),'0');
    console.log('OK: legacy preference, import, palette/system change, gradient, validation, reload, removal, radar and Android theme payload');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
