// Validate the current production build (and compare against BASELINE_DIST when present) on local HTTP.
// BASELINE_DIST defaults to .tools/issues-before; neither build is modified.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

async function loadPlaywright() {
  if (process.env.PLAYWRIGHT_MODULE) {
    const mod = await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
    return mod.chromium ? mod : mod.default;
  }
  try {
    const mod = await import('playwright');
    return mod.chromium ? mod : mod.default;
  } catch {
    for (const candidate of ['.tools/playwright/node_modules/playwright/index.js', '../../.tools/playwright/node_modules/playwright/index.js']) {
      if (existsSync(resolve(candidate))) {
        const mod = await import(pathToFileURL(resolve(candidate)).href);
        return mod.chromium ? mod : mod.default;
      }
    }
    throw new Error('Playwright module not found. Set PLAYWRIGHT_MODULE or install playwright.');
  }
}

async function launchBrowser(chromium) {
  const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
  if (process.env.REVIEW_CHANNEL) return chromium.launch({ channel: process.env.REVIEW_CHANNEL, headless: true, args });
  try {
    return await chromium.launch({ channel: 'chrome', headless: true, args });
  } catch {
    return chromium.launch({ channel: 'msedge', headless: true, args });
  }
}

const { chromium } = await loadPlaywright();
const baseline = resolve(process.env.BASELINE_DIST || '.tools/issues-before');
const hasBaseline = existsSync(baseline);
const current = resolve('dist');
const out = resolve('.tools/issues');await mkdir(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.glb':'model/gltf-binary','.ogg':'audio/ogg','.json':'application/json'};
const serve = async(root,port)=>{
  const server=createServer(async(req,res)=>{try {
    const url=new URL(req.url,'http://localhost');const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if(!file.startsWith(root+sep))throw Error('path');const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(body);
  }catch{res.writeHead(404).end()}});
  await new Promise(r=>server.listen(port,'127.0.0.1',r));return server;
};
const targets = hasBaseline ? [['baseline', baseline], ['current', current]] : [['current', current]];
const servers=await Promise.all(targets.map(([,root])=>serve(root,0)));
const browser=await launchBrowser(chromium);
const report={cases:[],errors:[]};
try {
  for(const [index,[name]] of targets.entries()) {
    const port=servers[index].address().port;
    const context=await browser.newContext({viewport:{width:1920,height:1080},serviceWorkers:'block',reducedMotion:'no-preference'});
    const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction(()=>window.rhine?.stats().ready);
    await page.evaluate(()=>document.fonts.ready);
    const fonts=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.woff2')).map(e=>({url:new URL(e.name).pathname,bytes:e.decodedBodySize})));
    const result={name,entryFontBytes:fonts.reduce((n,f)=>n+f.bytes,0),entryFontRequests:fonts.length,fontUrls:fonts.map(f=>f.url)};report.cases.push(result);
    await page.goto(`http://127.0.0.1:${port}/?time=8.48&freeze=1`);
    await page.waitForFunction(()=>window.rhine?.stats().ready&&!document.querySelector('#loading'));
    await page.evaluate(()=>document.fonts.ready);
    result.brand=await page.evaluate(()=>['.brand h1','.brand > div','.brand p'].map(selector=>{
      const el=document.querySelector(selector),r=document.createRange();r.selectNodeContents(el);const rect=r.getBoundingClientRect();
      const phraseRect = selector === '.brand h1' ? el.querySelector('.boot-phrase')?.getBoundingClientRect() : null;
      return {selector,text:el.textContent,width:rect.width,height:rect.height,x:rect.x,y:rect.y,font:getComputedStyle(el).font,graphicWidth:phraseRect?.width ?? rect.width};
    }));
    await page.screenshot({path:resolve(out,`brand-${name}.png`),clip:{x:45,y:100,width:300,height:135}});
    await page.goto(`http://127.0.0.1:${port}/?scene=detail`);
    await page.waitForFunction(()=>window.rhine?.stats().ready&&!document.querySelector('#loading'));
    await page.waitForFunction(()=>window.rhine.stats().decryption.clarity===1);
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(()=>!document.querySelector('.document-redaction-window'));
    await page.screenshot({path:resolve(out,`detail-${name}.png`)});
    result.document=await page.locator('.detail-content').evaluate(el=>({width:el.clientWidth,height:el.clientHeight,scrollWidth:el.scrollWidth,scrollHeight:el.scrollHeight}));
    await context.close();
  }
  const currentCase = report.cases.find(c=>c.name==='current');
  assert.ok(currentCase.entryFontBytes > 0 && currentCase.entryFontBytes < 500 * 1024, `Entry font bytes must stay under 500 KiB, got ${currentCase.entryFontBytes}`);
  assert.ok(currentCase.fontUrls.every(url=>!url.includes('/tc-')), `zh-CN entry must not request tc-* font shards: ${currentCase.fontUrls.filter(url=>url.includes('/tc-')).join(', ')}`);
  const calibratedBrandWidths = [287.046875, 269.625, 270];
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(currentCase.brand[i].width - calibratedBrandWidths[i]) < 0.1, `Calibrated brand width ${currentCase.brand[i].selector} expected ${calibratedBrandWidths[i]}, got ${currentCase.brand[i].width}`);
    assert.ok(currentCase.brand[i].font.includes('MiSans') && !currentCase.brand[i].font.includes('MiSans TC'), `Brand ${currentCase.brand[i].selector} must use base MiSans, got ${currentCase.brand[i].font}`);
  }
  assert.ok(Math.abs(currentCase.brand[0].graphicWidth - 269.5) < 0.5, `Calibrated .brand h1 graphic width expected ~269.5, got ${currentCase.brand[0].graphicWidth}`);
  if (hasBaseline) {
    report.fontByteReduction=1-report.cases[1].entryFontBytes/report.cases[0].entryFontBytes;
    assert.ok(report.fontByteReduction>.9);
    for(let i=0;i<3;i++)assert.ok(Math.abs(report.cases[1].brand[i].width-report.cases[0].brand[i].width)<.1,'Calibrated brand width must survive the font update');
  }
  assert.equal(currentCase.document.scrollWidth,currentCase.document.width);
  const pwaBuild = JSON.parse(await readFile(resolve(current, 'pwa-build.json'), 'utf8'));
  const swText = await readFile(resolve(current, 'sw.js'), 'utf8');
  assert.ok(!pwaBuild.files.some(file => /^fonts\/.*\/tc-/.test(file)), 'pwa-build.json must exclude tc-* font shards');
  assert.ok(!pwaBuild.files.some(file => /^archives\/(zh-hk|en)\//.test(file)), 'pwa-build.json must exclude archives/zh-hk/ and archives/en/');
  assert.ok(!/fonts\/[^"']*\/tc-/.test(swText), 'sw.js must exclude tc-* font shards');
  assert.ok(!/archives\/(zh-hk|en)\//.test(swText), 'sw.js must exclude archives/zh-hk/ and archives/en/');
  report.pwa = { files: pwaBuild.files.length, bytes: pwaBuild.bytes };
  assert.deepEqual(report.errors,[]);console.log(JSON.stringify(report,null,2));
} finally {await writeFile(resolve(out,'font-loading.json'),JSON.stringify(report,null,2));await browser.close();await Promise.all(servers.map(s=>new Promise(r=>s.close(r))));}
