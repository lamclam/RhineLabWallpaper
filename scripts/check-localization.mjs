import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, extname} from 'node:path';
import {archiveExportPath, archiveText, loadContent} from './archive-content.mjs';
import {launchBrowser, loadPlaywright} from './playwright-helper.mjs';
import {validateWorkshopDescription} from './sync-workshop-description.mjs';

const zh=await loadContent(), hk=await loadContent('zh-HK'), en=await loadContent('en-US');
assert.deepEqual(en.records.map(r=>r.id),zh.records.map(r=>r.id));
assert.deepEqual(en.records.map(r=>en.columns.indexOf(r.category)),zh.records.map(r=>zh.columns.indexOf(r.category)));
assert.deepEqual(hk.categories,['機構檔案','工程研究','生命科學','能量研究','特別項目']);
assert.deepEqual(hk.columns,['工程研究','生命科學','機構檔案','能量研究','特別項目']);
assert.deepEqual(hk.records.map(r=>r.id),zh.records.map(r=>r.id));
assert.deepEqual(hk.records.map(r=>hk.columns.indexOf(r.category)),zh.records.map(r=>zh.columns.indexOf(r.category)));
for (const [i,r] of en.records.entries()) {
  assert.equal(r.en,zh.records[i].en,'Authored English Graphics stay unchanged');
  assert.equal(r.source,zh.records[i].source,'Keep the original reference');
  assert.equal(r.findings.length,zh.records[i].findings.length);
  for(const key of ['title','department','date','abstract', 'category', 'lead', 'clearance']) assert.ok(!/\p{Script=Han}/u.test(r[key]),`${r.id}.${key}`);
  assert.ok(r.findings.every(f=>!(/\p{Script=Han}/u.test(f))));
  const exportedEn=(await readFile(`public/${archiveExportPath(r.id,'en-US')}`,'utf8')).replace(/\r\n/g,'\n');
  assert.equal(exportedEn,archiveText(r,'en-US'));
}
const forbiddenHk=/[档项数据资讯滞严莱丽赛娅缪尔萝维鸮麦伦罗岛艺钙鲁龙腾万园这为与对时间经历过进还发现体构结组织统线续编汇范围护导测证计预设观实验记录态环关联连处达远闭开门阶际险随隐难离灵响顺须领题愿类显风驻齐“”]/u;
for (const [i,r] of hk.records.entries()) {
  assert.equal(r.en,zh.records[i].en,`${r.id}: Authored English Graphics stay unchanged`);
  assert.equal(r.lead,zh.records[i].lead,`${r.id}: Keep original lead`);
  assert.equal(r.clearance,zh.records[i].clearance,`${r.id}: Keep original clearance`);
  assert.equal(r.source,zh.records[i].source,`${r.id}: Keep the original reference`);
  assert.equal(r.findings.length,zh.records[i].findings.length,`${r.id}: Keep findings count`);
  const hkFields=[
    ...['title','department','category','date','abstract'].map(key=>[key,r[key]]),
    ...r.findings.map((finding,fi)=>[`findings[${fi}]`,finding]),
  ];
  for(const [field,value] of hkFields) {
    assert.ok(!forbiddenHk.test(value),`${r.id}.${field} contains forbidden Simplified/quote chars: ${value}`);
    assert.ok(!/臺|專案|資料資料組/.test(value),`${r.id}.${field} contains mechanical zh-TW phrase`);
  }
  const exportedHk=(await readFile(`public/${archiveExportPath(r.id,'zh-HK')}`,'utf8')).replace(/\r\n/g,'\n');
  assert.equal(exportedHk,archiveText(r,'zh-HK'));
}
const allHkText=hk.records.flatMap(r=>[r.title,r.department,r.category,r.date,r.abstract,...r.findings]).join('\n');
for(const term of ['萊茵生命','克麗斯騰','塞雷婭','赫默','繆爾賽思','斐爾迪南','多蘿西','伊芙利特','白面鴞','梅爾','麥哲倫','羅德島','幹員','源石技藝','鈣質化','魯特拉工作室','咪波','龍騰式支援無人機','萬星園','靜滯所','特里蒙','哥倫比亞','梅蘭德基金會','《孤星》','《綠野幻夢》','三五九號基地','聚焦發生器','弧光一號','共振裝置','機構檔案','工程研究','生命科學','能量研究','特別項目','數據資料組','工作台','跨期資料彙編']){
  assert.ok(allHkText.includes(term),`archives.zh-HK.json missing curated term: ${term}`);
}
const uiEn=JSON.parse(await readFile('content/ui.en.json','utf8'));
const uiHk=JSON.parse(await readFile('content/ui.zh-HK.json','utf8'));
assert.deepEqual(Object.keys(uiHk),Object.keys(uiEn),'ui.zh-HK.json must have exact key parity with ui.en.json');
for(const [k,v] of [
 ['DEPARTMENT / 科室','DEPARTMENT / 科室'],
 ['COLLECTION / 编目范围','COLLECTION / 編目範圍'],
 ['RELATED / 相关人物','RELATED / 相關人物'],
 ['STATUS / 状态','STATUS / 狀態'],
 ['ABSTRACT / 摘要','ABSTRACT / 摘要'],
 ['RESEARCH NOTES / 研究记录','RESEARCH NOTES / 研究記錄'],
 ['ACCESS LOG / 本次访问','ACCESS LOG / 本次訪問'],
 ['FILE / 档案','FILE / 檔案'],
 ['ASSEMBLY / 装配结构','ASSEMBLY / 裝配結構'],
])assert.equal(uiHk[k],v,`Preserve mixed header: ${k}`);
for(const [k,v] of Object.entries(uiHk)){
 assert.equal(typeof v,'string',`ui.zh-HK.json[${k}]`);
 assert.ok(v.trim().length>0,`Empty ui.zh-HK.json[${k}]`);
 assert.ok(!/[“”]/.test(v),`Use corner quotes instead of curly quotes in ui.zh-HK.json[${k}]`);
 assert.ok(!/臺|專案|資訊資料/.test(v),`Avoid mechanical zh-TW phrasing in ui.zh-HK.json[${k}]`);
}
assert.ok(Object.values(uiHk).some(v=>v.includes('「')&&v.includes('」')),'ui.zh-HK.json uses corner quotes');
for(const [k,term] of [
 ['莱茵生命','萊茵生命'],
 ['机构档案','機構檔案'],
 ['工程研究','工程研究'],
 ['生命科学','生命科學'],
 ['能量研究','能量研究'],
 ['特别项目','特別項目'],
 ['全部档案','全部檔案'],
 ['档案检索','檔案檢索'],
 ['桌面工作台','桌面工作台'],
 ['工作台功能','工作台功能'],
 ['天后','天後'],
 ['天前','天前'],
 ['距离目标','距離目標'],
 ['已到达目标','已到達目標'],
 ['后','後'],
 ['前','前'],
 ['关闭窗口','關閉視窗'],
 ['重新加载 →','重新載入 →'],
 ['媒体信息未启用','媒體資訊未啟用'],
 ['三维模型文件加载或解析失败。请检查网络连接后重试。','網絡連接'],
 ['无法初始化 WebGL 三维渲染。请重启 Wallpaper Engine；若仍失败，请检查显卡驱动，并附上下面的错误信息。','顯示卡驅動程式'],
 ['启动未能完成。请重试，并在反馈问题时附上下面的错误信息。','錯誤訊息'],
 ['自定义壁纸无法读取，请在 Wallpaper Engine 属性中重新选择图片。','桌布'],
])assert.ok(uiHk[k]?.includes(term),`ui.zh-HK.json[${k}] must include ${term}`);
const project=JSON.parse(await readFile('wallpaper/project.json','utf8'));
assert.equal(project.general.properties.language.value,'zh-CN');
assert.deepEqual(project.general.properties.language.options,[
 {label:'ui_language_0',value:'zh-CN'},
 {label:'ui_language_2',value:'zh-HK'},
 {label:'ui_language_1',value:'en-US'},
]);
assert.ok(!Object.hasOwn(project.general.properties,'showsettings'));
const expectedTokens=new Set();
for(const prop of Object.values(project.general.properties)) {
 if(prop.type==='group') {
  // WE sanitizes custom translations, then renders group headings as text.
  // Literal bilingual headings avoid showing decimal HTML entities.
  assert.ok(!prop.text.startsWith('ui_') && /\p{Script=Han}/u.test(prop.text) && /[A-Za-z]/.test(prop.text) && prop.text.includes('|'));
  assert.ok(!/[<>]|&#?\w+;/.test(prop.text));
  continue;
 }
 for(const key of [prop.text,...(prop.options??[]).map(o=>o.label)]) {
  assert.ok(key.startsWith('ui_'));
  expectedTokens.add(key);
  for(const lang of ['zh-chs','zh-cht','en-us']) assert.ok(project.general.localization[lang]?.[key],`${lang}: ${key}`);
 }
}
for(const lang of ['zh-chs','zh-cht','en-us']){
 const map=project.general.localization[lang];
 assert.deepEqual(Object.keys(map).sort(),[...expectedTokens].sort(),`${lang} must match expected ui_* tokens`);
 assert.equal(map.ui_language_0,'简体中文',`${lang}: ui_language_0`);
 assert.equal(map.ui_language_1,'English',`${lang}: ui_language_1`);
 assert.equal(map.ui_language_2,'繁體中文',`${lang}: ui_language_2`);
}
const zhCht=project.general.localization['zh-cht'];
assert.equal(zhCht.ui_language,'語言 / Language');
for(const [k,v] of Object.entries(zhCht)){
 assert.ok(!/[“”]/.test(v),`zh-cht.${k} should not use curly quotes`);
 assert.ok(!/臺|專案|資訊資料/.test(v),`zh-cht.${k} must avoid mechanical zh-TW phrasing`);
}
for(const [k,term] of [
 ['ui_desktopmode','預設'],
 ['ui_customwallpaper','桌布'],
 ['ui_customwallpaper','自訂'],
 ['ui_qualityshadows','解像度'],
 ['ui_showfooter','頁尾'],
 ['ui_modelprecision','檢視器'],
])assert.ok(zhCht[k].includes(term),`zh-cht.${k} must include ${term}`);
const workshopDescription=(await readFile('docs/WORKSHOP-DESCRIPTION.txt','utf8')).replace(/\r\n/g,'\n').replace(/\s+$/,'');
validateWorkshopDescription(workshopDescription,'docs/WORKSHOP-DESCRIPTION.txt');
assert.equal(project.description,workshopDescription,'wallpaper/project.json description must stay synced with docs/WORKSHOP-DESCRIPTION.txt');
console.log('40 trilingual Archive Records, matching navigation, Traditional Chinese & English exports, zh-HK UI dictionary and Host Property Locale labels passed.');
if(process.argv.includes('--content-only')) process.exit(0);

const {chromium}=await loadPlaywright();
const root=resolve('release/wallpaper'), out=process.env.LOCALIZATION_OUT || 'verification/localization';
await mkdir(out,{recursive:true});
const defaults={language:'en-US',boot:false,load3donstartup:false,desktopmode:'workbench',sound:false,music:false,reduced:true,renderquality:'performance',task1:'今日事项',eventname:'My event',eventdate:'2028-01-01'};
const properties=Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,{value:v}]));
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  let path=url.pathname;
  if(path==='/')path='/index.html';
  const target=resolve(root, '.'+decodeURIComponent(path));
  assert.ok(target.startsWith(root));
  let data=await readFile(target);
  if(path==='/index.html'){
   const bootProps=url.searchParams.get('errorProbe')==='1'
    ?{...properties,language:{value:url.searchParams.get('lang')||'zh-HK'},load3donstartup:{value:true}}
    :url.searchParams.get('bootProbe')==='1'
     ?{...properties,boot:{value:true},reduced:{value:false},load3donstartup:{value:false},language:{value:url.searchParams.get('lang')||'zh-HK'},sessionname:{value:url.searchParams.get('name')||'博士'}}
     :properties;
   data=Buffer.from(data.toString().replace('</head>',`<script>wallpaperPropertyListener.applyUserProperties(${JSON.stringify(bootProps)})</script></head>`));
  }
  res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.woff2':'font/woff2'})[extname(target)]||'application/octet-stream');res.end(data);
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
 browser=await launchBrowser(chromium);
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const push=values=>page.evaluate(values=>window.wallpaperPropertyListener.applyUserProperties(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v}]))),values);
 const ready=()=>page.waitForFunction(()=>window.rhine?.stats().ready&&rhine.stats().startup==='started');
 const viewports=[{width:1920,height:1080},{width:2560,height:1440},{width:390,height:844}];
 const calloutSelector='.archive-callout .eyebrow,.archive-callout .file-title,.archive-callout .file-summary,.archive-callout .file-summary > span,.archive-callout .read-file';
 const detailSelector='#detail-content .detail-kicker,#detail-content h2,#detail-content .detail-title-cn,#detail-content .metadata dt,#detail-content .metadata dd,#detail-content .detail-tabs button,#detail-content .panel-label,#detail-content .tab-panel p,#detail-content .research-notes li,#detail-content .solid-button,#detail-content .export-button,#detail-content .detail-footnote';
 const modalSelector='.terminal-modal .modal-top,.terminal-modal h2,.terminal-modal .category-filters button,.terminal-modal .result-header span,.terminal-modal .result-row,.terminal-modal .modal-bottom';
 const viewerSelector='#viewer-title,.viewer-actions,.viewer-actions button,.viewer-help,.viewer-help span';
 const assertNoOverflow=async(language,surface='Desktop Workspace',selector='.wb-nav button,.wb-title,.wb-date')=>{
  for(const size of viewports){
   await page.setViewportSize(size);
   if(surface==='Desktop Workspace'){
    const prefix=language==='zh-HK'?'hk-':'';
    await page.screenshot({path:`${out}/workspace-${prefix}${size.width}.png`});
   }
   const clipped=await page.locator(selector).evaluateAll(nodes=>nodes.filter(n=>{
     if(!n.getClientRects().length)return false;
     const bounds=n.getBoundingClientRect(),walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);
     if(bounds.right>window.innerWidth+2||bounds.left<-2)return true;
     while(walker.nextNode()){
      const range=document.createRange();range.selectNodeContents(walker.currentNode);
      if([...range.getClientRects()].some(r=>r.right>bounds.right+2||r.left<bounds.left-2))return true;
     }
     return false;
   }).map(n=>n.textContent.trim()));
   assert.deepEqual(clipped,[],`Text overflow in ${surface} (${language}) at ${size.width}x${size.height}`);
  }
  await page.setViewportSize({width:1920,height:1080});
 };
 const assertSurfaceLanguages=async(surface,selector,languages=['zh-HK','en-US'])=>{
  for(const language of languages){
   await push({language});
   await page.evaluate(()=>document.fonts.ready);
   await assertNoOverflow(language,surface,selector);
  }
 };
 const fontRequests=p=>p.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.woff2')).map(e=>new URL(e.name).pathname));
 const firstFonts=(p,selectors)=>p.evaluate(selectors=>selectors.map(selector=>{
  const el=document.querySelector(selector);
  return {selector,text:el?.textContent?.trim(),first:el?getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g,''):null};
 }),selectors);
 const brandMetrics=p=>p.evaluate(()=>['.brand h1','.brand > div','.brand p'].map(selector=>{
  const el=document.querySelector(selector),r=document.createRange();r.selectNodeContents(el);
  const phrase=selector==='.brand h1'?el.querySelector('.boot-phrase'):null;
  return {selector,width:r.getBoundingClientRect().width,graphicWidth:phrase?phrase.getBoundingClientRect().width:r.getBoundingClientRect().width,first:getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g,'')};
 }));
 await page.goto(origin);await ready();
 await page.evaluate(()=>document.fonts.ready);
 assert.ok((await fontRequests(page)).every(u=>!u.includes('/tc-')),'en-US must not fetch tc-* font shards');
 const brandBaseline=await page.locator('.brand').innerText();
 const brandEn=await brandMetrics(page);
 assert.equal(await page.locator('html').getAttribute('lang'),'en-US');
 assert.equal(await page.locator('.settings-button,[data-action="settings"]').count(),0);
 assert.equal(await page.locator('.wb-heading h2').innerText(),"Today's tasks");
 assert.equal(await page.locator('.wb-task').innerText(),'今日事项','Never translate Operator Input even if it matches a label');
 assert.ok(!(await page.locator('.wb-date').innerText()).includes('年'));
 await page.locator('.wb-task').click();
 await page.locator('[data-wb-lane="4"]').click();
 await page.locator('[data-wb-timer="toggle"]').click();
 const progress=await page.evaluate(()=>JSON.parse(localStorage.getItem('rhine-workbench-v1')));
 await push({language:'zh-CN'});
 await page.evaluate(()=>document.fonts.ready);
 assert.ok((await fontRequests(page)).every(u=>!u.includes('/tc-')),'zh-CN must not fetch tc-* font shards');
 const brandCn=await brandMetrics(page);
 assert.equal(await page.locator('.wb-heading h2').innerText(),'今日事项');
 assert.equal(await page.locator('.wb-title').innerText(),'专注计时');
 await push({language:'zh-HK',sessionname:'博士'});
 await page.evaluate(()=>document.fonts.ready);
 assert.ok((await fontRequests(page)).some(u=>u.includes('/tc-')),'zh-HK must load MiSans TC tc-* font shards');
 const brandHk=await brandMetrics(page);
 for(const [lang,metrics] of [['en-US',brandEn],['zh-CN',brandCn],['zh-HK',brandHk]]){
  for(const item of metrics) assert.equal(item.first,'MiSans',`${lang} ${item.selector} must keep base MiSans`);
 }
 for(let i=0;i<3;i++){
  assert.ok(Math.abs(brandHk[i].width-brandCn[i].width)<0.1,`Brand ${brandHk[i].selector} width shifted between zh-CN (${brandCn[i].width}) and zh-HK (${brandHk[i].width})`);
  assert.ok(Math.abs(brandEn[i].width-brandCn[i].width)<0.1,`Brand ${brandEn[i].selector} width shifted between zh-CN (${brandCn[i].width}) and en-US (${brandEn[i].width})`);
  assert.ok(Math.abs(brandHk[i].graphicWidth-brandCn[i].graphicWidth)<0.1,`Brand ${brandHk[i].selector} graphic width shifted between zh-CN and zh-HK`);
 }
 for(const item of await firstFonts(page,['.wb-heading h2','.wb-title','.wb-date-weekday','[data-wb-timer="toggle"]','.system-nav button','#session-name .wb-name-live'])){
  assert.equal(item.first,'MiSans TC',`zh-HK ${item.selector} must compute MiSans TC first`);
 }
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-HK');
 assert.equal(await page.locator('.wb-heading h2').innerText(),'今日事項');
 assert.equal(await page.locator('.wb-title').innerText(),'專注計時');
 assert.equal(await page.locator('[data-wb-timer="toggle"]').innerText(),'暫停');
 assert.equal(await page.locator('.wb-task > span:last-child').innerText(),'今日事项','Never translate Operator Input in zh-HK');
 assert.match(await page.locator('.wb-date-numbers').textContent(),/^\d{4}\.\d{2}\.\d{2}$/);
 assert.match(await page.locator('.wb-date-weekday').innerText(),/^星期[一二三四五六日]$/);
 await push({soundvolume:17,language:'invalid'});
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-HK');
 await push({language:'zh'});
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-HK');
 assert.equal(await page.locator('.brand').innerText(),brandBaseline,'Authored English Graphics stay invariant in zh-HK');
 await assertNoOverflow('zh-HK');
 await push({language:'en-US'});
 assert.equal(await page.locator('.wb-title').innerText(),'Focus timer');
 assert.equal(await page.locator('[data-wb-timer="toggle"]').innerText(),'Pause');
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('rhine-workbench-v1')));
 assert.equal(after.timer.deadline,progress.timer.deadline);assert.deepEqual(after.done,progress.done);
 await push({soundvolume:17,language:'invalid'});
 assert.equal(await page.locator('html').getAttribute('lang'),'en-US');
 await assertNoOverflow('en-US');
 await page.locator('[data-wb-lane="2"]').click();
 await push({eventdate:'2028-01-01'});
 assert.ok(!/\p{Script=Han}/u.test(await page.locator('.wb-content').innerText()));
 await page.screenshot({path:`${out}/event-en.png`});
 await push({language:'zh-HK'});
 const futureEventHk=await page.locator('.wb-content').innerText();
 assert.ok(futureEventHk.includes('天後')&&futureEventHk.includes('距離目標')&&!futureEventHk.includes('天后'),`Expected zh-HK future countdown, got: ${futureEventHk}`);
 await push({eventdate:'2020-01-01'});
 const pastEventHk=await page.locator('.wb-content').innerText();
 assert.ok(pastEventHk.includes('天前')&&pastEventHk.includes('已到達目標'),`Expected zh-HK past countdown, got: ${pastEventHk}`);
 await push({eventdate:'invalid'});
 assert.equal(await page.locator('.wb-empty').innerText(),'目標日期格式不正確');
 await push({eventdate:''});
 assert.equal(await page.locator('.wb-empty').innerText(),'留一個值得期待的日子。');
 await push({language:'en-US',eventdate:'invalid'});
 assert.equal(await page.locator('.wb-empty').innerText(),'Invalid target date');
 await push({eventdate:''});
 assert.equal(await page.locator('.wb-empty').innerText(),'Keep a date to look forward to.');
 await page.locator('[data-wb-lane="3"]').click();
 await page.evaluate(()=>{rhineWallpaperMedia.status={enabled:true};rhineWallpaperMedia.properties={title:'今日事项',artist:'Sample artist'};window.dispatchEvent(new Event('rhine-wallpaper-media'));});
 await push({language:'zh-CN'});await push({language:'zh-HK'});
 assert.equal(await page.locator('.wb-media h3').innerText(),'今日事项');
 assert.equal(await page.locator('.wb-media small').innerText(),'媒體已暫停或停止');
 await push({language:'en-US'});
 assert.equal(await page.locator('.wb-media h3').innerText(),'今日事项');
 await page.reload();await ready();
 assert.equal(await page.locator('html').getAttribute('lang'),'en-US');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rhine-workbench-v1')).timer.deadline),progress.timer.deadline);
 // Obsolete property and even an injected stale action cannot reopen settings.
 await push({showsettings:true,desktopmode:'archive'});
 await page.evaluate(()=>{const b=document.createElement('button');b.dataset.action='settings';document.body.append(b);b.click();b.remove();});
 assert.equal(await page.locator('.settings-modal').count(),0);
 await page.locator('[data-action="toggle-three"]').click();
 await page.waitForFunction(()=>rhine.stats().threeState==='on',{},{timeout:60000});
 await push({language:'zh-HK'});
 assert.ok((await page.locator('.archive-hint').innerText()).includes('前後檔案'));
 assert.equal(await page.locator('[data-action="prev"]').getAttribute('aria-label'),'上一個檔案');
 assert.equal(await page.locator('#archive-category').innerText(),'機構檔案');
 assert.equal(await page.locator('#selected-title').innerText(),'萊茵生命');
 assert.equal(await page.locator('#column-name').innerText(),'機構檔案');
 await assertSurfaceLanguages('Archive Display callout',calloutSelector);
 await push({language:'en-US',sessionname:'博士'});
 await page.evaluate(()=>rhine.select(39));
 await page.locator('[data-action="open"]').first().click();
 await page.waitForFunction(()=>rhine.stats().mode==='detail');
 await page.locator('[data-tab="notes"]').click();
 await page.locator('[data-action="bookmark"]').click();
 const sceneBefore=await page.evaluate(()=>({selected:rhine.stats().selected,canvas:document.querySelector('#three-scene canvas')?.dataset}));
 await page.evaluate(()=>window.checkCanvas=document.querySelector('#three-scene canvas'));
 await push({language:'zh-CN'});
 assert.ok((await page.locator('#detail-content').innerText()).includes('静滞所'));
 assert.match(await page.locator('.export-button').getAttribute('href'),/archives\/RHINE-LAB-X-040\.txt$/);
 await push({language:'zh-HK'});
 await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.evaluate(()=>rhine.stats().selected),sceneBefore.selected);
 assert.ok(await page.evaluate(()=>window.checkCanvas===document.querySelector('#three-scene canvas')));
 assert.equal(await page.locator('[data-tab="notes"]').getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('[data-action="bookmark"]').getAttribute('aria-pressed'),'true');
 assert.match(await page.locator('.export-button').getAttribute('href'),/archives\/zh-hk\/RHINE-LAB-X-040\.txt$/);
 const detailHk=await page.locator('#detail-content').innerText();
 for(const label of ['靜滯所','特別項目','遺存調查組','跨期資料彙編','將現場觀察與對裝置用途的推測分別記錄。','DEPARTMENT / 科室','COLLECTION / 編目範圍','RELATED / 相關人物','STATUS / 狀態','RESEARCH NOTES / 研究記錄','設定參考 ↗','已收藏'])assert.ok(detailHk.includes(label),`Detail zh-HK missing ${label}`);
 for(const item of await firstFonts(page,['#detail-content h2','.detail-title-cn','.research-notes li'])) assert.equal(item.first,'MiSans TC',`zh-HK detail ${item.selector} must compute MiSans TC first`);
 // Verify nonzero #detail-content scrollTop preservation across 3-way Content Language switches at portrait viewport.
 await page.setViewportSize({width:390,height:844});
 const detailScrollTop=await page.evaluate(()=>{
  const detail=document.querySelector('#detail-content');
  const maxScroll=Math.max(0,detail.scrollHeight-detail.clientHeight);
  const target=maxScroll>0?Math.min(48,maxScroll):0;
  detail.scrollTop=target;
  return {top:detail.scrollTop,scrollable:maxScroll>0};
 });
 assert.ok(detailScrollTop.scrollable&&detailScrollTop.top>0,`Expected scrollable #detail-content at 390x844, got ${JSON.stringify(detailScrollTop)}`);
 for(const lang of ['en-US','zh-CN','zh-HK']){
  await push({language:lang});
  assert.equal(await page.locator('#detail-content').evaluate(el=>el.scrollTop),detailScrollTop.top,`Preserve #detail-content scrollTop in ${lang}`);
 }
 await page.setViewportSize({width:1920,height:1080});
 await assertSurfaceLanguages('Archive Record #detail-content',detailSelector);
 await push({language:'zh-HK'});
 await page.locator('[data-tab="overview"]').click();
 const overviewHk=await page.locator('#tab-panel').innerText();
 assert.ok(overviewHk.includes('ABSTRACT / 摘要')&&overviewHk.includes('靜滯所留下的設施與封閉裝置'));
 for(const item of await firstFonts(page,['.tab-panel p'])) assert.equal(item.first,'MiSans TC',`zh-HK overview ${item.selector} must compute MiSans TC first`);
 // Populate 4 access log entries so #tab-panel overflows in all three languages, then verify scrollTop preservation.
 await page.evaluate(()=>{for(let i=0;i<3;i++){rhine.select(39);rhine.detail();}});
 await page.waitForFunction(()=>rhine.stats().mode==='detail');
 await page.locator('[data-tab="history"]').click();
 assert.ok((await page.locator('#tab-panel').innerText()).includes('ACCESS LOG / 本次訪問'));
 for(const item of await firstFonts(page,['.log-row'])) assert.equal(item.first,'MiSans TC',`zh-HK history ${item.selector} must compute MiSans TC first`);
 const panelScrollTop=await page.evaluate(()=>{
  const panel=document.querySelector('#tab-panel');
  const maxScroll=Math.max(0,panel.scrollHeight-panel.clientHeight);
  const target=maxScroll>0?Math.min(20,maxScroll):0;
  panel.scrollTop=target;
  return {top:panel.scrollTop,scrollable:maxScroll>0};
 });
 assert.ok(panelScrollTop.scrollable&&panelScrollTop.top>0,`Expected scrollable #tab-panel on history tab, got ${JSON.stringify(panelScrollTop)}`);
 for(const lang of ['en-US','zh-CN','zh-HK']){
  await push({language:lang});
  assert.equal(await page.locator('#tab-panel').evaluate(el=>el.scrollTop),panelScrollTop.top,`Preserve #tab-panel scrollTop in ${lang}`);
 }
 await page.locator('[data-tab="notes"]').click();
 await push({language:'en-US'});
 assert.equal(await page.evaluate(()=>rhine.stats().selected),sceneBefore.selected);
 assert.ok(await page.evaluate(()=>window.checkCanvas===document.querySelector('#three-scene canvas')));
 assert.equal(await page.locator('[data-tab="notes"]').getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('[data-action="bookmark"]').getAttribute('aria-pressed'),'true');
 assert.ok((await page.locator('.export-button').getAttribute('href')).includes('/en/'));
 assert.ok(!/\p{Script=Han}/u.test(await page.locator('#detail-content').innerText()));
 await page.screenshot({path:`${out}/archive-en.png`});
 await page.locator('[data-action="model-viewer"]').click();
 await page.waitForFunction(()=>document.querySelector('.viewer-loading').hidden);
 await page.locator('[data-viewer="explode"]').click();
 await page.evaluate(()=>window.checkViewer=document.querySelector('.viewer-canvas canvas'));
 await push({language:'zh-CN'});
 assert.equal(await page.locator('#viewer-title').innerText(),'静滞所');
 await push({language:'zh-HK'});
 assert.equal(await page.locator('#viewer-title').innerText(),'靜滯所');
 assert.equal(await page.locator('.model-viewer').getAttribute('data-exploded'),'true');
 assert.ok(await page.evaluate(()=>window.checkViewer===document.querySelector('.viewer-canvas canvas')));
 const viewerHk=await page.locator('.model-viewer').innerText();
 for(const label of ['ASSEMBLY / 裝配結構','資訊基板','清晰','磨砂','返回檔案','復位視角'])assert.ok(viewerHk.includes(label),`Viewer zh-HK missing ${label}`);
 await assertSurfaceLanguages('Model Viewer',viewerSelector);
 assert.equal(await page.locator('#viewer-title').innerText(),'Hall of Stasis');
 assert.equal(await page.locator('.model-viewer').getAttribute('data-exploded'),'true');
 assert.ok(await page.evaluate(()=>window.checkViewer===document.querySelector('.viewer-canvas canvas')));
 assert.ok(!/\p{Script=Han}/u.test(await page.locator('.model-viewer').innerText()));
 await page.screenshot({path:`${out}/viewer-en.png`});
 await page.locator('[data-viewer="close"]').click();
 assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-action')),'model-viewer','Model Viewer focus returns after Content Language refresh');
 await push({language:'zh-HK'});
 await page.locator('[data-action="search"]').click();
 assert.equal(await page.locator('.terminal-modal').getAttribute('aria-label'),'檔案檢索');
 assert.equal(await page.locator('.terminal-modal h2 small').innerText(),'內部檔案檢索');
 assert.deepEqual(await page.locator('.category-filters button').allInnerTexts(),['全部檔案','機構檔案','工程研究','生命科學','能量研究','特別項目']);
 assert.equal(await page.locator('.category-filters button.active').innerText(),'全部檔案');
 assert.equal(await page.locator('.result-row').count(),40,'zh-HK All archives filter shows all 40 Archive Records');
 await page.locator('#archive-search').fill('靜滯所');
 assert.equal(await page.locator('.result-row').count(),1);
 assert.ok((await page.locator('.result-row').innerText()).includes('遺存調查組'));
 await page.locator('#archive-search').fill('');
 await page.locator('.category-filters button').nth(5).click();
 assert.equal(await page.locator('.category-filters button.active').innerText(),'特別項目');
 await page.locator('#archive-search').fill('X-');
 const count=await page.locator('.result-row').count();
 assert.equal(count,8);
 const searchScrollTop=await page.evaluate(()=>{
  const results=document.querySelector('#search-results');
  const maxScroll=Math.max(0,results.scrollHeight-results.clientHeight);
  const target=maxScroll>0?Math.min(120,maxScroll):0;
  results.scrollTop=target;
  return {top:results.scrollTop,scrollable:maxScroll>0};
 });
 assert.ok(searchScrollTop.scrollable&&searchScrollTop.top>0,`Expected scrollable #search-results, got ${JSON.stringify(searchScrollTop)}`);
 await push({language:'zh-CN'});
 assert.equal(await page.locator('#archive-search').inputValue(),'X-');
 assert.equal(await page.locator('.category-filters button.active').innerText(),'特别项目');
 assert.equal(await page.locator('.result-row').count(),count);
 assert.equal(await page.locator('#search-results').evaluate(el=>el.scrollTop),searchScrollTop.top,'Preserve #search-results scrollTop in zh-CN');
 assert.ok((await page.locator('.result-row').last().innerText()).includes('静滞所'));
 await push({language:'zh-HK'});
 assert.equal(await page.locator('#archive-search').inputValue(),'X-');
 assert.equal(await page.locator('.category-filters button.active').innerText(),'特別項目');
 assert.equal(await page.locator('.result-row').count(),count);
 assert.equal(await page.locator('#search-results').evaluate(el=>el.scrollTop),searchScrollTop.top,'Preserve #search-results scrollTop in zh-HK');
 assert.ok((await page.locator('.result-row').last().innerText()).includes('靜滯所'));
 await push({language:'en-US'});
 assert.equal(await page.locator('#archive-search').inputValue(),'X-');
 assert.equal(await page.locator('.result-row').count(),count);
 assert.equal(await page.locator('#search-results').evaluate(el=>el.scrollTop),searchScrollTop.top,'Preserve #search-results scrollTop in en-US');
 assert.equal(await page.locator('.category-filters button.active').innerText(),'Special projects');
 assert.ok(!/\p{Script=Han}/u.test(await page.locator('.terminal-modal').innerText()));
 await page.screenshot({path:`${out}/search-en.png`});
 await assertSurfaceLanguages('Archive Index search modal',modalSelector);
 await page.locator('[data-action="close-modal"]').click();
 await page.waitForFunction(()=>!document.querySelector('.modal-backdrop'));
 await push({language:'zh-HK'});
 await page.locator('[data-action="saved"]').click();
 assert.equal(await page.locator('#saved-count').innerText(),'01');
 assert.equal(await page.locator('.terminal-modal').getAttribute('aria-label'),'收藏檔案');
 assert.equal(await page.locator('.terminal-modal h2 small').innerText(),'收藏檔案');
 assert.equal(await page.locator('#result-count').innerText(),'01 RECORDS FOUND');
 assert.equal(await page.locator('.result-row').count(),1);
 assert.ok((await page.locator('.result-row').innerText()).includes('靜滯所'));
 for(const [lang,expectedModalLabel,expectedTitle] of [['en-US','Saved archives','Hall of Stasis'],['zh-CN','收藏档案','静滞所'],['zh-HK','收藏檔案','靜滯所']]){
  await push({language:lang});
  assert.equal(await page.locator('.terminal-modal').getAttribute('aria-label'),expectedModalLabel);
  assert.equal(await page.locator('.terminal-modal h2 small').innerText(),expectedModalLabel);
  assert.equal(await page.locator('#saved-count').innerText(),'01');
  assert.equal(await page.locator('.result-row').count(),1);
  assert.ok((await page.locator('.result-row').innerText()).includes(expectedTitle),`Saved modal row missing ${expectedTitle} in ${lang}`);
 }
 await assertSurfaceLanguages('Saved Archives modal',modalSelector);
 await page.locator('[data-action="close-modal"]').click();
 await page.waitForFunction(()=>!document.querySelector('.modal-backdrop'));
 await push({desktopmode:'workbench',hudparallax:true,huddepth:20,colortheme:'dark'});
 await page.screenshot({path:`${out}/workspace-dark-hud.png`});
 await push({language:'zh-HK'});
 assert.ok((await page.locator('.relay-entry').innerText()).includes('波紋接力'));
 await page.locator('.relay-entry').click();
 assert.equal(await page.locator('.relay-exit').innerText(),'結束遊戲');
 assert.equal(await page.locator('.relay-message').innerText(),'點擊抬起的檔案，接住下一道波紋');
 await push({language:'zh-CN'});await push({language:'zh-HK'});
 assert.equal(await page.locator('.relay-exit').innerText(),'結束遊戲');
 await push({language:'en-US'});
 assert.equal(await page.locator('.relay-exit').innerText(),'Exit game');
 await page.locator('.relay-exit').click();
 assert.equal(await page.locator('.settings-button').count(),0);
 const errorPage=await browser.newPage({viewport:{width:1280,height:720}});
 errorPage.on('pageerror',e=>errors.push(e.message));
 await errorPage.route('**/archive-cassette*.glb',r=>r.fulfill({status:404,body:'missing model'}));
 await errorPage.goto(`${origin}/?errorProbe=1&lang=zh-HK`);
 await errorPage.waitForSelector('.error-state');
 assert.equal(await errorPage.locator('.error-state strong').innerText(),'啟動失敗');
 assert.ok((await errorPage.locator('.error-state p').innerText()).includes('三維模型檔案讀取或解析失敗'));
 assert.equal(await errorPage.locator('.error-state button').innerText(),'重新載入 →');
 const rawDetail=await errorPage.locator('.startup-error-detail').innerText();
 assert.ok(rawDetail.startsWith('[MODEL_RESOURCE]'),`Expected raw MODEL_RESOURCE error detail, got: ${rawDetail}`);
 await errorPage.evaluate(()=>window.wallpaperPropertyListener.applyUserProperties({language:{value:'en-US'}}));
 assert.equal(await errorPage.locator('.error-state strong').innerText(),'STARTUP FAILED');
 assert.equal(await errorPage.locator('.startup-error-detail').innerText(),rawDetail);
 await errorPage.close();
 const zhCnBootPage=await browser.newPage({viewport:{width:1920,height:1080}});
 zhCnBootPage.on('pageerror',e=>errors.push(e.message));
 await zhCnBootPage.goto(`${origin}/?bootProbe=1&lang=zh-CN&name=%E5%8D%9A%E5%A3%AB&time=8.6&freeze=1`);
 await zhCnBootPage.waitForFunction(()=>window.rhine?.stats().ready&&document.querySelector('.boot-phrase-live'));
 await zhCnBootPage.evaluate(()=>document.fonts.ready);
 assert.ok((await fontRequests(zhCnBootPage)).every(u=>!u.includes('/tc-')),'zh-CN boot with non-Latin login identity must not fetch tc-* shards');
 assert.equal((await firstFonts(zhCnBootPage,['.boot-phrase-live']))[0].first,'MiSans','zh-CN .boot-phrase-live must use base MiSans');
 await zhCnBootPage.close();
 const zhHkBootPage=await browser.newPage({viewport:{width:1920,height:1080}});
 zhHkBootPage.on('pageerror',e=>errors.push(e.message));
 await zhHkBootPage.goto(`${origin}/?bootProbe=1&lang=zh-HK&name=%E5%8D%9A%E5%A3%AB&time=8.6&freeze=1`);
 await zhHkBootPage.waitForFunction(()=>window.rhine?.stats().ready&&document.querySelector('.boot-phrase-live'));
 await zhHkBootPage.evaluate(()=>document.fonts.ready);
 assert.ok((await fontRequests(zhHkBootPage)).some(u=>u.includes('/tc-')),'zh-HK boot must load tc-* font shards');
 const bootHkLive=await firstFonts(zhHkBootPage,['.boot-phrase-live']);
 assert.equal(bootHkLive[0].text,'博士');
 assert.equal(bootHkLive[0].first,'MiSans TC','zh-HK .boot-phrase-live must compute MiSans TC first');
 for(const item of await brandMetrics(zhHkBootPage)) assert.equal(item.first,'MiSans',`zh-HK boot ${item.selector} must keep base MiSans`);
 await zhHkBootPage.close();
 assert.deepEqual(errors,[]);
 const result={passed:true,browser:await browser.version(),checks:['Content Language from host property on startup/reload','settings removed and stale actions ignored','all 40 Traditional Chinese and English exports','canonical navigation','3-way live Content Language switching (zh-CN/zh-HK/en-US)','Operator Input tasks/media unchanged','timer deadline and tasks preserved','Archive Record detail headers/tab/bookmark/scroll/model canvas preserved','Model Viewer ASSEMBLY/model/explosion/layout preserved','Archive Index search/filter/scroll preserved in zh-CN, zh-HK, and en-US','Saved Archives modal preserved across live switching','Desktop Workspace, Archive Display, and Model Viewer 1920/2560/390 layouts in zh-HK and en-US','dark HUD','relay switching','startup error localization','MiSans TC typography activation and MiSans brand invariance'],errors};
 await writeFile(`${out}/results.json`,JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
}finally{await browser?.close();server.close();}
