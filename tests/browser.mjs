import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {onRequest as pets} from '../functions/api/pets.js';
import {fixture} from './helpers.mjs';
import {onRequest as admin} from '../functions/api/star-admin.js';
import {onRequest as stars} from '../functions/api/stars.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const f=fixture(),root=resolve('public');
const server=createServer(async(req,res)=>{
 try{
  if(req.url.startsWith('/api/')){
   const bytes=[];for await(const b of req)bytes.push(b);
   const request=new Request('http://localhost:8765'+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(bytes)}:{})});
   const response=await (req.url.startsWith('/api/star-admin')?admin:req.url.startsWith('/api/pets?')?pets:stars)({request,env:f.env});
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  let name=decodeURIComponent(req.url.split('?')[0]);if(name.endsWith('/'))name+='index.html';
  const path=resolve(root,'.'+name);if(!path.startsWith(root+'/'))throw Error('bad path');
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'})[extname(path)]||'application/octet-stream');res.end(await readFile(path));
 }catch{res.writeHead(404);res.end('not found')}
});
await new Promise(ok=>server.listen(8765,ok));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const go=p=>page.goto('http://localhost:8765'+p,{waitUntil:'domcontentloaded'});
const waitText=(selector,text)=>page.waitForFunction(({selector,text})=>document.querySelector(selector)?.textContent.includes(text),{selector,text});
try{
 await go('/stars/admin/');await page.locator('#setup-sql').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#setup-sql').value.includes('INSERT'));
 const sql=await page.locator('#setup-sql').inputValue();f.sql.exec(sql);await page.reload();await page.waitForFunction(()=>document.querySelector('#setup-sql').value.includes('INSERT'));
 assert.equal(await page.locator('#setup-sql').inputValue(),sql,'setup code survives reload');
 await page.fill('#initial','x');await page.click('#init');await page.locator('#login').waitFor({state:'visible'});await page.fill('#password','x');await page.click('#enter');await page.locator('#panel').waitFor({state:'visible'});await waitText('#items','暂无');
 await go('/stars/');await page.fill('#wish','浏览器测试愿望');await page.fill('#nickname','测试星友');await page.click('#send');await waitText('#wish-status','许愿成功');
 await page.locator('summary').click();await page.locator('#wish-list button').click();await waitText('#star-comments','暂无留言');await page.fill('#comment-text','浏览器留言');await page.click('#comment-send');await waitText('#star-comments','浏览器留言');await page.click('#star-like');await waitText('#star-time','❤️ 1');
 await go('/stars/admin/');await page.selectOption('#kind','comment');await waitText('#items','浏览器留言');await page.locator('#items').getByRole('button',{name:'隐藏',exact:true}).click();await waitText('#items','隐藏');await page.selectOption('#filter-status','hidden');await waitText('#items','浏览器留言');
 if(process.env.UI_SCREENSHOT_DIR)await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+'/admin-mobile.png',fullPage:true});
 await go('/themes/');await page.click('#yun-theme-btn');
 for(const name of ['stars','ocean','snow','autumn','forest','night','minimal','sakura']){await page.click('[data-theme-name="'+name+'"]');assert.equal(await page.getAttribute('body','data-yun-theme'),name)}
 await page.selectOption('#yun-fx-select','twinkle');await page.fill('#yun-meteor-count','99');await page.locator('#yun-meteor-count').blur();await page.reload();assert.equal(await page.getAttribute('body','data-yun-effect'),'twinkle');assert.equal(await page.locator('#yun-theme-btn').count(),1);
 await go('/tools/');assert.equal(await page.locator('#grid button').count(),44);
 async function choose(name){await page.getByRole('button',{name,exact:true}).click()}
 await choose('正则匹配');await page.fill('#input','aaaa');await page.fill('#parameter','a');await page.click('#run');await waitText('#result','index');
 await page.fill('#input','a'.repeat(60)+'!');await page.fill('#parameter','(a+)+$');await page.click('#run');await waitText('#result','超时');
 await choose('文件信息');await page.locator('#file').setInputFiles({name:'hello.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});await page.click('#run');await waitText('#result','hello.txt');
 await choose('文件 SHA-256');await page.locator('#file').setInputFiles({name:'hello.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});await page.click('#run');await waitText('#result','ba7816bf8f01cfea');
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=20;c.height=10;return c.toDataURL().split(',')[1]});
 await choose('图片转 WebP');await page.locator('#file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await page.fill('#parameter','10');await page.click('#run');await waitText('#result','10×5');
 if(process.env.UI_SCREENSHOT_DIR)await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+'/tools-mobile.png',fullPage:true});

 await choose('转大写');await page.fill('#input','abc');await page.click('#run');await waitText('#result','ABC');await page.click('#favorite');await page.check('#favorites-only');assert.equal(await page.locator('#grid button').count(),1);await page.click('#result-input');assert.equal(await page.inputValue('#input'),'ABC');await page.uncheck('#favorites-only');await page.uncheck('#history-enabled');assert.equal(await page.locator('#recent-tools button').count(),0);
 await go('/themes/');await page.click('#yun-theme-btn');const before=await page.getAttribute('body','data-yun-theme');await page.check('#yun-preview');await page.click('[data-theme-name="ocean"]');await page.click('#yun-cancel');assert.equal(await page.getAttribute('body','data-yun-theme'),before);await page.check('#yun-power');assert.equal(await page.getAttribute('body','data-yun-power-save'),'true');await page.click('#yun-reset');assert.equal(await page.getAttribute('body','data-yun-theme'),'sakura');
 await go('/stars/admin/');await page.locator('#panel').waitFor({state:'visible'});await page.selectOption('#kind','wish');await page.selectOption('#filter-status','');await waitText('#items','浏览器测试愿望');await page.fill('#search','不存在的内容');await page.click('#search-run');await waitText('#items','暂无');await page.click('#search-clear');await waitText('#items','浏览器测试愿望');
 await page.locator('#items summary').click();await page.locator('#items textarea').fill('后台回复');await page.locator('#items details input').check();await page.getByRole('button',{name:'保存回复与置顶',exact:true}).click();await waitText('#notice','已保存');
 await page.fill('#announcement','测试公告');await page.getByRole('button',{name:'保存设置',exact:true}).click();await waitText('#notice','设置已保存');
 const downloadPromise=page.waitForEvent('download');await page.click('#backup');const backup=await downloadPromise;const stream=await backup.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const backupBytes=Buffer.concat(chunks);const backupJSON=JSON.parse(backupBytes);assert.equal(backupJSON.wishes.length,1);assert.equal(backupJSON.comments.length,1);assert.ok(!backupBytes.toString().includes('password_hash'));
 await page.locator('#backup-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backupBytes});await page.click('#preview-import');await waitText('#backup-info','重复 2');page.once('dialog',d=>d.accept());await page.click('#import');await waitText('#backup-info','恢复完成');
 page.once('dialog',d=>d.accept());await page.locator('#items').getByRole('button',{name:'移入回收站',exact:true}).click();await waitText('#items','暂无');await page.selectOption('#filter-status','deleted');await waitText('#items','浏览器测试愿望');await page.locator('#items').getByRole('button',{name:'恢复',exact:true}).click();await waitText('#items','暂无');await page.selectOption('#filter-status','');await waitText('#items','浏览器测试愿望');
 await go('/stars/');await waitText('#announcement','测试公告');await page.locator('summary').click();await page.locator('#wish-list button').click();await waitText('#star-reply','后台回复');
 for(const route of ['/themes/','/stars/','/tools/','/stars/admin/']){await go(route);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,route+' fits mobile')}
 // Pet API uses the same in-memory database as the star administrator.
 f.env.PET_ROOT_PASSWORD=crypto.randomUUID();
 await page.context().clearCookies();
 await go('/pets/');
 await page.waitForFunction(()=>document.querySelector('#root-status').textContent.length>0 && !document.querySelector('#root-submit').disabled);
 assert.equal(await page.isVisible('#admin-tab'),false);
 await page.click('#admin-login');await page.fill('#admin-password',f.env.PET_ROOT_PASSWORD);
 await page.click('#root-submit');await waitText('#account','Root');
 await page.reload();await waitText('#account','Root');
 await page.locator('#admin-tab').waitFor({state:'visible'});
 await page.click('#admin-login');await page.click('#admin-signout');
 await page.locator('#admin-login-dialog').waitFor({state:'hidden'});
 assert.equal(await page.isVisible('#admin-tab'),false);
 await go('/pets/fox-lab/v3/');await page.waitForFunction(()=>!!window.FoxModel);
 await page.click('[data-tail=auto]');await page.click('[data-mode=sleep]');
 await page.waitForFunction(()=>window.FoxModel.getState().spread===.43);
 await page.click('[data-tail=hidden]');await page.waitForFunction(()=>window.FoxModel.getState().alpha===0);
 await page.evaluate(()=>window.FoxModel.canvas.dispatchEvent(new Event('webglcontextlost')));
 assert.match(await page.evaluate(()=>window.FoxModel.backend),/^Canvas/);
 assert.equal(await page.locator('#stage canvas').count(),1);
 // Exercise the real room components with an awakened fox, without a player save.
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.route('**/js/pet-park-hd-*.js*',route=>route.fulfill({contentType:'application/javascript',body:'// isolated room'}));
 await go('/pets/');
 await page.evaluate(async()=>{
  localStorage.setItem('yun-render-v1','fox');
  localStorage.setItem('yun-fox-tail-v3','hidden');
  const {paintForm}=await import('/js/yun-pet-forms.js');
  const {renderMotion}=await import('/js/yun-pet-motion.js');
  const fox={species:'fox',look:'feminine',unlocked:2,form:'humanoid',growth:{stage:4}};
  renderMotion(fox,'zh');
  window.paintFallback=()=>paintForm(document.querySelector('#active-pet'),fox,x=>x,{});
 });
 await page.waitForSelector('.using-fox-rig .fox-rig-host canvas',{state:'attached'});
 await page.evaluate(()=>window.paintFallback());
 await page.waitForSelector('#active-pet .has-illustration',{state:'attached'});
 assert.equal(await page.isVisible('#active-pet .spirit-hd'),false);
 assert.match(await page.textContent('#pet-render-status'),/V3/);
 assert.equal(await page.inputValue('#fox-tail-state'),'hidden');
 await page.selectOption('#pet-render','interactive');
 assert.equal(await page.locator('.fox-rig-host').count(),0);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#active-pet')).display!=='none'),true);
 await page.selectOption('#pet-render','fox');
 await page.waitForSelector('.using-fox-rig .fox-rig-host canvas',{state:'attached'});
 assert.equal(await page.locator('.fox-rig-host canvas').count(),1);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#active-pet')).display),'none');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);console.log('PASS browser: pet Root session, V3 tails and Canvas fallback, admin setup/reload/login, wishes/comments/likes/moderation, eight themes, 44 tools, regex timeout, file hash, WebP resize, mobile layout; no page JS errors');
}finally{await browser.close();server.close()}

