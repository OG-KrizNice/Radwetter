// Optional: set RADWETTER_PLAYWRIGHT_TEST to an installed Playwright path.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium, expect } = require(process.env.RADWETTER_PLAYWRIGHT_TEST || '@playwright/test');
const cases = {
  de: 'Einstellungen', en: 'Settings', 'zh-CN':'\u8bbe\u7f6e', hi:'\u0938\u0947\u091f\u093f\u0902\u0917\u094d\u0938', es:'Ajustes',
  ar:'\u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a', fr:'Param\u00e8tres', bn:'\u09b8\u09c7\u099f\u09bf\u0982\u09b8', pt:'Configura\u00e7\u00f5es', ru:'\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438', id:'Pengaturan'
};
const root = path.join(__dirname, '../dist');
const types = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json'};
async function run() {
 const server=http.createServer(async(req,res)=>{
  try{
   const file=(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]).slice(1);
   if(!/^[\w.-]+$/.test(file))throw Error();
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(await fs.readFile(path.join(root,file)));
  }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try {
  browser=await chromium.launch(process.env.RADWETTER_CHROME ? {executablePath:process.env.RADWETTER_CHROME}:{});
  const page=await browser.newPage({viewport:{width:390,height:840}});
  const {version} = require('../dist/version.json');
  let tag='v' + version;
  await page.route(/https?:\/\/(?!127\.0\.0\.1)/,route=>route.request().url().includes('api.github.com/repos/OG-KrizNice/Radwetter/releases/latest')
   ? route.fulfill({status:200,json:{tag_name:tag}}):route.abort());
  const url='http://127.0.0.1:'+server.address().port;
  const html=page.locator('html');
  const navigate=async id=>{await page.locator('#openNavigation').click();await page.locator(id).click();};
  await page.goto(url);
  await expect(html).toHaveAttribute('lang','de');
  await expect(page.locator('#settingsButton')).toHaveText(cases.de);
  const marker='keep';
  await page.evaluate(m=>localStorage.setItem('rw-test-marker',m),marker);
  for(const [lang,label] of Object.entries(cases)){
   await navigate('#settingsButton');
   await page.locator('#language').selectOption(lang);
   await expect(html).toHaveAttribute('lang',lang);
   await expect(html).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr');
   await expect(page.locator('#settingsButton')).toHaveText(label);
   assert.equal(await page.evaluate(()=>localStorage.getItem('rw-test-marker')),marker);
  }
  await navigate('#settingsButton');
  await page.locator('#language').selectOption('en');
  await expect(page.locator('#settingsButton')).toHaveText(cases.en);
  await navigate('#forecastTab');
  await expect(page.locator('#pageTitle')).toHaveText('Forecast');
  await navigate('#settingsButton');
  await expect(page.locator('#appVersion')).toHaveText(version);
  await page.locator('#checkUpdate').click();
  await expect(page.locator('#updateStatus')).toHaveText('Radwetter is up to date.');
  await expect(page.locator('#updateDownload')).toBeHidden();
  const [major, minor, patch] = version.split('.').map(Number);
  const nextVersion = [major, minor, patch + 1].join('.');
  tag='v' + nextVersion;
  await page.locator('#checkUpdate').click();
  await expect(page.locator('#updateStatus')).toHaveText('Version ' + nextVersion + ' is available.');
  await expect(page.locator('#updateDownload')).toBeVisible();
  await page.reload();
  await expect(html).toHaveAttribute('lang','en');
  console.log('OK: 11 locale choices, Arabic RTL, selection persistence, forecast and stable-release checker');
 } finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
