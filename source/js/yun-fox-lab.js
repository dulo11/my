import {mountFoxRig} from "./yun-fox-rig.js?v=2";
const stage=document.getElementById('stage'),fallback=document.getElementById('fallback'),status=document.getElementById('status'),buttons=[...document.querySelectorAll('button')];
try{
 const rig=await mountFoxRig(stage);fallback.hidden=true;status.textContent=('已加载 · '+rig.backend+' · 9 条独立尾巴 / 36 个骨骼关节');
 buttons.forEach(b=>b.disabled=false);
 let paused=false,compare=false;
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
  rig.setMode(b.dataset.mode);for(const x of document.querySelectorAll('[data-mode]'))x.setAttribute('aria-pressed',String(x===b));
 };
 document.getElementById('pause').onclick=e=>{paused=!paused;rig.pause(paused||compare);e.target.textContent=paused?'继续':'暂停'};
 document.getElementById('compare').onclick=e=>{compare=!compare;fallback.hidden=!compare;rig.canvas.hidden=compare;rig.pause(paused||compare);e.target.textContent=compare?'看新版':'看原版';status.textContent=compare?'原版高清静态立绘':('已加载 · '+rig.backend+' · 9 条独立尾巴 / 36 个骨骼关节')};
 window.addEventListener('pagehide',()=>rig.destroy(),{once:true});
}catch(e){console.error('Fox rig failed:',e);status.textContent='加载失败，已保留原版狐狸。'}
