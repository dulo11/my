import {mountFoxRig} from "./yun-fox-rig.js?v=2";
import {displayLabel} from "./yun-illustrations.js?v=8";
// Model keys are species/look/stage, e.g. fox/feminine/4.
// Only same-origin, administrator-installed assets are loaded.
const labels={
 zh:['自动','轻量','互动','轻量动画','互动动画','未配置模型','模型加载失败','加载中','角色画面','触摸宠物'],
 en:['Auto','Lite','Interactive','Lite animation','Interactive animation','No model installed','Model unavailable','Loading','Character display','Pet companion'],
 vi:['Tự động','Nhẹ','Tương tác','Hoạt ảnh nhẹ','Tương tác','Chưa có mô hình','Lỗi mô hình','Đang tải','Hiển thị','Vuốt thú cưng'],
 th:['อัตโนมัติ','เบา','โต้ตอบ','ภาพเคลื่อนไหวเบา','โต้ตอบ','ไม่มีโมเดล','โหลดไม่ได้','กำลังโหลด','การแสดงผล','ลูบสัตว์เลี้ยง'],
 ms:['Auto','Ringan','Interaktif','Animasi ringan','Interaktif','Tiada model','Model gagal','Memuatkan','Paparan','Belai haiwan']
};
const $=id=>document.getElementById(id),scene=$('room-scene'),slot=$('active-pet'),picker=$('pet-render'),status=$('pet-render-status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let mode=localStorage.getItem('yun-render-v1')||'auto',pet,lang='zh',active,version=0,runtime,manifest,visible=true;
const modes=['auto','lite','interactive','live','chibi','fox'];
let activeFox=null,foxHost=null;
function disposeFox(){activeFox?.destroy();activeFox=null;foxHost?.remove();foxHost=null;scene.classList.remove('using-fox-rig')}
const foxEligible=p=>p?.species==='fox'&&p.look==='feminine'&&p.form==='humanoid'&&p.growth?.stage===4;
const foxMode=p=>p?.activity?.type==='sleep'?'sleep':['work','explore'].includes(p?.activity?.type)?'walk':'idle';
if(!modes.includes(mode))mode='auto';
const say=i=>{status.textContent=typeof i==='number'?labels[lang][i]:i;if(i===4)displayLabel();};
function script(src){
 return new Promise((ok,fail)=>{
  const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s);
 });
}
async function dependencies(){
 if(!window.Live2DCubismCore)await script('/live2d/live2dcubismcore.min.js');
 if(!window.PIXI)await script('https://cdn.jsdelivr.net/npm/pixi.js@6.5.10/dist/browser/pixi.min.js');
 if(!window.PIXI.live2d)await script('https://cdn.jsdelivr.net/npm/pixi-live2d-display@0.4.0/dist/cubism4.min.js');
 return window.PIXI;
}
function sync(){
 if(!active)return;
 if(visible&&!document.hidden){active.app.start();active.model.autoUpdate=true;}
 else{active.app.stop();active.model.autoUpdate=false;}
}
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(scene);
document.addEventListener('visibilitychange',sync);
function dispose(){
 const old=active;active=null;scene.classList.remove('using-live');
 if(old){old.model.autoUpdate=false;old.app.destroy(true,{children:true,texture:true,baseTexture:true});}
}
export function modelPath(models,p){
 const key=[p.species,p.look||'feminine',p.growth?.stage].join('/');
 const url=models?.[key];
 return typeof url==='string'&&/^\/live2d\/[a-zA-Z0-9_/-]+\.model3\.json$/.test(url)?url:null;
}
async function loadLive(p,v){
 let app,model;
 try{
  manifest??=fetch('/live2d/models.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()});
  const url=modelPath(await manifest,p);
  if(v!==version)return;
  if(!url){dispose();say(mode==='live'?5:4);return;}
  if(active?.url===url){say('Live2D');return;}
  dispose();say(7);
  runtime??=dependencies().catch(e=>{runtime=null;throw e});
  const PIXI=await runtime;
  if(v!==version)return;
  model=await PIXI.live2d.Live2DModel.from(url,{autoInteract:false,autoUpdate:false});
  if(v!==version){model.destroy();return;}
  app=new PIXI.Application({width:320,height:270,backgroundAlpha:0,resolution:Math.min(2,devicePixelRatio||1),autoStart:false});
  app.ticker.maxFPS=30;
  model.anchor.set(.5,.5);model.scale.set(Math.min(310/model.width,262/model.height));model.position.set(160,135);
  app.stage.addChild(model);app.render();
  app.view.className='yun-live-canvas';
  app.view.addEventListener('webglcontextlost',()=>{if(active?.app===app){dispose();say(6);}});
  scene.append(app.view);active={app,model,url};scene.classList.add('using-live');sync();say('Live2D');
 }catch{
  if(app)app.destroy(true,{children:true});else model?.destroy();
  if(v===version){active=null;scene.classList.remove('using-live');say(6);}
 }
}
function point(x,y){
 if(active)active.model.focus(160+x*155,135+y*130);
 slot.style.setProperty('--aura-x',x*10+'px');slot.style.setProperty('--aura-y',y*8+'px');
 const svg=slot.querySelector('svg');
 if(!svg)return;
 svg.querySelectorAll('.ys-eye').forEach((eye,i)=>{
  eye.style.translate=(i?-x:x)*2.2+'px '+y*1.6+'px';
 });
 const head=svg.querySelector('.ys-head');
 if(head)head.style.translate=x*3+'px '+y*2+'px';
}
function aim(e){
 if(scene.dataset.motion!=='on'||pet?.activity?.type==='sleep')return;
 const r=scene.getBoundingClientRect(),clamp=x=>Math.max(-1,Math.min(1,x));
 point(clamp((e.clientX-r.left)/r.width*2-1),clamp((e.clientY-r.top)/r.height*2-1));
}
scene.addEventListener('pointermove',aim,{passive:true});
scene.addEventListener('pointerdown',aim,{passive:true});
scene.addEventListener('pointerleave',()=>point(0,0));
scene.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')point(0,0);});
function petReaction(){
 if(!pet||scene.dataset.motion!=='on')return;
 const asleep=pet.activity?.type==='sleep';
 if(activeFox){
  if(!asleep){activeFox.setMode('happy');const rig=activeFox;setTimeout(()=>{if(activeFox===rig)rig.setMode(foxMode(pet))},1900)}
  return;
 }
 const target=active?.app.view||slot.firstElementChild;
 target?.animate?.([{translate:'0 0'},{translate:asleep?'0 -2px':'0 -10px',rotate:'-3deg'},{translate:'0 0'}],{duration:460});
 if(active&&!asleep)Promise.resolve(active.model.expression()).catch(()=>{});
 const mark=document.createElement('span');mark.className='yun-heart';mark.textContent=asleep?'Zz':'♥';
 scene.querySelector('.yun-heart')?.remove();scene.append(mark);setTimeout(()=>mark.remove(),950);
}
scene.onclick=petReaction;
scene.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();petReaction();}};
picker.onchange=()=>{mode=picker.value;localStorage.setItem('yun-render-v1',mode);renderMotion(pet,lang);};
reduced.addEventListener?.('change',()=>renderMotion(pet,lang));
export function renderMotion(p,l){
 pet=p;lang=Object.hasOwn(labels,l)?l:'en';const t=labels[lang],v=++version;
 const canLive=!!(p?.unlocked&&p.form==='humanoid');
 const lite=reduced.matches||mode==='lite'||(mode==='auto'&&(navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2));
 picker.replaceChildren(...modes.map((k,i)=>new Option(i===3?'Live2D':i===4?(lang==='zh'?'Q 版':'Chibi'):i===5?(lang==='zh'?'狐狸精细试验':'Fox rig demo'):t[i],k)));
 picker.value=mode==='fox'&&!foxEligible(p)?'auto':mode;picker.options[5].disabled=!foxEligible(p);picker.setAttribute('aria-label',t[8]);picker.options[3].disabled=!canLive;
 $('pet-motion-bar').hidden=!p;$('fox-lab-link').hidden=!foxEligible(p);
 scene.dataset.chibi=String(mode==='chibi');scene.dataset.motion=lite?'lite':'on';scene.dataset.awake=String(canLive&&p.growth?.stage>=4);
 scene.tabIndex=p&&!lite?0:-1;
 if(p&&!lite){scene.setAttribute('role','button');scene.setAttribute('aria-label',t[9]);}
 else{scene.removeAttribute('role');scene.removeAttribute('aria-label');}
 if(mode==='fox'&&!lite&&foxEligible(p)){
  dispose();if(activeFox){activeFox.setMode(foxMode(p));say(lang==='zh'?'狐狸骨骼原型':'Fox bone rig');return}
  disposeFox();const h=document.createElement('div');h.className='fox-rig-host';scene.append(h);foxHost=h;say(7);
  mountFoxRig(h,{mode:foxMode(p)}).then(rig=>{
   if(v!==version||foxHost!==h){rig.destroy();return}
   activeFox=rig;scene.classList.add('using-fox-rig');say(lang==='zh'?'狐狸骨骼原型':'Fox bone rig');
  }).catch(()=>{if(v===version){disposeFox();say(6)}});
  return;
 }
 disposeFox();
 if(!p||lite||!canLive||mode==='interactive'||mode==='chibi'||p.activity?.type==='sleep'){
  dispose();say(lite?3:4);return;
 }
 say(4);loadLive(p,v);
}
